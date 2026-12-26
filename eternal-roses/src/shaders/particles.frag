in float vBright;
in float vStar;
in float vSoft;
in float vTone;
uniform vec3 uColor;
layout(location = 0) out vec4 outColor;
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float d = length(q);
  if (d > 1.0) discard;
  float core = exp(-d * d * mix(9.0, 46.0, vStar));
  // Las motas cercanas se desenfocan en un disco, como bokeh.
  float disc = sstep(1.0, 0.82, d) * 0.5;
  float cross_ = (exp(-abs(q.x) * 30.0) * exp(-abs(q.y) * 5.0) + exp(-abs(q.y) * 30.0) * exp(-abs(q.x) * 5.0)) * vStar;
  float a = mix(core + cross_ * 0.8, disc, vSoft) * sstep(1.0, 0.75, d);
  vec3 c = mix(uColor, vec3(luma(uColor)) * 1.15, vTone * 0.3);
  outColor = vec4(c * a * vBright * 1.9, 0.0);
}
