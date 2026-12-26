// Pétalos sueltos: espiral ascendente durante la intro, caída lenta después.
uniform float uSwirl;    // 1 = torbellino, 0 = caída libre
uniform vec4 uDriftBox;  // radio interior, radio exterior, altura, base

#if KIND == KIND_DRIFT
void driftPetal(inout vec3 p, inout vec3 n, inout Botanic b) {
  vec3 h = iPos.xyz;                       // aleatorios por pétalo
  float speed = 0.55 + 0.9 * h.z;
  float fall = fract(h.y + (-uTime * 0.021) * speed);
  float y = uDriftBox.w + fall * uDriftBox.z;
  float r = mix(uDriftBox.x, uDriftBox.y, sqrt(h.x));
  float a = h.z * TAU * 7.0 + uTime * 0.06 * speed + uSwirl * (2.5 + 3.0 * h.x);
  r *= mix(1.0, 0.55 + 0.25 * h.x, uSwirl);
  y = mix(y, uDriftBox.w + uDriftBox.z * fract(h.y + 0.35 * (1.0 - uSwirl)) * 0.9, uSwirl);
  vec3 c = vec3(cos(a) * r, y, sin(a) * r);
  c.x += 0.22 * sin(uTime * 0.7 * speed + h.x * 40.0);
  c.z += 0.18 * cos(uTime * 0.55 * speed + h.y * 40.0);
  // Volteo: gira sobre dos ejes a ritmos distintos.
  float t1 = uTime * (0.5 + h.x) + h.y * 30.0;
  float t2 = uTime * (0.35 + 0.6 * h.y) + h.z * 30.0;
  mat3 ry = mat3(cos(t1), 0, -sin(t1), 0, 1, 0, sin(t1), 0, cos(t1));
  mat3 rx = mat3(1, 0, 0, 0, cos(t2), sin(t2), 0, -sin(t2), cos(t2));
  float fade = sstep(0.0, 0.1, fall) * sstep(1.0, 0.88, fall);
  float s = iPos.w * mix(fade, 1.0, uSwirl) * uGrow;
  p = ry * (rx * (p * s)) + c;
  n = ry * (rx * n);
  b.aoF = 1.0; b.aoB = 1.0;
}
#endif
