// 刺青照顧卡：頁面本身不用程式，這裡只管「存進手機，沒網路也打得開」。不收資料、不記客人是誰
const VER = '12/25 19:09';
(async () => {
  const v = document.getElementById('ver'); v.textContent = VER && `ver ${VER}`;
  if (self !== top || !('serviceWorker' in navigator)) return;
  const had = navigator.serviceWorker.controller; // 這一頁沒有東西會弄丟，新版一存好就換上
  if (had) navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
  const reg = await navigator.serviceWorker.register('sw.js');
  document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => { }); });
})().catch(() => { });
