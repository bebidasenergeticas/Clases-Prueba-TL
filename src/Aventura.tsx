import React from 'react';
import {AbsoluteFill, Audio, Easing, Img, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';

/*
 * "Una pequeña gran aventura": animación 2.5D sobre la ilustración original.
 * Todo el trabajo de personajes se hace con PÍXELES ORIGINALES: cada parte del
 * cuerpo es una copia de la imagen con una máscara elíptica difuminada, que se
 * rota o escala alrededor de un pivote anatómico (cuello, hombro, base de la
 * cola, pies...). Así la identidad visual no se altera.
 * Las coordenadas están en píxeles de la imagen fuente (1600 × 960).
 */

const W = 1600;
const H = 960;
const SRC = staticFile('referencia_4k.jpg');
const FPS = 30;

// ---------- utilidades de animación ----------
const ease = Easing.bezier(0.45, 0, 0.55, 1);
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
/** Envolvente suave: 0 fuera de [a,d], 1 dentro de [b,c] (segundos). */
const env = (t: number, a: number, b: number, c: number, d: number) =>
  interpolate(t, [a, b, c, d], [0, 1, 1, 0], {...clamp, easing: ease});
/** Ruido orgánico barato: suma de senos con fase propia. */
const wob = (t: number, seed: number, speed = 1) =>
  Math.sin(t * speed * 1.3 + seed) * 0.6 + Math.sin(t * speed * 2.17 + seed * 3.1) * 0.3 + Math.sin(t * speed * 3.71 + seed * 7.7) * 0.1;
/** Viento: ráfagas lentas + temblor. */
const wind = (t: number, seed: number) =>
  (0.6 + 0.4 * Math.sin(t * 0.7 + 1)) * (Math.sin(t * 1.6 + seed) * 0.7 + Math.sin(t * 3.3 + seed * 2) * 0.3);

/** Cierre del párpado (0 abierto, 1 cerrado) para una lista de instantes de parpadeo. */
const blink = (frame: number, starts: number[]) => {
  let v = 0;
  for (const s of starts) {
    const f = frame - s;
    if (f >= 0 && f < 7) v = Math.max(v, interpolate(f, [0, 2, 3, 7], [0, 1, 1, 0], {...clamp, easing: Easing.inOut(Easing.quad)}));
  }
  return v;
};

// ---------- piezas de imagen ----------
type PartProps = {
  m: [number, number, number, number]; // máscara: cx, cy, rx, ry
  p: [number, number]; // pivote
  rot?: number;
  sx?: number;
  sy?: number;
  tx?: number;
  ty?: number;
  feather?: number; // 0..1 parte sólida de la máscara
  children?: React.ReactNode;
};

const Part: React.FC<PartProps> = ({m, p, rot = 0, sx = 1, sy = 1, tx = 0, ty = 0, feather = 0.62, children}) => {
  const [cx, cy, rx, ry] = m;
  const mask = `radial-gradient(${rx}px ${ry}px at ${cx}px ${cy}px, #000 ${feather * 100}%, transparent 100%)`;
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: W,
        height: H,
        transformOrigin: `${p[0]}px ${p[1]}px`,
        transform: `translate(${tx}px, ${ty}px) rotate(${rot}deg) scale(${sx}, ${sy})`,
      }}
    >
      <div style={{position: 'absolute', inset: 0, WebkitMaskImage: mask, maskImage: mask}}>
        <Img src={SRC} style={{width: W, height: H, display: 'block'}} />
      </div>
      {children}
    </div>
  );
};

/** Párpado dibujado dentro del contorno del ojo, del color del pelaje. */
const Lid: React.FC<{e: [number, number, number, number]; c: number; color: string; line?: string}> = ({e, c, color, line = '#2a1a16'}) => {
  if (c <= 0.01) return null;
  const [cx, cy, rx, ry] = e;
  return (
    <div style={{position: 'absolute', left: cx - rx, top: cy - ry, width: rx * 2, height: ry * 2, borderRadius: '50%', overflow: 'hidden'}}>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: '100%',
          height: `${c * 104}%`,
          background: `linear-gradient(180deg, ${color} 0%, ${color} 70%, color-mix(in srgb, ${color} 75%, #000) 100%)`,
          borderBottom: `${Math.max(1.5, ry * 0.09)}px solid ${line}`,
          borderRadius: '0 0 45% 45% / 0 0 30% 30%',
        }}
      />
    </div>
  );
};

