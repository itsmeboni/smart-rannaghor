// ফোনে বসানো ও অফলাইন ব্যবহার
{
const bn = v => String(v).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
let ask = null;
const box = document.createElement('div'); box.className = 'blk';
const PICS = [...Object.values(PHOTOS), ...Object.values(RPHOTOS)].map(p => p.src);
const inst = () => matchMedia('(display-mode:standalone)').matches;
const draw = async () => {
  let n = 0; try { const k = await (await caches.open('pics')).keys(); n = k.length; } catch {}
  box.innerHTML = `<h2>ফোনে অ্যাপের মতো রাখুন</h2><p class="soft" style="margin:6px 0 14px">${inst() ? 'অ্যাপটি বসানো আছে।' : ask ? 'নিচের বোতামে চাপ দিলে ফোনের পর্দায় আইকন বসবে।' : 'ক্রোম ব্রাউজারের ওপরে ডান পাশের তিন ফোঁটা মেনু খুলে "Add to Home screen" বা "Install app" চাপুন।'} ${n >= PICS.length ? 'সব ছবি ফোনে রাখা আছে, ইন্টারনেট ছাড়াও দেখা যাবে।' : 'লেখা ও রেসিপি ইন্টারনেট ছাড়াও চলে। ছবিও রাখতে চাইলে একবার নামিয়ে নিন।'}</p><div class="row">${ask && !inst() ? '<button class="btn" data-pwa="i">অ্যাপ বসান</button>' : ''}${n < PICS.length ? '<button class="btn o" data-pwa="p">সব ছবি ফোনে রাখুন (প্রায় ১৫ এমবি)</button>' : ''}</div>`;
};
document.getElementById('prog').after(box);
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; draw(); });
addEventListener('appinstalled', () => { ask = null; draw(); });
box.addEventListener('click', async e => {
  const b = e.target.closest('[data-pwa]'); if (!b) return;
  if (b.dataset.pwa === 'i') { ask.prompt(); await ask.userChoice; ask = null; return draw(); }
  b.disabled = true; let bad = 0;
  const c = await caches.open('pics');
  for (let i = 0; i < PICS.length; i += 8) {
    await Promise.all(PICS.slice(i, i + 8).map(async s => { try { if (!await c.match(s)) await c.add(s); } catch { bad++; } }));
    b.textContent = `নামছে: ${bn(Math.min(i + 8, PICS.length))} / ${bn(PICS.length)}`;
  }
  await draw(); if (bad) box.querySelector('p').textContent = `${bn(bad)}টি ছবি নামেনি। ইন্টারনেট দেখে আবার চাপ দিন।`;
});
draw();
navigator.serviceWorker?.register('sw.js').catch(() => {});
}
