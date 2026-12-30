{
const $ = i => document.getElementById(i);
const bn = v => String(v).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
const en = s => s.replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d));
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const UN = { g: 'গ্রাম', pc: 'টি', ml: 'মিলিলিটার' };
const num = v => bn(Math.round(v * 10) / 10);
const amt = (v, u) => u !== 'pc' && v >= 1000 ? bn(Math.round(v / 10) / 100) + (u === 'g' ? ' কেজি' : ' লিটার') : num(v) + ' ' + UN[u];
// এক চা চামচে কত গ্রাম (আনুমানিক)
const TSP = { lobon: 6, chini: 4, holud: 3, morich_g: 2.5, dhone_g: 2, jira_g: 2.5, gorom: 2, panchforon: 3, shorisha: 3, soyabin: 5, shorishar_tel: 5, ghee: 5, ada: 5, roshun: 5 };
const spoon = (id, q) => {
  if (!TSP[id]) return '';
  let t = q / TSP[id], big = t >= 3; if (big) t /= 3;
  const r = Math.max(.25, Math.round(t * 4) / 4), w = Math.floor(r), f = { 0: '', .25: 'সোয়া', .5: 'সাড়ে', .75: 'পৌনে' }[r - w];
  const s = r === .25 ? 'সিকি' : r === .5 ? 'আধা' : r === .75 ? 'পৌনে ১' : r === 1.5 ? 'দেড়' : r === 2.5 ? 'আড়াই' : f === 'পৌনে' ? 'পৌনে ' + bn(w + 1) : (f ? f + ' ' : '') + bn(w);
  return ` (${s} ${big ? 'টেবিল' : 'চা'} চামচ)`;
};
const S = { stock: {}, shop: [], theme: '' };
let tab = 'home', cat = 'all', type = 'সব', db = null, timers = [], tid = 0, audio = null;

