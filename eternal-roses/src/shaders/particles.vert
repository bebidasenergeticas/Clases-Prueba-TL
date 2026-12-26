// Polvo de luz: flota, titila y, durante el nacimiento, converge en el ramo.
in vec3 position;   // aleatorios
in vec4 aSeed;
in vec3 aTarget;    // punto del ramo que esta mota ayuda a formar
uniform mat4 modelMatrix;
uniform mat4 viewMatrix;
uniform mat4 projectionMatrix;
uniform float uTime;
uniform float uConverge;    // 0 → 1: vuela hacia su destino
uniform float uAmount;
uniform float uSize;
uniform float uPixelScale;
uniform float uMaxPoint;
uniform vec4 uBox;          // radio, altura, base, zona despejada
uniform mat4 uBouquet;
uniform float uPulse;
out float vBright;
out float vStar;
out float vSoft;
out float vTone;

void main() {
  vec3 h = position;
  float t = uTime * (0.03 + 0.05 * aSeed.x);
  float a = h.x * TAU + t * (h.y > 0.5 ? 1.0 : 0.6);
  float r = mix(uBox.w, uBox.x, pow(h.y, 0.7));
  float y = uBox.z + fract(h.z + uTime * 0.0045 * (0.4 + aSeed.y)) * uBox.y;
  vec3 p = vec3(cos(a) * r, y, sin(a) * r);
  p += 0.14 * vec3(sin(uTime * 0.31 + aSeed.x * 50.0), sin(uTime * 0.27 + aSeed.y * 50.0), cos(uTime * 0.29 + aSeed.z * 50.0));

  // Una parte de las motas construye el ramo; el resto queda suspendida.
  float worker = step(aSeed.w, 0.72);
  float c = saturate(uConverge * 1.7 - aSeed.z * 0.7) * worker;
  float e = easeInOut(c);
  vec3 target = (uBouquet * vec4(aTarget, 1.0)).xyz;
  vec3 mid = target + vec3(cos(a * 2.0) * 0.8, 0.5, sin(a * 2.0) * 0.8) * (1.0 - e);
  p = mix(p, mid, e);
  float gone = sstep(0.86, 1.0, c);

  vec4 mv = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  // Mientras el ramo se arma, las gemas en vuelo no deben morder los halos:
  // el polvo se compara como si estuviera un poco más cerca.
  float ahead = 1.8 * sstep(0.0, 0.08, uConverge) * (1.0 - sstep(0.8, 1.0, uConverge));
  vec4 shifted = projectionMatrix * vec4(mv.xy, min(mv.z + ahead, -0.3), 1.0);
  gl_Position.z = shifted.z / shifted.w * gl_Position.w;
  float z = max(0.2, -mv.z);
  float near = sstep(3.4, 1.4, z);
  float big = sstep(0.92, 1.0, aSeed.y);
  float size = uSize * mix(0.010, 0.026, aSeed.x * aSeed.x) * (1.0 + big * 1.4) * mix(1.0, 1.5, sstep(0.0, 0.5, c) * (1.0 - gone));
  float px = uPixelScale * size * (1.0 + near * 3.5) / z;
  vStar = big * (1.0 - near);
  gl_PointSize = min(px * mix(3.0, 9.0, vStar), uMaxPoint);

  float tw = 0.5 + 0.5 * sin(uTime * (0.6 + 1.8 * aSeed.z) + aSeed.x * 60.0);
  float fade = sstep(0.0, 0.1, fract(h.z + uTime * 0.0045 * (0.4 + aSeed.y)));
  vBright = (0.25 + 0.75 * tw * tw) * fade * (1.0 - gone) * mix(1.0, 0.16, near) * (1.0 + uPulse * 1.2);
  vBright *= mix(1.0, 1.15, sstep(0.05, 0.6, c));
  vSoft = near;
  vTone = aSeed.z;
  if (aSeed.w > 1.5 || float(gl_VertexID) >= uAmount || vBright < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}
