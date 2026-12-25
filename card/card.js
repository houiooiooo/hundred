// 名片：一張對稱的畫，下面 QR code。每次打開換一張，左右滑換去處。清單由 build.py 填
{
  const ART = ["228.png", "31.png", "34.png", "83.png", "87.png", "89.png", "138.png", "140.png", "141.png", "143.png", "144.png", "146.png", "147.png", "149.png", "150.png", "151.png", "152.png", "153.png", "154.png", "156.png", "157.png", "158.png", "160.png", "161.png", "162.png", "163.png", "164.png", "165.png", "166.png", "167.png", "168.png", "226.png"], $ = s => document.querySelector(s), row = $('#row'), nav = [...document.querySelectorAll('#nav button')];
  // 第一次打開是 P228（跟印的那張一樣），之後洗牌輪著出，全部看過才會重複
  let bag; try { bag = JSON.parse(localStorage.getItem('card.bag')); } catch { }
  if (!Array.isArray(bag)) bag = [ART[0]]; else bag = bag.filter(x => ART.includes(x));
  if (!bag.length) { let last; try { last = localStorage.getItem('card.last'); } catch { } bag = ART.filter(x => x !== last); for (let i = bag.length; i-- > 1;) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } }
  const pic = bag.pop(); $('#art').src = `art/${pic}`; try { localStorage.setItem('card.bag', JSON.stringify(bag)); localStorage.setItem('card.last', pic); } catch { }
  let at = -1; const mark = () => { const i = Math.round(row.scrollLeft / row.clientWidth); if (i !== at) { at = i; nav.forEach((b, n) => b.setAttribute('aria-current', n === i)); } }, go = i => row.scrollTo({ left: i * row.clientWidth, behavior: 'smooth' });
  row.addEventListener('scroll', mark, { passive: true }); addEventListener('resize', () => { row.scrollLeft = at * row.clientWidth; }); nav.forEach((b, i) => b.onclick = () => go(i)); mark();
  if ('serviceWorker' in navigator && self === top) navigator.serviceWorker.register('sw.js').catch(() => { });
}