// ইনডেক্সডডিবি
const openDB = () => new Promise(res => { try { const r = indexedDB.open('smart-rannaghor', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = r.onblocked = () => res(null); } catch { res(null); } });
const load = () => new Promise(res => { if (!db) return res(); const r = db.transaction('kv').objectStore('kv').get('state'); r.onsuccess = () => { if (r.result) Object.assign(S, r.result); res(); }; r.onerror = () => res(); });
const save = () => { if (!db) return; try { db.transaction('kv', 'readwrite').objectStore('kv').put(JSON.parse(JSON.stringify(S)), 'state'); } catch { toast('তথ্য সংরক্ষণ করা যায়নি'); } };

const TO = document.getElementById('toast'); let tt; const toast = m => { const h = document.querySelector('dialog[open]') || document.body; h.append(TO); TO.textContent = m; TO.hidden = false; clearTimeout(tt); tt = setTimeout(() => TO.hidden = true, 2600); };
const defQ = i => i.unit === 'pc' ? 4 : i.unit === 'ml' ? 500 : i.cat === 'spice' && !['peyaj'].includes(i.id) ? 100 : i.cat === 'staple' ? 1000 : ['nut', 'other'].includes(i.cat) ? 250 : 500;
const step = i => i.unit === 'pc' ? 1 : i.cat === 'spice' && i.id !== 'peyaj' ? 25 : 100;
const setQ = (id, v) => { v = Math.max(0, Math.round(v * 10) / 10); if (v) S.stock[id] = v; else delete S.stock[id]; save(); };
const SEA = { G: 'গ্রীষ্ম', B: 'বর্ষা', S: 'শরৎ', H: 'হেমন্ত', W: 'শীত', V: 'বসন্ত' };
const seaText = s => !s ? 'প্রযোজ্য নয়' : s === 'Y' ? 'সারা বছর' : [...s].map(c => SEA[c]).join(', ');
const nowSea = () => { const d = new Date(), k = (d.getMonth() + 1) * 100 + d.getDate(); return k >= 1216 || k < 214 ? 'W' : k < 414 ? 'V' : k < 615 ? 'G' : k < 816 ? 'B' : k < 1017 ? 'S' : 'H'; };

// ম্যাচিং: প্রধান উপকরণের ওজন ৪, মসলা ও তেল ১; ঐচ্ছিক উপকরণ নম্বরে ধরা হয় না কিন্তু সব সময় দেখানো হয়
const match = (r, k = 1) => {
  let tot = 0, got = 0, core = 0; const list = r.ing.map(x => {
    const i = ING[x.id], need = x.q * k, have = S.stock[x.id] || 0, f = Math.min(1, have / need);
    if (!x.opt) { const minor = i.cat === 'spice' && x.id !== 'peyaj' || i.how === 'oil', w = minor ? 1 : 4; tot += w; got += w * f; if (!minor && x.id !== 'peyaj' && have) core++; }
    return { ...x, i, need, have, ok: have >= need };
  });
  return { r, list, pct: Math.round(got / tot * 100), core, miss: list.filter(x => !x.ok && !x.opt) };
};
const nutri = r => { let k = 0, p = 0, skip = [], big = false; for (const x of r.ing) { const i = ING[x.id]; let g = i.unit === 'pc' ? x.q * i.w : x.q; if (i.how === 'oil' && g >= 200) g = 15 * r.serves; if (i.kcal == null) { if (g > 5) skip.push(i.name); if (g >= 150) big = true; } else { k += i.kcal * g / 100; p += i.prot * g / 100; } } return { k: Math.round(k / r.serves / 5) * 5, p: Math.round(p / r.serves), skip, big }; };

const SEG = new Intl.Segmenter('bn', { granularity: 'grapheme' }), ini = s => [...SEG.segment(s)][0].segment;
const pic = (i, extra = '') => has(PHOTOS, i.id) ? `<img src="${PHOTOS[i.id].src}" alt="${i.name}" loading="lazy">` : `<span aria-hidden="true">${ini(i.name)}</span><small>ছবি যাচাই বাকি</small>`;
const card = i => `<div class="it ${S.stock[i.id] ? 'on' : ''}" data-it="${i.id}" style="--c:${CATS[i.cat][1]}"><button class="tile" data-pick="${i.id}" aria-pressed="${!!S.stock[i.id]}" aria-label="${i.name} ঘরে আছে">${pic(i)}</button><div class="tick"><svg viewBox="0 0 20 20" width="20" height="20"><path d="M4 11l4 4 8-10" stroke="#fff" stroke-width="3" fill="none"/></svg></div><button class="nm" data-info="${i.id}">${i.name}<small>${S.stock[i.id] ? amt(S.stock[i.id], i.unit) + ' আছে' : 'বিস্তারিত'}</small></button></div>`;
const recCard = m => `<button class="rec" data-rec="${m.r.id}">${has(RPHOTOS, m.r.id) ? `<img src="${RPHOTOS[m.r.id].src}" alt="${m.r.name}" loading="lazy">` : ''}<span class="top"><small>${m.r.type}, ${bn(m.r.serves)} জনের, ${bn(m.r.prep + m.r.cook)} মিনিট</small><h3>${m.r.name}</h3></span><span class="in"><b>${bn(m.pct)}% উপকরণ আছে</b><span class="bar" style="display:block"><i style="width:${m.pct}%"></i></span><p class="${m.miss.length ? 'miss' : 'have'}">${m.miss.length ? 'লাগবে: ' + m.miss.map(x => x.i.name).join(', ') : 'সব উপকরণ আছে, এখনই রান্না করা যায়'}</p></span></button>`;
const ranked = () => REC.map(r => match(r)).sort((a, b) => (b.core > 0) - (a.core > 0) || b.pct - a.pct || a.miss.length - b.miss.length || has(RPHOTOS, b.r.id) - has(RPHOTOS, a.r.id));

const NAV = { home: ['হোম', 'M4 11l8-7 8 7v9h-5v-6H9v6H4z'], ing: ['উপকরণ', 'M5 9h14l-2 11H7zM9 9c0-6 6-6 6 0'], rec: ['রেসিপি', 'M5 4h12a2 2 0 012 2v14H7a2 2 0 01-2-2zM9 9h6M9 13h6'], kit: ['রান্নাঘর', 'M4 10h16v7a3 3 0 01-3 3H7a3 3 0 01-3-3zM2 10h20M9 6h6'], shop: ['বাজার', 'M3 5h3l2 10h10l2-7H7M9 19h.1M17 19h.1'] };
const drawNav = () => { const c = { kit: Object.keys(S.stock).length, shop: S.shop.filter(x => !x.done).length }; $('nav').innerHTML = Object.entries(NAV).map(([k, [n, d]]) => `<button data-go="${k}" ${k === tab ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24"><path d="${d}"/></svg>${n}${c[k] ? `<i>${bn(c[k])}</i>` : ''}</button>`).join(''); };

const drawHome = () => {
  const s = nowSea(), all = Object.values(ING).filter(i => i.season.includes(s) && ['fish', 'veg', 'leaf'].includes(i.cat)), n = Math.floor(Date.now() / 864e5);
  $('seasonT').textContent = { W: 'শীতের বাজারে তাজা সবজির সমাহার', V: 'বসন্তের পাতে নতুন স্বাদ', G: 'গরমের দিনে হালকা রান্না', B: 'বর্ষায় দেশি মাছের দিন', S: 'শরতের বাজার, ইলিশের ঘ্রাণ', H: 'হেমন্তে নতুন ফসলের রান্না' }[s];
  $('seasonP').textContent = `এই মৌসুমে আমাদের তালিকার ${bn(all.length)}টি মাছ, সবজি ও শাক বেশি পাওয়া যায়। ঘরে কী আছে জানালে আমি রান্না বেছে দেব।`;
  $('seasonC').innerHTML = [0, 1, 2, 3, 4, 5].map(k => all[(n + k * 7) % all.length]).filter((x, i, a) => a.indexOf(x) === i).map(i => `<button data-info="${i.id}">${i.name}</button>`).join('');
  const m = ranked(), any = m.some(x => x.core);
  $('sugT').textContent = any ? 'আপনার উপকরণে যা রান্না হয়' : 'শুরু করার মতো সহজ রেসিপি';
  $('sug').innerHTML = (any ? m.filter(x => x.core).slice(0, 6) : m.sort((a, b) => has(RPHOTOS, b.r.id) - has(RPHOTOS, a.r.id) || a.r.prep + a.r.cook - b.r.prep - b.r.cook).slice(0, 6)).map(recCard).join('');
  const L = [['উপকরণ', Object.keys(ING).length, 450], ['রেসিপি', REC.length, 500], ['উপকরণের ছবি', Object.keys(PHOTOS).length, Object.keys(ING).length], ['রান্নার ছবি', Object.keys(RPHOTOS).length, REC.length]];
  $('prog').innerHTML = `<h2>কাজ কতদূর এগিয়েছে</h2><div class="facts" style="margin-top:12px">${L.map(([n, a, b]) => `<div><b>${bn(a)} / ${bn(b)}</b><span>${n}</span><div class="bar"><i style="width:${Math.min(100, a / b * 100)}%"></i></div></div>`).join('')}</div>`;
};
const drawIng = () => {
  const q = $('q').value.trim().toLowerCase();
  $('cats').innerHTML = [['all', ['সব']], ...Object.entries(CATS)].map(([k, v]) => `<button data-cat="${k}" aria-pressed="${k === cat}">${v[0]}</button>`).join('');
  const hit = Object.values(ING).filter(i => (cat === 'all' || i.cat === cat) && (!q || (i.name + ' ' + i.region).toLowerCase().includes(q)));
  $('ingL').innerHTML = Object.entries(CATS).map(([k, v]) => { const l = hit.filter(i => i.cat === k); return l.length ? `<div class="cat"><h2 style="margin-top:22px">${v[0]} <span class="soft" style="font-size:17px">${bn(l.length)}টি</span></h2><div class="grid">${l.map(card).join('')}</div></div>` : ''; }).join('') || '<p style="padding:30px 0">এই নামে কিছু পাওয়া যায়নি। অন্য বানানে খুঁজে দেখুন, অথবা ওপরে "সব" চাপুন।</p>';
};
const drawRec = () => {
  const q = $('rq').value.trim(), T = ['সব', ...new Set(REC.map(r => r.type))];
  $('types').innerHTML = T.map(t => `<button data-type="${t}" aria-pressed="${t === type}">${t}</button>`).join('');
  $('recL').innerHTML = ranked().filter(m => (type === 'সব' || m.r.type === type) && (!q || m.r.name.includes(q) || m.list.some(x => x.i.name.includes(q)))).map(recCard).join('') || '<p style="padding:30px 0">কোনো রেসিপি পাওয়া যায়নি। অন্য শব্দে খুঁজে দেখুন।</p>';
};
const qty = i => `<div class="qty"><button data-add="${i.id}" data-n="-1" aria-label="${i.name} কমান">−</button><input data-qty="${i.id}" inputmode="decimal" value="${num(S.stock[i.id] || 0)}" aria-label="${i.name}, ${UN[i.unit]}"><button data-add="${i.id}" data-n="1" aria-label="${i.name} বাড়ান">+</button></div>`;
const drawKit = () => {
  const l = Object.keys(S.stock).filter(k => has(ING, k)).map(k => ING[k]);
  $('kitP').textContent = !db ? 'এই ব্রাউজারে তথ্য জমা রাখা যাচ্ছে না, পাতা বন্ধ করলে হিসাব মুছে যাবে।' : l.length ? `${bn(l.length)}টি উপকরণ আছে। পরিমাণ বদলালে নিজে থেকেই জমা হয়।` : '';
  $('kitL').innerHTML = l.map(i => `<div class="li"><div><button data-info="${i.id}" style="padding:0;font-weight:600">${i.name}</button><div class="soft" style="font-size:15px">${UN[i.unit]}</div></div>${qty(i)}</div>`).join('') || '<p style="padding:20px 0">রান্নাঘর এখন খালি।</p><button class="btn" data-go="ing">উপকরণ বেছে নিন</button>';
};
const drawShop = () => {
  const d = S.shop.some(x => x.done);
  $('shopL').innerHTML = (S.shop.map((x, n) => `<div class="li ${x.done ? 'done' : ''}"><button class="chk" data-chk="${n}" aria-pressed="${!!x.done}"><b>${esc(x.name)}</b> <span class="soft">${x.id ? amt(x.q, ING[x.id].unit) : ''}</span></button><button data-del="${n}" class="soft">মুছুন</button></div>`).join('') || '<p style="padding:20px 0">তালিকা খালি। রেসিপি খুলে "যা নেই তা বাজারে যোগ করুন" চাপলে এখানে চলে আসবে।</p>') + (S.shop.length ? `<div class="row" style="margin-top:18px">${d ? '<button class="btn" data-bought>কেনা জিনিস রান্নাঘরে তুলুন</button>' : ''}<button class="btn o" data-copy>তালিকা কপি করুন</button></div>` : '');
};
const DRAW = { home: drawHome, ing: drawIng, rec: drawRec, kit: drawKit, shop: drawShop };
const draw = () => { for (const k in DRAW) $('p-' + k).hidden = k !== tab; DRAW[tab](); drawNav(); };
const go = t => { tab = has(DRAW, t) ? t : 'home'; draw(); scrollTo(0, 0); };
const show = h => { const d = $('dlg'); d.innerHTML = h; if (!d.open) d.showModal(); d.scrollTop = 0; };

const credit = p => `ছবি: ${esc(p.author)}, ${p.lurl ? `<a href="${esc(p.lurl)}" target="_blank" rel="noopener" style="color:inherit">${esc(p.license)}</a>` : esc(p.license)}${p.note ? ', ' + p.note : ''}। <a href="${esc(p.source)}" target="_blank" rel="noopener" style="color:inherit">উৎস দেখুন</a>`;
const info = id => {
  const i = ING[id], rs = REC.filter(r => r.ing.some(x => x.id === id)).slice(0, 8);
  show(`<div class="dh" style="--c:${CATS[i.cat][1]}"><button class="x" data-close>বন্ধ</button><h2>${i.name}</h2>${i.region ? `<p>অন্য নাম: ${i.region}</p>` : ''}</div>${has(PHOTOS, id) ? `<img src="${PHOTOS[id].src}" alt="${i.name}" style="width:100%;aspect-ratio:1.6;object-fit:cover;display:block">` : ''}<div class="db"><p>${i.intro}</p>
<div><h3>রান্নাঘরে কতটুকু আছে (${UN[i.unit]})</h3>${qty(i)}<div class="row" style="margin-top:12px"><button class="btn" data-in="${id}">রান্নাঘরে ${amt(defQ(i), i.unit)} যোগ করুন</button><button class="btn o" data-shop="${id}">বাজারের তালিকায় দিন</button></div></div>
<div class="facts"><div><b>${seaText(i.season)}</b><span>বেশি পাওয়া যায়</span></div><div><b>${i.kcal == null ? 'যাচাই বাকি' : bn(i.kcal)}</b><span>ক্যালরি, প্রতি ১০০ ${i.unit === 'ml' ? 'মিলিলিটারে' : 'গ্রামে'} আনুমানিক</span></div><div><b>${i.prot == null ? 'যাচাই বাকি' : bn(i.prot) + ' গ্রাম'}</b><span>প্রোটিন, একই পরিমাণে</span></div></div>${i.kcal == null ? '' : `<p class="soft" style="margin-top:-8px">${i.fct ? 'পুষ্টির উৎস: বাংলাদেশের খাদ্য-উপাদান তালিকা ২০১৩, ঢাকা বিশ্ববিদ্যালয়।' : 'পুষ্টিমান আনুমানিক, দেশি তালিকার সঙ্গে মেলানো হয়নি।'}</p>`}
<div><h3>পরিষ্কার ও কাটা</h3><p>${M[i.how][0]}</p></div><div><h3>সংরক্ষণ</h3><p>${M[i.how][1]}</p></div><div><h3>যা রান্না হয়</h3><p>${i.dishes}</p>${rs.length ? `<div class="row" style="margin-top:10px">${rs.map(r => `<button class="btn o" data-rec="${r.id}">${r.name}</button>`).join('')}</div>` : ''}</div>
<p class="soft">${has(PHOTOS, id) ? `ছবি: ${esc(PHOTOS[id].author)}, ${PHOTOS[id].lurl ? `<a href="${esc(PHOTOS[id].lurl)}" target="_blank" rel="noopener" style="color:inherit">${esc(PHOTOS[id].license)}</a>` : esc(PHOTOS[id].license)}${PHOTOS[id].note ? ', ' + PHOTOS[id].note : ', মাপমতো কাটা'}। <a href="${esc(PHOTOS[id].source)}" target="_blank" rel="noopener" style="color:inherit">উৎস দেখুন</a>` : 'এই উপকরণের ছবি যাচাইয়ের অপেক্ষায় আছে।'}</p></div>`);
};
let serv = 0;
const recipe = (id, n) => {
  const r = REC.find(x => x.id === id); serv = n || r.serves; const m = match(r, serv / r.serves), nu = nutri(r), F = ['', 'মৃদু আঁচ', 'মাঝারি আঁচ', 'বেশি আঁচ'];
  const cs = r.ing.map(x => ING[x.id]), safe = [cs.some(i => i.how === 'bird') && SAFE.bird, cs.some(i => ['red', 'mince', 'offal'].includes(i.how)) && SAFE.red, cs.some(i => i.cat === 'fish') && SAFE.fish, cs.some(i => i.how === 'egg') && SAFE.egg, ...SAFE.common].filter(Boolean);
  const y = $('dlg').scrollTop, same = $('dlg').dataset.r === id && $('dlg').open;
  show(`<div class="dh"><button class="x" data-close>বন্ধ</button><h2>${r.name}</h2><p>${has(RPHOTOS, id) ? '' : 'রান্না করা খাবারের ছবি যাচাইয়ের অপেক্ষায়'}</p></div>${has(RPHOTOS, id) ? `<img src="${RPHOTOS[id].src}" alt="${r.name}" style="width:100%;aspect-ratio:1.6;object-fit:cover;display:block">` : ''}<div class="db">
<div class="facts"><div><b>${bn(r.prep)} মিনিট</b><span>প্রস্তুতি</span></div><div><b>${bn(r.cook)} মিনিট</b><span>রান্না</span></div><div><b>${nu.big ? 'যাচাই বাকি' : 'প্রায় ' + bn(nu.k)}</b><span>ক্যালরি, জনপ্রতি</span></div><div><b>${nu.big ? 'যাচাই বাকি' : 'প্রায় ' + bn(nu.p) + ' গ্রাম'}</b><span>প্রোটিন, জনপ্রতি</span></div></div>
${nu.skip.length && !nu.big ? `<p class="soft">পুষ্টির হিসাবে ${nu.skip.join(', ')} ধরা হয়নি, কারণ মান যাচাই বাকি।</p>` : ''}
<div class="row"><h3>কত জনের রান্না?</h3><div class="qty"><button data-serv="${id}" data-n="-1" aria-label="কমান">−</button><b style="min-width:70px;text-align:center">${bn(serv)} জন</b><button data-serv="${id}" data-n="1" aria-label="বাড়ান">+</button></div></div>
<div><h3>উপকরণ</h3>${m.list.map(x => `<div class="need"><b>${x.i.name}${x.opt ? ' <span class="soft" style="font-weight:400">(না দিলেও চলে)</span>' : ''}</b><span>${amt(x.need, x.i.unit)}${spoon(x.id, x.need)}</span><small class="${x.ok ? 'have' : 'miss'}">${x.ok ? 'আছে' : x.have ? `আছে ${amt(x.have, x.i.unit)}, আরও লাগবে ${amt(x.need - x.have, x.i.unit)}` : 'ঘরে নেই'}</small></div>`).join('')}</div>
<div class="row"><button class="btn" data-cook="${id}">রান্না শুরু করুন</button>${m.miss.length ? `<button class="btn o" data-miss="${id}">যা নেই তা বাজারে যোগ করুন</button>` : ''}</div>
<div><h3>ধাপে ধাপে রান্না</h3>${serv !== r.serves ? `<p class="soft">ধাপে লেখা পানির পরিমাণ ও সময় ${bn(r.serves)} জনের জন্য। জন বদলালে আন্দাজমতো কমবেশি করুন।</p>` : ''}<ol>${r.steps.map((s, n) => `<li><small>ধাপ ${bn(n + 1)}, ${s.flame ? F[s.flame] : 'চুলা লাগবে না'}, ${bn(s.min)} মিনিট</small><br>${s.text}</li>`).join('')}</ol></div>
<div><h3>নিরাপদ খাবার</h3>${safe.map(s => `<p style="margin-top:6px">${s}</p>`).join('')}</div>${has(RPHOTOS, id) ? `<p class="soft">${credit(RPHOTOS[id])}</p>` : ''}</div>`);
  $('dlg').dataset.r = id; if (same) $('dlg').scrollTop = y;
};

// রান্নার পূর্ণ পর্দা ও টাইমার
let ck = null;
const left = t => Math.max(0, Math.ceil((t.end - Date.now()) / 1000)), mmss = s => bn(String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'));
const drawCook = () => {
  const { r, n } = ck, end = n >= r.steps.length, s = r.steps[n], t = timers.find(x => x.key === r.id + n);
  $('cook').innerHTML = `<div class="f"><div class="row sp"><b>${r.name}</b><button class="btn o" data-x style="min-height:44px;font-size:17px">বন্ধ</button></div><div class="bar"><i style="width:${n / r.steps.length * 100}%"></i></div>${end ? `<div class="t"><h2 style="font-size:1.2em">আলহামদুলিল্লাহ, রান্না শেষ</h2><p>গরম গরম পরিবেশন করুন। খাওয়ার শুরুতে বিসমিল্লাহ বলুন।</p></div><div style="display:grid;gap:10px"><button class="btn" data-fin="1">রান্নাঘর থেকে উপকরণ কমিয়ে দিন</button><button class="btn o" data-fin="0">হিসাব না বদলে বন্ধ করুন</button></div>`
    : `<div class="t"><p style="font-size:18px;color:#d2a94e">${n ? '' : 'বিসমিল্লাহ। '}ধাপ ${bn(n + 1)} / ${bn(r.steps.length)}, ${['চুলা লাগবে না', 'মৃদু আঁচ', 'মাঝারি আঁচ', 'বেশি আঁচ'][s.flame]}</p>${s.text}</div><div class="row" style="margin-bottom:14px">${t ? `<span class="clock" data-clock="${t.id}">${mmss(left(t))}</span><button class="btn o" data-tstop="${t.id}">টাইমার বন্ধ</button>` : `<button class="btn o" data-tstart="${s.min}">${bn(s.min)} মিনিটের টাইমার চালু করুন</button>`}</div><div style="display:grid;grid-template-columns:1fr 2fr;gap:10px"><button class="btn o" data-st="-1" ${n ? '' : 'disabled style="opacity:.4"'}>আগের</button><button class="btn" data-st="1">${n === r.steps.length - 1 ? 'রান্না শেষ' : 'পরের ধাপ'}</button></div>`}</div>`;
};
const beep = () => { if (!audio) return; try { [0, .4, .8].forEach(d => { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = 880; g.gain.value = .25; o.connect(g).connect(audio.destination); o.start(audio.currentTime + d); o.stop(audio.currentTime + d + .22); }); } catch {} };
const drawTim = () => { $('tim').innerHTML = timers.map(t => `<button data-tstop="${t.id}">${t.name}: ${t.rang ? 'সময় শেষ, বন্ধ করুন' : mmss(left(t))}</button>`).join(''); };
setInterval(() => {
  if (!timers.length) return;
  for (const t of timers) { const l = left(t); if (!l && !t.rang) { t.rang = true; toast(`${t.name}: ${t.step} শেষ`); } if (t.rang && (t.b = (t.b || 0) + 1) < 40 && t.b % 4 === 1) beep(); const c = document.querySelector(`[data-clock="${t.id}"]`); if (c) c.textContent = l ? mmss(l) : 'সময় শেষ'; }
  drawTim();
}, 500);
const addShop = (id, q) => { const o = S.shop.find(x => x.id === id && !x.done); if (o) o.q = Math.max(o.q, q); else S.shop.push({ id, name: ING[id].name, q }); };

document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.go) { if ($('dlg').open) $('dlg').close(); go(d.go); }
  else if ('close' in d) $('dlg').close();
  else if (d.pick) { const i = ING[d.pick]; setQ(i.id, S.stock[i.id] ? 0 : defQ(i)); b.closest('.it').outerHTML = card(i); document.querySelector(`[data-pick="${i.id}"]`).focus({ preventScroll: true }); drawNav(); toast(S.stock[i.id] ? `${i.name} ${amt(S.stock[i.id], i.unit)} যোগ হয়েছে` : `${i.name} সরানো হয়েছে`); }
  else if (d.info) info(d.info);
  else if (d.rec) recipe(d.rec);
  else if (d.cat) { cat = d.cat; drawIng(); scrollTo(0, 0); }
  else if (d.type) { type = d.type; drawRec(); }
  else if (d.add) { const i = ING[d.add]; setQ(i.id, (S.stock[i.id] || 0) + d.n * step(i)); b.parentNode.querySelector('input').value = num(S.stock[i.id] || 0); drawNav(); }
  else if (d.in) { const i = ING[d.in]; setQ(i.id, (S.stock[i.id] || 0) + defQ(i)); info(i.id); toast('রান্নাঘরে যোগ হয়েছে'); }
  else if (d.shop) { addShop(d.shop, defQ(ING[d.shop])); save(); toast('বাজারের তালিকায় যোগ হয়েছে'); drawNav(); }
  else if (d.serv) { const n = serv + +d.n; if (n > 0 && n <= 30) recipe(d.serv, n); }
  else if (d.miss) { const r = REC.find(x => x.id === d.miss), l = match(r, serv / r.serves).miss; l.forEach(x => addShop(x.id, Math.ceil(x.need - x.have))); save(); toast(`${bn(l.length)}টি জিনিস বাজারের তালিকায় গেছে`); drawNav(); }
  else if (d.cook) { ck = { r: REC.find(x => x.id === d.cook), n: 0, k: serv }; drawCook(); $('dlg').close(); $('cook').showModal(); try { await $('cook').requestFullscreen(); } catch {} }
  else if (d.st) { ck.n = Math.max(0, ck.n + +d.st); drawCook(); }
  else if (d.tstart) { try { audio ??= new AudioContext(); audio.resume(); } catch {} timers.push({ id: ++tid, key: ck.r.id + ck.n, name: ck.r.name, step: 'ধাপ ' + bn(ck.n + 1), end: Date.now() + d.tstart * 6e4 }); drawCook(); drawTim(); }
  else if (d.tstop) { timers = timers.filter(t => t.id !== +d.tstop); drawTim(); if ($('cook').open) drawCook(); }
  else if ('x' in d || d.fin) { if (d.fin === '1') { const k = ck.k / ck.r.serves; ck.r.ing.forEach(x => setQ(x.id, (S.stock[x.id] || 0) - x.q * k)); } if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); $('cook').close(); draw(); if (d.fin === '1') toast('রান্নাঘরের হিসাব ঠিক করা হয়েছে'); }
  else if (d.chk) { const x = S.shop[d.chk]; x.done = !x.done; save(); drawShop(); drawNav(); }
  else if (d.del) { S.shop.splice(d.del, 1); save(); drawShop(); drawNav(); }
  else if ('bought' in d) { S.shop.filter(x => x.done && x.id).forEach(x => setQ(x.id, (S.stock[x.id] || 0) + x.q)); S.shop = S.shop.filter(x => !x.done); save(); drawShop(); drawNav(); toast('রান্নাঘরে তোলা হয়েছে'); }
  else if ('copy' in d) { try { await navigator.clipboard.writeText('বাজারের তালিকা\n' + S.shop.filter(x => !x.done).map(x => x.name + (x.id ? ' ' + amt(x.q, ING[x.id].unit) : '')).join('\n')); toast('কপি হয়েছে'); } catch { toast('কপি করা যায়নি'); } }
  else if (b.id === 'theme') { S.theme = dark() ? 'light' : 'dark'; save(); theme(); }
});
document.addEventListener('change', e => { const id = e.target.dataset.qty; if (!id) return; const v = parseFloat(en(e.target.value)); if (v >= 0 && v < 1e6) setQ(id, v); e.target.value = num(S.stock[id] || 0); drawNav(); });
$('q').oninput = drawIng; $('rq').oninput = drawRec;
$('addF').onsubmit = e => { e.preventDefault(); const v = $('addI').value.trim(); if (!v) return; const f = Object.values(ING).find(i => i.name === v); if (f) addShop(f.id, defQ(f)); else S.shop.push({ name: v }); $('addI').value = ''; save(); drawShop(); drawNav(); };
$('dlg').addEventListener('close', () => { if ($('dlg').contains(TO)) document.body.append(TO); draw(); });
$('cook').addEventListener('close', () => { document.body.append(TO); });
$('dlg').addEventListener('click', e => { if (e.target === $('dlg')) $('dlg').close(); });
const dark = () => { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches; };
const theme = () => { if (S.theme) document.documentElement.dataset.theme = S.theme; $('theme').textContent = dark() ? 'দিনের রূপ' : 'রাতের রূপ'; };
{ let h = ''; for (let k = 0; k < 230; k++) { const a = k * 2.4, d = 4.2 * Math.sqrt(k); h += `<ellipse cx="${(196 + Math.cos(a) * d).toFixed(1)}" cy="${(212 + Math.sin(a) * d * .9).toFixed(1)}" rx="8" ry="3" fill="${k % 3 ? '#fffdf4' : '#ece3cb'}" transform="rotate(${k * 47 % 180} ${(196 + Math.cos(a) * d).toFixed(1)} ${(212 + Math.sin(a) * d * .9).toFixed(1)})"/>`; } $('rice').innerHTML = '<ellipse cx="196" cy="214" rx="68" ry="62" fill="#ece3cb"/>' + h; }
draw(); theme();
(async () => { db = await openDB(); try { await load(); } catch {} theme(); draw(); })();
}
