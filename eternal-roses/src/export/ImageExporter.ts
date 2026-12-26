import type { FlowerEngine } from '../engine/FlowerEngine';
import { layoutWords, loadFonts, paintWords } from '../ui/Dedication';

export interface ImageOptions {
  width: number;
  height: number;
  transparent?: boolean;
  words?: boolean;
  type?: 'image/png' | 'image/jpeg';
}

/**
 * Fotografía el instante actual a un tamaño exacto, recomponiendo el encuadre
 * y la dedicatoria para ese formato (no es un recorte de la pantalla).
 */
export async function renderImage(engine: FlowerEngine, o: ImageOptions): Promise<Blob> {
  await loadFonts();
  const canvas = document.createElement('canvas');
  canvas.width = o.width;
  canvas.height = o.height;
  const ctx = canvas.getContext('2d')!;
  const layout = layoutWords(engine.config, o.width, o.height);
  const before = engine.time;
  // Una foto siempre muestra el ramo terminado.
  if (before < engine.duration) engine.seek(engine.duration + 6);
  try {
    await engine.capture(
      { width: o.width, height: o.height, transparent: o.transparent, region: o.words ? layout.region : { x0: 0, x1: 1, y0: 0, y1: 1 } },
      (gl) => {
        ctx.drawImage(gl, 0, 0);
        if (o.words) paintWords(ctx, engine.config, layout, { time: Infinity, bare: o.transparent });
      },
    );
  } finally {
    if (before < engine.duration) engine.seek(before);
  }
  const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, o.type ?? 'image/png', 0.94));
  canvas.width = canvas.height = 0;
  if (!blob) throw new Error('El equipo no tuvo memoria para una imagen de ese tamaño. Prueba una resolución menor.');
  return blob;
}
