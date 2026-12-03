export class CameraController {
 limit;
 target;
 zoom;

  constructor() {
    this.reset(9, 32);
  }

  reset(zoom, mapSize) {
    this.limit = Math.max(30, mapSize);
    this.target = Math.max(5, Math.min(this.limit, Number.isFinite(zoom) ? zoom : 9));
    this.zoom = this.target;
  }

  wheel(deltaPixels) {
    const factor = Math.exp(Math.max(-1, Math.min(1, deltaPixels / 800)));
    this.target = Math.max(5, Math.min(this.limit, this.target * factor));
  }

  update(seconds) {
    this.zoom += (this.target - this.zoom) * -Math.expm1(-10 * seconds);
    return this.zoom;
  }
}
