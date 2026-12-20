{
const P = window.BOSCH;
const track = document.getElementById('track');
const count = document.getElementById('count');
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

track.innerHTML = P.map((p, i) => `
  <figure class="slide" id="${esc(p.k)}" aria-label="${i+1} of ${P.length}">
    <div class="frame"><img src="${esc(p.prev)}" alt="${esc(p.t)} by Hieronymus Bosch" data-i="${i}" ${i>1?'loading="lazy"':''} decoding="async" width="${p.fw}" height="${p.fh}"><span class="hd" hidden>Full resolution</span></div>
    <figcaption>
      <h2><span class="num">${i+1}</span>${esc(p.t)}</h2>
      <p>${esc(p.d)} · ${esc(p.p)}</p>
      ${p.n ? `<p class="note">${esc(p.n)}</p>` : ''}
      <p><a href="${esc(p.src)}" target="_blank" rel="noopener">Image source: Wikimedia Commons (public domain)</a></p>
    </figcaption>
  </figure>`).join('');

document.getElementById('cards').innerHTML = P.map((p, i) =>
  `<button type="button" data-go="${i}"><img src="${esc(p.prev)}" alt="" loading="lazy"><span>${i+1}. ${esc(p.t)}</span></button>`).join('');

const slides = [...track.children];
let cur = 0;
const upgrade = i => {
  const p = P[i]; if (!p || p.full === p.prev) return;
  const img = slides[i].querySelector('img');
  if (img.dataset.up) return; img.dataset.up = 1;
  const hi = new Image(); hi.decoding = 'async';
  hi.onload = () => { img.src = p.full; slides[i].querySelector('.hd').hidden = false; };
  hi.src = p.full;
};
const setCur = i => {
  cur = i; count.textContent = `${i+1} / ${P.length}`;
  upgrade(i); upgrade(i+1);
  if (location.hash !== '#' + P[i].k) history.replaceState(null, '', '#' + P[i].k);
};
const go = i => { i = Math.max(0, Math.min(P.length-1, i)); slides[i].scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', inline: 'center', block: 'nearest'}); };

const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && e.intersectionRatio > .6) setCur(slides.indexOf(e.target)); }), {root: track, threshold: [.6]});
slides.forEach(s => io.observe(s));

document.getElementById('prev').addEventListener('click', () => go(cur-1));
document.getElementById('next').addEventListener('click', () => go(cur+1));
addEventListener('keydown', e => {
  if (!zoom.hidden) { if (e.key === 'Escape') closeZoom(); return; }
  if (!grid.hidden) { if (e.key === 'Escape') grid.hidden = true; return; }
  if (e.key === 'ArrowRight') { e.preventDefault(); go(cur+1); }
  if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur-1); }
});

const grid = document.getElementById('grid');
document.getElementById('all').addEventListener('click', () => { grid.hidden = false; grid.scrollTop = 0; });
document.getElementById('gridclose').addEventListener('click', () => grid.hidden = true);
grid.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (!b) return; grid.hidden = true; const i = +b.dataset.go; slides[i].scrollIntoView({inline: 'center', block: 'nearest'}); setCur(i); });

/* Zoom viewer: pinch, drag, double-tap, wheel */
const zoom = document.getElementById('zoom');
const zimg = document.getElementById('zimg');
const zl = document.getElementById('zl');
let s = 1, x = 0, y = 0, minS = 1, iw = 0, ih = 0;
const apply = () => { zimg.style.transform = `translate(${x}px,${y}px) scale(${s})`; zl.textContent = `${Math.round(s / minS * 100)}%  ·  pinch or double-tap to zoom`; };
const clamp = () => {
  s = Math.max(minS, Math.min(s, minS * 12));
  const W = zoom.clientWidth, H = zoom.clientHeight, w = iw * s, h = ih * s;
  x = w <= W ? (W - w) / 2 : Math.min(0, Math.max(W - w, x));
  y = h <= H ? (H - h) / 2 : Math.min(0, Math.max(H - h, y));
};
const fit = () => { const W = zoom.clientWidth, H = zoom.clientHeight; minS = Math.min(W / iw, H / ih); s = minS; x = 0; y = 0; clamp(); apply(); };
const zoomAt = (ns, cx, cy) => { const k = ns / s; x = cx - (cx - x) * k; y = cy - (cy - y) * k; s = ns; clamp(); apply(); };
function openZoom(i) {
  const p = P[i], img = slides[i].querySelector('img');
  iw = p.fw; ih = p.fh;
  zimg.style.width = iw + 'px'; zimg.style.height = ih + 'px';
  zimg.src = img.src; zimg.alt = img.alt;
  if (img.src !== new URL(p.full, location.href).href) { const hi = new Image(); hi.onload = () => { if (!zoom.hidden) zimg.src = p.full; }; hi.src = p.full; }
  zoom.hidden = false; fit();
  document.getElementById('zclose').focus();
}
function closeZoom() { zoom.hidden = true; zimg.removeAttribute('src'); }
track.addEventListener('click', e => { const im = e.target.closest('img[data-i]'); if (im) openZoom(+im.dataset.i); });
document.getElementById('zclose').addEventListener('click', closeZoom);
addEventListener('resize', () => { if (!zoom.hidden) fit(); });

const pts = new Map(); let last = null, lastTap = 0;
zoom.addEventListener('pointerdown', e => {
  if (e.target.closest('button')) return;
  zoom.setPointerCapture(e.pointerId); pts.set(e.pointerId, {x: e.clientX, y: e.clientY}); last = null;
  if (pts.size === 1) { const t = Date.now(); if (t - lastTap < 300) { zoomAt(s > minS * 1.05 ? minS : minS * 3, e.clientX, e.clientY); lastTap = 0; } else lastTap = t; }
});
zoom.addEventListener('pointermove', e => {
  if (!pts.has(e.pointerId)) return;
  pts.set(e.pointerId, {x: e.clientX, y: e.clientY});
  const a = [...pts.values()];
  if (a.length >= 2) {
    const cx = (a[0].x + a[1].x) / 2, cy = (a[0].y + a[1].y) / 2, d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
    if (last && last.d) { x += cx - last.cx; y += cy - last.cy; zoomAt(s * d / last.d, cx, cy); }
    last = {cx, cy, d};
  } else {
    if (last && !last.d) { x += a[0].x - last.cx; y += a[0].y - last.cy; clamp(); apply(); }
    last = {cx: a[0].x, cy: a[0].y, d: 0};
  }
});
const up = e => { pts.delete(e.pointerId); last = null; };
zoom.addEventListener('pointerup', up); zoom.addEventListener('pointercancel', up);
zoom.addEventListener('wheel', e => { e.preventDefault(); zoomAt(s * Math.exp(-e.deltaY / 300), e.clientX, e.clientY); }, {passive: false});

addEventListener('claude:export', e => e.detail?.setRows?.('#track', P.map((p, i) => ({'#': i+1, Title: p.t, Date: p.d, Museum: p.p, Note: p.n, Source: p.src}))));

const start = Math.max(0, P.findIndex(p => '#' + p.k === location.hash));
if (start) slides[start].scrollIntoView({inline: 'center', block: 'nearest'});
setCur(start);
}
