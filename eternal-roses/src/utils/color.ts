export type RGB = [number, number, number];

/** "#RRGGBB" (sRGB) a RGB lineal, el espacio en el que se ilumina. */
export function hexToLinear(hex: string): RGB {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number): number => {
    const x = c / 255;
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  };
  return [f((n >> 16) & 255), f((n >> 8) & 255), f(n & 255)];
}

export function hexToRgb(hex: string): RGB {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex([r, g, b]: RGB): string {
  const h = (x: number): string => Math.round(Math.min(255, Math.max(0, x))).toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`;
}

/** Mezcla en sRGB, para la interfaz y las derivaciones de color. */
export function mixHex(a: string, b: string, t: number): string {
  const x = hexToRgb(a);
  const y = hexToRgb(b);
  return rgbToHex([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]);
}

export function rgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** Gira el matiz y varía la luz: variación cromática natural entre flores. */
export function jitterLinear(c: RGB, hue: number, light: number): RGB {
  const cos = Math.cos(hue);
  const sin = Math.sin(hue);
  const k = (1 - cos) / 3;
  const s = sin / Math.sqrt(3);
  const m0 = cos + k;
  const [r, g, b] = c;
  const mul = 1 + light;
  return [
    Math.max(0, (r * m0 + g * (k - s) + b * (k + s)) * mul),
    Math.max(0, (r * (k + s) + g * m0 + b * (k - s)) * mul),
    Math.max(0, (r * (k - s) + g * (k + s) + b * m0) * mul),
  ];
}
