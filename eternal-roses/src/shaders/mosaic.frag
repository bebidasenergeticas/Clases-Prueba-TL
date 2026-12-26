// "Diamond painting": la escena vista como un lienzo de drills cuadrados,
// la lectura literal del video de referencia.
in vec2 vUv;
uniform sampler2D tDiffuse;
uniform sampler2D tDepth;
uniform vec2 uGrid;       // celdas en x, y
uniform vec2 uNearFar;
uniform float uTime;
layout(location = 0) out vec4 outColor;

float viewDepth(vec2 uv) {
  float z = texture(tDepth, uv).x * 2.0 - 1.0;
  return 2.0 * uNearFar.x * uNearFar.y / (uNearFar.y + uNearFar.x - z * (uNearFar.y - uNearFar.x));
}

void main() {
  vec2 g = vUv * uGrid;
  vec2 id = floor(g);
  vec2 f = fract(g) * 2.0 - 1.0;
  vec2 cell = 1.0 / uGrid;
  vec2 c = (id + 0.5) * cell;

  vec4 s = vec4(0.0);
  for (int y = -1; y <= 1; y++)
    for (int x = -1; x <= 1; x++)
      s += texture(tDiffuse, c + vec2(x, y) * cell * 0.3);
  s /= 9.0;

  // Contorno oscuro donde la profundidad salta: separa flor de flor.
  float d0 = viewDepth(c);
  float jump = 0.0;
  jump = max(jump, d0 - viewDepth(c + vec2(cell.x, 0.0)));
  jump = max(jump, d0 - viewDepth(c - vec2(cell.x, 0.0)));
  jump = max(jump, d0 - viewDepth(c + vec2(0.0, cell.y)));
  jump = max(jump, d0 - viewDepth(c - vec2(0.0, cell.y)));
  float ink = d0 < uNearFar.y * 0.9 ? sstep(0.06, 0.2, jump) : 0.0;
  s.rgb *= 1.0 - 0.8 * ink;

  vec2 a = abs(f);
  float sq = max(a.x, a.y);
  float solid = sstep(0.12, 0.5, s.a);
  // Bisel: luz arriba a la izquierda, sombra abajo a la derecha.
  vec2 dir = a.x > a.y ? vec2(sign(f.x), 0.0) : vec2(0.0, sign(f.y));
  float crown = step(0.46, sq);
  float light = 1.0 + crown * (dot(dir, vec2(-0.5, 0.8)) * 0.46 - 0.06) + (1.0 - crown) * 0.1;
  float gap = sstep(1.0, 0.9, sq);
  float h = hash21(id);
  float tw = 0.5 + 0.5 * sin(uTime * (0.8 + h * 2.0) + h * 40.0);
  float glint = sstep(0.93, 1.0, h) * tw * tw * sstep(0.7, 0.0, length(f + vec2(0.3, -0.3)));
  vec3 col = s.rgb * light * mix(0.42, 1.0, gap) * 1.1;
  col += s.rgb * glint * 2.2 + luma(s.rgb) * glint * 1.2;
  outColor = vec4(mix(s.rgb * (1.0 - solid), col, solid), max(s.a, 0.0));
}