// ---------- cámara ----------
type Key = [number, number, number, number]; // segundo, cx, cy, zoom
const CAM: Key[] = [
  [0, 800, 470, 1.12],
  [4, 790, 440, 1.42],
  [7.6, 905, 420, 1.62],
  [8.6, 740, 385, 1.4],
  [11.6, 690, 390, 1.42],
  [12.8, 820, 450, 1.3],
  [15.8, 840, 455, 1.36],
  [19.6, 800, 480, 1.0],
  [20, 800, 480, 1.0],
];
const camAt = (t: number) => {
  const ts = CAM.map((k) => k[0]);
  const f = (i: number) => interpolate(t, ts, CAM.map((k) => k[i]), {...clamp, easing: ease});
  let cx = f(1);
  let cy = f(2);
  const z = f(3);
  // respiración de cámara (operador en mano muy sutil)
  cx += wob(t, 11, 0.45) * 2.2;
  cy += wob(t, 23, 0.4) * 1.6;
  const hw = W / z / 2;
  const hh = 900 / z / 2;
  cx = Math.min(W - hw, Math.max(hw, cx));
  cy = Math.min(H - hh, Math.max(hh, cy));
  return {cx, cy, z};
};

// ---------- efectos ambientales ----------
const Pollen: React.FC<{t: number}> = ({t}) => {
  const items = new Array(70).fill(0).map((_, i) => {
    const x0 = random(`px${i}`) * W;
    const y0 = random(`py${i}`) * H * 0.95;
    const sp = 6 + random(`ps${i}`) * 14;
    const x = (x0 + t * sp + wob(t, i, 0.6) * 18) % (W + 40) - 20;
    const y = y0 + wob(t, i * 2.3, 0.5) * 14 - t * 2;
    const r = 1 + random(`pr${i}`) * 2.2;
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(t * (1 + random(`pt${i}`) * 2) + i));
    return <div key={i} style={{position: 'absolute', left: x, top: y, width: r * 2, height: r * 2, borderRadius: '50%', background: 'rgba(255,248,210,0.95)', boxShadow: `0 0 ${r * 4}px ${r}px rgba(255,236,170,0.55)`, opacity: tw * 0.75}} />;
  });
  return <>{items}</>;
};

const Leaf: React.FC<{color: string}> = ({color}) => (
  <svg viewBox="0 0 40 24" width="100%" height="100%">
    <path d="M2 12 C 10 0, 30 0, 38 12 C 30 24, 10 24, 2 12 Z" fill={color} />
    <path d="M2 12 L 38 12" stroke="rgba(0,0,0,0.25)" strokeWidth="1.2" />
  </svg>
);

const FallingLeaves: React.FC<{t: number}> = ({t}) => {
  const colors = ['#e8b23a', '#7fb43a', '#d9772b', '#9ccc4a', '#f0c54a', '#5e9a30'];
  return (
    <>
      {colors.map((c, i) => {
        const start = i * 3.1 + random(`ls${i}`) * 1.5;
        const life = 7;
        const u = (t - start) / life;
        if (u < 0 || u > 1) return null;
        const big = i % 2 === 0;
        const size = big ? 120 : 60;
        const x = interpolate(u, [0, 1], [-200 + random(`lx${i}`) * 1600, 1400 + random(`lx2${i}`) * 2600]);
        const y = interpolate(u, [0, 1], [-150, 2300]) + Math.sin(u * 9 + i) * 90;
        const r = u * 720 * (i % 2 ? 1 : -1) + Math.sin(u * 12) * 40;
        return (
          <div key={i} style={{position: 'absolute', left: x, top: y, width: size, height: size * 0.6, transform: `rotate(${r}deg) rotateX(${Math.sin(u * 14) * 60}deg)`, filter: `blur(${big ? 7 : 2}px)`, opacity: 0.9}}>
            <Leaf color={c} />
          </div>
        );
      })}
    </>
  );
};

