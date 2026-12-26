in vec3 vLit;
in vec3 vSpec;
in vec3 vN;
in vec3 vT;
in vec3 vB;
in vec4 vGem;
uniform float uStardust;
uniform vec3 uKeyDirView;
uniform vec3 uRimDirView;
layout(location = 0) out vec4 outColor;

void main() {
  vec2 q = (gl_PointCoord * 2.0 - 1.0) * vec2(1.0, -1.0);

  if (uStardust > 0.5) {
    float d = length(q);
    float core = exp(-d * d * 7.0);
    float a = core * smoothstep(1.0, 0.7, d);
    outColor = vec4(min(vLit * a * 1.5, vec3(6.0)), 0.0);
    return;
  }

  // Proyecta el píxel sobre el plano de la gema: (a, b) son sus coordenadas locales.
  float det = vT.x * vB.y - vT.y * vB.x;
  det = abs(det) < 0.16 ? (det < 0.0 ? -0.16 : 0.16) : det;
  vec2 p = 1.5 * vec2(q.x * vB.y - q.y * vB.x, vT.x * q.y - vT.y * q.x) / det;
  vec2 ap = abs(p);
  float sq = max(max(ap.x, ap.y), (ap.x + ap.y) * 0.6);
  if (sq > 1.0) discard;

  // Talla princesa: corona de cuatro facetas y, dentro de la mesa, el
  // pabellón invertido que se adivina a través de la piedra.
  vec2 dir = ap.x > ap.y ? vec2(sign(p.x), 0.0) : vec2(0.0, sign(p.y));
  vec3 slope = vT * dir.x + vB * dir.y;
  float table = sstep(0.62, 0.56, sq);
  vec3 crown = normalize(vN + slope * 0.7);
  vec3 pavilion = normalize(vN - slope * 0.85 + (vT * (vGem.z - 0.5) + vB * (fract(vGem.z * 7.3) - 0.5)) * 0.5);

  float cl = dot(crown, uKeyDirView);
  float pl = dot(pavilion, uKeyDirView);
  float facet = mix(0.3 + 1.0 * sstep(-0.3, 1.0, cl), 0.46 + 1.05 * sstep(0.1, 1.0, pl), table);
  facet = mix(0.92, facet, vGem.y);
  float girdle = mix(1.0, 0.4 + 0.6 * sstep(1.0, 0.86, sq), vGem.y);
  float ridge = exp(-pow((sq - 0.59) / 0.05, 2.0)) * 0.3 * vGem.y;

  // Brillo por faceta: nítido y pequeño, como vidrio tallado.
  vec3 r = reflect(vec3(0.0, 0.0, -1.0), mix(crown, vN, table));
  float s1 = pow(max(dot(r, uKeyDirView), 0.0), 26.0);
  float s2 = pow(max(dot(r, uRimDirView), 0.0), 20.0);
  float lum = dot(vLit, vec3(0.2126, 0.7152, 0.0722));
  vec3 glass = (s1 * 0.8 + s2 * 0.45) * (vLit * 1.5 + lum * 0.5 + 0.01) * vGem.y;

  vec3 c = vLit * (facet + ridge) * girdle * 1.12 + vSpec * (0.4 + 0.6 * facet) + glass;
  // Dispersión: el destello apenas se tiñe, como el fuego de un diamante.
  vec3 fire = 1.0 + 0.09 * cos(6.2831 * (vGem.z * 2.0 + vec3(0.0, 0.33, 0.67)));
  c += fire * vGem.x * (0.3 + 0.7 * sstep(1.0, 0.1, sq)) * (vLit * 1.2 + 0.18 * sqrt(lum + 0.01) + 0.02);
  outColor = vec4(min(c, vec3(6.0)), 1.0);
}
