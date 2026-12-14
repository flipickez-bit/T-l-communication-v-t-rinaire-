/* ============ Visionneuse commune ============
   - encadre .app dans un iPhone, ajoute barre d'état et indicateur d'accueil
   - navigation entre écrans : [data-go], [data-back], flèches clavier, liste latérale
   - interactions de maquette : [data-choices]/[data-choice], [data-toggle], [data-steps], [data-open]/[data-close], [data-toast]
   - #ecran-<id> : écran affiché ; #apercu-<id> : mode vignette (sans habillage, pour les iframes) */
(function () {
  const C = window.CONCEPTS || [], S = window.SCREENS || [];
  const body = document.body, app = document.getElementById('app');
  const num = body.dataset.n, idx = C.findIndex(c => c.n === num), meta = C[idx] || { n: num, name: '', dir: '', desc: '', pal: [] };
  const extra = window.META || {};
  const ids = S.map(s => s[0]);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const h = location.hash.slice(1);
  const bare = h.startsWith('apercu-');
  let cur = null, stack = [];

  if (window.renderIcons) renderIcons(app);

  /* barre d'état + indicateur d'accueil */
  app.insertAdjacentHTML('afterbegin',
    '<div class="sb" aria-hidden="true"><span class="t">9:41</span><span class="r">' +
    '<svg width="18" height="12" viewBox="0 0 18 12"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5" y="5.5" width="3" height="6.5" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/></svg>' +
    '<svg width="16" height="12" viewBox="0 0 16 12"><path d="M8 2.4c2.3 0 4.4.9 6 2.4l1.2-1.3A10.4 10.4 0 0 0 8 .6 10.4 10.4 0 0 0 .8 3.5L2 4.8a8.6 8.6 0 0 1 6-2.4zm0 3.6c1.3 0 2.5.5 3.5 1.3l1.2-1.3A6.9 6.9 0 0 0 8 4.2a6.9 6.9 0 0 0-4.7 1.8l1.2 1.3c1-.8 2.2-1.3 3.5-1.3zm0 3.5c-.6 0-1.1.2-1.5.6L8 11.8l1.5-1.7c-.4-.4-.9-.6-1.5-.6z"/></svg>' +
    '<svg width="27" height="13" viewBox="0 0 27 13"><rect x=".5" y=".5" width="23" height="12" rx="3.8" fill="none" stroke="currentColor" opacity=".4"/><rect x="2" y="2" width="20" height="9" rx="2.5"/><path d="M25 4.5v4c.8-.3 1.3-1.1 1.3-2s-.5-1.7-1.3-2z" opacity=".5"/></svg>' +
    '</span></div>');
  app.insertAdjacentHTML('beforeend', '<div class="hi" aria-hidden="true"></div><div class="toast" role="status" aria-live="polite"></div>');

  /* habillage de présentation */
  let navBtns = [], mBtns = [];
  if (!bare) {
    document.title = meta.n + ' · ' + meta.name + ' — ' + meta.dir;
    const prev = C[(idx + C.length - 1) % C.length], next = C[(idx + 1) % C.length];
    const arrowL = '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>', arrowR = '<svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg>';
    const gridI = '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/></svg>';
    const wrap = document.createElement('div');
    wrap.innerHTML =
      '<header class="vbar">' +
        '<a class="vbtn cn" href="../../index.html">' + arrowL + 'Les 10 concepts</a>' +
        '<div class="vtitle"><b>' + esc(meta.n) + '</b>' + esc(meta.name) + ' <span>· ' + esc(meta.dir) + '</span></div>' +
        '<button class="vbtn" id="vOv" type="button" aria-pressed="false">' + gridI + 'Les 7 écrans</button>' +
        '<a class="vbtn cn" href="../' + prev.slug + '/index.html" title="Concept précédent : ' + esc(prev.name) + '" aria-label="Concept précédent">' + arrowL + '</a>' +
        '<a class="vbtn cn" href="../' + next.slug + '/index.html" title="Concept suivant : ' + esc(next.name) + '" aria-label="Concept suivant">' + arrowR + '</a>' +
      '</header>' +
      '<div class="vmain">' +
        '<nav class="vnav" aria-label="Écrans"><h3>Écrans</h3><ol>' +
          S.map((s, i) => '<li><button type="button" data-v="' + s[0] + '"><i>' + String(i + 1).padStart(2, '0') + '</i>' + s[1] + '</button></li>').join('') +
        '</ol><p class="vhint"><kbd>←</kbd> <kbd>→</kbd> pour passer d’un écran à l’autre. Tout ce qui est cliquable dans le téléphone fonctionne.</p></nav>' +
        '<div class="vstage"><div class="vphone-wrap"><div class="device"></div></div>' +
          '<div class="vgrid"><div class="row">' + S.map((s, i) =>
            '<figure tabindex="0" data-v="' + s[0] + '"><div class="fr"><iframe loading="lazy" tabindex="-1" title="' + s[1] + '" data-src="index.html#apercu-' + s[0] + '"></iframe></div>' +
            '<figcaption><b>' + String(i + 1).padStart(2, '0') + '</b>' + s[1] + '</figcaption></figure>').join('') + '</div></div>' +
        '</div>' +
        '<aside class="vinfo"><h3>Direction artistique</h3><p class="vname">' + esc(meta.name) + '</p><p class="vdir">' + esc(meta.dir) + '</p>' +
          '<p>' + esc(meta.desc) + '</p>' +
          '<h3>Palette</h3><div class="vsw">' + (meta.pal || []).map(c => '<div style="background:' + c + '"><span>' + c + '</span></div>').join('') + '</div>' +
          '<h3>Typographie</h3><p class="vtype">' + esc(meta.type || '') + '</p>' +
          (extra.principles ? '<h3>Partis pris</h3><ul>' + extra.principles.map(p => '<li>' + esc(p) + '</li>').join('') + '</ul>' : '') +
        '</aside>' +
      '</div>' +
      '<button class="mfab" type="button" aria-haspopup="dialog">' + (extra.standalone ? 'Écrans' : esc(meta.n + ' · ' + meta.name)) + ' ▾</button>' +
      '<div class="msheet" role="dialog" aria-label="Navigation des maquettes"><div class="in"><h4>Écrans</h4>' +
        S.map(s => '<button type="button" data-m="' + s[0] + '">' + s[1] + '</button>').join('') +
        '<h4 class="cn">Concepts</h4><div class="row2 cn"><a href="../' + prev.slug + '/index.html">← ' + esc(prev.name) + '</a><a href="../' + next.slug + '/index.html">' + esc(next.name) + ' →</a></div>' +
        '<a class="cn" href="../../index.html">Retour aux 10 concepts</a></div></div>';
    body.classList.add('viewer');
    if (extra.darkStage) body.classList.add('dark-stage');
    if (extra.standalone) wrap.querySelectorAll('.cn').forEach(e => e.remove());
    while (wrap.firstChild) body.insertBefore(wrap.firstChild, app);
    document.querySelector('.device').appendChild(app);

    navBtns = [...document.querySelectorAll('.vnav button')];
    navBtns.forEach(b => b.addEventListener('click', () => show(b.dataset.v, true)));
    const ov = document.getElementById('vOv');
    ov.addEventListener('click', () => {
      const on = body.classList.toggle('ov');
      ov.classList.toggle('on', on); ov.setAttribute('aria-pressed', on);
      if (on) document.querySelectorAll('.vgrid iframe[data-src]').forEach(f => { f.src = f.dataset.src; f.removeAttribute('data-src'); });
      fit();
    });
    document.querySelectorAll('.vgrid figure').forEach(f => {
      const go = () => { body.classList.remove('ov'); ov.classList.remove('on'); ov.setAttribute('aria-pressed', 'false'); show(f.dataset.v, true); };
      f.addEventListener('click', go);
      f.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });
    const sheet = document.querySelector('.msheet');
    document.querySelector('.mfab').addEventListener('click', () => sheet.classList.add('on'));
    sheet.addEventListener('click', e => { if (e.target === sheet) sheet.classList.remove('on'); });
    mBtns = [...sheet.querySelectorAll('[data-m]')];
    mBtns.forEach(b => b.addEventListener('click', () => { show(b.dataset.m, true); sheet.classList.remove('on'); }));

    document.addEventListener('keydown', e => {
      if (e.target.closest('input,textarea,select,[contenteditable]')) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const i = ids.indexOf(cur), j = (i + (e.key === 'ArrowRight' ? 1 : -1) + ids.length) % ids.length;
        show(ids[j], true);
      }
    });
    window.addEventListener('resize', fit);
  } else {
    body.classList.add('bare');
  }

  /* mise à l'échelle du téléphone */
  function fit() {
    const st = document.querySelector('.vstage'), w = document.querySelector('.vphone-wrap'), d = document.querySelector('.device');
    if (!st || !d) return;
    if (window.innerWidth <= 760) { d.style.transform = ''; return; }
    const s = Math.min(1, (st.clientHeight - 40) / 868, (st.clientWidth - 40) / 414);
    d.style.transform = 'scale(' + s + ')';
    w.style.width = 414 * s + 'px'; w.style.height = 868 * s + 'px';
    document.querySelectorAll('.vgrid .fr').forEach(fr => { const f = fr.querySelector('iframe'); f.style.transform = 'scale(' + fr.clientWidth / 390 + ')'; });
  }

  /* navigation */
  function show(id, push) {
    const el = app.querySelector('.screen[data-screen="' + id + '"]');
    if (!el) return;
    if (push && cur && cur !== id) stack.push(cur);
    app.querySelectorAll('.screen.is-active').forEach(s => s.classList.remove('is-active'));
    el.classList.add('is-active'); el.scrollTop = 0;
    cur = id;
    const tab = el.dataset.tab || id;
    app.dataset.screen = id;
    app.classList.toggle('nav-hidden', el.dataset.nav === 'hide');
    app.querySelectorAll('[data-tab]:not(.screen)').forEach(t => {
      const on = t.dataset.tab === tab; t.classList.toggle('is-on', on);
      if (t.matches('a,button')) on ? t.setAttribute('aria-current', 'page') : t.removeAttribute('aria-current');
    });
    navBtns.forEach(b => b.classList.toggle('on', b.dataset.v === id));
    mBtns.forEach(b => b.classList.toggle('on', b.dataset.m === id));
    if (!bare && push) history.replaceState(null, '', '#ecran-' + id);
    if (window.onScreen) window.onScreen(id, el);
  }
  window.showScreen = show;

  let toastT;
  function toast(msg) {
    const t = app.querySelector('.toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2400);
  }

  function setStep(box, n) {
    const steps = [...box.querySelectorAll('[data-step]')];
    n = Math.max(0, Math.min(steps.length - 1, n));
    steps.forEach((s, i) => s.classList.toggle('is-current', i === n));
    box.dataset.current = n;
    box.style.setProperty('--p', (steps[n].dataset.p !== undefined ? +steps[n].dataset.p : n / Math.max(1, steps.length - 1)));
    box.querySelectorAll('[data-dot]').forEach((d, i) => { d.classList.toggle('is-current', i === n); d.classList.toggle('is-done', i < n); });
    box.querySelectorAll('[data-step-label]').forEach(l => l.textContent = (n + 1) + ' / ' + steps.length);
    const sc = box.closest('.screen'); if (sc) sc.scrollTop = 0;
  }
  app.querySelectorAll('[data-steps]').forEach(b => setStep(b, 0));
  window.setStep = setStep; window.toast = toast;

  /* délégation des interactions */
  app.addEventListener('click', e => {
    const t = e.target.closest('[data-go],[data-back],[data-choice],[data-toggle],[data-next],[data-prev],[data-goto],[data-open],[data-close],[data-toast]');
    if (!t || !app.contains(t)) return;
    if (t.matches('a[href="#"]')) e.preventDefault();
    if (t.dataset.choice !== undefined) {
      const g = t.closest('[data-choices]');
      if (g) g.querySelectorAll('[data-choice]').forEach(c => { c.classList.toggle('is-sel', c === t); c.setAttribute('aria-pressed', c === t); });
    }
    if (t.dataset.toggle !== undefined) { const on = t.classList.toggle('is-sel'); t.setAttribute('aria-pressed', on); }
    const box = t.closest('[data-steps]');
    if (box && t.dataset.next !== undefined) setStep(box, +box.dataset.current + 1);
    if (box && t.dataset.prev !== undefined) setStep(box, +box.dataset.current - 1);
    if (box && t.dataset.goto !== undefined) setStep(box, +t.dataset.goto);
    if (t.dataset.open) { const s = app.querySelector('#' + t.dataset.open); if (s) s.classList.add('is-open'); }
    if (t.dataset.close !== undefined) { const s = t.closest('.sheet'); if (s) s.classList.remove('is-open'); }
    if (t.dataset.toast) toast(t.dataset.toast);
    if (t.dataset.back !== undefined) { const p = stack.pop() || t.dataset.back || 'accueil'; show(p, false); history.replaceState(null, '', bare ? location.hash : '#ecran-' + p); }
    else if (t.dataset.go) {
      app.querySelectorAll('.sheet.is-open').forEach(s => s.classList.remove('is-open'));
      if (t.dataset.reset !== undefined) app.querySelectorAll('[data-steps]').forEach(b => setStep(b, 0));
      show(t.dataset.go, true);
    }
  });
  app.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-go],[data-choice],[data-toggle],[data-open],[data-back]') && !e.target.matches('a,button')) {
      e.preventDefault(); e.target.click();
    }
  });
  app.querySelectorAll('[data-go],[data-choice],[data-toggle],[data-open],[data-back]').forEach(el => {
    if (!el.matches('a,button,input,textarea,select')) { el.setAttribute('tabindex', '0'); el.setAttribute('role', 'button'); }
  });

  const first = h.replace(/^(ecran|apercu)-/, '');
  show(ids.includes(first) ? first : 'accueil', false);
  fit();
  if (document.fonts) document.fonts.ready.then(fit);
})();