const Birds: React.FC<{t: number}> = ({t}) => {
  const k = interpolate(t, [8.4, 12.6], [0, 1], clamp);
  if (k <= 0 || k >= 1) return null;
  const birds = [0, 1, 2, 3, 4];
  return (
    <>
      {birds.map((b) => {
        const off = [0, -1, 1, -2, 2][b];
        const x = interpolate(k, [0, 1], [1330, 990]) + Math.abs(off) * 28 + wob(t, b, 1.2) * 3;
        const y = interpolate(k, [0, 1], [125, 85]) + off * 14 + Math.abs(off) * 6 + wob(t, b * 2, 1.4) * 3;
        const flap = Math.sin(t * 15 + b * 1.7);
        const s = 1 - Math.abs(off) * 0.08;
        return (
          <svg key={b} viewBox="-20 -10 40 20" style={{position: 'absolute', left: x - 12 * s, top: y - 6 * s, width: 24 * s, height: 12 * s, opacity: env(k, 0, 0.08, 0.9, 1)}}>
            <path d={`M-18 ${-flap * 7} Q -8 ${-flap * 3 - 2} 0 2 Q 8 ${-flap * 3 - 2} 18 ${-flap * 7}`} stroke="#2d3550" strokeWidth="3.2" fill="none" strokeLinecap="round" />
          </svg>
        );
      })}
    </>
  );
};

const Sparkles: React.FC<{t: number; x: number; y: number; at: number}> = ({t, x, y, at}) => {
  const k = (t - at) / 1.1;
  if (k < 0 || k > 1) return null;
  return (
    <>
      {new Array(9).fill(0).map((_, i) => {
        const a = (i / 9) * Math.PI * 2 + random(`sa${at}${i}`);
        const d = 20 + k * (40 + random(`sd${at}${i}`) * 30);
        const s = 4 + random(`ss${at}${i}`) * 6;
        return (
          <svg key={i} viewBox="-10 -10 20 20" style={{position: 'absolute', left: x + Math.cos(a) * d - s, top: y + Math.sin(a) * d - s - k * 15, width: s * 2, height: s * 2, opacity: (1 - k) * 0.95, transform: `rotate(${k * 90}deg)`}}>
            <path d="M0 -10 L2.5 -2.5 L10 0 L2.5 2.5 L0 10 L-2.5 2.5 L-10 0 L-2.5 -2.5 Z" fill="#fff6c8" />
          </svg>
        );
      })}
    </>
  );
};

