// 相機旁邊那顆圓圈，跟百千報一樣：空心是亮、實心是暗。平常跟著手機的深色模式；按一下換成另一種，等手機自己換了亮暗，就回去跟手機。
// 放在 <head> 先跑，打開才不會閃一下。只記在這支手機的 localStorage，跟寫的內容無關。
{
  const Q = matchMedia('(prefers-color-scheme:dark)'), K = 'note.mode', H = document.documentElement, get = () => { try { return JSON.parse(localStorage.getItem(K)); } catch { return null; } }, put = v => { try { v ? localStorage.setItem(K, JSON.stringify(v)) : localStorage.removeItem(K); } catch { } };
  let o = get(); const isDark = () => o ? o.dark : Q.matches;
  const apply = () => {
    if (o && o.phone !== Q.matches) put(o = null); const d = isDark(), b = document.querySelector('#w-mode'); if (o) H.dataset.theme = d ? 'dark' : 'light'; else delete H.dataset.theme;
    for (const m of document.querySelectorAll('meta[name=theme-color]')) m.content = (o ? d : m.media.includes('dark')) ? '#141210' : '#f5f2ed'; if (b) { b.classList.toggle('dark', d); b.setAttribute('aria-label', d ? '換成亮的' : '換成暗的'); }
  };
  apply(); Q.addEventListener('change', apply); document.addEventListener('visibilitychange', () => { if (!document.hidden) apply(); });
  document.addEventListener('DOMContentLoaded', () => { const b = document.querySelector('#w-mode'); b.onclick = () => { const d = !isDark(); o = d === Q.matches ? null : { dark: d, phone: Q.matches }; put(o); apply(); }; b.addEventListener('mousedown', e => e.preventDefault()); /* 正在打字時按，鍵盤不收 */ apply(); });
}
