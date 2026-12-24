(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  // Live television static, shown only where the sky mask lets it through.
  const cv = document.getElementById('static'), g = cv.getContext('2d');
  const frame = g.createImageData(cv.width, cv.height), px = new Uint32Array(frame.data.buffer);
  const dlg = document.getElementById('resume');
  let band = 0;
  function snow() {
    band = (band + 3) % cv.height;
    for (let y = 0, i = 0; y < cv.height; y++) {
      const lift = Math.abs(y - band) < 9 ? 34 : 0;
      for (let x = 0; x < cv.width; x++, i++) {
        const v = (Math.random() * 190 + 30 + lift) | 0;
        px[i] = 0xff000000 | (v << 16) | (v << 8) | v;
      }
    }
    g.putImageData(frame, 0, 0);
  }
  snow();
  setInterval(() => { if (!still.matches && !document.hidden && !dlg.open) snow(); }, 80);

  // The résumé, printed out a line at a time.
  const screen = document.getElementById('screen');
  let timer = 0;
  const lines = () => screen.querySelectorAll('p, h2, h3, h4, li');
  function finish() {
    clearInterval(timer);
    lines().forEach(n => n.classList.remove('wait'));
  }
  function open() {
    if (dlg.open) return;
    dlg.showModal();
    dlg.scrollTop = 0;
    finish();
    if (still.matches || dlg.classList.contains('plain')) return;
    const queue = [...lines()];
    queue.forEach(n => n.classList.add('wait'));
    timer = setInterval(() => {
      const n = queue.shift();
      if (n) n.classList.remove('wait'); else clearInterval(timer);
    }, 55);
  }
  document.getElementById('open').addEventListener('click', e => { e.preventDefault(); open(); });
  document.getElementById('close').addEventListener('click', () => dlg.close());
  dlg.addEventListener('close', () => {
    finish();
    if (location.hash === '#resume') history.replaceState(null, '', location.pathname + location.search);
  });
  dlg.addEventListener('pointerdown', finish);
  dlg.addEventListener('keydown', finish);
  dlg.addEventListener('wheel', finish, { passive: true });
  addEventListener('beforeprint', finish);
  const plain = document.getElementById('plain');
  plain.addEventListener('click', () => {
    finish();
    plain.setAttribute('aria-pressed', String(dlg.classList.toggle('plain')));
    plain.textContent = dlg.classList.contains('plain') ? 'Retro version' : 'Plain version';
  });
  if (location.hash === '#resume') open();
})();