// ---------- composición principal ----------
export const Aventura: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const {cx, cy, z} = camAt(t);
  const S = (3840 / W) * z;
  const tx = 1920 - cx * S;
  const ty = 1080 - cy * S;

  // Respiración (anclada a los pies: el crecimiento cubre siempre al original)
  const breath = (seed: number, rate: number) => 1 + 0.006 * (0.5 + 0.5 * Math.sin(t * rate + seed));

  // --- Zorro explorador ---
  const hopE = env(t, 9.0, 9.4, 11.6, 12.2);
  const hop = Math.max(0, Math.sin((t - 9.2) * Math.PI * 2 * 1.6)) * hopE; // saltitos de emoción
  const joy = env(t, 12, 12.6, 15.6, 16.4);
  const ready = env(t, 16, 17, 20, 21);
  const foxS = breath(0, 2.6) + hop * 0.03 + joy * 0.008 * Math.max(0, Math.sin(t * 5));
  const foxHead = wob(t, 1, 0.8) * 1.4 + hopE * Math.sin(t * 9) * 2.4 - joy * 2;
  const foxTail = wind(t, 2) * 2 + hopE * Math.sin(t * 11) * 6 + joy * Math.sin(t * 6) * 4;

  // --- Gato gris ---
  const lift = spring({frame: frame - 8.2 * FPS, fps, config: {damping: 16, mass: 0.9}}) - spring({frame: frame - 12.2 * FPS, fps, config: {damping: 18}});
  const catHead = wob(t, 3, 0.7) * 1.1 - lift * 3.2 + joy * Math.sin(t * 3) * 1.2;
  const catTail = wind(t, 5) * 2.5 + Math.sin(t * 2.2) * 2.2;

  // --- Zorrita amarilla ---
  const wave = env(t, 4.1, 4.6, 7.4, 8.0);
  const handRot = wave * (Math.sin((t - 4.1) * Math.PI * 2 * 1.35) * 9 - 3);
  const fenHead = wob(t, 7, 0.8) * 1.2 + wave * Math.sin(t * 2.7) * 2.2 + joy * 1.8;
  const fenEarL = wind(t, 8) * 1.8 + Math.sin(t * 2.4) * 1.2 + wave * Math.sin(t * 6) * 1.5;
  const fenEarR = wind(t, 9) * 2.0 - Math.sin(t * 2.2 + 1) * 1.2 - wave * Math.sin(t * 6 + 1) * 1.5;
  const smileF = 1 + 0.07 * Math.max(wave, joy);

  // --- Nutria de gorro morado ---
  const hands = env(t, 12.2, 12.8, 15.8, 16.4);
  const ottHead = wob(t, 13, 0.75) * 1.3 + hands * Math.sin(t * 4) * 1.8;

  // Parpadeos (en frames), desfasados para que nunca parezcan sincronizados
  const bFox = blink(frame, [52, 170, 300, 395, 520]);
  const bCat = blink(frame, [80, 205, 375, 470, 570]);
  const bFen = blink(frame, [35, 150, 196, 330, 445, 548]);
  const bOtt = blink(frame, [95, 240, 352, 420, 505]);

  // Brotes y plantas al viento
  const sprouts: [number, number, number, number, number, number][] = [
    [478, 705, 48, 70, 470, 790],
    [798, 692, 34, 80, 792, 812],
    [602, 812, 40, 44, 600, 860],
    [270, 815, 30, 45, 268, 862],
    [42, 800, 42, 34, 40, 836],
    [1050, 830, 34, 24, 1045, 850],
    [372, 820, 28, 40, 370, 860],
  ];

  // Parallax del primer plano (más cercano = se desplaza más)
  const fgx = -(cx - 800) * 0.07;
  const fgy = -(cy - 470) * 0.07;

  const shadow = (x: number, y: number, w: number, k = 1) => (
    <div style={{position: 'absolute', left: x - (w * k) / 2, top: y - 9, width: w * k, height: 18, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(30,25,10,0.32), transparent)', mixBlendMode: 'multiply'}} />
  );

  return (
    <AbsoluteFill style={{background: '#000', overflow: 'hidden'}}>
      <div style={{position: 'absolute', left: 0, top: 0, width: W, height: H, transformOrigin: '0 0', transform: `translate(${tx}px, ${ty}px) scale(${S})`}}>
        {/* Plano base */}
        <Img src={SRC} style={{position: 'absolute', width: W, height: H}} />

        {/* Nubes de fondo que derivan (sombra/luz ambiental) */}
        <div style={{position: 'absolute', left: 1000 + t * 6, top: 20, width: 260, height: 70, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(255,255,255,0.55), transparent)', filter: 'blur(6px)', mixBlendMode: 'screen'}} />

        {/* Árboles al viento */}
        <Part m={[60, 260, 130, 330]} p={[60, 720]} rot={wind(t, 0.3) * 0.5} />
        <Part m={[440, 320, 175, 330]} p={[440, 820]} rot={wind(t, 0.9) * 0.38} feather={0.55} />

        {/* Pájaros a lo lejos (lo que observa el gato) */}
        <Birds t={t} />

        {/* Sombras de contacto dinámicas */}
        {shadow(255, 858, 170, 1 - hop * 0.15)}
        {shadow(630, 852, 200)}
        {shadow(915, 868, 190)}
        {shadow(1400, 858, 150)}

        {/* ===== ZORRO EXPLORADOR ===== */}
        <Part m={[185, 600, 205, 300]} p={[250, 860]} sx={1 + (foxS - 1) * 0.5} sy={foxS}>
          <Part m={[75, 722, 92, 72]} p={[165, 705]} rot={foxTail} />
          <Part m={[205, 450, 155, 150]} p={[235, 575]} rot={foxHead}>
            <Part m={[95, 380, 62, 90]} p={[140, 440]} rot={wind(t, 4) * 2 + hopE * Math.sin(t * 10) * 4} />
            <Part m={[258, 360, 42, 70]} p={[255, 412]} rot={-wind(t, 4.5) * 1.6 - hopE * Math.sin(t * 10 + 0.6) * 3.5} />
            <Lid e={[207, 491, 31, 31]} c={bFox} color="#ef8f7d" />
            <Lid e={[308, 469, 24, 30]} c={bFox} color="#ef8f7d" />
          </Part>
        </Part>

        {/* ===== GATO GRIS ===== */}
        <Part m={[650, 560, 185, 330]} p={[645, 850]} sx={1 + (breath(1.3, 2.3) - 1) * 0.5} sy={breath(1.3, 2.3)}>
          <Part m={[528, 612, 62, 72]} p={[592, 600]} rot={catTail} />
          <Part m={[645, 215, 170, 155]} p={[650, 345]} rot={catHead} ty={-lift * 3}>
            <Part m={[530, 150, 48, 55]} p={[556, 180]} rot={wind(t, 6) * 2.4} />
            <Part m={[730, 118, 36, 52]} p={[722, 152]} rot={-wind(t, 6.5) * 2.2} />
            <Lid e={[625, 246, 41, 35]} c={bCat * (1 - lift * 0.3)} color="#bcb8c4" />
            <Lid e={[731, 228, 27, 39]} c={bCat * (1 - lift * 0.3)} color="#bcb8c4" />
          </Part>
          {/* Binoculares + manos: se elevan creciendo hacia la cámara */}
          <Part m={[742, 572, 82, 74]} p={[742, 622]} rot={-lift * 1.2} sx={1 + lift * 0.07} sy={1 + lift * 0.1} feather={0.72} />
        </Part>

        {/* ===== ZORRITA AMARILLA ===== */}
        <Part m={[960, 620, 160, 270]} p={[935, 865]} sx={1 + (breath(2.1, 2.5) - 1) * 0.5} sy={breath(2.1, 2.5) + joy * 0.006 * Math.max(0, Math.sin(t * 4))}>
          <Part m={[1035, 705, 42, 48]} p={[1012, 668]} rot={wind(t, 7) * 3 + Math.sin(t * 2.6) * 3 + joy * Math.sin(t * 7) * 4} />
          <Part m={[870, 458, 50, 48]} p={[898, 502]} rot={handRot} />
          <Part m={[1005, 345, 200, 155]} p={[985, 480]} rot={fenHead}>
            <Part m={[928, 225, 82, 122]} p={[962, 310]} rot={fenEarL * 0.3} sx={1 + Math.abs(fenEarL) * 0.006} sy={1.004 + Math.abs(fenEarL) * 0.01} />
            <Part m={[1140, 250, 92, 132]} p={[1090, 330]} rot={fenEarR * 0.3} sx={1 + Math.abs(fenEarR) * 0.006} sy={1.004 + Math.abs(fenEarR) * 0.01} />
            <Part m={[950, 437, 30, 17]} p={[950, 437]} sx={smileF} sy={1 + (smileF - 1) * 0.6} feather={0.4} />
            <Lid e={[912, 352, 34, 35]} c={bFen} color="#f8c63c" />
            <Lid e={[1030, 383, 50, 33]} c={bFen} color="#f8c63c" />
          </Part>
        </Part>

        {/* ===== NUTRIA (gorro morado) ===== */}
        <Part m={[1385, 620, 135, 275]} p={[1395, 860]} sx={1 + (breath(3.7, 2.4) - 1) * 0.5} sy={breath(3.7, 2.4)}>
          <Part m={[1362, 660, 58, 38]} p={[1362, 680]} rot={hands * Math.sin(t * 5.5) * 4} tx={hands * Math.sin(t * 5.5 + 1) * 2.5} sx={1 + hands * 0.03} sy={1 + hands * 0.03} />
          <Part m={[1420, 395, 125, 118]} p={[1400, 505]} rot={ottHead} sx={1 + hands * 0.01} sy={1 + hands * 0.01}>
            <Lid e={[1370, 410, 19, 26]} c={bOtt} color="#b97c6f" />
            <Lid e={[1437, 425, 23, 23]} c={bOtt} color="#b97c6f" />
          </Part>
        </Part>

        {/* Brotes del huerto */}
        {sprouts.map(([mx, my, rx, ry, px, py], i) => (
          <Part key={i} m={[mx, my, rx, ry]} p={[px, py]} rot={wind(t, i * 1.7) * 3.2} />
        ))}

        {/* Primer plano: banda de césped con parallax */}
        <div style={{position: 'absolute', inset: 0, transform: `translate(${fgx}px, ${fgy}px)`}}>
          <Part m={[800, 985, 900, 90]} p={[800, 960]} feather={0.5} sx={1.02} sy={1.02} />
        </div>

        {/* Polen flotando (capa media) */}
        <div style={{position: 'absolute', inset: 0, transform: `translate(${fgx * 0.5}px, ${fgy * 0.5}px)`}}>
          <Pollen t={t} />
        </div>

        <Sparkles t={t} x={250} y={360} at={9.4} />
        <Sparkles t={t} x={1000} y={240} at={12.3} />
        <Sparkles t={t} x={1420} y={300} at={12.8} />

        {/* Luz de sol que barre la escena + sombra de nube */}
        <div style={{position: 'absolute', inset: 0, background: `radial-gradient(700px 500px at ${1350 + Math.sin(t * 0.3) * 60}px -60px, rgba(255,236,180,0.32), transparent 70%)`, mixBlendMode: 'screen'}} />
        <div style={{position: 'absolute', inset: 0, background: `radial-gradient(520px 340px at ${-300 + t * 70}px 520px, rgba(20,30,70,0.16), transparent 75%)`, mixBlendMode: 'multiply'}} />
      </div>

      {/* Rayos de luz (espacio de pantalla) */}
      <AbsoluteFill style={{background: `repeating-linear-gradient(${118 + Math.sin(t * 0.4) * 2}deg, rgba(255,240,200,0) 0px, rgba(255,240,200,0.07) 90px, rgba(255,240,200,0) 220px, rgba(255,240,200,0) 420px)`, mixBlendMode: 'screen', WebkitMaskImage: 'linear-gradient(200deg, #000 0%, transparent 65%)', opacity: 0.8 + Math.sin(t * 0.9) * 0.2}} />

      {/* Follaje desenfocado en primer plano (profundidad de campo + parallax fuerte) */}
      <AbsoluteFill style={{transform: `translate(${-(cx - 800) * S * 0.25}px, ${-(cy - 470) * S * 0.25}px) scale(${1 + (z - 1) * 0.3})`}}>
        <div style={{position: 'absolute', left: -380, bottom: -420, width: 1100, height: 900, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(34,82,24,0.95), rgba(34,82,24,0))', filter: 'blur(40px)', transform: `rotate(${wind(t, 1) * 2}deg)`}} />
        <div style={{position: 'absolute', right: -420, bottom: -460, width: 1200, height: 900, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(28,70,22,0.9), rgba(28,70,22,0))', filter: 'blur(45px)', transform: `rotate(${wind(t, 2) * -2}deg)`}} />
        <div style={{position: 'absolute', left: -300, top: -340, width: 900, height: 700, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(24,60,26,0.75), rgba(24,60,26,0))', filter: 'blur(50px)', transform: `translateX(${wind(t, 3) * 20}px)`}} />
      </AbsoluteFill>
      <FallingLeaves t={t} />

      {/* Gradación de color y viñeta cinematográfica */}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, transparent 55%, rgba(10,8,30,0.42) 100%)'}} />
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(255,200,140,0.05), rgba(60,20,90,0.06))', mixBlendMode: 'soft-light'}} />

      {/* Título final */}
      <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 150, opacity: env(t, 16.8, 17.8, 21, 22), background: `linear-gradient(0deg, rgba(20,10,30,${0.45 * env(t, 16.8, 17.8, 21, 22)}) 0%, transparent 32%)`}}>
        <div style={{fontFamily: '"Baloo 2", "Trebuchet MS", "DejaVu Sans", sans-serif', fontWeight: 800, fontSize: 168, color: '#ffe9a8', letterSpacing: 2, textShadow: '0 8px 0 rgba(120,60,20,0.55), 0 0 60px rgba(255,210,120,0.6)', transform: `translateY(${interpolate(t, [16.8, 18.2], [40, 0], {...clamp, easing: Easing.out(Easing.cubic)})}px)`}}>
          Una pequeña gran aventura
        </div>
      </AbsoluteFill>

      {/* Fundidos de entrada y salida */}
      <AbsoluteFill style={{background: '#000', opacity: interpolate(t, [0, 0.8, 19.55, 20], [1, 0, 0, 1], clamp), pointerEvents: 'none'}} />

      <Audio src={staticFile('audio.wav')} />
    </AbsoluteFill>
  );
};
