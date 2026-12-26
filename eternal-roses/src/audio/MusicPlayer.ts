import { composeMusicBox, MusicTrack } from './MusicTrack';

type Ctx = AudioContext;

/** Reproduce la pista en sincronía con la secuencia. Sólo suena tras un gesto. */
export class MusicPlayer {
  private ctx: Ctx | null = null;
  private gain: GainNode | null = null;
  private node: AudioBufferSourceNode | null = null;
  private startedAt = 0;
  private box: MusicTrack | null = null;
  private own: MusicTrack | null = null;
  /** Archivo elegido por la persona, para incrustarlo en el regalo. */
  file: { name: string; dataUri: string } | null = null;
  private volume = 0.7;
  muted = false;

  static get supported(): boolean {
    return typeof AudioContext !== 'undefined';
  }

  private context(): Ctx {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.gain = this.ctx.createGain();
      this.gain.gain.value = 0;
      this.gain.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  /** Pista activa; si se pidió un archivo y no hay, usa la caja de música. */
  async track(source: string): Promise<MusicTrack> {
    if (source === 'file' && this.own) return this.own;
    this.box ??= new MusicTrack(composeMusicBox((c, l, r) => new AudioBuffer({ numberOfChannels: c, length: l, sampleRate: r })));
    return this.box;
  }

  /** Carga música propia desde un archivo local o un data URI incrustado. */
  async load(name: string, dataUri: string): Promise<void> {
    const comma = dataUri.indexOf(',');
    const bin = atob(dataUri.slice(comma + 1));
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const decoder = new OfflineAudioContext(2, 1, 44100);
    this.own = new MusicTrack(await decoder.decodeAudioData(bytes.buffer));
    this.file = { name, dataUri };
  }

  get playing(): boolean {
    return this.node !== null;
  }

  async play(source: string, volume: number, at = 0): Promise<void> {
    if (!MusicPlayer.supported) return;
    const ctx = this.context();
    const track = await this.track(source);
    await ctx.resume();
    this.halt();
    this.volume = volume;
    const node = ctx.createBufferSource();
    node.buffer = track.buffer;
    node.loop = true;
    node.connect(this.gain!);
    node.start(0, at % track.buffer.duration);
    this.node = node;
    this.current = track;
    this.startedAt = ctx.currentTime - at;
    this.fade(this.muted ? 0 : volume, 1.6);
  }
  private current: MusicTrack | null = null;

  /** Energía de la música en este momento, para que la luz la siga. */
  energy(): number {
    if (!this.node || !this.ctx || !this.current || this.muted) return 0;
    return this.current.energyAt(this.ctx.currentTime - this.startedAt);
  }

  setVolume(v: number): void {
    this.volume = v;
    if (this.node && !this.muted) this.fade(v, 0.2);
  }

  setMuted(m: boolean): void {
    this.muted = m;
    if (this.node) this.fade(m ? 0 : this.volume, 0.4);
  }

  stop(): void {
    if (!this.node) return;
    this.fade(0, 0.5);
    const node = this.node;
    this.node = null;
    setTimeout(() => node.stop(), 600);
  }

  /** Silencia el contexto cuando la pestaña deja de verse. */
  suspend(hidden: boolean): void {
    if (!this.ctx) return;
    void (hidden ? this.ctx.suspend() : this.ctx.resume());
  }

  private halt(): void {
    this.node?.stop();
    this.node = null;
  }

  private fade(to: number, seconds: number): void {
    const g = this.gain!.gain;
    const now = this.ctx!.currentTime;
    g.cancelScheduledValues(now);
    g.setValueAtTime(g.value, now);
    g.linearRampToValueAtTime(to, now + seconds);
  }
}
