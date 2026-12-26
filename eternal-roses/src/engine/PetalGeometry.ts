import { clamp, lerp, smoothstep } from '../utils/math';
import { fbm1 } from '../utils/noise';
import type { PatchPart, SurfacePatch } from './SurfacePatch';

/**
 * Forma de un pétalo en un estado de apertura concreto.
 *
 * El pétalo se construye integrando su línea media: ψ(v) es el ángulo de la
 * tangente respecto al eje de la flor (0 = vertical, 90° = horizontal,
 * >90° = enrollado hacia abajo). Integrar la tangente, en vez de deformar un
 * plano, mantiene constante la longitud del pétalo mientras se abre: por eso
 * se despliega como tejido vivo y no se estira.
 */
export interface PetalShape {
  length: number;
  halfWidth: number;
  /** Punto de inserción en el receptáculo. */
  baseRadius: number;
  baseHeight: number;
  /** ψ en la uña del pétalo, en el cuerpo y en la punta (radianes). */
  baseAngle: number;
  midAngle: number;
  tipAngle: number;
  /** v donde termina la uña y donde empieza el rizo de la punta. */
  baseEnd: number;
  curlStart: number;
  curlPower: number;
  /** Apertura extra de los costados: enrolla los cantos hacia atrás. */
  sideCurl: number;
  /** 0 = sección circular alrededor del eje, 1 = sección plana. */
  flatness: number;
  /** Cuánto se enrolla el costado que queda debajo del pétalo vecino (0..1). */
  tuck: number;
  /** Un costado entra y el otro sale: el solape en espiral. */
  spiral: number;
  twist: number;
  /** Ondulación del borde. */
  waveAmp: number;
  waveFreq: number;
  maxWrap: number;
}

/** Contorno independiente de la apertura. */
export interface PetalOutline {
  /** Ancho relativo a lo largo del pétalo. */
  width: (v: number) => number;
  /** Longitud relativa de cada meridiano: dibuja el borde superior. */
  length: (u: number) => number;
}

export interface PetalOptions {
  azimuth: number;
  shapes: [PetalShape, PetalShape, PetalShape];
  outline: PetalOutline;
  nu: number;
  nv: number;
  seed: number;
  part: PatchPart;
  order: number;
  rand: number;
}

const SUBSTEPS = 2;

export function buildPetal(o: PetalOptions): SurfacePatch {
  const keys = o.shapes.map((s) => integratePetal(s, o)) as SurfacePatch['keys'];
  return {
    nu: o.nu,
    nv: o.nv,
    keys,
    part: o.part,
    order: o.order,
    rand: o.rand,
    edges: { u: true, v1: true },
  };
}

function integratePetal(s: PetalShape, o: PetalOptions): Float32Array {
  const { nu, nv, outline, seed } = o;
  const steps = (nv - 1) * SUBSTEPS;
  const out = new Float32Array(nu * nv * 3);

  const psi = (u: number, v: number): number => {
    const a = Math.abs(u);
    const toBody = smoothstep(0, s.baseEnd, v);
    const body = lerp(s.baseAngle, s.midAngle, toBody);
    const c = clamp((v - s.curlStart * (1 - 0.18 * a * a)) / (1 - s.curlStart), 0, 1.3) ** s.curlPower;
    const side = s.sideCurl * (u < 0 ? s.tuck : 1) * a * a * smoothstep(0.35, 1, v);
    const wave =
      s.waveAmp *
      smoothstep(0.45, 1, Math.max(v, a * 0.9)) *
      fbm1(u * s.waveFreq + 11.3, seed, 2) *
      2;
    return body + (s.tipAngle - s.midAngle) * c + side + wave;
  };

  // La línea media fija el radio con el que el ancho se convierte en ángulo.
  const mid = new Float32Array(nv);
  {
    let r = s.baseRadius;
    const ds = s.length / steps;
    for (let k = 0; k <= steps; k++) {
      if (k % SUBSTEPS === 0) mid[k / SUBSTEPS] = r;
      r += Math.sin(psi(0, (k + 0.5) / steps)) * ds;
    }
  }

  for (let i = 0; i < nu; i++) {
    const u = (i / (nu - 1)) * 2 - 1;
    const ds = (s.length * outline.length(u)) / steps;
    let r = s.baseRadius;
    let y = s.baseHeight;
    for (let k = 0; k <= steps; k++) {
      if (k % SUBSTEPS === 0) {
        const j = k / SUBSTEPS;
        const v = j / (nv - 1);
        const w = s.halfWidth * outline.width(v);
        const ref = Math.max(mid[j]!, 0.02);
        const half = Math.min(w / ref, s.maxWrap);
        const local = u * half;
        const rr = Math.max(0.004, r + s.spiral * u * smoothstep(0.02, 0.35, v));
        const az = o.azimuth + s.twist * v;
        // Sección circular y sección plana, mezcladas según la apertura.
        const ax = Math.sin(local) * rr;
        const az0 = Math.cos(local) * rr;
        const fx = local * ref;
        const x = lerp(ax, fx, s.flatness);
        const z = lerp(az0, rr, s.flatness);
        const ca = Math.cos(az);
        const sa = Math.sin(az);
        const q = (j * nu + i) * 3;
        out[q] = z * ca - x * sa;
        out[q + 1] = y;
        out[q + 2] = z * sa + x * ca;
      }
      const p = psi(u, (k + 0.5) / steps);
      r += Math.sin(p) * ds;
      y += Math.cos(p) * ds;
    }
  }
  return out;
}
