out vec3 vWorld;
out vec3 vNor;
out vec4 vUV;    // u, v, orden, aleatorio
out vec4 vMix;   // canto, parte, ao anverso, ao reverso
out vec3 vCA;
out vec3 vCB;
out vec3 vCC;
out float vClip;

void main() {
  Botanic b = deform();
  vec4 w = modelMatrix * vec4(b.pos, 1.0);
  vWorld = w.xyz;
  vNor = mat3(modelMatrix) * b.nor;
  vUV = vec4(b.u, b.v, b.order, b.rnd);
  vMix = vec4(b.edge, b.part, b.aoF * b.canopy, b.aoB * b.canopy);
  vCA = b.cA; vCB = b.cB; vCC = b.cC;
  vClip = b.clip;
  gl_Position = projectionMatrix * viewMatrix * w;
  if (b.grow <= 0.001) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}
