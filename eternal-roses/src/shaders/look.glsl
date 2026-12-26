// Color y acabado de cada material botánico, a partir de su (u, v).

uniform float uPattern;      // 0 rosa, 1 tulipán
uniform float uMetalMode;    // 1 = escultura metálica
uniform vec3 uMetalColor;
uniform vec4 uCloth;         // rugosidad, terciopelo, metal, fibra
uniform float uWeave;        // textura del papel
uniform vec3 uTrimColor;     // filo del papel
uniform float uTrim;
uniform float uAlpha;

struct Look {
  vec3 albedo;
  float rough;
  float metal;
  float sheen;
  float thin;     // translucidez
  float spec;
  float alpha;
};

vec3 petalRose(float u, float v, float order, float rnd, float edge, vec3 cA, vec3 cB, vec3 cC) {
  float inner = 1.0 - order;
  float depth = sstep(0.95, 0.08, v);
  vec3 c = mix(cA, cB, saturate(depth * 0.85 + inner * 0.28 + (rnd - 0.5) * 0.3));
  // Vetas longitudinales que se abren en abanico hacia el canto.
  float fan = u * (9.0 + 13.0 * v);
  float veins = fbm(vec2(fan + rnd * 40.0, v * 2.6));
  c *= 0.95 + 0.1 * veins;
  // El canto capta la luz: más pálido y algo irregular.
  float rim = edge * edge * (0.55 + 0.45 * vnoise(vec2(u * 6.0 + rnd * 20.0, v * 5.0)));
  c = mix(c, cC, rim * 0.36 + 0.03 * sstep(0.55, 1.0, v));
  c = mix(c, vec3(0.42, 0.44, 0.16) * (0.25 + luma(cA)), sstep(0.13, 0.0, v) * 0.7);
  return c;
}

vec3 petalTulip(float u, float v, float order, float rnd, float edge, vec3 cA, vec3 cB, vec3 cC) {
  float a = abs(u);
  float w = rnd * 40.0;
  // Flama: el rosa sube por el centro y se deshilacha contra el borde pálido.
  float border = 0.74 - 0.3 * sstep(0.5, 1.0, v) + 0.09 * sin(15.0 * v + w) + 0.07 * sin(29.0 * v + w * 1.7);
  float feather = fbm(vec2(u * 15.0 + w, v * 3.2));
  float flame = sstep(border + 0.24, border - 0.22, a + (feather - 0.5) * 0.34);
  vec3 c = mix(cC, cA, flame * (0.62 + 0.38 * sstep(1.0, 0.5, v)));
  float heart = exp(-pow(u / (0.5 - 0.2 * v), 2.0)) * sstep(0.98, 0.3, v);
  c = mix(c, cB, saturate(heart * 0.5) * flame);
  c = mix(c, cC, 0.3 * exp(-pow(u / 0.06, 2.0)) * sstep(0.95, 0.4, v) * sstep(0.05, 0.3, v));
  c *= 0.86 + 0.28 * feather;
  c = mix(c, vec3(0.5, 0.52, 0.22) * (0.35 + luma(cC) * 0.6), sstep(0.17, 0.0, v) * 0.8);
  c = mix(c, c * 0.62, (1.0 - order) * 0.55);
  return c;
}

vec3 leafColor(float u, float v, float rnd, vec3 cA, vec3 cB, out float vein) {
  float a = abs(u);
  float mid = exp(-pow(u / 0.045, 2.0));
  // Nervaduras secundarias en ángulo hacia la punta.
  float s = fract(v * 8.5 - a * 1.25);
  float side = sstep(0.1, 0.0, abs(s - 0.5) * (0.6 + a * 0.5)) * sstep(1.0, 0.25, a);
  float cells = fbm(vec2(u * 16.0, v * 26.0) + rnd * 30.0);
  vein = saturate(mid + side * 0.55);
  vec3 c = mix(cB, cA, 0.45 + 0.55 * cells);
  c = mix(c, cA * 1.75 + vec3(0.02, 0.035, 0.012), vein * 0.5);
  return c * (0.8 + 0.4 * rnd);
}

