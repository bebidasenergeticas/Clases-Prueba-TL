in float vClip;
layout(location = 0) out vec4 outColor;
void main() {
  if (vClip > 0.0) discard;
  outColor = vec4(1.0);
}
