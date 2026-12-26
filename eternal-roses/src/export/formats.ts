export const ASPECTS = {
  '9:16': { label: 'Vertical 9:16', hint: 'Historias, Reels, TikTok', w: 9, h: 16 },
  '1:1': { label: 'Cuadrado 1:1', hint: 'Publicaciones', w: 1, h: 1 },
  '16:9': { label: 'Horizontal 16:9', hint: 'Pantallas y YouTube', w: 16, h: 9 },
} as const;
export type Aspect = keyof typeof ASPECTS;

export const RESOLUTIONS = { '720p': 720, '1080p': 1080, '1440p': 1440, '4K': 2160 } as const;
export type Resolution = keyof typeof RESOLUTIONS;

/** Tamaño exacto en píxeles, siempre par (lo exigen los códecs de video). */
export function frameSize(aspect: Aspect, res: Resolution): { width: number; height: number } {
  const { w, h } = ASPECTS[aspect];
  const short = RESOLUTIONS[res];
  const even = (n: number): number => Math.round(n / 2) * 2;
  return w >= h ? { width: even((short * w) / h), height: short } : { width: short, height: even((short * h) / w) };
}

export function fileName(base: string, ext: string): string {
  const slug = base
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
  return `${slug || 'eternal-roses'}.${ext}`;
}

export function download(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
