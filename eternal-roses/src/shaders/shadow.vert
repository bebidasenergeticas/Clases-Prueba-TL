out float vClip;
void main() {
  Botanic b = deform();
  vClip = b.clip;
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(b.pos, 1.0);
  if (b.grow <= 0.001) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}
