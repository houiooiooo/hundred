// 整個 App 共用一張畫布。每一頁是一個 view：{scene, camera, resize(w,h), tick(dt)→要不要繼續畫}
import * as T from '../vendor/three.js';

export const stage = {
  init(canvas) {
    this.canvas = canvas;
    this.r = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    this.r.setPixelRatio(Math.min(devicePixelRatio || 1, 2.5));
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = T.PCFShadowMap;
    this.clock = performance.now(); this.need = true; this.view = null;
    new ResizeObserver(() => this.resize()).observe(canvas);
    const loop = now => {
      requestAnimationFrame(loop);
      const dt = Math.min(.05, (now - this.clock) / 1000); this.clock = now;
      if (!this.view || document.hidden) return;
      const more = this.view.tick(dt);
      if (more || this.need) { this.need = !!more; if (this.view.paint) this.view.paint(this.r); else this.r.render(this.view.scene, this.view.camera); }
    };
    requestAnimationFrame(loop);
  },
  resize() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (!w || !h) return;
    this.w = w; this.h = h; this.r.setSize(w, h, false); this.view?.resize(w, h); this.need = true;
  },
  show(view) { this.view?.leave?.(); this.view = view; this.resize(); view?.enter?.(); this.need = true; },
  draw() { this.need = true; },
  // 給匯出用：用同一個畫布畫一張指定大小的圖
  snap(scene, camera, w, h) {
    const rt = new T.WebGLRenderTarget(w, h, { samples: 4, colorSpace: T.SRGBColorSpace });
    this.r.setRenderTarget(rt); this.r.render(scene, camera);
    const buf = new Uint8Array(w * h * 4); this.r.readRenderTargetPixels(rt, 0, 0, w, h, buf); this.r.setRenderTarget(null); rt.dispose();
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), im = x.createImageData(w, h);
    for (let y = 0; y < h; y++) im.data.set(buf.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
    x.putImageData(im, 0, 0); this.need = true; return c;
  },
};
export const ease = t => 1 - (1 - t) ** 3;
export const back = t => { const c = 1.9; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
