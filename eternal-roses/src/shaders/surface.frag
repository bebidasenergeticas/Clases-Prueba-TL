in vec3 vWorld;
in vec3 vNor;
in vec4 vUV;
in vec4 vMix;
in vec3 vCA;
in vec3 vCB;
in vec3 vCC;
in float vClip;
uniform vec3 cameraPosition;
uniform float uBacking;   // 1 = lecho oscuro bajo las gemas
layout(location = 0) out vec4 outColor;

// Altura de la superficie en unidades del mundo.
float relief(vec2 uv, float rnd) {
  #if KIND == KIND_FLOWER || KIND == KIND_DRIFT
    float fan = uv.x * (7.0 + 9.0 * uv.y) + rnd * 40.0;
    return vnoise(vec2(fan, uv.y * 2.2)) * 0.0042 + vnoise(vec2(fan * 2.7, uv.y * 3.4)) * 0.0011;
  #elif KIND == KIND_FOLIAGE
    float a = abs(uv.x);
    float s = abs(fract(uv.y * 8.5 - a * 1.25) - 0.5);
    return 0.007 * sstep(0.0, 0.3, s) * sstep(1.0, 0.3, a) - 0.012 * exp(-pow(uv.x / 0.05, 2.0));
  #elif KIND == KIND_WRAPPER
    return uCloth.w * (vnoise(vec2(uv.x * 260.0, uv.y * 24.0)) * 0.0016 + vnoise(vec2(uv.x * 30.0, uv.y * 14.0)) * 0.006);
  #else
    return 0.0;
  #endif
}

void main() {
  if (vClip > 0.0) discard;
  float face = gl_FrontFacing ? 1.0 : -1.0;
  vec3 N = normalize(vNor) * face;
  vec3 V = normalize(cameraPosition - vWorld);
  float ao = pow(saturate(gl_FrontFacing ? vMix.z : vMix.w), 1.25);
  float jitter = hash21(gl_FragCoord.xy);
  float sh = shadowAt(vWorld, N, jitter);
  Look k = lookOf(vUV.x, vUV.y, vUV.z, vUV.w, vMix.x, vMix.y, vCA, vCB, vCC, gl_FrontFacing ? 0.0 : 1.0);

  if (uBacking > 0.5) {
    vec3 c = shadeDiffuse(k, N, V, ao, sh) * 0.34 + k.albedo * k.metal * 0.05;
    outColor = vec4(c * k.alpha, k.alpha);
    return;
  }

  #if KIND == KIND_FLOWER || KIND == KIND_DRIFT || KIND == KIND_FOLIAGE || KIND == KIND_WRAPPER
  {
    // Microrrelieve: gradiente de altura evaluado en los píxeles vecinos.
    vec2 uv = vUV.xy;
    vec2 ux = dFdx(uv), uy = dFdy(uv);
    float h0 = relief(uv, vUV.w);
    float hx = relief(uv + ux, vUV.w) - h0;
    float hy = relief(uv + uy, vUV.w) - h0;
    vec3 dx = dFdx(vWorld), dy = dFdy(vWorld);
    vec3 r1 = cross(dy, N), r2 = cross(N, dx);
    float det = dot(dx, r1);
    // Se apaga cuando la textura es más fina que un píxel.
    float detail = sstep(0.11, 0.02, max(length(ux), length(uy)));
    vec3 g = sign(det) * (hx * r1 + hy * r2) * detail * mix(1.0, 0.16, k.metal);
    N = normalize(max(abs(det), 1e-9) * N - g);
  }
  #endif

  vec3 c = shadeDiffuse(k, N, V, ao, sh) + shadeSpecular(k, N, V, ao, sh);
  outColor = vec4(min(c, vec3(3.2)) * k.alpha, k.alpha);
}