Look lookOf(float u, float v, float order, float rnd, float edge, float part, vec3 cA, vec3 cB, vec3 cC, float back) {
  Look k;
  k.metal = 0.0; k.sheen = 0.0; k.thin = 0.0; k.spec = 0.04; k.alpha = 1.0;
  k.rough = 0.5;
  k.albedo = cA;

  #if KIND == KIND_FLOWER || KIND == KIND_DRIFT
    if (part > 0.5) {
      float ve;
      k.albedo = leafColor(u, v, rnd, uColorA, uColorB, ve);
      k.rough = 0.55;
      k.thin = 0.25;
    } else {
      k.albedo = uPattern > 0.5
        ? petalTulip(u, v, order, rnd, edge, cA, cB, cC)
        : petalRose(u, v, order, rnd, edge, cA, cB, cC);
      k.albedo = mix(k.albedo, k.albedo * 0.86 + cC * 0.03, back);
      k.rough = uPattern > 0.5 ? 0.42 : 0.6;
      k.sheen = uPattern > 0.5 ? 0.45 : 1.0;
      k.thin = 0.62;
      k.spec = 0.024;
    }
  #elif KIND == KIND_FOLIAGE
    float ve;
    k.albedo = leafColor(u, v, rnd, cA, cB, ve);
    k.rough = 0.42 + 0.15 * ve;
    k.thin = 0.4;
  #elif KIND == KIND_STEM
    k.albedo = mix(uColorB, uColorA, 0.35 + 0.65 * fbm(vec2(u * 5.0, v * 40.0 + rnd * 50.0)));
    k.rough = 0.5;
  #elif KIND == KIND_FILLER
    k.albedo = part > 1.5 ? vec3(0.62, 0.42, 0.09) : mix(cB, cA, 0.35 + 0.65 * v);
    k.rough = 0.6; k.sheen = 0.5; k.thin = 0.6;
  #elif KIND == KIND_WRAPPER
    float fib = vnoise(vec2(u * 260.0, v * 22.0)) - 0.5 + (vnoise(vec2(u * 60.0, v * 190.0)) - 0.5) * 0.8;
    k.albedo = cA * (1.0 + 0.5 * fib * uCloth.w);
    // Las capas interiores son un tono más claras: se separan a la vista.
    k.albedo = mix(k.albedo, k.albedo * 1.3 + 0.003, order * 0.8);
    float pat = 0.0;
    vec2 g = vec2(u * 34.0, v * 13.0);
    if (uWeave > 0.5 && uWeave < 1.5) pat = 0.5 * (sin(u * 520.0) * sin(v * 210.0));                      // lino
    else if (uWeave > 1.5 && uWeave < 2.5) pat = 1.4 * sstep(0.09, 0.03, abs(fract(u * 21.0) - 0.5)); // raya fina
    else if (uWeave > 2.5 && uWeave < 3.5) {                                                              // lunares
      vec2 q = fract(g + vec2(mod(floor(g.y), 2.0) * 0.5, 0.0)) - 0.5;
      pat = 1.6 * sstep(0.17, 0.1, length(q * vec2(1.0, 0.85)));
    } else if (uWeave > 3.5) {                                                                            // damasco
      vec2 q = fract(g * 0.55 + vec2(mod(floor(g.y * 0.55), 2.0) * 0.5, 0.0)) - 0.5;
      float r = length(q); float an = atan(q.y, q.x);
      pat = 1.1 * sstep(0.05, 0.0, abs(r - 0.27 - 0.09 * cos(an * 6.0)) - 0.025);
    }
    vec3 tint = mix(k.albedo * 2.2 + 0.02, uTrimColor, 0.55 * uTrim);
    if (uWeave > 0.5 && uWeave < 1.5) k.albedo *= 1.0 + 0.35 * pat;
    else k.albedo = mix(k.albedo, tint, saturate(pat) * 0.5);
    k.rough = uCloth.x; k.sheen = uCloth.y; k.metal = uCloth.z;
    k.thin = 0.25; k.spec = mix(0.09, 0.035, uCloth.x);
    float trim = sstep(0.62, 0.7, edge) * uTrim;
    k.albedo = mix(k.albedo, uTrimColor, trim);
    k.metal = mix(k.metal, 0.92, trim);
    k.rough = mix(k.rough, 0.3, trim);
    k.alpha = mix(uAlpha, 1.0, trim * 0.85);
  #elif KIND == KIND_RIBBON
    float grain = vnoise(vec2(u * 46.0, v * 900.0)) - 0.5;
    float hem = sstep(0.86, 0.9, abs(u)) * sstep(0.985, 0.94, abs(u));
    k.albedo = cA * (1.0 + 0.16 * grain) * (1.0 - 0.25 * hem);
    k.rough = uCloth.x; k.sheen = uCloth.y; k.metal = uCloth.z;
    k.thin = 0.2; k.spec = 0.06;
  #endif

  if (uMetalMode > 0.5) {
    #if KIND == KIND_FLOWER || KIND == KIND_DRIFT || KIND == KIND_FILLER
      float tone = 0.9 + 0.2 * (rnd - 0.5);
      k.albedo = uMetalColor * tone;
      k.metal = 1.0; k.sheen = 0.0; k.thin = 0.0;
      k.rough = mix(0.3, 0.17, edge);
    #elif KIND == KIND_FOLIAGE || KIND == KIND_STEM
      k.albedo = mix(uMetalColor, uMetalColor * vec3(0.62, 0.7, 0.55), 0.8) * 0.75;
      k.metal = 1.0; k.sheen = 0.0; k.thin = 0.0;
      k.rough = 0.36;
    #endif
  }
  return k;
}
