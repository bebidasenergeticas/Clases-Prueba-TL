import type { BouquetConfig } from '../config/bouquetConfig';
import { configKeys, parseValue, schema, type ConfigKey, type Field, type Group } from '../config/schema';
import { h, icon } from './dom';

export interface ControlHost {
  readonly config: BouquetConfig;
  change(patch: Partial<BouquetConfig>): void;
}

interface Control {
  key: ConfigKey;
  el: HTMLElement;
  sync(c: BouquetConfig): void;
}

type Of<K extends Field['kind']> = Extract<Field, { kind: K }>;
let uid = 0;
const nextId = (): string => `c${++uid}`;
const patchOf = (key: ConfigKey, value: unknown): Partial<BouquetConfig> => ({ [key]: value }) as Partial<BouquetConfig>;

/** Actualiza un campo de texto sin robarle el cursor a quien escribe. */
const setIdle = (el: HTMLInputElement | HTMLTextAreaElement, value: string): void => {
  if (document.activeElement !== el && el.value !== value) el.value = value;
};

function numberControl(key: ConfigKey, f: Of<'number'>, host: ControlHost): Control {
  const id = nextId();
  const range = h('input', { type: 'range', id, min: String(f.min), max: String(f.max), step: String(f.step) });
  const box = h('input', { type: 'number', class: 'num', min: String(f.min), max: String(f.max), step: String(f.step), 'aria-label': `${f.label}, valor exacto`, inputMode: 'decimal' });
  const fill = (v: number): void => range.style.setProperty('--p', `${((v - f.min) / (f.max - f.min)) * 100}%`);
  range.addEventListener('input', () => host.change(patchOf(key, Number(range.value))));
  box.addEventListener('change', () => {
    const v = parseValue(key, box.value);
    if (v !== undefined) host.change(patchOf(key, v));
    box.value = String(host.config[key]);
  });
  return {
    key,
    el: h('div', { class: 'field field-number' }, h('label', { htmlFor: id }, f.label), h('span', { class: 'num-wrap' }, box, f.unit && h('span', { class: 'unit' }, f.unit)), range),
    sync(c) {
      const v = c[key] as number;
      range.value = String(v);
      fill(v);
      setIdle(box, String(v));
    },
  };
}

/** Muestra de color + código hexadecimal, reutilizable fuera del esquema. */
export function colorInput(label: string, onInput: (hex: string) => void): { el: HTMLElement; set(hex: string): void } {
  const id = nextId();
  const well = h('input', { type: 'color', id });
  const hex = h('input', { type: 'text', class: 'hex', maxLength: 7, spellcheck: false, 'aria-label': `${label}, código` });
  well.addEventListener('input', () => onInput(well.value.toUpperCase()));
  hex.addEventListener('change', () => {
    const v = parseValue('primaryColor', hex.value.startsWith('#') ? hex.value : `#${hex.value}`);
    if (v) onInput(v as string);
    else hex.value = well.value.toUpperCase();
  });
  return {
    el: h('div', { class: 'field field-color' }, h('label', { htmlFor: id }, label), hex, h('span', { class: 'well' }, well)),
    set(v) {
      well.value = v.toLowerCase();
      well.parentElement!.style.setProperty('--c', v);
      setIdle(hex, v);
    },
  };
}

function colorControl(key: ConfigKey, f: Of<'color'>, host: ControlHost): Control {
  const c = colorInput(f.label, (v) => host.change(patchOf(key, v)));
  return { key, el: c.el, sync: (cfg) => c.set(cfg[key] as string) };
}

/** Grupo de opciones con radios nativos: flechas y lectores funcionan solos. */
export function chips(label: string, options: Record<string, string>, onPick: (id: string) => void, extra = ''): { el: HTMLElement; set(id: string): void; inputs: Record<string, HTMLInputElement> } {
  const name = nextId();
  const inputs: Record<string, HTMLInputElement> = {};
  const row = h('div', { class: 'chips' });
  for (const [id, text] of Object.entries(options)) {
    const input = h('input', { type: 'radio', name, value: id });
    input.addEventListener('change', () => input.checked && onPick(id));
    inputs[id] = input;
    row.append(h('label', { class: 'chip' }, input, h('span', {}, text)));
  }
  return {
    el: h('fieldset', { class: `field field-choice ${extra}` }, h('legend', {}, label), row),
    set(id) { if (inputs[id]) inputs[id].checked = true; },
    inputs,
  };
}

