// Entradas de un vértice botánico. Superficies, gemas y sombras comparten este
// código, así que siempre coinciden.

in vec4 position;
in vec4 p1;
in vec4 p2;
in vec4 n0;
in vec4 n1;
in vec4 n2;
in vec4 data;
#ifdef INSTANCED
in vec4 iPos;     // xyz + escala
in vec4 iQuat;
in vec4 iColorA;  // color principal + fase
in vec4 iColorB;  // color profundo + variación de apertura
in vec4 iColorC;  // color de canto + orden de aparición
#endif

uniform mat4 modelMatrix;
uniform mat4 viewMatrix;
uniform mat4 projectionMatrix;
uniform vec3 cameraPosition;

uniform float uTime;
uniform float uQuant;
uniform float uGrow;    // 0..1: la pieza aparece
uniform float uOpen;    // 0..1: apertura (flor, papel)
uniform float uBloom;   // 0..1: avance del florecimiento
uniform float uSway;
uniform vec4 uDome;     // centro de la cúpula + radio
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform vec3 uColorC;

struct Botanic {
  vec3 pos;      // espacio del ramo
  vec3 nor;
  float u, v, order, rnd, edge, part;
  float aoF, aoB;
  float grow;    // progreso local 0..1
  float clip;    // > 0: todavía no existe
  float canopy;  // luz que deja pasar el resto del ramo
  vec3 cA, cB, cC;
};
