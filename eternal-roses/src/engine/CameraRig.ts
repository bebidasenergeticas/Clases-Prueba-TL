import { PerspectiveCamera } from 'three';
import { cameraMove, type CinematicState } from '../animation/Timeline';
import { clamp, DEG, lerp } from '../utils/math';

export interface FrameRegion {
  /** Zona libre para el ramo, en fracción de pantalla (0..1, y hacia arriba). */
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

/**
 * Cámara de lente largo (como fotografía de producto). Calcula la distancia
 * para que el ramo llene la zona libre y desplaza el punto de fuga cuando la
 * dedicatoria ocupa parte de la pantalla.
 */
export class CameraRig {
  readonly camera = new PerspectiveCamera(24, 1, 0.5, 60);
  bounds = { top: 3, bottom: -1.3, radius: 2 };
  region: FrameRegion = { x0: 0, x1: 1, y0: 0, y1: 1 };
  /** Ajustes de la persona que mira: arrastre y zoom. */
  private userAz = 0;
  private userEl = 0;
  private userZoom = 1;
  private velAz = 0;
  private velEl = 0;
  dragging = false;
  azimuth = 0;
  /** Posición del ramo en pantalla (0..1), para centrar el resplandor. */
  focus = { x: 0.5, y: 0.5 };

  drag(dx: number, dy: number): void {
    this.velAz = -dx;
    this.velEl = dy;
    this.userAz += this.velAz;
    this.userEl = clamp(this.userEl + this.velEl, -1.2, 1.2);
  }

  zoomBy(f: number): void {
    this.userZoom = clamp(this.userZoom * f, 0.6, 3.2);
  }

  /** true mientras hay arrastre o inercia. */
  get moving(): boolean {
    return this.dragging || Math.abs(this.velAz) + Math.abs(this.velEl) > 1e-4;
  }

  /** Vista elegida a mano, en las unidades de la configuración. */
  get userView(): { angle: number; elevation: number; zoom: number } {
    return { angle: this.userAz / DEG, elevation: this.userEl / DEG, zoom: this.userZoom };
  }

  resetUser(): void {
    this.userAz = this.userEl = this.velAz = this.velEl = 0;
    this.userZoom = 1;
  }

  update(dt: number, time: number, aspect: number, s: CinematicState, view: { angle: number; elevation: number; zoom: number }): void {
    if (!this.dragging && dt > 0) {
      // Inercia al soltar.
      const k = Math.exp(-dt * 3.2);
      this.userAz += this.velAz * k * Math.min(1, dt * 60);
      this.userEl = clamp(this.userEl + this.velEl * k * Math.min(1, dt * 60), -1.2, 1.2);
      this.velAz *= k;
      this.velEl *= k;
    }
    const move = cameraMove(s);
    // Respiración: un operador de cámara nunca está perfectamente quieto.
    const breath = s.dolly;
    const az = view.angle * DEG + this.userAz + move.azimuth + breath * 0.035 * Math.sin(time * 0.21);
    const el = clamp(view.elevation * DEG + this.userEl + move.elevation + breath * 0.02 * Math.sin(time * 0.17 + 1.3), -0.45, 1.35);
    this.azimuth = az;

    const r = this.region;
    const w = lerp(1, r.x1 - r.x0, s.compose);
    const h = lerp(1, r.y1 - r.y0, s.compose);
    const cx = lerp(0.5, (r.x0 + r.x1) / 2, s.compose);
    const cy = lerp(0.5, (r.y0 + r.y1) / 2, s.compose);
    this.focus.x = cx;
    this.focus.y = cy;

    const { top, bottom, radius } = this.bounds;
    const mid = (top + bottom) / 2;
    const half = ((top - bottom) / 2) * Math.cos(el) + radius * 0.42 * Math.abs(Math.sin(el));
    const tan = Math.tan((this.camera.fov * DEG) / 2);
    const fit = Math.max((half * 1.09) / (tan * h), (radius * 1.31) / (tan * aspect * w));
    const dist = ((fit + radius * 0.55) * move.distance * (1 + breath * 0.012 * Math.sin(time * 0.13))) / (view.zoom * this.userZoom);
    const y = mid + move.lift * (top - bottom) * 0.5;

    const cam = this.camera;
    cam.position.set(Math.sin(az) * Math.cos(el) * dist, y + Math.sin(el) * dist, Math.cos(az) * Math.cos(el) * dist);
    cam.lookAt(0, y, 0);
    cam.aspect = aspect;
    cam.near = Math.max(0.1, dist - radius * 4);
    cam.far = dist + 30;
    cam.updateProjectionMatrix();
    // Desplaza el encuadre sin girar la cámara (como un objetivo descentrable).
    cam.projectionMatrix.elements[8]! -= cx * 2 - 1;
    cam.projectionMatrix.elements[9]! -= cy * 2 - 1;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    cam.updateMatrixWorld();
  }

  /** Píxeles por unidad de mundo a distancia 1. */
  pixelScale(height: number): number {
    return height / (2 * Math.tan((this.camera.fov * DEG) / 2));
  }
}