function choiceControl(key: ConfigKey, f: Of<'choice'>, host: ControlHost): Control {
  const c = chips(f.label, f.options, (v) => host.change(patchOf(key, v)));
  return { key, el: c.el, sync: (cfg) => c.set(cfg[key] as string) };
}

export function toggle(label: string, onChange: (on: boolean) => void): { el: HTMLElement; set(on: boolean): void; input: HTMLInputElement } {
  const input = h('input', { type: 'checkbox', role: 'switch' });
  input.addEventListener('change', () => onChange(input.checked));
  return { el: h('label', { class: 'field field-toggle' }, h('span', {}, label), input), set(on) { input.checked = on; }, input };
}

function toggleControl(key: ConfigKey, f: Of<'toggle'>, host: ControlHost): Control {
  const t = toggle(f.label, (v) => host.change(patchOf(key, v)));
  return { key, el: t.el, sync: (c) => t.set(c[key] as boolean) };
}

function textControl(key: ConfigKey, f: Of<'text'>, host: ControlHost): Control {
  const id = nextId();
  const input = f.multiline
    ? h('textarea', { id, maxLength: f.max, rows: 5, placeholder: f.placeholder ?? '' })
    : h('input', { id, type: 'text', maxLength: f.max, placeholder: f.placeholder ?? '', autocomplete: 'off' });
  const left = h('span', { class: 'left' });
  input.addEventListener('input', () => host.change(patchOf(key, input.value)));
  return {
    key,
    el: h('div', { class: 'field field-text' }, h('label', { htmlFor: id }, f.label), left, input),
    sync(c) {
      const v = c[key] as string;
      setIdle(input, v);
      const room = f.max - [...v].length;
      left.textContent = room <= Math.max(10, f.max * 0.15) ? `Quedan ${room}` : '';
    },
  };
}

function dateControl(key: ConfigKey, f: Of<'date'>, host: ControlHost): Control {
  const id = nextId();
  const input = h('input', { id, type: 'date', max: '9999-12-31' });
  input.addEventListener('change', () => host.change(patchOf(key, input.value)));
  return { key, el: h('div', { class: 'field field-date' }, h('label', { htmlFor: id }, f.label), input), sync: (c) => setIdle(input, c[key] as string) };
}

const BUILD: { [K in Field['kind']]?: (key: ConfigKey, f: never, host: ControlHost) => Control } = {
  number: numberControl,
  color: colorControl,
  choice: choiceControl,
  toggle: toggleControl,
  text: textControl,
  date: dateControl,
};

/** Bloques propios que se agregan al final de una sección del esquema. */
export type Extras = Partial<Record<string, { el: HTMLElement; sync?: (c: BouquetConfig) => void }[]>>;

/** Panel de una pestaña, generado a partir del esquema de configuración. */
export function buildGroup(group: Group, host: ControlHost, extras: Extras): { el: HTMLElement; sync(): void } {
  const sections = new Map<string, HTMLElement>();
  const controls: Control[] = [];
  const el = h('div', { class: 'group' });
  for (const key of configKeys) {
    const f = schema[key];
    if (f.group !== group) continue;
    let box = sections.get(f.section);
    if (!box) {
      box = h('section', { class: 'section' }, h('h2', {}, f.section));
      sections.set(f.section, box);
      el.append(box);
    }
    const make = BUILD[f.kind];
    if (!make) continue;
    const c = make(key, f as never, host);
    if (f.hint) c.el.append(h('p', { class: 'hint' }, f.hint));
    controls.push(c);
    box.append(c.el);
  }
  const added = [...sections].flatMap(([name, box]) => {
    const list = extras[name] ?? [];
    list.forEach((x) => box.append(x.el));
    return list;
  });
  return {
    el,
    sync() {
      const c = host.config;
      for (const ctl of controls) {
        const when = schema[ctl.key].when;
        ctl.el.hidden = !!when && !when(c);
        if (!ctl.el.hidden) ctl.sync(c);
      }
      added.forEach((x) => x.sync?.(c));
    },
  };
}

export const textButton = (label: string, onClick: () => void, ic?: string): HTMLButtonElement =>
  h('button', { type: 'button', class: 'btn', onclick: onClick }, ic && icon(ic), h('span', {}, label));
