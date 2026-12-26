// Vértice botánico: abre, hace crecer y balancea cualquier pieza.
vec3 swayOf(float phase) {
  float a = phase * TAU;
  return uSway * vec3(
    sin(uTime * 0.83 + a) * 0.6 + sin(uTime * 1.71 + a * 2.3) * 0.22,
    0.0,
    sin(uTime * 0.67 + a * 1.7) * 0.6);
}

// Cuánta luz llega bajo la copa: el interior del ramo queda en penumbra.
float canopyLight(vec3 p) {
  float below = uDome.w - length(p - uDome.xyz);
  float inner = 1.0 - saturate(length(p.xz) / max(0.25, uDome.w));
  float deep = sstep(uDome.w * 0.02, uDome.w * 0.6, below) * sstep(0.0, 0.5, inner);
  return mix(1.0, 0.22, max(deep, 0.75 * sstep(0.0, uDome.w * 0.8, uDome.y - p.y) * sstep(0.0, 0.7, inner)));
}

Botanic deform() {
  Botanic b;
  b.u = position.w;
  b.v = p1.w;
  b.order = p2.w;
  b.rnd = data.x;
  b.edge = data.y;
  b.part = data.z * 4.0;
  b.clip = -1.0;
  b.cA = uColorA; b.cB = uColorB; b.cC = uColorC;

  float o = uOpen;
  float seq = 0.0;
  #ifdef INSTANCED
  seq = iColorC.w;
  b.cA = iColorA.rgb; b.cB = iColorB.rgb; b.cC = iColorC.rgb;
  #endif

  #if KIND == KIND_FLOWER
    // Las flores del centro brotan antes; en cada una abren primero los pétalos exteriores.
    float g = saturate(uGrow * 1.9 - seq * 0.9);
    float bl = saturate(uBloom * 1.75 - seq * 0.45 - (1.0 - b.order) * 0.3);
    o = saturate(uOpen + iColorB.w) * easeInOut(bl);
    o = saturate(o + 0.012 * sin(uTime * 0.6 + iColorA.w * TAU));
    b.grow = g;
  #elif KIND == KIND_WRAPPER
    float g = saturate(uGrow * 1.5 - b.order * 0.3);
    o = uOpen * easeInOut(saturate(uBloom * 1.35 - b.order * 0.2));
    b.grow = g;
    b.clip = b.v - g * 1.02;
  #elif KIND == KIND_DRIFT
    float g = 1.0;
    o = 0.8;
    b.grow = 1.0;
  #else
    float g = saturate(uGrow * 1.6 - (seq + b.order) * 0.6);
    b.grow = g;
  #endif

  vec3 w = vec3(2.0 * (o - 0.5) * (o - 1.0), -4.0 * o * (o - 1.0), 2.0 * o * (o - 0.5));
  vec3 p = (position.xyz * w.x + p1.xyz * w.y + p2.xyz * w.z) * uQuant;
  vec3 n = normalize(n0.xyz * w.x + n1.xyz * w.y + n2.xyz * w.z + vec3(1e-5));
  b.aoF = mix(n2.w, n0.w, sstep(0.0, 0.55, o));
  b.aoB = mix(n2.w, n1.w, sstep(0.0, 0.55, o));

  #if KIND == KIND_FLOWER || KIND == KIND_FOLIAGE || KIND == KIND_FILLER
    // Aparece con un leve exceso elástico, como un brote que se acomoda.
    float e = easeOut(g);
    float s = e * (1.0 + 0.07 * sin(e * PI) * (1.0 - e));
    p = qrot(iQuat, p * iPos.w * s) + iPos.xyz;
    n = qrot(iQuat, n);
    #if KIND == KIND_FOLIAGE
      p += swayOf(iColorA.w) * 0.7;
      p.y += uSway * 0.35 * b.v * sin(uTime * 1.1 + iColorA.w * TAU);
    #else
      p += swayOf(iColorA.w);
    #endif
  #elif KIND == KIND_STEM
    b.clip = b.v - g * 1.15;
    p -= n * uColorC.r * sstep(-0.12, 0.0, b.clip);
    p += swayOf(data.w) * b.v * b.v;
  #elif KIND == KIND_RIBBON
    b.clip = b.v - g * 1.03;
    float tail = step(0.5, b.part) * step(b.part, 1.5);
    float loose = tail * b.v * b.v;
    p += uSway * loose * vec3(
      sin(uTime * 0.9 + b.order * 9.0) * 1.7, 0.0, sin(uTime * 0.71 + b.order * 5.0 + b.v * 2.0) * 1.5 + 0.4);
    p += n * uSway * 0.22 * sin(b.v * 9.0 - uTime * 1.3 + b.order * 6.0) * (0.3 + tail * b.v);
  #elif KIND == KIND_WRAPPER
    p += n * uSway * 0.16 * b.v * b.v * sin(uTime * 0.7 + b.u * 7.0 + b.order * 3.0);
    if (p.y > 0.0) {
      // El fondo del cono queda en sombra: sólo se ilumina cerca del borde.
      float well = mix(0.16, 1.0, sstep(0.5, 0.98, b.v));
      if (dot(n.xz, p.xz) > 0.0) b.aoB *= well; else b.aoF *= well;
    }
  #elif KIND == KIND_DRIFT
    driftPetal(p, n, b);
  #endif

  b.pos = p;
  b.nor = n;
  #if KIND == KIND_FLOWER || KIND == KIND_FOLIAGE || KIND == KIND_STEM || KIND == KIND_FILLER
    b.canopy = canopyLight(p);
  #else
    b.canopy = 1.0;
  #endif
  return b;
}
