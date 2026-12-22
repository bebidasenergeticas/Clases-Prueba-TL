import * as THREE from 'three'

/**
 * Óptica común a todas las calidades. Se instala una sola vez, antes de compilar materiales:
 *  1. Sombra con penumbra variable (nítida al contacto, suave al alejarse), como la de un sol filtrado en estudio.
 *  2. Curva de película: base Neutral (respeta el azul del Debe y el esmeralda del Haber) + contraste en S sobre la luminancia,
 *     que no cambia el tono, + sombras apenas frías y luces apenas cálidas.
 */
export const PELICULA = /* glsl */ `
vec3 curvaPelicula(vec3 c){
  c = NeutralToneMapping(c);
  float y = pow(max(dot(c, vec3(.2126, .7152, .0722)), 1e-5), .4545);
  float s = y * y * (3. - 2. * y), y2 = mix(y, s, .42);
  c *= pow(y2 / y, 2.2);
  c *= mix(vec3(.965, .99, 1.035), vec3(1.012, 1.002, .982), smoothstep(.05, .85, y2));
  return clamp(c, 0., 1.);
}`
export const RANGO_SOMBRA = 129   // far − near de la cámara de sombra
/** Codifica en shadow.radius el modo de penumbra: 2 + (UV por unidad de escena). */
export const radioPenumbra = (ext: number) => 2 + 1 / (2 * ext)

let puesta = false
export function instalarOptica() {
  if (puesta) return; puesta = true
  const K = THREE.ShaderChunk as Record<string, string>
  K.tonemapping_pars_fragment = K.tonemapping_pars_fragment.replace(/vec3 CustomToneMapping\([^}]*\}/, PELICULA + '\nvec3 CustomToneMapping( vec3 color ) { return curvaPelicula( color ); }')
  // Un pixel sin valor válido se extendería como mancha negra al desenfocar: se sustituye por su color base, y se acotan destellos.
  K.opaque_fragment += '\nif ( ! ( dot( gl_FragColor.rgb, vec3( 1.0 ) ) >= 0.0 ) ) gl_FragColor = vec4( diffuseColor.rgb * 0.4, diffuseColor.a );\ngl_FragColor.rgb = min( gl_FragColor.rgb, vec3( 40.0 ) );\n'
  const s = K.shadowmap_pars_fragment, a = s.indexOf('float getShadow( sampler2DShadow'), b = s.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )')
  if (a < 0 || b < 0) return   // otra versión de three: se queda la sombra estándar
  K.shadowmap_pars_fragment = s.slice(0, a) + /* glsl */ `
    float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
      float shadow = 1.0;
      shadowCoord.xyz /= shadowCoord.w;
      vec3 dx = dFdx( shadowCoord.xyz ), dy = dFdy( shadowCoord.xyz );
      shadowCoord.z += shadowBias;
      bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
      if ( inFrustum && shadowCoord.z <= 1.0 ) {
        float ign = interleavedGradientNoise( gl_FragCoord.xy ), phi = ign * PI2;
        if ( shadowRadius < 2.0 || shadowRadius > 3.0 ) {
          vec2 radius = ( shadowRadius > 3.0 ? shadowRadius - 3.0 : shadowRadius ) / shadowMapSize;
          shadow = 0.0;
          for ( int i = 0; i < 6; i ++ ) shadow += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( i, 6, phi ) * radius, shadowCoord.z ) );
          shadow /= 6.0;
        } else {
          float uvm = shadowRadius - 2.0;
          // plano receptor: permite núcleos anchos sin que las superficies inclinadas se sombreen a sí mismas
          float det = dx.x * dy.y - dx.y * dy.x;
          vec2 pl = abs( det ) > 1e-14 ? vec2( dy.y * dx.z - dx.y * dy.z, dx.x * dy.z - dy.x * dx.z ) / det : vec2( 0.0 );
          float tope = 4.0 / ( uvm * ${RANGO_SOMBRA}.0 ); pl = clamp( pl, - tope, tope );
          // separación media entre quien tapa y quien recibe, estimada con comparaciones a distintas profundidades
          float hay = 0.0, sep = 0.0;
          for ( int i = 0; i < 14; i ++ ) {
            vec2 o = vogelDiskSample( i, 14, phi ) * uvm * 0.26; float z = shadowCoord.z + dot( pl, o ) - 0.0003;
            float k = ( float( i ) + ign ) / 14.0, d = k * k * 9.0;
            hay += 1.0 - texture( shadowMap, vec3( shadowCoord.xy + o, z ) );
            sep += ( 1.0 - texture( shadowMap, vec3( shadowCoord.xy + o, z - d / ${RANGO_SOMBRA}.0 ) ) ) * k * 2.0;
          }
          if ( hay > 0.01 ) {
            float pen = clamp( sep / hay * 9.0 * 0.045, 0.02, 0.36 ) * uvm;
            shadow = 0.0;
            for ( int i = 0; i < 18; i ++ ) { vec2 o = vogelDiskSample( i, 18, phi ) * pen; shadow += texture( shadowMap, vec3( shadowCoord.xy + o, shadowCoord.z + dot( pl, o ) - 0.0001 ) ); }
            shadow /= 18.0;
          }
        }
      }
      return mix( 1.0, shadow, shadowIntensity );
    }
  ` + s.slice(b)
}
instalarOptica()
