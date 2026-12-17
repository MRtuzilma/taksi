if (document.getElementById('app')) new UApp(document.getElementById('app'), UClient, { role: UClient.role() });
if (document.getElementById('admin')) new UAdmin(document.getElementById('admin'), UClient);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
/* Xaritani telefonga saqlash: bir marta yuklanadi, keyin internetsiz ishlaydi */
(async function () {
  if (!document.getElementById('app') || !window.caches || !navigator.serviceWorker) return;
  const U = '/xarita/uz.pmtiles'; let h; try { h = await fetch(U, { method: 'HEAD', cache: 'no-store' }); } catch { return; } if (!h.ok) return;
  const c = await caches.open('xarita-data'); if (await c.match(U)) return; if (localStorage.getItem('xarita-no') > Date.now()) return;
  const mb = Math.round(+h.headers.get('content-length') / 1048576), b = document.createElement('div'); b.className = 'dl';
  b.innerHTML = `<b>Xaritani telefonga saqlang</b><span>Internetsiz ham ishlaydi (${mb} MB). Wi-Fi'da yuklang.</span><div class="dr"><button class="y">Yuklab olish</button><button class="n">Keyin</button></div><i></i>`;
  document.body.append(b); const [y, n, bar] = [b.querySelector('.y'), b.querySelector('.n'), b.querySelector('i')], sp = b.querySelector('span');
  n.onclick = () => { localStorage.setItem('xarita-no', Date.now() + 3 * 864e5); b.remove(); };
  y.onclick = async () => {
    y.disabled = true; n.hidden = true; sp.textContent = 'Yuklanmoqda...';
    try {
      navigator.storage?.persist?.(); const r = await fetch(U + '?to=1', { cache: 'no-store' }), tot = +r.headers.get('content-length'); let got = 0;
      const rs = new ReadableStream({ async start(ct) { const rd = r.body.getReader(); for (;;) { const { done, value } = await rd.read(); if (done) break; got += value.length; bar.style.width = (got / tot * 100).toFixed(1) + '%'; sp.textContent = `Yuklanmoqda... ${Math.round(got / 1048576)} / ${Math.round(tot / 1048576)} MB`; ct.enqueue(value); } ct.close(); } });
      await c.put(U, new Response(rs, { headers: { 'Content-Length': tot } })); navigator.serviceWorker.controller?.postMessage('xarita-yangilandi');
      b.innerHTML = '<b>Xarita saqlandi</b><span>Endi internetsiz ham ochiladi.</span>'; setTimeout(() => b.remove(), 4000);
    } catch { await c.delete(U); sp.textContent = 'Yuklab bo\'lmadi. Internetni tekshirib qayta urining.'; y.disabled = false; y.textContent = 'Qayta urinish'; }
  };
})();
