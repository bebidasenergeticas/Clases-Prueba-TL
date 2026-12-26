// Corazones y constelaciones: figuras de luz detrás y alrededor del ramo.
in vec3 position;
in vec4 aSeed;     // aleatorio, aleatorio, línea (0/1), avance
uniform mat4 modelMatrix;
uniform mat4 viewMatrix;
uniform mat4 projectionMatrix;
uniform float uTime;
uniform float uShow;
uniform float uSize;
uniform float uPixelScale;
uniform float uBeat;
uniform float uPulse;
out float vBright;
out float vStar;
void main() {
  vec3 p = position;
  float appear = sstep(0.0, 0.25, uShow * 1.25 - aSeed.w);
  vec3 h = hash31(float(gl_VertexID) * 1.31 + 5.0);
  p += (h - 0.5) * 0.9 * (1.0 - appear);
  // Latido doble, contenido: el de un corazón en calma.
  float ph = fract(uTime * 0.72);
  float beat = exp(-pow((ph - 0.12) / 0.06, 2.0)) + 0.55 * exp(-pow((ph - 0.36) / 0.07, 2.0));
  p *= 1.0 + uBeat * (0.022 * beat + 0.03 * uPulse);
  p += 0.02 * vec3(sin(uTime * 0.6 + h.x * 20.0), cos(uTime * 0.5 + h.y * 20.0), 0.0) * uBeat;
  vec4 mv = viewMatrix * modelMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float line = aSeed.z;
  float tw = 0.5 + 0.5 * sin(uTime * (0.7 + 2.0 * aSeed.y) + aSeed.x * 60.0);
  vStar = (1.0 - line) * step(0.6, aSeed.y);
  float size = uSize * mix(0.02 + 0.026 * aSeed.x, 0.007, line);
  gl_PointSize = max(1.0, uPixelScale * size * mix(2.2, 5.0, vStar) / max(0.2, -mv.z));
  vBright = appear * mix(0.35 + 0.65 * tw, 0.2, line) * (1.0 + uPulse);
}
