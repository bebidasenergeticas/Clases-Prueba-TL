import common from './common.glsl?raw';
import inputs from './inputs.glsl?raw';
import deform from './deform.glsl?raw';
import drift from './drift.glsl?raw';
import look from './look.glsl?raw';
import lighting from './lighting.glsl?raw';
import surfaceVert from './surface.vert?raw';
import surfaceFrag from './surface.frag?raw';
import gemVert from './gem.vert?raw';
import gemFrag from './gem.frag?raw';
import shadowVert from './shadow.vert?raw';
import shadowFrag from './shadow.frag?raw';
import screenVert from './screen.vert?raw';
import finalFrag from './final.frag?raw';
import mosaicFrag from './mosaic.frag?raw';
import particlesVert from './particles.vert?raw';
import particlesFrag from './particles.frag?raw';
import figuresVert from './figures.vert?raw';
import figuresFrag from './figures.frag?raw';

/** Tipos de pieza que entienden los shaders botánicos. */
export const KIND = {
  FLOWER: 0,
  FOLIAGE: 1,
  STEM: 2,
  WRAPPER: 3,
  RIBBON: 4,
  FILLER: 5,
  DRIFT: 6,
} as const;
export type Kind = (typeof KIND)[keyof typeof KIND];

const PRECISION = 'precision highp float;\nprecision highp int;\nprecision highp sampler2DShadow;\n';
const KINDS = Object.entries(KIND)
  .map(([k, v]) => `#define KIND_${k} ${v}`)
  .join('\n');

const join = (...parts: string[]): string => [PRECISION, KINDS, ...parts].join('\n');

const botanic = [inputs, drift, deform].join('\n');

export const shaders = {
  surface: {
    vert: join(common, botanic, surfaceVert),
    frag: join(common, 'uniform vec3 uColorA;\nuniform vec3 uColorB;', look, lighting, surfaceFrag),
  },
  gem: { vert: join(common, botanic, look, lighting, gemVert), frag: join(common, gemFrag) },
  shadow: { vert: join(common, botanic, shadowVert), frag: join(shadowFrag) },
  final: { vert: join(screenVert), frag: join(common, finalFrag) },
  mosaic: { vert: join(screenVert), frag: join(common, mosaicFrag) },
  particles: { vert: join(common, particlesVert), frag: join(common, particlesFrag) },
  figures: { vert: join(common, figuresVert), frag: join(common, figuresFrag) },
};
