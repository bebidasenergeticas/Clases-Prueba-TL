// Composición final: fondo, haces de luz, ramo, viñeta, revelado y grano.
in vec2 vUv;
uniform sampler2D tDiffuse;
uniform vec3 uBgA;
uniform vec3 uBgB;
uniform float uBgGradient;
uniform vec3 uLightTint;
uniform float uRays;
uniform float uTime;
uniform float uAspect;
uniform vec2 uFocus;      // centro del ramo en pantalla
uniform float uExposure;
uniform float uGrain;
uniform float uVignette;
uniform float uFade;      // fundido desde negro
uniform float uTransparent;
uniform float uTextShade; // sombra suave bajo la dedicatoria
uniform vec2 uTextShadeY;
layout(location = 0) out vec4 outColor;

vec3 background(vec2 uv) {
  vec2 p = (uv - uFocus) * vec2(uAspect, 1.0);
  float r = length(p * vec2(1.0, 0.82));
  vec3 c = mix(uBgA, uBgB, uBgGradient * exp(-r * r * 3.4));
  // Haces que caen desde arriba a la izquierda, como en un taller en penumbra.
  vec2 o = vec2(-0.62, 0.72);
  vec2 d = p - o;
  float ang = atan(d.x, -d.y);
  float n = vnoise(vec2(ang * 7.0 + 3.0, uTime * 0.025)) * 0.6 + vnoise(vec2(ang * 17.0 - 4.0, uTime * 0.04 + 9.0)) * 0.4;
  float shaft = sstep(0.42, 0.95, n) * sstep(-0.35, 0.25, ang) * sstep(1.35, 0.6, ang);
  shaft *= exp(-length(d) * 0.95) * sstep(0.02, 0.45, length(d));
  c += uLightTint * shaft * uRays * 0.05;
  c += uLightTint * uRays * 0.004 * exp(-r * 2.4);
  return c;
}

// Revelado tipo Khronos PBR Neutral, sin el desplazamiento de negros: comprime
// las luces sin desviar el tono que eligió la persona.
vec3 toneMap(vec3 c) {
  float peak = max(c.r, max(c.g, c.b));
  const float start = 0.7;
  if (peak < start) return c;
  const float d = 1.0 - start;
  float np = 1.0 - d * d / (peak + d - start);
  c *= np / peak;
  float g = 1.0 - 1.0 / (0.13 * (peak - np) + 1.0);
  return mix(c, vec3(np), g);
}

vec3 toSrgb(vec3 c) {
  c = max(c, 0.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

void main() {
  vec4 s = texture(tDiffuse, vUv);
  vec3 scene = s.rgb * uExposure * uFade;
  if (uTransparent > 0.5) {
    vec3 t = toSrgb(toneMap(scene));
    float a = saturate(max(s.a * uFade, max(t.r, max(t.g, t.b))));
    outColor = vec4(t, a);   // color premultiplicado
    return;
  }
  vec3 c = scene + background(vUv) * (1.0 - saturate(s.a)) * uFade;
  vec2 q = (vUv - 0.5) * vec2(min(uAspect, 1.0), min(1.0 / uAspect, 1.0));
  c *= 1.0 - uVignette * sstep(0.22, 0.95, length(q) * 1.45);
  float band = sstep(uTextShadeY.x, uTextShadeY.y, vUv.y);
  c *= 1.0 - uTextShade * band;
  c = toSrgb(toneMap(c));
  c += (hash21(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) * uGrain * (0.35 + 0.65 * (1.0 - luma(c)));
  outColor = vec4(c, 1.0);
}
