// 只給 letter-test.html 用：代替 app.js 的 openSheet，上線前刪
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const track = () => { };
export function openSheet(html) { const b = document.querySelector('#sheet .body'); b.innerHTML = html; return b; }
