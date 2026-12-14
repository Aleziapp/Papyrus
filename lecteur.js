// Lecteur EPUB intégré : ouvre un fichier .epub (livre ou BD) en plein écran.
// Livre : pages tournées par glissement, taille, police et fond réglables.
// BD (mise en page fixe) : une page à la fois, mise à l'échelle sans déformation.
const Lecteur = (() => {
  const CSS = `
.lx{position:fixed;inset:0;z-index:50;display:flex;flex-direction:column;background:var(--lx-fond);color:var(--lx-encre);
  font-family:system-ui,-apple-system,sans-serif;-webkit-user-select:none;user-select:none;touch-action:pan-y}
.lx[data-fond=clair]{--lx-fond:#ffffff;--lx-encre:#1d1d1f;--lx-doux:#6e6e73;--lx-trait:#e3e3e8}
.lx[data-fond=sepia]{--lx-fond:#f5ecd9;--lx-encre:#4a3a28;--lx-doux:#8a7458;--lx-trait:#e2d4b8}
.lx[data-fond=nuit]{--lx-fond:#121212;--lx-encre:#dcdcdc;--lx-doux:#8e8e93;--lx-trait:#2c2c2e}
.lx-haut,.lx-bas{display:flex;align-items:center;gap:8px;padding:8px 12px;padding-top:max(8px,env(safe-area-inset-top));transition:opacity .2s}
.lx-bas{padding-bottom:max(10px,env(safe-area-inset-bottom));justify-content:center;font-size:13px;color:var(--lx-doux);font-variant-numeric:tabular-nums}
.lx-titre{flex:1;text-align:center;font-size:14px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lx-btn{min-width:44px;min-height:44px;border:0;border-radius:12px;background:transparent;color:var(--lx-encre);font:600 17px system-ui,sans-serif;cursor:pointer}
.lx-btn:focus-visible{outline:3px solid #7ea0f5}
.lx.calme .lx-haut,.lx.calme .lx-bas{opacity:0;pointer-events:none}
.lx-cadre{flex:1;position:relative;overflow:hidden;margin:0 22px}
.lx-flux{position:absolute;top:0;left:0;will-change:transform;transition:transform .28s ease}
.lx-flux.net{transition:none}
.lx-flux p{margin:0;text-indent:1.4em;text-align:justify;hyphens:auto;-webkit-hyphens:auto}
.lx-flux h1,.lx-flux h2,.lx-flux h3{text-align:center;line-height:1.25;margin:1.2em 0 .8em;break-after:avoid}
.lx-flux img,.lx-flux svg{max-width:100%;max-height:var(--lx-h);object-fit:contain;display:block;margin:0 auto;break-inside:avoid}
.lx-flux a{color:inherit}
.lx-fixe{position:absolute;top:0;left:0;transform-origin:0 0;overflow:hidden;background:#fff}
.lx-fixe img{display:block}
.lx-fixe>img:only-child{width:100%;height:100%;object-fit:contain}
.lx-reglages{position:absolute;right:10px;top:calc(56px + env(safe-area-inset-top));width:min(320px,calc(100vw - 20px));
  background:var(--lx-fond);border:1px solid var(--lx-trait);border-radius:18px;padding:14px;box-shadow:0 14px 40px rgba(0,0,0,.25);z-index:2}
.lx-ligne{display:flex;gap:8px;margin:6px 0}
.lx-ligne .lx-btn{flex:1;border:1px solid var(--lx-trait)}
.lx-ligne .lx-btn[aria-pressed=true]{border:2px solid #2457d6}
.lx-pastille{width:44px;height:44px;border-radius:50%;flex:none!important}
.lx-msg{margin:auto;padding:20px;text-align:center;color:var(--lx-doux)}
@media (prefers-reduced-motion:reduce){.lx-flux{transition:none}}`;

  const POLICES = { livre: "Literata, Georgia, serif", classique: "Georgia, 'Times New Roman', serif", moderne: "system-ui, -apple-system, sans-serif" };
  let reglages = { taille: 100, police: 'livre', fond: 'clair' };
  try { Object.assign(reglages, JSON.parse(localStorage.getItem('lecteur-reglages') || '{}')); } catch (e) {}

  let L = null; // état du livre ouvert

  function resoudre(base, rel) {
    try { return decodeURIComponent(new URL(rel, 'http://x/' + base).pathname.slice(1)); } catch (e) { return rel; }
  }
  function xml(texte, type) {
    const d = new DOMParser().parseFromString(texte, type || 'application/xml');
    return d.querySelector('parsererror') ? new DOMParser().parseFromString(texte, 'text/html') : d;
  }
  async function urlImage(chemin) {
    if (L.urls[chemin]) return L.urls[chemin];
    const f = L.zip.file(chemin);
    if (!f) return '';
    const type = /\.png$/i.test(chemin) ? 'image/png' : /\.gif$/i.test(chemin) ? 'image/gif' : /\.svg$/i.test(chemin) ? 'image/svg+xml' : /\.webp$/i.test(chemin) ? 'image/webp' : 'image/jpeg';
    return (L.urls[chemin] = URL.createObjectURL(new Blob([await f.async('uint8array')], { type })));
  }

  // Charge un chapitre et le nettoie (pas de scripts, images chargées depuis le livre)
  async function contenu(i) {
    const chemin = L.spine[i];
    const doc = xml(await L.zip.file(chemin).async('string'), 'application/xhtml+xml');
    const corps = doc.body || doc.getElementsByTagName('body')[0] || doc.documentElement;
    corps.querySelectorAll('script,style,link,iframe,object,embed,form,input,button,meta').forEach(n => n.remove());
    for (const el of corps.querySelectorAll('*')) {
      for (const a of [...el.attributes]) if (/^on/i.test(a.name) || a.name === 'style' && L.fixe === false) el.removeAttribute(a.name);
      if (el.tagName.toLowerCase() === 'a') el.removeAttribute('href');
    }
    for (const img of corps.querySelectorAll('img')) img.setAttribute('src', await urlImage(resoudre(chemin, img.getAttribute('src') || '')));
    for (const im of corps.getElementsByTagName('image')) {
      const h = im.getAttribute('xlink:href') || im.getAttribute('href') || '';
      const u = await urlImage(resoudre(chemin, h));
      im.setAttribute('href', u); im.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', u);
    }
    const vp = (doc.querySelector('meta[name=viewport]') || {}).content || '';
    const W = +(vp.match(/width\s*=\s*(\d+)/) || [])[1], H = +(vp.match(/height\s*=\s*(\d+)/) || [])[1];
    const div = document.createElement('div');
    div.innerHTML = new XMLSerializer().serializeToString(corps).replace(/^<body[^>]*>|<\/body>$/g, '');
    return { div, W, H };
  }

  function mesures() {
    const r = L.cadre.getBoundingClientRect();
    return { w: Math.floor(r.width), h: Math.floor(r.height), gap: 44 };
  }

  async function afficher(chap, position) { // position : 0..1 dans le chapitre, ou 'fin'
    L.chap = chap;
    const { div, W, H } = await contenu(chap);
    const m = mesures();
    L.cadre.replaceChildren();
    if (L.fixe) {
      const w0 = W || 600, h0 = H || 800;
      const img = div.querySelector('img');
      if (img && !W) { await img.decode().catch(() => {}); }
      const page = document.createElement('div');
      page.className = 'lx-fixe';
      page.style.width = w0 + 'px'; page.style.height = h0 + 'px';
      page.append(...div.childNodes);
      const s = Math.min(m.w / w0, m.h / h0);
      page.style.transform = `translate(${(m.w - w0 * s) / 2}px,${(m.h - h0 * s) / 2}px) scale(${s})`;
      L.cadre.append(page);
      L.page = 0; L.nb = 1;
    } else {
      const flux = document.createElement('div');
      flux.className = 'lx-flux net';
      Object.assign(flux.style, { width: m.w + 'px', height: m.h + 'px', columnWidth: m.w + 'px', columnGap: m.gap + 'px', columnFill: 'auto',
        fontFamily: POLICES[reglages.police], fontSize: (18 * reglages.taille / 100) + 'px', lineHeight: '1.6' });
      flux.style.setProperty('--lx-h', (m.h - 8) + 'px');
      flux.append(...div.childNodes);
      L.cadre.append(flux);
      await Promise.all([...flux.querySelectorAll('img')].map(im => im.decode().catch(() => {})));
      L.nb = Math.max(1, Math.round((flux.scrollWidth + m.gap) / (m.w + m.gap)));
      L.page = position === 'fin' ? L.nb - 1 : Math.min(L.nb - 1, Math.floor((position || 0) * L.nb));
      L.flux = flux;
      placer();
      requestAnimationFrame(() => flux.classList.remove('net'));
    }
    statut();
  }

  function placer() {
    const m = mesures();
    if (L.flux) L.flux.style.transform = `translateX(${-L.page * (m.w + m.gap)}px)`;
  }
  function statut() {
    const n = L.spine.length;
    L.bas.textContent = L.fixe ? `Page ${L.chap + 1} sur ${n}`
      : `Page ${L.page + 1} sur ${L.nb} · ${Math.round((L.chap + (L.page + 1) / L.nb) / n * 100)} % du livre`;
  }

  async function suivante() {
    if (L.occupe) return;
    if (!L.fixe && L.page < L.nb - 1) { L.page++; placer(); return statut(); }
    if (L.chap < L.spine.length - 1) { L.occupe = true; await afficher(L.chap + 1, 0); L.occupe = false; }
  }
  async function precedente() {
    if (L.occupe) return;
    if (!L.fixe && L.page > 0) { L.page--; placer(); return statut(); }
    if (L.chap > 0) { L.occupe = true; await afficher(L.chap - 1, 'fin'); L.occupe = false; }
  }
  async function remettre() { // après un changement de réglage ou de taille d'écran
    if (!L) return;
    const pos = L.fixe ? 0 : L.page / L.nb;
    await afficher(L.chap, pos);
  }

  function enregistrer() { try { localStorage.setItem('lecteur-reglages', JSON.stringify(reglages)); } catch (e) {} }

  function panneau() {
    const p = document.createElement('div');
    p.className = 'lx-reglages'; p.hidden = true;
    const ligne = (boutons) => { const d = document.createElement('div'); d.className = 'lx-ligne'; d.append(...boutons); return d; };
    const btn = (texte, action, opts = {}) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'lx-btn ' + (opts.cls || '');
      b.textContent = texte; if (opts.label) b.setAttribute('aria-label', opts.label);
      if (opts.style) Object.assign(b.style, opts.style);
      b.addEventListener('click', e => { e.stopPropagation(); action(); maj(); }); return b;
    };
    const petit = btn('A−', () => { reglages.taille = Math.max(70, reglages.taille - 10); enregistrer(); remettre(); }, { label: 'Texte plus petit', style: { fontSize: '15px' } });
    const grand = btn('A+', () => { reglages.taille = Math.min(220, reglages.taille + 10); enregistrer(); remettre(); }, { label: 'Texte plus grand', style: { fontSize: '21px' } });
    const polices = Object.keys(POLICES).map(k => btn(k[0].toUpperCase() + k.slice(1), () => { reglages.police = k; enregistrer(); remettre(); }, { style: { fontFamily: POLICES[k], fontWeight: 400 } }));
    polices.forEach((b, i) => b.dataset.v = Object.keys(POLICES)[i]);
    const fonds = [['clair', '#ffffff'], ['sepia', '#f5ecd9'], ['nuit', '#121212']].map(([k, c]) => {
      const b = btn('', () => { reglages.fond = k; enregistrer(); L.racine.dataset.fond = k; }, { cls: 'lx-pastille', label: 'Fond ' + k, style: { background: c } });
      b.dataset.v = k; return b;
    });
    p.append(ligne([petit, grand]), ligne(polices), ligne(fonds));
    function maj() {
      polices.forEach(b => b.setAttribute('aria-pressed', b.dataset.v === reglages.police));
      fonds.forEach(b => b.setAttribute('aria-pressed', b.dataset.v === reglages.fond));
    }
    maj();
    p.addEventListener('click', e => e.stopPropagation());
    return p;
  }

  async function ouvrir(fichier) {
    if (!document.getElementById('lx-style')) {
      const s = document.createElement('style'); s.id = 'lx-style'; s.textContent = CSS; document.head.append(s);
    }
    fermer();
    const racine = document.createElement('div');
    racine.className = 'lx'; racine.dataset.fond = reglages.fond;
    racine.setAttribute('role', 'dialog'); racine.setAttribute('aria-label', 'Lecteur');
    racine.innerHTML = `<div class="lx-haut"><button class="lx-btn" data-a="fermer" aria-label="Fermer le livre">✕</button>
      <div class="lx-titre">Ouverture…</div><button class="lx-btn" data-a="aa" aria-label="Réglages du texte">Aa</button></div>
      <div class="lx-cadre"><p class="lx-msg">Ouverture du livre…</p></div><div class="lx-bas"></div>`;
    document.body.append(racine);
    document.documentElement.style.overflow = 'hidden';
    L = { racine, cadre: racine.querySelector('.lx-cadre'), bas: racine.querySelector('.lx-bas'), urls: {}, chap: 0, page: 0, nb: 1 };
    try {
      L.zip = await JSZip.loadAsync(fichier);
      const cont = xml(await L.zip.file('META-INF/container.xml').async('string'));
      const opfChemin = cont.getElementsByTagNameNS('*', 'rootfile')[0].getAttribute('full-path');
      const opf = xml(await L.zip.file(opfChemin).async('string'));
      const items = {};
      for (const it of opf.getElementsByTagNameNS('*', 'item')) items[it.getAttribute('id')] = resoudre(opfChemin, it.getAttribute('href'));
      L.spine = [...opf.getElementsByTagNameNS('*', 'itemref')].map(r => items[r.getAttribute('idref')]).filter(c => c && L.zip.file(c));
      L.fixe = [...opf.getElementsByTagNameNS('*', 'meta')].some(m => m.getAttribute('property') === 'rendition:layout' && m.textContent.trim() === 'pre-paginated');
      const t = opf.getElementsByTagNameNS('*', 'title')[0];
      racine.querySelector('.lx-titre').textContent = t ? t.textContent : 'Livre';
      if (!L.spine.length) throw new Error('aucune page trouvée');
      const reg = panneau(); racine.append(reg);
      if (L.fixe) racine.querySelector('[data-a=aa]').style.visibility = 'hidden';
      racine.querySelector('[data-a=aa]').addEventListener('click', e => { e.stopPropagation(); reg.hidden = !reg.hidden; });
      await afficher(0, 0);
    } catch (err) {
      console.error(err);
      L.cadre.innerHTML = '<p class="lx-msg"></p>';
      L.cadre.firstChild.textContent = 'Ce fichier EPUB n\'a pas pu être ouvert. (' + (err.message || err) + ')';
    }
    racine.querySelector('[data-a=fermer]').addEventListener('click', e => { e.stopPropagation(); fermer(); });

    // Gestes : glisser vers la gauche = page suivante ; toucher les bords = tourner ; centre = afficher/masquer les barres
    let x0 = null, y0 = 0;
    L.cadre.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    L.cadre.addEventListener('touchend', e => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      x0 = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { e.preventDefault(); dx < 0 ? suivante() : precedente(); L.swipe = Date.now(); }
    });
    racine.addEventListener('click', e => {
      if (!L || Date.now() - (L.swipe || 0) < 400) return;
      const reg = racine.querySelector('.lx-reglages');
      if (reg && !reg.hidden) { reg.hidden = true; return; }
      const x = e.clientX / window.innerWidth;
      if (x < 0.3) precedente(); else if (x > 0.7) suivante(); else racine.classList.toggle('calme');
    });
    L.clavier = e => {
      if (e.key === 'ArrowRight' || e.key === ' ') suivante();
      else if (e.key === 'ArrowLeft') precedente();
      else if (e.key === 'Escape') fermer();
    };
    document.addEventListener('keydown', L.clavier);
    L.redim = () => { clearTimeout(L.t); L.t = setTimeout(remettre, 200); };
    window.addEventListener('resize', L.redim);
  }

  function fermer() {
    if (!L) return;
    document.removeEventListener('keydown', L.clavier);
    window.removeEventListener('resize', L.redim);
    Object.values(L.urls).forEach(u => URL.revokeObjectURL(u));
    L.racine.remove();
    document.documentElement.style.overflow = '';
    L = null;
  }

  return { ouvrir, fermer };
})();
