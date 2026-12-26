import { describe, expect, it, vi } from 'vitest';
import { validateConfig } from '../../src/config/schema';
import { ASPECTS, fileName, frameSize, RESOLUTIONS, type Aspect, type Resolution } from '../../src/export/formats';
import { buildGiftHtml, GIFT_SLOT, TITLE_SLOT } from '../../src/export/GiftExporter';

vi.stubGlobal('__GIFT_PAGE__', false);

describe('tamaños', () => {
  it('son exactos y pares en todos los formatos', () => {
    expect(frameSize('9:16', '1080p')).toEqual({ width: 1080, height: 1920 });
    expect(frameSize('16:9', '4K')).toEqual({ width: 3840, height: 2160 });
    expect(frameSize('1:1', '1440p')).toEqual({ width: 1440, height: 1440 });
    for (const a of Object.keys(ASPECTS) as Aspect[]) for (const r of Object.keys(RESOLUTIONS) as Resolution[]) {
      const s = frameSize(a, r);
      expect(s.width % 2 + s.height % 2).toBe(0);
    }
  });
  it('los nombres de archivo quedan limpios', () => {
    expect(fileName('Para Íñigo & José/../x', 'png')).toBe('para-inigo-jose-x.png');
    expect(fileName('🌹', 'png')).toBe('eternal-roses.png');
  });
});

describe('regalo HTML', () => {
  const page = `<html><head>${TITLE_SLOT}</head><body>${GIFT_SLOT}</body></html>`;
  const nasty = '</script><script>alert(1)</script><!-- $& $1 \u2028';
  const c = validateConfig({ recipient: '<img src=x onerror=alert(1)>', dedication: nasty, showMusic: true, musicSource: 'file' }).config;

  it('incrusta cualquier texto sin que pueda ejecutarse', () => {
    const html = buildGiftHtml(page, c);
    expect(html.match(/<script/g)).toHaveLength(1);
    expect(html).not.toContain('<img');
    const json = html.match(/type="application\/json">([\s\S]*?)<\/script>/)![1]!;
    expect(JSON.parse(json).config.dedication).toBe(c.dedication);
  });

  it('lleva la música propia sólo si se eligió', () => {
    const music = { name: 'x.mp3', dataUri: 'data:audio/mpeg;base64,AAAA' };
    expect(buildGiftHtml(page, c, music)).toContain('data:audio/mpeg');
    expect(buildGiftHtml(page, { ...c, musicSource: 'musicbox' }, music)).not.toContain('data:audio/mpeg');
  });

  it('avisa si la plantilla no sirve', () => expect(() => buildGiftHtml('<html></html>', c)).toThrow());
});

describe('enlaces para compartir', () => {
  it('arma WhatsApp y correo con el enlace intacto', async () => {
    const { whatsappUrl, emailUrl, shareUrl, PRIVACY_NOTE } = await import('../../src/export/share');
    const link = shareUrl(c(), 'https://ejemplo.com/ramo/gift.html?x=1');
    expect(link.startsWith('https://ejemplo.com/ramo/gift.html?x=1#g=1.')).toBe(true);
    expect(new URL(whatsappUrl(c(), link)).searchParams.get('text')).toContain(link);
    expect(decodeURIComponent(emailUrl(c(), link))).toContain(link);
    expect(PRIVACY_NOTE).toMatch(/podrá leer la dedicatoria/);
  });
  const c = () => validateConfig({ recipient: 'Ana & Leo', dedication: '¿Sí?' }).config;
});
