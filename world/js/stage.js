// 整個 App 共用一張畫布。每一頁是一個 view：{scene, camera, resize(w,h), tick(dt)→要不要繼續畫}
import * as T from '../vendor/three.js';
import { Soft } from './soft.js';

export const stage = {
  init(canvas) {
    this.canvas = canvas;
    let gl = false; try { gl = !/[?&]soft\b/.test(location.search) && !!document.createElement('canvas').getContext('webgl2'); } catch { }
    if (gl) try { this.r = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }); } catch (e) { console.warn(e); }
    if (!this.r) { this.r = new Soft(canvas); this.soft = true; } // 電腦沒開 3D 加速：自己算畫面，不用顯示卡
    this.r.setPixelRatio(Math.min(devicePixelRatio || 1, 2.5));
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = T.PCFShadowMap;
    this.clock = performance.now(); this.need = true; this.view = null;
    new ResizeObserver(() => { if (canvas.clientWidth !== this.w || canvas.clientHeight !== this.h) this.resize(); }).observe(canvas);
    const loop = now => {
      requestAnimationFrame(loop); if (this.lazy && now - this.clock < this.lazy) return; // lazy：旁邊開著文章，世界畫慢一點（aside.js 的 leaf）
      const dt = Math.min(this.soft ? .12 : this.lazy ? .1 : .05, (now - this.clock) / 1000); this.clock = now;
      if (!this.view || this.hold || document.hidden) return; // hold：還在備料，地圖先不動
      this.aim?.(dt); const more = [this.view.tick(dt), this.fire?.(dt, this.view)].some(Boolean); /* fire：跨年煙火（fireworks.js） */
      const draw = () => { if (this.view.paint) this.view.paint(this.r); else this.r.render(this.view.scene, this.view.camera); };
      if (this.soft) { if (more || this.need) { this.need = !!more; this.rough = now; this.r.begin(); draw(); this.r.end(); } else if (this.rough && now - this.rough > 160) { this.rough = 0; this.r.begin(this.r.fine()); draw(); this.r.end(false); } return; } // 停下來就重畫一次細的
      if (this.jobs?.length && (this.nj = (this.nj || 0) + 1) % 5 === 0) { this.jobs.shift()(); this.need = true; } // 逛的時候順手備料，隔幾格做一件（warm.js）
      if (more || this.need) { this.need = !!more; draw(); }
    };
    requestAnimationFrame(loop);
  },
  resize() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (!w || !h) return;
    this.w = w; this.h = h; this.r.setSize(w, h, false); this.view?.resize(w, h); this.need = true;
  },
  show(view) { this.view?.leave?.(); this.view = view; this.resize(); view?.enter?.(); this.need = true; this.turn?.(view); }, // turn：換到另一個地方，離開的收起來、進去的備好（warm.js 的 room）
  draw() { this.need = true; },
  // 畫面整個往旁邊挪一點：文章浮出來的時候，點的那樣東西才不會被蓋住（aside.js 的 leaf）。鏡頭每一格擺好以後叫一次；own：這個鏡頭自己不挪畫面
  tilt: { x: 0, y: 0 }, nudge(c, own) { const e = this.eye?.(c), x = this.tilt.x + (e?.x || 0), y = this.tilt.y + (e?.y || 0), v = c.view?.enabled ? c.view : null; /* eye：讀文章的時候靠近那個場景 */ if (!x && !y) { if (own && v) c.clearViewOffset(); return; } c.setViewOffset(this.w, this.h, (own ? 0 : v?.offsetX || 0) + x, (own ? 0 : v?.offsetY || 0) + y, this.w, this.h); },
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
