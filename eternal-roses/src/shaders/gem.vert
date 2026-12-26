// Una gema = un vértice. Se orienta con la superficie que la sostiene.
uniform float uGemSize;       // lado de la gema en unidades del mundo
uniform float uPixelScale;    // píxeles por unidad a distancia 1
uniform float uAssemble;      // dispersión inicial de las gemas
uniform float uSparkle;
uniform float uPulse;
uniform float uStardust;

out vec3 vLit;
out vec3 vSpec;
out vec3 vN;     // espacio de vista
out vec3 vT;
out vec3 vB;
out vec4 vGem;   // destello, nitidez de facetas, giro, opacidad

void main() {
  Botanic b = deform();
  float id = float(gl_VertexID);
  #ifdef INSTANCED
  id += float(gl_InstanceID) * 917.0;
  #endif
  vec3 h = hash31(id * 0.7131 + 3.7);

  vec4 w = modelMatrix * vec4(b.pos, 1.0);
  vec3 N = normalize(mat3(modelMatrix) * b.nor);
  vec3 V = normalize(cameraPosition - w.xyz);
  float front = dot(N, V) >= 0.0 ? 1.0 : 0.0;
  N = front > 0.5 ? N : -N;
  float ao = pow(saturate(mix(b.aoB, b.aoF, front) * b.canopy), 1.25);

  // Tangente estable: sigue las hileras horizontales de la superficie.
  vec3 T = cross(vec3(0.0, 1.0, 0.0), N);
  T = length(T) < 0.08 ? vec3(1.0, 0.0, 0.0) : normalize(T);
  vec3 B = cross(N, T);

  float sh = shadowAt(w.xyz, N, h.x);
  Look k = lookOf(b.u, b.v, b.order, b.rnd, b.edge, b.part, b.cA, b.cB, b.cC, 1.0 - front);

  // Las gemas llegan volando en espiral y se engastan una por una.
  float a = 1.0;
  if (uAssemble > 0.0) {
    float t = saturate((b.grow * 1.35 - h.y * 0.35));
    a = easeOut(t);
    vec3 dir = normalize(h - 0.5 + vec3(0.0, 0.35, 0.0));
    float ang = (1.0 - a) * 2.2;
    vec3 off = dir * (1.0 - a) * (0.5 + h.z * 1.3) * uAssemble;
    off.xz = mat2(cos(ang), sin(ang), -sin(ang), cos(ang)) * off.xz;
    w.xyz += off;
  }

  float size = uGemSize * mix(0.92, 1.16, h.y * h.y);
  float tw = sin(uTime * (0.8 + h.z * 2.4) + h.x * TAU);
  vec3 col = shadeDiffuse(k, N, V, ao, sh);
  vec3 spec = shadeSpecular(k, N, V, ao, sh);

  // Destello: cada gema está inclinada un poco distinto y sólo algunas
  // devuelven la luz a la cámara en cada instante.
  vec3 tilt = normalize(N + (h - 0.5) * 0.85);
  float g1 = pow(saturate(dot(tilt, normalize(uKeyDir + V))), 260.0);
  float g2 = pow(saturate(dot(tilt, normalize(uRimDirA + V))), 220.0);
  float glint = (g1 * 1.3 * mix(0.35, 1.0, sh) + g2) * (0.55 + 0.45 * tw) * uSparkle * (0.3 + 0.7 * ao);
  float rare = smoothstep(0.985, 1.0, h.x) * smoothstep(0.86, 1.0, tw) * uSparkle * ao;

  if (uStardust > 0.5) {
    // Polvo de estrellas: el canto brilla, el cuerpo se intuye.
    float fres = pow(1.0 - saturate(dot(N, V)), 2.0);
    float shape = 0.16 + 1.05 * b.edge * b.edge + 0.6 * fres;
    vec3 star = mix(k.albedo * 1.5 + 0.02, uRimColor * 0.9, step(0.88, h.x) * 0.75 + 0.1);
    col = star * shape * (0.4 + 0.85 * ao) * (0.6 + 0.4 * tw) * (0.7 + 0.6 * luma(col + spec) * 3.0);
    col += uRimColor * rare * 3.0;
    spec = vec3(0.0);
    float loose = h.y * h.y * h.y;
    vec3 q = b.pos * 2.4 + uTime * 0.08;
    w.xyz += N * loose * 0.11 + 0.055 * loose * vec3(sin(q.y * 2.1 + h.x * 9.0), sin(q.z * 1.9 + uTime * 0.4 + h.z * 9.0), sin(q.x * 2.3 + h.y * 9.0));
    size *= 0.5 + 1.0 * h.z * h.z + rare * 2.2 + b.edge * 0.25;
  } else {
    w.xyz += N * uGemSize * 0.22;
    size *= 1.0 + rare * 0.35;
  }

  vLit = col;
  vSpec = spec;
  mat3 toView = mat3(viewMatrix);
  vN = toView * N;
  vT = toView * T;
  vB = toView * B;

  vec4 mv = viewMatrix * w;
  gl_Position = projectionMatrix * mv;
  float px = uPixelScale * size * a / max(0.05, -mv.z);
  // 1.5 deja sitio a la diagonal de la gema girada dentro del sprite.
  gl_PointSize = uStardust > 0.5 ? max(px * 1.7, 1.0) : max(px * 1.5, 1.0);
  float tiny = saturate(px / 1.1);
  vGem = vec4((glint * 2.6 + rare * 3.2) * (1.0 + uPulse), smoothstep(2.2, 5.5, px), h.z, k.alpha * tiny);

  bool hide = abs(dot(N, V)) < 0.09 || b.clip > 0.0 || b.grow <= 0.001 || a <= 0.01;
  // El papel translúcido pierde gemas en vez de mezclarse: conserva el orden de profundidad.
  hide = hide || (k.alpha < 0.995 && h.x > k.alpha * k.alpha + 0.06);
  if (hide) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; }
}
