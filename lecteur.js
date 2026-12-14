// Lecteur EPUB Papyrus : ouvre un fichier .epub (livre ou BD) en plein écran.
// Livre : pages tournées par glissement ou boutons, taille, police et fond réglables.
// BD (mise en page fixe) : une page à la fois, mise à l'échelle sans déformation.
const Lecteur = (() => {
  const CSS = `
.lx{position:fixed;inset:0;z-index:50;display:flex;flex-direction:column;background:var(--lx-fond);color:var(--lx-encre);
  font-family:Inter,system-ui,-apple-system,sans-serif;-webkit-user-select:none;user-select:none}
.lx[data-fond=blanc]{--lx-fond:#ffffff;--lx-encre:#1f2433;--lx-barre:#ffffff;--lx-trait:#eef0f5;--lx-doux:#5d6a85;--lx-bouton:#f3f5f9;--lx-ui:#1c2a4e}
.lx[data-fond=papier]{--lx-fond:#fbf5ea;--lx-encre:#3b3226;--lx-barre:#fffaf1;--lx-trait:#efe5d2;--lx-doux:#7c6f5c;--lx-bouton:#f3eadb;--lx-ui:#1c2a4e}
.lx[data-fond=nuit]{--lx-fond:#1f2b47;--lx-encre:#dfe6f5;--lx-barre:#1a2540;--lx-trait:#2c3a5c;--lx-doux:#9eabc8;--lx-bouton:#2a3858;--lx-ui:#eef2fb}
.lx-haut{display:flex;align-items:center;gap:10px;padding:10px 14px;padding-top:max(10px,env(safe-area-inset-top));background:var(--lx-barre);border-bottom:1px solid var(--lx-trait);transition:opacity .2s}
.lx-bas{padding:10px 18px;padding-bottom:max(14px,env(safe-area-inset-bottom));background:var(--lx-barre);border-top:1px solid var(--lx-trait);transition:opacity .2s}
.lx.calme .lx-haut,.lx.calme .lx-bas{opacity:0;pointer-events:none}
.lx-rond{flex:none;width:42px;height:42px;border-radius:12px;border:0;background:var(--lx-bouton);color:var(--lx-ui);font:700 17px Inter,system-ui,sans-serif;cursor:pointer;display:grid;place-items:center}
.lx-rond.aa{background:#2457d6;color:#fff;font:900 17px Nunito,system-ui,sans-serif}
.lx-rond:focus-visible,.lx-fl:focus-visible{outline:3px solid #7ea0f5;outline-offset:2px}
.lx-titre{flex:1;text-align:center;line-height:1.25;min-width:0}
.lx-titre b{display:block;font:800 15px Nunito,system-ui,sans-serif;color:var(--lx-ui);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lx-titre span{display:block;font-size:12px;color:var(--lx-doux);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lx-progres{height:6px;border-radius:9px;background:var(--lx-trait);overflow:hidden}
.lx-progres i{display:block;height:100%;width:0;background:linear-gradient(90deg,#2457d6,#4f7cf0);border-radius:9px;transition:width .2s}
.lx-infos{display:flex;justify-content:space-between;gap:10px;font-size:12.5px;color:var(--lx-doux);margin-top:6px;font-variant-numeric:tabular-nums}
.lx-fleches{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}
.lx-fl{min-height:44px;border:0;border-radius:12px;background:var(--lx-bouton);color:var(--lx-ui);font:600 15px Inter,system-ui,sans-serif;cursor:pointer}
.lx-fl.suiv{background:#e8efff;color:#2457d6}
.lx[data-fond=nuit] .lx-fl.suiv{background:#2457d6;color:#fff}
.lx-cadre{flex:1;position:relative;overflow:hidden;margin:18px 24px 10px;touch-action:pan-y}
.lx-flux{position:absolute;top:0;left:0;will-change:transform;transition:transform .28s ease;color:var(--lx-encre)}
.lx-flux.net{transition:none}
.lx-flux p{margin:0;text-indent:1.4em;text-align:justify;hyphens:auto;-webkit-hyphens:auto}
.lx-flux h1,.lx-flux h2,.lx-flux h3{font-family:Nunito,system-ui,sans-serif;font-weight:900;text-align:center;line-height:1.25;margin:.4em 0 .9em;break-after:avoid}
.lx-flux img,.lx-flux svg{max-width:100%;max-height:var(--lx-h);object-fit:contain;display:block;margin:0 auto;break-inside:avoid}
.lx-fixe{position:absolute;top:0;left:0;transform-origin:0 0;overflow:hidden;background:#fff;box-shadow:0 6px 20px rgba(0,0,0,.15)}
.lx-fixe img{display:block}
.lx-fixe>img:only-child{width:100%;height:100%;object-fit:contain}
.lx-voile{position:absolute;inset:0;background:rgba(28,42,78,.35);z-index:2}
.lx-panneau{position:absolute;left:0;right:0;bottom:0;z-index:3;background:#fff;color:#1c2a4e;border-radius:26px 26px 0 0;padding:10px 20px;padding-bottom:max(26px,env(safe-area-inset-bottom));box-shadow:0 -10px 30px rgba(0,0,0,.12);max-width:560px;margin:0 auto}
.lx-poignee{width:40px;height:5px;border-radius:9px;background:#e3e8f0;margin:0 auto 12px}
.lx-panneau h2{font:900 19px Nunito,system-ui,sans-serif;margin:0 0 6px;text-align:center}
.lx-lab{font-size:13px;font-weight:600;color:#5d6a85;margin:14px 0 8px}
.lx-taille{display:flex;align-items:center;gap:12px}
.lx-taille b{flex:none;width:44px;height:44px;border-radius:12px;background:#f3f5f9;display:grid;place-items:center;font-family:Literata,Georgia,serif;font-weight:400}
.lx-taille input{flex:1;accent-color:#2457d6;height:30px}
.lx-choix{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.lx-choix button{min-height:48px;border:2px solid #e3e8f0;border-radius:14px;background:#fff;color:#1c2a4e;font-size:15px;cursor:pointer}
.lx-choix.polices button[aria-pressed=true]{border-color:#2457d6;background:#e8efff;color:#2457d6}
.lx-choix.fonds button{font:600 13px Inter,system-ui,sans-serif;min-height:52px}
.lx-msg{margin:auto;padding:20px;text-align:center;color:var(--lx-doux)}
@media (prefers-reduced-motion:reduce){.lx-flux,.lx-progres i{transition:none}}`;

  const POLICES = { livre: ['Livre', "Literata, Georgia, serif"], classique: ['Classique', "Georgia, 'Times New Roman', serif"], moderne: ['Moderne', "Inter, system-ui, -apple-system, sans-serif"] };
  const FONDS = { blanc: ['Blanc', '#ffffff', '#1f2433'], papier: ['Papier', '#fbf5ea', '#3b3226'], nuit: ['Nuit bleue', '#1f2b47', '#dfe6f5'] };
  const CARACTERES_PAR_MINUTE = 1300;
  let reglages = { taille: 100, police: 'livre', fond: 'blanc' };
  try { Object.assign(reglages, JSON.parse(localStorage.getItem('papyrus-reglages') || '{}')); } catch (e) {}
  if (!FONDS[reglages.fond]) reglages.fond = 'blanc';
  if (!POLICES[reglages.police]) reglages.police = 'livre';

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
    const doc = xml(L.textes[i], 'application/xhtml+xml');
    const corps = doc.body || doc.getElementsByTagName('body')[0] || doc.documentElement;
    corps.querySelectorAll('script,style,link,iframe,object,embed,form,input,button,meta').forEach(n => n.remove());
    for (const el of corps.querySelectorAll('*')) {
      for (const a of [...el.attributes]) if (/^on/i.test(a.name) || (a.name === 'style' && !L.fixe)) el.removeAttribute(a.name);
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
    const titre = corps.querySelector('h1,h2,h3');
    const div = document.createElement('div');
    div.innerHTML = new XMLSerializer().serializeToString(corps).replace(/^<body[^>]*>|<\/body>$/g, '');
    return { div, W, H, titre: titre ? titre.textContent.replace(/\s+/g, ' ').trim() : '' };
  }

  function mesures() {
    const r = L.cadre.getBoundingClientRect();
    return { w: Math.floor(r.width), h: Math.floor(r.height), gap: 48 };
  }

  async function afficher(chap, position) { // position : 0..1 dans le chapitre, ou 'fin'
    L.chap = chap;
    const { div, W, H, titre } = await contenu(chap);
    if (titre) L.chapitre = titre;
    const m = mesures();
    L.cadre.replaceChildren();
    L.flux = null;
    if (L.fixe) {
      const w0 = W || 600, h0 = H || 800;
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
        fontFamily: POLICES[reglages.police][1], fontSize: (18 * reglages.taille / 100) + 'px', lineHeight: '1.6' });
      flux.style.setProperty('--lx-h', (m.h - 8) + 'px');
      flux.append(...div.childNodes);
      L.cadre.append(flux);
      await Promise.all([...flux.querySelectorAll('img')].map(im => im.decode().catch(() => {})));
      L.nb = Math.max(1, Math.round((flux.scrollWidth + m.gap) / (m.w + m.gap)));
      L.page = position === 'fin' ? L.nb - 1 : Math.min(L.nb - 1, Math.floor((position || 0) * L.nb + 0.0001));
      L.flux = flux;
      // Caractères par page : sert à estimer les pages du livre entier et le temps restant
      L.parPage = Math.max(200, L.longueurs[chap] / L.nb);
      placer();
      requestAnimationFrame(() => flux.classList.remove('net'));
    }
    statut();
  }

  function placer() {
    const m = mesures();
    if (L.flux) L.flux.style.transform = `translateX(${-L.page * (m.w + m.gap)}px)`;
  }

  function memoriser() {
    if (L && L.enAttente && L.options.quandPosition) L.options.quandPosition(L.enAttente.pos, L.enAttente.pourcent);
    if (L) L.enAttente = null;
  }

  function statut() {
    const n = L.spine.length;
    let pourcent, gauche, droite;
    if (L.fixe) {
      pourcent = (L.chap + 1) / n;
      gauche = `Page ${L.chap + 1} sur ${n}`;
      droite = `${Math.round(pourcent * 100)} %`;
    } else {
      const avant = L.longueurs.slice(0, L.chap).reduce((a, b) => a + b, 0);
      const lu = avant + (L.page + 1) / L.nb * L.longueurs[L.chap];
      pourcent = Math.min(1, lu / L.total);
      const pageGlobale = Math.max(1, Math.round(lu / L.parPage));
      const totalPages = Math.max(pageGlobale, Math.round(L.total / L.parPage));
      const minutes = Math.max(0, (L.total - lu) / CARACTERES_PAR_MINUTE);
      const reste = minutes < 1 ? 'fin du livre' : minutes < 60 ? `${Math.round(minutes)} min restantes`
        : `${Math.floor(minutes / 60)} h ${String(Math.round(minutes % 60)).padStart(2, '0')} restantes`;
      gauche = `Page ${pageGlobale} sur ${totalPages}`;
      droite = `${Math.round(pourcent * 100)} % · ${reste}`;
    }
    L.racine.querySelector('.lx-progres i').style.width = (pourcent * 100) + '%';
    L.racine.querySelector('.lx-g').textContent = gauche;
    L.racine.querySelector('.lx-d').textContent = droite;
    L.racine.querySelector('.lx-chap').textContent = L.fixe ? '' : (L.chapitre || '');
    // Mémorise la page atteinte (un peu après, pour ne pas écrire à chaque page tournée vite)
    L.enAttente = { pos: { chap: L.chap, frac: L.fixe ? 0 : L.page / L.nb }, pourcent: Math.round(pourcent * 100) };
    clearTimeout(L.tMem);
    L.tMem = setTimeout(memoriser, 600);
  }

  async function suivante() {
    if (!L || L.occupe) return;
    if (!L.fixe && L.page < L.nb - 1) { L.page++; placer(); return statut(); }
    if (L.chap < L.spine.length - 1) { L.occupe = true; await afficher(L.chap + 1, 0); L.occupe = false; }
  }
  async function precedente() {
    if (!L || L.occupe) return;
    if (!L.fixe && L.page > 0) { L.page--; placer(); return statut(); }
    if (L.chap > 0) { L.occupe = true; await afficher(L.chap - 1, 'fin'); L.occupe = false; }
  }
  async function remettre() { // après un changement de réglage ou de taille d'écran
    if (!L || !L.spine) return;
    await afficher(L.chap, L.fixe ? 0 : L.page / L.nb);
  }

  function enregistrer() { try { localStorage.setItem('papyrus-reglages', JSON.stringify(reglages)); } catch (e) {} }

  function panneau() {
    const voile = document.createElement('div'); voile.className = 'lx-voile'; voile.hidden = true;
    const p = document.createElement('div'); p.className = 'lx-panneau'; p.hidden = true;
    p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Réglages de lecture');
    p.innerHTML = `<div class="lx-poignee"></div><h2>Réglages de lecture</h2>
      <div class="lx-lab">Taille du texte</div>
      <div class="lx-taille"><b style="font-size:14px">A</b><input type="range" min="70" max="220" step="10" aria-label="Taille du texte"><b style="font-size:22px">A</b></div>
      <div class="lx-lab">Police</div><div class="lx-choix polices"></div>
      <div class="lx-lab">Fond</div><div class="lx-choix fonds"></div>`;
    const curseur = p.querySelector('input');
    curseur.value = reglages.taille;
    curseur.addEventListener('change', () => { reglages.taille = +curseur.value; enregistrer(); remettre(); });
    const polices = Object.entries(POLICES).map(([k, [nom, famille]]) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = nom; b.style.fontFamily = famille; b.dataset.v = k;
      b.addEventListener('click', () => { reglages.police = k; enregistrer(); maj(); remettre(); });
      return b;
    });
    const fonds = Object.entries(FONDS).map(([k, [nom, bg, fg]]) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = nom; b.dataset.v = k;
      b.style.background = bg; b.style.color = fg;
      b.addEventListener('click', () => { reglages.fond = k; enregistrer(); L.racine.dataset.fond = k; maj(); });
      return b;
    });
    p.querySelector('.polices').append(...polices);
    p.querySelector('.fonds').append(...fonds);
    function maj() {
      polices.forEach(b => b.setAttribute('aria-pressed', b.dataset.v === reglages.police));
      fonds.forEach(b => {
        const on = b.dataset.v === reglages.fond;
        b.setAttribute('aria-pressed', on);
        b.style.borderColor = on ? '#2457d6' : (b.dataset.v === 'nuit' ? FONDS.nuit[1] : '#e3e8f0');
      });
    }
    maj();
    const basculer = ouvrir => { p.hidden = voile.hidden = !ouvrir; };
    voile.addEventListener('click', e => { e.stopPropagation(); basculer(false); });
    p.addEventListener('click', e => e.stopPropagation());
    return { voile, p, basculer };
  }

  // fichier : Blob ou File de l'EPUB
  // options : { depart: {chap, frac}, quandPosition(pos, pourcent), quandFermeture() }
  async function ouvrir(fichier, options = {}) {
    if (!document.getElementById('lx-style')) {
      const s = document.createElement('style'); s.id = 'lx-style'; s.textContent = CSS; document.head.append(s);
    }
    fermer();
    const racine = document.createElement('div');
    racine.className = 'lx'; racine.dataset.fond = reglages.fond;
    racine.setAttribute('role', 'dialog'); racine.setAttribute('aria-label', 'Lecteur Papyrus');
    racine.innerHTML = `<div class="lx-haut"><button class="lx-rond" data-a="fermer" type="button" aria-label="Fermer le livre">✕</button>
      <div class="lx-titre"><b class="lx-nom">Ouverture…</b><span class="lx-chap"></span></div>
      <button class="lx-rond aa" data-a="aa" type="button" aria-label="Réglages de lecture">Aa</button></div>
      <div class="lx-cadre"><p class="lx-msg">Ouverture du livre…</p></div>
      <div class="lx-bas"><div class="lx-progres"><i></i></div><div class="lx-infos"><span class="lx-g"></span><span class="lx-d"></span></div>
      <div class="lx-fleches"><button class="lx-fl" data-a="prec" type="button">‹ Précédente</button><button class="lx-fl suiv" data-a="suiv" type="button">Suivante ›</button></div></div>`;
    document.body.append(racine);
    document.documentElement.style.overflow = 'hidden';
    L = { racine, options, cadre: racine.querySelector('.lx-cadre'), urls: {}, chap: 0, page: 0, nb: 1, chapitre: '' };
    racine.querySelector('[data-a=fermer]').addEventListener('click', e => { e.stopPropagation(); fermer(); });
    try {
      L.zip = await JSZip.loadAsync(fichier);
      const cont = xml(await L.zip.file('META-INF/container.xml').async('string'));
      const opfChemin = cont.getElementsByTagNameNS('*', 'rootfile')[0].getAttribute('full-path');
      const opf = xml(await L.zip.file(opfChemin).async('string'));
      const items = {};
      for (const it of opf.getElementsByTagNameNS('*', 'item')) items[it.getAttribute('id')] = resoudre(opfChemin, it.getAttribute('href'));
      const spine = [...opf.getElementsByTagNameNS('*', 'itemref')].map(r => items[r.getAttribute('idref')]).filter(c => c && L.zip.file(c));
      L.fixe = [...opf.getElementsByTagNameNS('*', 'meta')].some(m => m.getAttribute('property') === 'rendition:layout' && m.textContent.trim() === 'pre-paginated');
      const t = opf.getElementsByTagNameNS('*', 'title')[0];
      racine.querySelector('.lx-nom').textContent = t ? t.textContent : 'Livre';
      if (!spine.length) throw new Error('aucune page trouvée');
      // Texte de chaque partie, et sa longueur (pour la progression et le temps restant)
      L.textes = await Promise.all(spine.map(c => L.zip.file(c).async('string')));
      L.longueurs = L.textes.map(s => Math.max(1, s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').length));
      L.total = L.longueurs.reduce((a, b) => a + b, 0);
      L.spine = spine;
      const reg = panneau(); racine.append(reg.voile, reg.p);
      if (L.fixe) racine.querySelector('[data-a=aa]').style.visibility = 'hidden';
      racine.querySelector('[data-a=aa]').addEventListener('click', e => { e.stopPropagation(); reg.basculer(reg.p.hidden); });
      const d = options.depart;
      const chap = d && d.chap < spine.length ? d.chap : 0;
      await afficher(chap, d ? d.frac || 0 : 0);
    } catch (err) {
      console.error(err);
      if (!L) return;
      L.cadre.innerHTML = '<p class="lx-msg"></p>';
      L.cadre.firstChild.textContent = 'Ce fichier EPUB n\'a pas pu être ouvert. (' + (err.message || err) + ')';
      return;
    }

    racine.querySelector('[data-a=prec]').addEventListener('click', e => { e.stopPropagation(); precedente(); });
    racine.querySelector('[data-a=suiv]').addEventListener('click', e => { e.stopPropagation(); suivante(); });

    // Gestes : glisser vers la gauche = page suivante ; toucher les bords = tourner ; centre = afficher/masquer les barres
    let x0 = null, y0 = 0;
    L.cadre.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    L.cadre.addEventListener('touchend', e => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      x0 = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { e.preventDefault(); dx < 0 ? suivante() : precedente(); L.swipe = Date.now(); }
    });
    L.cadre.addEventListener('click', e => {
      if (!L || Date.now() - (L.swipe || 0) < 400) return;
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
    L.cache = () => { if (document.visibilityState === 'hidden') memoriser(); };
    document.addEventListener('visibilitychange', L.cache);
  }

  function fermer() {
    if (!L) return;
    clearTimeout(L.tMem);
    memoriser();
    const options = L.options;
    document.removeEventListener('keydown', L.clavier);
    document.removeEventListener('visibilitychange', L.cache);
    window.removeEventListener('resize', L.redim);
    Object.values(L.urls).forEach(u => URL.revokeObjectURL(u));
    L.racine.remove();
    document.documentElement.style.overflow = '';
    L = null;
    if (options.quandFermeture) options.quandFermeture();
  }

  return { ouvrir, fermer };
})();
