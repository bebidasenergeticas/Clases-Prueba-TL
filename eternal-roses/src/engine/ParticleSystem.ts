import {
  AddEquation,
  BufferAttribute,
  BufferGeometry,
  Color,
  CustomBlending,
  GLSL3,
  Group,
  Matrix4,
  OneFactor,
  Points,
  RawShaderMaterial,
  Vector4,
  type IUniform,
} from 'three';
import { shaders } from '../shaders';
import { catmullRom, TAU } from '../utils/math';
import { Rng } from '../utils/rng';
import type { BouquetLayout } from './BouquetGenerator';

const MAX_MOTES = 11200;

const additive = (src: { vert: string; frag: string }, uniforms: Record<string, IUniform>): RawShaderMaterial =>
  new RawShaderMaterial({
    glslVersion: GLSL3,
    vertexShader: src.vert,
    fragmentShader: src.frag,
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: CustomBlending,
    blendEquation: AddEquation,
    blendSrc: OneFactor,
    blendDst: OneFactor,
  });

/**
 * Partículas ambientales: polvo de luz (que además construye el ramo durante
 * la intro), corazones, constelaciones y estrellas. Todo el movimiento ocurre
 * en la GPU; aquí sólo se siembran posiciones.
 */
export class ParticleSystem {
  readonly group = new Group();
  readonly motes: RawShaderMaterial;
  readonly hearts: RawShaderMaterial;
  readonly stars: RawShaderMaterial;
  readonly constellations: RawShaderMaterial;
  private readonly dust: Points;
  private readonly figures: Group = new Group();
  private readonly heartPoints: Points;
  private readonly starPoints: Points;
  private readonly constellationPoints: Points;

  constructor(shared: { uTime: IUniform<number>; uPixelScale: IUniform<number>; uPulse: IUniform<number> }, maxPoint: number) {
    this.motes = additive(shaders.particles, {
      ...shared,
      uConverge: { value: 0 },
      uAmount: { value: 2500 },
      uSize: { value: 1 },
      uMaxPoint: { value: Math.min(256, maxPoint) },
      uBox: { value: new Vector4(5, 8, -3, 0.6) },
      uBouquet: { value: new Matrix4() },
      uColor: { value: new Color() },
    });
    const figure = (beat: number): RawShaderMaterial =>
      additive(shaders.figures, {
        ...shared,
        uShow: { value: 0 },
        uSize: { value: 1 },
        uBeat: { value: beat },
        uColor: { value: new Color() },
      });
    this.hearts = figure(1);
    this.stars = figure(0);
    this.constellations = figure(0);

    this.dust = new Points(seedMotes(), this.motes);
    this.heartPoints = new Points(new BufferGeometry(), this.hearts);
    this.starPoints = new Points(seedStars(), this.stars);
    this.constellationPoints = new Points(new BufferGeometry(), this.constellations);
    this.figures.add(this.heartPoints, this.starPoints, this.constellationPoints);
    for (const p of [this.dust, this.heartPoints, this.starPoints, this.constellationPoints]) {
      p.frustumCulled = false;
      p.renderOrder = 10;
    }
    this.group.add(this.dust, this.figures);
  }

  /** Asigna a cada mota un punto del ramo y coloca las figuras a su escala. */
  setLayout(l: BouquetLayout, seed: number): void {
    const rng = new Rng(seed ^ 0x77);
    const target = this.dust.geometry.getAttribute('aTarget') as BufferAttribute;
    for (let i = 0; i < MAX_MOTES; i++) {
      let p: [number, number, number];
      const pick = rng.next();
      if (pick < 0.5 || !l.leaves.length) {
        p = catmullRom(l.stems[rng.int(l.stems.length)]!.points, rng.range(0.15, 1));
      } else if (pick < 0.68) {
        p = l.leaves[rng.int(l.leaves.length)]!.pos;
      } else {
        const f = l.flowers[rng.int(l.flowers.length)]!;
        const a = rng.range(0, TAU);
        const y = rng.range(-1, 1);
        const r = Math.sqrt(1 - y * y) * f.radius * 0.8;
        p = [f.center[0] + Math.cos(a) * r, f.center[1] + y * f.radius * 0.6, f.center[2] + Math.sin(a) * r];
      }
      target.setXYZ(i, p[0], p[1], p[2]);
    }
    target.needsUpdate = true;

    const { top, bottom, radius } = l.bounds;
    const h = top - bottom;
    (this.motes.uniforms.uBox!.value as Vector4).set(radius * 2.6, h * 1.7, bottom - h * 0.35, radius * 0.35);
    this.heartPoints.geometry.dispose();
    this.heartPoints.geometry = buildHearts(seed, top, radius);
    this.constellationPoints.geometry.dispose();
    this.constellationPoints.geometry = buildConstellations(seed, top, bottom, radius);
    this.starPoints.scale.setScalar(Math.max(radius * 2.2, h * 0.9));
    this.starPoints.position.y = (top + bottom) / 2;
  }

  /** Las figuras miran siempre a la cámara, como un telón. */
  face(azimuth: number): void {
    this.figures.rotation.y = azimuth;
  }

  show(s: { motes: boolean; hearts: boolean; stars: boolean; constellations: boolean }): void {
    this.dust.visible = s.motes;
    this.heartPoints.visible = s.hearts;
    this.starPoints.visible = s.stars;
    this.constellationPoints.visible = s.constellations;
  }

  dispose(): void {
    for (const p of [this.dust, this.heartPoints, this.starPoints, this.constellationPoints]) p.geometry.dispose();
    for (const m of [this.motes, this.hearts, this.stars, this.constellations]) m.dispose();
  }
}

