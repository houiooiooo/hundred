// 存到手機：手機跳出分享面板（可以選「儲存影像」），電腦直接下載。
const touch = () => matchMedia('(pointer:coarse)').matches;
export async function save({ filename, data }) {
  filename = self.bwLang?.tr(filename) || filename; // 英文的時候檔名也是英文
  const f = new File([data], filename, { type: data.type || 'application/octet-stream' });
  if (touch() && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return true; } catch (e) { if (e?.name === 'AbortError') return false; } }
  const u = URL.createObjectURL(data), a = document.createElement('a'); a.href = u; a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 20000); return true;
}
export const fileUrl = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); });
