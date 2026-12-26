in float vBright;
in float vStar;
uniform vec3 uColor;
layout(location = 0) out vec4 outColor;
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float d = length(q);
  if (d > 1.0) discard;
  float core = exp(-d * d * mix(5.0, 30.0, vStar));
  float ray = (exp(-abs(q.x) * 26.0) * exp(-abs(q.y) * 4.5) + exp(-abs(q.y) * 26.0) * exp(-abs(q.x) * 4.5)) * vStar;
  outColor = vec4(uColor * (core + ray * 0.7) * sstep(1.0, 0.7, d) * vBright, 0.0);
}