function seedMotes(): BufferGeometry {
  const rng = new Rng(91);
  const pos = new Float32Array(MAX_MOTES * 3);
  const seeds = new Float32Array(MAX_MOTES * 4);
  for (let i = 0; i < pos.length; i++) pos[i] = rng.next();
  for (let i = 0; i < seeds.length; i++) seeds[i] = rng.next();
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setAttribute('aSeed', new BufferAttribute(seeds, 4));
  g.setAttribute('aTarget', new BufferAttribute(new Float32Array(MAX_MOTES * 3), 3));
  return g;
}

/** Acumula puntos: xyz + (azar, azar, ¿línea?, turno de aparición). */
class FigureBuilder {
  private pos: number[] = [];
  private seed: number[] = [];
  constructor(private readonly rng: Rng) {}
  add(x: number, y: number, z: number, line: boolean, turn: number): void {
    this.pos.push(x, y, z);
    this.seed.push(this.rng.next(), this.rng.next(), line ? 1 : 0, turn);
  }
  build(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute('aSeed', new BufferAttribute(new Float32Array(this.seed), 4));
    return g;
  }
}

/** Curva clásica del corazón, normalizada a ±1 y centrada. */
function heartCurve(t: number): [number, number] {
  const a = t * TAU;
  const x = 16 * Math.sin(a) ** 3;
  const y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a);
  return [x / 17, (y + 2.5) / 17];
}

function buildHearts(seed: number, top: number, radius: number): BufferGeometry {
  const rng = new Rng(seed ^ 0x1ea7);
  const b = new FigureBuilder(rng);
  const heart = (cx: number, cy: number, cz: number, s: number, n: number, tilt: number, turn: number): void => {
    for (let i = 0; i < n; i++) {
      const t = (i + rng.next()) / n;
      const [hx, hy] = heartCurve(t);
      // Más denso en el contorno, con un halo que se deshace hacia adentro.
      const k = 1 - rng.next() ** 5 * 0.4 + rng.spread(0.018);
      const x = hx * s * k;
      const y = hy * s * k;
      b.add(cx + x * Math.cos(tilt) - y * Math.sin(tilt), cy + x * Math.sin(tilt) + y * Math.cos(tilt), cz + rng.spread(0.05 * s), false, turn + 0.4 * Math.abs(t - 0.5) * 2);
    }
  };
  // Tres corazones protagonistas y un puñado de pequeños alrededor del ramo.
  const lead: [number, number, number][] = [[-0.98, 1.06, 0.4], [1.02, 0.86, 0.33], [-1.08, 0.12, 0.27]];
  lead.forEach(([x, y, s], i) => heart(x * radius, y * top, -0.6, s, 260, (i - 1) * 0.16, 0.05 + i * 0.12));
  for (let i = 0; i < 12; i++) {
    const side = i % 2 ? 1 : -1;
    const x = side * radius * rng.range(0.7, 1.7);
    heart(x, rng.range(-1.1, top * 1.15), rng.range(-1.6, 1.0), rng.range(0.07, 0.17), 80, rng.spread(0.35), 0.35 + rng.next() * 0.4);
  }
  return b.build();
}

function buildConstellations(seed: number, top: number, bottom: number, radius: number): BufferGeometry {
  const rng = new Rng(seed ^ 0xc0de);
  const b = new FigureBuilder(rng);
  const z = -radius * 2.1;
  const line = (p: [number, number], q: [number, number], turn: number): void => {
    const n = Math.max(4, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.035));
    for (let i = 1; i < n; i++) {
      const t = i / n;
      b.add(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, z, true, turn + 0.1);
    }
  };
  const figure = (pts: [number, number][], closed: boolean, turn: number): void => {
    pts.forEach((p, i) => {
      b.add(p[0], p[1], z, false, turn);
      const next = pts[i + 1] ?? (closed ? pts[0] : undefined);
      if (next) line(p, next, turn);
    });
  };
  // Una constelación con forma de corazón, y varias abstractas alrededor.
  const s = radius * 0.62;
  const hx = radius * 1.75;
  const hy = top * 1.02;
  const ring = [0, 0.09, 0.17, 0.3, 0.42, 0.5, 0.58, 0.7, 0.83, 0.91].map((t): [number, number] => {
    const [x, y] = heartCurve(t);
    return [hx + x * s + rng.spread(0.04), hy + y * s + rng.spread(0.04)];
  });
  figure(ring, true, 0.05);
  const centers: [number, number][] = [
    [-radius * 1.85, top * 1.05], [-radius * 2.35, top * 0.2], [radius * 2.3, top * 0.12], [-radius * 0.5, top * 1.5], [radius * 0.95, bottom * 1.1], [-radius * 1.5, bottom * 0.9],
  ];
  centers.forEach(([cx, cy], k) => {
    let a = rng.range(0, TAU);
    let x = cx - 0.5;
    let y = cy;
    const pts: [number, number][] = [];
    const n = 5 + rng.int(3);
    for (let i = 0; i < n; i++) {
      pts.push([x, y]);
      a += rng.spread(1.5);
      const d = rng.range(0.32, 0.72);
      x += Math.cos(a) * d;
      y += Math.sin(a) * d * 0.8;
    }
    figure(pts, false, 0.15 + k * 0.11);
  });
  return b.build();
}

/** Bóveda de estrellas lejanas, en una esfera de radio ~1.6–2.4. */
function seedStars(): BufferGeometry {
  const rng = new Rng(404);
  const b = new FigureBuilder(rng);
  for (let i = 0; i < 900; i++) {
    const x = rng.spread(2.3);
    const y = rng.spread(1.5);
    b.add(x, y, -1.5 - rng.next() * 0.8, rng.next() < 0.72, rng.next() * 0.9);
  }
  return b.build();
}
