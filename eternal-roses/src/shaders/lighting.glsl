// Estudio fotográfico virtual: luz principal con sombra, relleno, dos
// contraluces y softboxes analíticos que se reflejan en metal, seda y gemas.

uniform vec3 uKeyDir;
uniform vec3 uKeyColor;
uniform vec3 uFillColor;
uniform vec3 uRimDirA;
uniform vec3 uRimDirB;
uniform vec3 uRimColor;
uniform mat4 uShadowMatrix;
uniform highp sampler2DShadow uShadowMap;
uniform vec2 uShadowParams;  // tamaño de texel, intensidad

float softbox(vec3 d, vec3 dir, vec2 size, float blur) {
  vec3 x = normalize(cross(vec3(0.0, 1.0, 0.001), dir));
  vec3 y = cross(dir, x);
  float z = dot(d, dir);
  vec2 q = abs(vec2(dot(d, x), dot(d, y)) / max(z, 0.05));
  vec2 e = sstep(size + blur, size - blur * 0.6, q);
  return e.x * e.y * step(0.0, z) / (1.0 + blur * 2.2);
}

vec3 studioEnv(vec3 d, float rough) {
  float blur = 0.03 + rough * 1.1;
  vec3 c = mix(uFillColor * 0.05, uFillColor * 0.34, sstep(-0.9, 1.0, d.y));
  c += uKeyColor * 2.3 * softbox(d, uKeyDir, vec2(0.62, 0.42), blur);
  c += uRimColor * 1.7 * softbox(d, uRimDirA, vec2(0.16, 0.95), blur);
  c += uRimColor * 1.2 * softbox(d, uRimDirB, vec2(0.13, 0.85), blur);
  c += uFillColor * 1.2 * softbox(d, normalize(vec3(uKeyDir.x * -1.1, 0.12, uKeyDir.z)), vec2(0.2, 0.7), blur);
  return c;
}

float shadowAt(vec3 wp, vec3 n, float jitter) {
  if (uShadowParams.y <= 0.0) return 1.0;
  vec4 s = uShadowMatrix * vec4(wp + n * 0.028, 1.0);
  vec3 q = s.xyz / s.w;
  if (any(lessThan(q, vec3(0.0))) || any(greaterThan(q, vec3(1.0)))) return 1.0;
  float a = jitter * TAU;
  mat2 r = mat2(cos(a), sin(a), -sin(a), cos(a));
  float t = uShadowParams.x * 2.6;
  float sum = 0.0;
  #ifdef SHADOW_SOFT
  for (int i = 0; i < 8; i++) {
    float k = float(i);
    vec2 o = r * vec2(cos(k * 2.399963), sin(k * 2.399963)) * sqrt((k + 0.5) / 8.0) * t;
    sum += texture(uShadowMap, vec3(q.xy + o, q.z - 0.0012));
  }
  sum *= 0.125;
  #else
  sum = texture(uShadowMap, vec3(q.xy, q.z - 0.0015)) * 0.5
      + texture(uShadowMap, vec3(q.xy + r[0] * t * 0.7, q.z - 0.0015)) * 0.25
      + texture(uShadowMap, vec3(q.xy - r[0] * t * 0.7, q.z - 0.0015)) * 0.25;
  #endif
  return mix(1.0, sum, uShadowParams.y);
}

// Luz difusa + translucidez + terciopelo. No incluye reflejos especulares.
vec3 shadeDiffuse(Look k, vec3 N, vec3 V, float ao, float sh) {
  float ndv = saturate(dot(N, V));
  float kl = dot(N, uKeyDir);
  float wrap = saturate((kl + 0.26) / 1.26);
  float key = wrap * wrap * mix(sh, 1.0, 0.06);
  // Donde la luz se apaga el color se satura, como en un pétalo real.
  vec3 deep = k.albedo * k.albedo / max(max(k.albedo.r, max(k.albedo.g, k.albedo.b)), 1e-3);
  vec3 tint = mix(deep, k.albedo, sstep(0.02, 0.5, key * ao));

  vec3 sky = mix(uFillColor * 0.42, uFillColor, N.y * 0.5 + 0.5);
  vec3 c = tint * (uKeyColor * key * 1.25 * mix(0.35, 1.0, ao) + sky * 0.5 * ao * ao);

  float rimA = saturate(dot(N, uRimDirA) + 0.15);
  float rimB = saturate(dot(N, uRimDirB) + 0.15);
  c += tint * uRimColor * (rimA * 0.5 + rimB * 0.32) * ao;

  // Contraluz que atraviesa el pétalo.
  float back = saturate(-kl * 0.8 + 0.2) * sh + 0.45 * saturate(-dot(N, uRimDirA));
  c += deep * uKeyColor * back * k.thin * 0.7 * ao;

  float fres = pow(1.0 - ndv, 3.2);
  vec3 velvet = k.albedo * 1.1 + vec3(0.018, 0.010, 0.021);
  c += velvet * k.sheen * fres * (uKeyColor * (0.35 + key) * 0.9 + uRimColor * (rimA + rimB) * 1.1) * ao;
  return c * (1.0 - k.metal);
}

float ggx(vec3 N, vec3 H, float a) {
  float d = saturate(dot(N, H));
  float a2 = a * a;
  float q = d * d * (a2 - 1.0) + 1.0;
  return a2 / (PI * q * q);
}

vec3 shadeSpecular(Look k, vec3 N, vec3 V, float ao, float sh) {
  vec3 f0 = mix(vec3(k.spec), k.albedo, k.metal);
  float ndv = saturate(dot(N, V));
  vec3 F = f0 + (max(vec3(1.0 - k.rough), f0) - f0) * pow(1.0 - ndv, 5.0);
  float a = max(0.05, k.rough * k.rough);
  vec3 H = normalize(uKeyDir + V);
  float kl = saturate(dot(N, uKeyDir));
  vec3 c = uKeyColor * F * min(ggx(N, H, a), 12.0) * kl * sh * 0.75;
  vec3 Ha = normalize(uRimDirA + V);
  vec3 Hb = normalize(uRimDirB + V);
  c += uRimColor * F * (min(ggx(N, Ha, a), 9.0) * saturate(dot(N, uRimDirA)) * 0.8
                      + min(ggx(N, Hb, a), 9.0) * saturate(dot(N, uRimDirB)) * 0.55) * ao;
  vec3 R = reflect(-V, N);
  float occ = mix(mix(ao * ao, ao, 0.35), ao * 0.75 + 0.25, k.metal);
  // El metal necesita algo que reflejar: una sala tenue alrededor del estudio.
  vec3 room = uKeyColor * 0.34 * sstep(-0.6, 1.0, dot(R, uKeyDir)) + uRimColor * 0.12 * sstep(-0.3, 1.0, dot(R, uRimDirA));
  c += (studioEnv(R, k.rough) + room * k.metal) * F * occ * mix(0.55, 1.15, k.metal) * mix(0.55, 1.0, sh);
  return c;
}
