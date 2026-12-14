// Lecteur EPUB Papyrus : ouvre un fichier .epub (livre ou BD) en plein écran.
// Téléphone : une page à la fois, glissement ou boutons pour tourner.
// Ordinateur : livre ouvert sur une ou deux pages (au choix de la lectrice), clic gauche = page précédente,
// clic droit = page suivante, flèches du clavier. La page se tourne comme dans un vrai livre, avec un bruit
// de papier (qu'on peut couper).
const Lecteur = (() => {
  const CSS = `
.lx{position:fixed;inset:0;z-index:50;display:flex;flex-direction:column;background:var(--lx-fond);color:var(--lx-encre);
  font-family:Inter,system-ui,-apple-system,sans-serif;-webkit-user-select:none;user-select:none}
.lx[data-fond=blanc]{--lx-fond:#ffffff;--lx-papier:#ffffff;--lx-encre:#1f2433;--lx-barre:#ffffff;--lx-trait:#eef0f5;--lx-doux:#5d6a85;--lx-bouton:#f3f5f9;--lx-ui:#1c2a4e;--lx-bureau:radial-gradient(ellipse at 50% 40%,#eef2fa,#dfe5f1)}
.lx[data-fond=papier]{--lx-fond:#fbf5ea;--lx-papier:#fbf5ea;--lx-encre:#3b3226;--lx-barre:#fffaf1;--lx-trait:#efe5d2;--lx-doux:#7c6f5c;--lx-bouton:#f3eadb;--lx-ui:#1c2a4e;--lx-bureau:radial-gradient(ellipse at 50% 40%,#f1ebdf,#e2d8c6)}
.lx[data-fond=nuit]{--lx-fond:#1f2b47;--lx-papier:#24314f;--lx-encre:#dfe6f5;--lx-barre:#1a2540;--lx-trait:#2c3a5c;--lx-doux:#9eabc8;--lx-bouton:#2a3858;--lx-ui:#eef2fb;--lx-bureau:radial-gradient(ellipse at 50% 40%,#1d2846,#121a30)}
.lx-haut{display:flex;align-items:center;gap:10px;padding:10px 14px;padding-top:max(10px,env(safe-area-inset-top));background:var(--lx-barre);border-bottom:1px solid var(--lx-trait);transition:opacity .2s}
.lx-bas{padding:10px 18px;padding-bottom:max(14px,env(safe-area-inset-bottom));background:var(--lx-barre);border-top:1px solid var(--lx-trait);transition:opacity .2s}
.lx.calme .lx-haut,.lx.calme .lx-bas{opacity:0;pointer-events:none}
.lx-marque{display:none;align-items:center;gap:10px;font:900 20px Nunito,system-ui,sans-serif;color:var(--lx-ui);padding-right:14px;border-right:1px solid var(--lx-trait)}
.lx-rond{flex:none;width:42px;height:42px;border-radius:12px;border:0;background:var(--lx-bouton);color:var(--lx-ui);font:700 17px Inter,system-ui,sans-serif;cursor:pointer;display:grid;place-items:center}
.lx-rond.aa{background:#2457d6;color:#fff;font:900 17px Nunito,system-ui,sans-serif}
.lx-texte{display:none;height:40px;padding:0 14px;border-radius:12px;border:0;background:var(--lx-bouton);color:var(--lx-ui);font:600 14px Inter,system-ui,sans-serif;cursor:pointer;align-items:center;gap:6px}
.lx-rond:focus-visible,.lx-fl:focus-visible,.lx-texte:focus-visible{outline:3px solid #7ea0f5;outline-offset:2px}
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
.lx-scene{flex:1;display:flex;position:relative;min-height:0}
.lx-cote{display:none}
.lx-livre{flex:1;position:relative;min-width:0}
.lx-cadre{position:absolute;inset:18px 24px 10px;overflow:hidden;touch-action:pan-y}
.lx-num,.lx-ruban,.lx-aide{display:none}
.lx-flux{position:absolute;top:0;left:0;will-change:transform;transition:transform .28s ease;color:var(--lx-encre)}
.lx-flux.net{transition:none}
.lx-flux p{margin:0;text-indent:1.4em;text-align:justify;hyphens:auto;-webkit-hyphens:auto}
.lx-flux h1,.lx-flux h2,.lx-flux h3{font-family:Nunito,system-ui,sans-serif;font-weight:900;text-align:center;line-height:1.25;margin:.4em 0 .9em;break-after:avoid}
.lx-flux img,.lx-flux svg{max-width:100%;max-height:var(--lx-h);object-fit:contain;display:block;margin:0 auto;break-inside:avoid}
.lx-fixe{position:absolute;top:0;left:0;transform-origin:0 0;overflow:hidden;background:#fff;box-shadow:0 6px 20px rgba(0,0,0,.15)}
.lx-fixe img{display:block}
.lx-fixe>img:only-child{width:100%;height:100%;object-fit:contain}
.lx-voile{position:absolute;inset:0;background:rgba(28,42,78,.35);z-index:2}
.lx-panneau{position:absolute;left:0;right:0;bottom:0;z-index:3;background:#fff;color:#1c2a4e;border-radius:26px 26px 0 0;padding:10px 20px;padding-bottom:max(26px,env(safe-area-inset-bottom));box-shadow:0 -10px 30px rgba(0,0,0,.12);max-width:560px;margin:0 auto;max-height:80vh;overflow:auto}
.lx-poignee{width:40px;height:5px;border-radius:9px;background:#e3e8f0;margin:0 auto 12px}
.lx-panneau h2{font:900 19px Nunito,system-ui,sans-serif;margin:0 0 6px;text-align:center}
.lx-lab{font-size:13px;font-weight:600;color:#5d6a85;margin:14px 0 8px}
.lx-note{font-size:12.5px;color:#5d6a85;margin:6px 0 0}
.lx-taille{display:flex;align-items:center;gap:12px}
.lx-taille b{flex:none;width:44px;height:44px;border-radius:12px;background:#f3f5f9;display:grid;place-items:center;font-family:Literata,Georgia,serif;font-weight:400}
.lx-taille input{flex:1;accent-color:#2457d6;height:30px}
.lx-choix{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.lx-choix button{min-height:46px;border:2px solid #e3e8f0;border-radius:14px;background:#fff;color:#1c2a4e;font-size:15px;cursor:pointer}
.lx-choix.polices button[aria-pressed=true],.lx-choix.vues button[aria-pressed=true]{border-color:#2457d6;background:#e8efff;color:#2457d6}
.lx-choix.vues button{font:500 14px Inter,system-ui,sans-serif}
.lx-choix.fonds button{font:600 13px Inter,system-ui,sans-serif;min-height:50px}
.lx-bloc-vue{display:none}
.lx-chaps{list-style:none;margin:0;padding:0}
.lx-chaps button{display:block;width:100%;text-align:left;border:0;background:none;padding:12px 10px;border-radius:12px;font:500 15px Inter,system-ui,sans-serif;color:#1c2a4e;cursor:pointer}
.lx-chaps button:hover{background:#f3f5f9}
.lx-chaps button[aria-current=true]{background:#e8efff;color:#2457d6;font-weight:600}
.lx-msg{margin:auto;padding:20px;text-align:center;color:var(--lx-doux)}
.lx-cadre>.lx-msg{position:absolute;inset:0;display:grid;place-items:center}

/* ---------- Écran large (ordinateur) ---------- */
.lx.large{background:var(--lx-bureau)}
.lx.large .lx-haut{padding:12px 28px}
.lx.large .lx-marque{display:flex}
.lx.large [data-a=fermer]{display:none}
.lx.large .lx-texte{display:flex}
.lx.large .lx-titre{text-align:left}
.lx.large .lx-titre b{font-size:16px}
.lx.large [data-a=chapitres].lx-rond{display:none}
.lx.large .lx-scene{align-items:center;justify-content:center;gap:26px;padding:26px 30px 14px}
.lx.large .lx-cote{display:grid;place-items:center;flex:none;width:54px;height:54px;border-radius:50%;border:0;background:#fff;color:#2457d6;font-size:26px;cursor:pointer;box-shadow:0 6px 18px rgba(28,42,78,.15)}
.lx.large .lx-cote:hover{background:#e8efff}
.lx.large .lx-cote:disabled{opacity:.35;cursor:default}
.lx.large .lx-livre{flex:none;height:100%;max-height:820px;background:var(--lx-papier);border-radius:6px;box-shadow:0 30px 60px rgba(28,42,78,.25),0 0 0 1px rgba(28,42,78,.06)}
.lx.large .lx-livre.deux{aspect-ratio:1.42;max-width:calc(100% - 160px)}
.lx.large .lx-livre.un{aspect-ratio:.72;max-width:calc(100% - 160px)}
.lx.large .lx-livre.deux::after{content:"";position:absolute;left:50%;top:0;bottom:0;width:60px;margin-left:-30px;pointer-events:none;
  background:linear-gradient(90deg,transparent,rgba(28,42,78,.08) 46%,rgba(28,42,78,.16) 50%,rgba(28,42,78,.08) 54%,transparent)}
.lx.large .lx-livre.fixe{background:none;box-shadow:none;aspect-ratio:auto;width:calc(100% - 160px);max-height:none}
.lx.large .lx-livre.fixe::after{display:none}
.lx.large .lx-cadre{inset:46px 52px 44px}
.lx.large .lx-livre.fixe .lx-cadre{inset:0}
.lx.large .lx-num{display:block;position:absolute;bottom:16px;font:500 12px Inter,system-ui,sans-serif;color:var(--lx-doux);text-align:center;width:50%}
.lx.large .lx-num.g{left:0}.lx.large .lx-num.d{right:0}
.lx.large .lx-livre.un .lx-num.g{width:100%}
.lx.large .lx-livre.un .lx-num.d,.lx.large .lx-livre.fixe .lx-num{display:none}
.lx.large .lx-ruban{display:block;position:absolute;top:-6px;right:16px;width:22px;height:70px;background:#e5484d;clip-path:polygon(0 0,100% 0,100% 100%,50% 82%,0 100%);z-index:1;pointer-events:none}
.lx.large .lx-livre.fixe .lx-ruban{display:none}
.lx.large .lx-aide{display:block;position:absolute;bottom:0;left:50%;transform:translateX(-50%);background:rgba(28,42,78,.88);color:#fff;font-size:13px;padding:8px 14px;border-radius:99px;white-space:nowrap;transition:opacity .6s;z-index:1;pointer-events:none}
.lx.large .lx-aide.parti{opacity:0}
.lx.large .lx-aide kbd{background:rgba(255,255,255,.2);border-radius:5px;padding:1px 6px;font:600 12px Inter,system-ui,sans-serif;margin:0 2px}
.lx.large .lx-bas{display:flex;align-items:center;gap:16px;background:none;border:0;padding:6px 28px 18px}
.lx.large .lx-progres{flex:1;order:2;background:rgba(28,42,78,.12)}
.lx.large .lx-infos{display:contents}
.lx.large .lx-g{order:1}.lx.large .lx-d{order:3}
.lx.large .lx-fleches{display:none}
.lx.large .lx-panneau{left:auto;right:20px;top:70px;bottom:auto;width:340px;border-radius:20px;box-shadow:0 20px 50px rgba(28,42,78,.25);padding:20px;margin:0}
.lx.large .lx-poignee{display:none}
.lx.large .lx-panneau h2{text-align:left}
.lx.large .lx-voile{background:transparent}
.lx.large .lx-bloc-vue{display:block}
.lx-choix.vues,.lx-choix.sons{grid-template-columns:repeat(2,minmax(0,1fr))}
.lx-choix.sons button{font:500 14px Inter,system-ui,sans-serif}
.lx-choix.sons button[aria-pressed=true]{border-color:#2457d6;background:#e8efff;color:#2457d6}

/* ---------- Page qui se tourne (ordinateur) ---------- */
.lx.large .lx-livre{perspective:2600px}
.lx.large .lx-flux{transition:none}
.lx-cache,.lx-feuille{position:absolute;top:0;bottom:0;pointer-events:none}
.lx-feuille{z-index:2;transform-style:preserve-3d}
.lx-face{position:absolute;inset:0;overflow:hidden;background:var(--lx-papier);backface-visibility:hidden;-webkit-backface-visibility:hidden}
.lx-cache{overflow:hidden;background:var(--lx-papier)}
.lx-face.dos{transform:rotateY(180deg)}
.lx-instant{position:absolute;top:0;bottom:0}
.lx-instant .lx-num{display:block}
.lx-ombre{position:absolute;inset:0;opacity:0}
.lx-face.d .lx-ombre{background:linear-gradient(90deg,rgba(28,42,78,.35),rgba(28,42,78,.06) 40%,transparent)}
.lx-face.g .lx-ombre{background:linear-gradient(270deg,rgba(28,42,78,.35),rgba(28,42,78,.06) 40%,transparent)}
.lx-face.d{border-radius:0 6px 6px 0;box-shadow:inset 18px 0 24px -18px rgba(28,42,78,.3)}
.lx-face.g{border-radius:6px 0 0 6px;box-shadow:inset -18px 0 24px -18px rgba(28,42,78,.3)}
.lx-livre.un .lx-face{border-radius:6px;box-shadow:0 0 0 1px rgba(28,42,78,.06)}
@media (prefers-reduced-motion:reduce){.lx-flux,.lx-progres i,.lx-aide{transition:none}}`;

  const POLICES = { livre: ['Livre', "Literata, Georgia, serif"], classique: ['Classique', "Georgia, 'Times New Roman', serif"], moderne: ['Moderne', "Inter, system-ui, -apple-system, sans-serif"] };
  const FONDS = { blanc: ['Blanc', '#ffffff', '#1f2433'], papier: ['Papier', '#fbf5ea', '#3b3226'], nuit: ['Nuit bleue', '#1f2b47', '#dfe6f5'] };
  const VUES = { '1': '1 page', '2': '2 pages' };
  const CARACTERES_PAR_MINUTE = 1300;
  const LARGEUR_ORDINATEUR = 900;      // en dessous : présentation téléphone
  const DUREE_PAGE = 700;              // temps pour tourner une page (millisecondes)
  let reglages = { taille: 100, police: 'livre', fond: 'blanc', affichage: '2', son: true };
  try { Object.assign(reglages, JSON.parse(localStorage.getItem('papyrus-reglages') || '{}')); } catch (e) {}
  if (!FONDS[reglages.fond]) reglages.fond = 'blanc';
  if (!POLICES[reglages.police]) reglages.police = 'livre';
  if (!VUES[reglages.affichage]) reglages.affichage = '2';   // l'ancien « Défilement » redevient 2 pages
  const mouvementReduit = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const souris = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;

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

  // Charge une partie du livre et la nettoie (pas de scripts, images chargées depuis le livre)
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
    const div = document.createElement('div');
    div.innerHTML = new XMLSerializer().serializeToString(corps).replace(/^<body[^>]*>|<\/body>$/g, '');
    return { div, W, H };
  }

  function tailleTexte() { return 18 * reglages.taille / 100; }

  // Quel affichage utiliser maintenant : 'un' ou 'deux'. Sur ordinateur, c'est la lectrice qui choisit,
  // même si le texte est très grand.
  function choisirMode() {
    if (!L.large) return 'un';
    return reglages.affichage === '1' ? 'un' : 'deux';
  }

  function mesures() {
    const r = L.cadre.getBoundingClientRect();
    return { w: Math.floor(r.width), h: Math.floor(r.height), gap: L.mode === 'deux' ? 104 : 48 };
  }

  // Pages d'une double page de BD : la couverture seule, puis 2-3, 4-5…
  function doublePage(i) {
    if (i === 0) return [0];
    const debut = i % 2 === 1 ? i : i - 1;
    return debut + 1 < L.spine.length ? [debut, debut + 1] : [debut];
  }

  async function pageFixe(i, x, y, wMax, hMax) {
    const { div, W, H } = await contenu(i);
    const w0 = W || 600, h0 = H || 800;
    const page = document.createElement('div');
    page.className = 'lx-fixe';
    page.style.width = w0 + 'px'; page.style.height = h0 + 'px';
    page.append(...div.childNodes);
    const s = Math.min(wMax / w0, hMax / h0);
    return { page, w0, h0, s };
  }

  async function afficher(chap, position) { // position : 0..1 dans la partie, ou 'fin'
    L.mode = choisirMode();
    L.livre.className = 'lx-livre ' + L.mode + (L.fixe ? ' fixe' : '');
    L.chap = chap;
    const m = mesures();
    L.flux = null;
    if (L.fixe) {
      const pages = L.mode === 'deux' ? doublePage(chap) : [chap];
      L.pagesVisibles = pages;
      const largeurUne = L.mode === 'deux' ? m.w / 2 : m.w;
      const rendus = await Promise.all(pages.map(i => pageFixe(i, 0, 0, largeurUne, m.h)));
      L.cadre.replaceChildren();
      const s = Math.min(...rendus.map(r => r.s));
      const totalL = rendus.reduce((a, r) => a + r.w0 * s, 0);
      let x = (m.w - totalL) / 2;
      if (L.mode === 'deux' && pages[0] === 0) x = m.w / 2;   // la couverture seule, à droite comme dans un vrai livre
      for (const r of rendus) {
        r.page.style.transform = `translate(${x}px,${(m.h - r.h0 * s) / 2}px) scale(${s})`;
        L.cadre.append(r.page);
        x += r.w0 * s;
      }
      L.chap = pages[0]; L.page = 0; L.nb = 1;
    } else {
      const { div } = await contenu(chap);
      L.cadre.replaceChildren();
      const flux = document.createElement('div');
      flux.className = 'lx-flux net';
      const colonne = L.mode === 'deux' ? (m.w - m.gap) / 2 : m.w;
      Object.assign(flux.style, { fontFamily: POLICES[reglages.police][1], fontSize: tailleTexte() + 'px', lineHeight: '1.6',
        width: m.w + 'px', height: m.h + 'px', columnWidth: colonne + 'px', columnGap: m.gap + 'px', columnFill: 'auto' });
      flux.style.setProperty('--lx-h', (m.h - 8) + 'px');
      flux.append(...div.childNodes);
      L.cadre.append(flux);
      L.flux = flux;
      await Promise.all([...flux.querySelectorAll('img')].map(im => im.decode().catch(() => {})));
      L.cols = Math.max(1, Math.round((flux.scrollWidth + m.gap) / (colonne + m.gap)));
      const parVue = L.mode === 'deux' ? 2 : 1;
      L.nb = Math.ceil(L.cols / parVue);
      const c = position === 'fin' ? L.cols - 1 : Math.min(L.cols - 1, Math.floor((position || 0) * L.cols + 0.0001));
      L.page = Math.floor(c / parVue);
      placer();
      L.parPage = Math.max(200, L.longueurs[chap] / L.cols);
      requestAnimationFrame(() => flux.classList.remove('net'));
    }
    statut();
  }

  function placer() {
    const m = mesures();
    if (L.flux) L.flux.style.transform = `translateX(${-L.page * (m.w + m.gap)}px)`;
  }

  function chapitreCourant() {
    let nom = '';
    for (const c of L.chapitres) if (c.index <= L.chap) nom = c.titre;
    return nom;
  }

  function memoriser() {
    if (L && L.enAttente && L.options.quandPosition) L.options.quandPosition(L.enAttente.pos, L.enAttente.pourcent);
    if (L) L.enAttente = null;
  }

  function premiereColonne() { return L.mode === 'deux' ? L.page * 2 : L.page; }

  function statut() {
    const n = L.spine.length;
    let pourcent, gauche, droite, numG = '', numD = '';
    if (L.fixe) {
      const v = L.pagesVisibles || [L.chap];
      const derniere = v[v.length - 1];
      pourcent = (derniere + 1) / n;
      gauche = v.length > 1 ? `Pages ${v[0] + 1}-${derniere + 1} sur ${n}` : `Page ${v[0] + 1} sur ${n}`;
      droite = `${Math.round(pourcent * 100)} %`;
    } else {
      const avant = L.longueurs.slice(0, L.chap).reduce((a, b) => a + b, 0);
      const base = Math.round(avant / L.parPage);
      const c = premiereColonne();
      const visibles = L.mode === 'deux' ? Math.min(2, L.cols - c) : 1;
      const derniere = c + visibles;   // nombre de pages de la partie lues jusqu'ici
      const lu = avant + derniere / L.cols * L.longueurs[L.chap];
      pourcent = Math.min(1, lu / L.total);
      const totalPages = Math.max(base + L.cols, Math.round(L.total / L.parPage));
      const p1 = base + c + 1;
      gauche = visibles > 1 ? `Pages ${p1}-${p1 + 1} sur ${totalPages}` : `Page ${p1} sur ${totalPages}`;
      numG = String(p1); numD = visibles > 1 ? String(p1 + 1) : '';
      const minutes = Math.max(0, (L.total - lu) / CARACTERES_PAR_MINUTE);
      const reste = minutes < 1 ? 'fin du livre' : minutes < 60 ? `${Math.round(minutes)} min restantes`
        : `${Math.floor(minutes / 60)} h ${String(Math.round(minutes % 60)).padStart(2, '0')} restantes`;
      droite = `${Math.round(pourcent * 100)} % · ${reste}`;
    }
    const q = s => L.racine.querySelector(s);
    q('.lx-progres i').style.width = (pourcent * 100) + '%';
    q('.lx-g').textContent = gauche;
    q('.lx-d').textContent = droite;
    q('.lx-num.g').textContent = numG;
    q('.lx-num.d').textContent = numD;
    const chap = L.fixe ? '' : chapitreCourant();
    q('.lx-chap').textContent = L.large && L.auteur ? [L.auteur, chap].filter(Boolean).join(' · ') : chap;
    const fin = L.fixe ? (L.pagesVisibles || [L.chap]).slice(-1)[0] >= n - 1 : (L.chap >= n - 1 && L.page >= L.nb - 1);
    q('.lx-cote.prec').disabled = L.chap === 0 && L.page === 0;
    q('.lx-cote.suiv').disabled = fin;
    // Mémorise la page atteinte (un peu après, pour ne pas écrire à chaque page tournée vite)
    const frac = L.fixe ? 0 : premiereColonne() / L.cols;
    L.enAttente = { pos: { chap: L.chap, frac }, pourcent: Math.round(pourcent * 100) };
    clearTimeout(L.tMem);
    L.tMem = setTimeout(memoriser, 600);
  }

  // Bruit de papier, fabriqué sur place (pas de fichier audio) : un froissement qui glisse, puis la page qui se pose
  let audio = null;
  function bruitPage() {
    if (!reglages.son) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume();
      const sr = audio.sampleRate, buf = audio.createBuffer(1, Math.floor(sr * 0.6), sr), x = buf.getChannelData(0);
      const pas = Math.floor(sr * 0.007);
      let grain = 1, sourd = 0;
      for (let k = 0; k < x.length; k++) {
        const t = k / sr;
        if (k % pas === 0) grain = 0.45 + Math.random() * 0.55;
        const enveloppe = t < 0.06 ? t / 0.06 : Math.exp(-(t - 0.06) * 7);
        const pose = t > 0.42 ? Math.exp(-(t - 0.42) * 40) * 1.4 : 0;
        sourd = 0.97 * sourd + 0.03 * (Math.random() * 2 - 1);
        x[k] = (Math.random() * 2 - 1) * enveloppe * grain * 0.5 + sourd * pose * 6;
      }
      const src = audio.createBufferSource(); src.buffer = buf;
      const filtre = audio.createBiquadFilter(); filtre.type = 'bandpass'; filtre.Q.value = 0.7;
      filtre.frequency.setValueAtTime(3200, audio.currentTime);
      filtre.frequency.exponentialRampToValueAtTime(900, audio.currentTime + 0.5);
      const volume = audio.createGain(); volume.gain.value = 0.9;
      src.connect(filtre).connect(volume).connect(audio.destination);
      src.start();
    } catch (e) {}
  }

  // Photo de ce qui est affiché dans le livre (texte et numéros de page), pour la feuille qui tourne
  function instantane() {
    const r = L.livre.getBoundingClientRect();
    const d = document.createElement('div');
    d.className = 'lx-instant'; d.style.width = r.width + 'px';
    d.append(L.cadre.cloneNode(true), ...[...L.livre.querySelectorAll(':scope > .lx-num')].map(n => n.cloneNode(true)));
    return d;
  }
  // Un morceau de livre : côté 'g' (moitié gauche), 'd' (moitié droite) ou 'tout' (une seule page)
  function morceau(classe, cote, photo) {
    const r = L.livre.getBoundingClientRect(), moitie = r.width / 2;
    const el = document.createElement('div');
    el.className = classe + (cote === 'tout' ? '' : ' ' + cote);
    el.style.left = cote === 'd' ? moitie + 'px' : '0';
    el.style.width = (cote === 'tout' ? r.width : moitie) + 'px';
    if (photo) { photo.style.left = cote === 'd' ? -moitie + 'px' : '0'; el.append(photo); }
    return el;
  }
  function finirTournage() { if (L && L.tournage) L.tournage(); }

  // Tourne la page comme dans un livre : sens 1 = vers la suivante (de droite à gauche), -1 = vers la précédente
  async function tourner(sens, changer) {
    finirTournage();
    const anime = L.large && !L.fixe && !mouvementReduit;
    const avant = anime ? instantane() : null;
    const repere = L.chap + ':' + L.page;
    L.occupe = true;
    try { await changer(); } finally { L.occupe = false; }
    if (!L || L.chap + ':' + L.page === repere) return;
    bruitPage();
    if (!anime) return;
    const apres = instantane();
    const deux = L.mode === 'deux';
    const feuille = document.createElement('div');
    feuille.className = 'lx-feuille';
    let cache = null, faces;
    if (deux) {
      // Suivante : la page de droite se soulève et vient se poser à gauche. Précédente : l'inverse.
      const depart = sens > 0 ? 'd' : 'g', arrivee = sens > 0 ? 'g' : 'd';
      cache = morceau('lx-cache', arrivee, avant.cloneNode(true));
      Object.assign(feuille.style, { left: depart === 'd' ? '50%' : '0', width: '50%', transformOrigin: depart === 'd' ? 'left center' : 'right center' });
      const recto = morceau('lx-face', depart, avant), verso = morceau('lx-face dos', arrivee, apres);
      recto.style.left = verso.style.left = '0';
      faces = [recto, verso];
    } else {
      // Une page : elle se soulève par la droite et part vers la gauche (ou revient, pour la précédente)
      Object.assign(feuille.style, { left: '0', width: '100%', transformOrigin: 'left center' });
      if (sens < 0) cache = morceau('lx-cache', 'tout', avant);
      const recto = morceau('lx-face', 'tout', sens > 0 ? avant : apres), verso = morceau('lx-face dos', 'tout', null);
      faces = [recto, verso];
    }
    faces.forEach(f => { const o = document.createElement('div'); o.className = 'lx-ombre'; f.append(o); });
    feuille.append(...faces);
    if (cache) L.livre.append(cache);
    L.livre.append(feuille);
    const angle = deux ? (sens > 0 ? -180 : 180) : -180;
    const tours = deux || sens > 0 ? [0, angle] : [angle, 0];
    const temps = { duration: DUREE_PAGE, easing: 'cubic-bezier(.45,.05,.3,1)', fill: 'forwards' };
    const anims = [feuille.animate(tours.map(a => ({ transform: `rotateY(${a}deg)` })), temps)];
    // Une page : elle s'efface en sortant du livre (le fondu va sur les faces, pas sur la feuille, pour garder le recto-verso)
    if (!deux) faces.forEach(f => anims.push(f.animate(sens > 0 ? [{ opacity: 1 }, { opacity: 1, offset: 0.55 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 1, offset: 0.45 }, { opacity: 1 }], temps)));
    const ombres = feuille.querySelectorAll('.lx-ombre');
    const recto = deux || sens > 0 ? ombres[0] : ombres[1], verso = recto === ombres[0] ? ombres[1] : ombres[0];
    anims.push(recto.animate([{ opacity: 0 }, { opacity: 0.8 }], { ...temps, duration: DUREE_PAGE / 2 }));
    anims.push(verso.animate([{ opacity: 0.8 }, { opacity: 0.8, offset: 0.5 }, { opacity: 0 }], temps));
    const nettoyer = () => { anims.forEach(a => a.cancel()); feuille.remove(); if (cache) cache.remove(); if (L && L.tournage === nettoyer) L.tournage = null; };
    L.tournage = nettoyer;
    anims[0].onfinish = nettoyer;
  }

  async function suivante() {
    if (!L || L.occupe || !L.spine) return;
    if (L.fixe) {
      const v = L.pagesVisibles || [L.chap];
      const apres = v[v.length - 1] + 1;
      if (apres < L.spine.length) await tourner(1, () => afficher(apres, 0));
      return;
    }
    if (L.page < L.nb - 1) return tourner(1, () => { L.page++; placer(); statut(); });
    if (L.chap < L.spine.length - 1) await tourner(1, () => afficher(L.chap + 1, 0));
  }
  async function precedente() {
    if (!L || L.occupe || !L.spine) return;
    if (L.fixe) {
      const v = L.pagesVisibles || [L.chap];
      if (v[0] > 0) await tourner(-1, () => afficher(v[0] - 1, 0));
      return;
    }
    if (L.page > 0) return tourner(-1, () => { L.page--; placer(); statut(); });
    if (L.chap > 0) await tourner(-1, () => afficher(L.chap - 1, 'fin'));
  }
  async function remettre() { // après un changement de réglage ou de taille d'écran
    if (!L || !L.spine) return;
    finirTournage();
    L.large = window.innerWidth >= LARGEUR_ORDINATEUR;
    L.racine.classList.toggle('large', L.large);
    const frac = L.fixe ? 0 : premiereColonne() / L.cols;
    await afficher(L.chap, frac);
    if (L.majPanneau) L.majPanneau();
  }

  function enregistrer() { try { localStorage.setItem('papyrus-reglages', JSON.stringify(reglages)); } catch (e) {} }

  // Liste des chapitres : table des matières du livre, sinon les titres trouvés dans le texte
  function trouverChapitres(opf, opfChemin, items) {
    const liste = [];
    const indexDe = href => L.spine.indexOf(resoudre(L.navChemin || opfChemin, href.split('#')[0]));
    try {
      if (L.navDoc) {
        const nav = [...L.navDoc.getElementsByTagName('nav')].find(n => /toc/.test(n.getAttribute('epub:type') || n.getAttribute('type') || '')) || L.navDoc.getElementsByTagName('nav')[0];
        if (nav) for (const a of nav.getElementsByTagName('a')) {
          const i = indexDe(a.getAttribute('href') || '');
          if (i >= 0) liste.push({ titre: a.textContent.replace(/\s+/g, ' ').trim(), index: i });
        }
      }
    } catch (e) {}
    if (liste.length >= 3) return liste;
    const parTitres = [];
    L.textes.forEach((t, i) => {
      const m = t.match(/<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/i);
      if (m) {
        const titre = m[1].replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
        if (titre) parTitres.push({ titre, index: i });
      }
    });
    return parTitres.length >= liste.length ? parTitres : liste;
  }

  function panneaux() {
    const voile = document.createElement('div'); voile.className = 'lx-voile'; voile.hidden = true;
    const aa = document.createElement('div'); aa.className = 'lx-panneau'; aa.hidden = true;
    aa.setAttribute('role', 'dialog'); aa.setAttribute('aria-label', 'Réglages de lecture');
    aa.innerHTML = `<div class="lx-poignee"></div><h2>Réglages de lecture</h2>
      <div class="lx-bloc-vue"><div class="lx-lab">Affichage</div><div class="lx-choix vues"></div><p class="lx-note">Papyrus garde votre choix, même si vous agrandissez le texte.</p></div>
      <div class="lx-bloc-texte"><div class="lx-lab">Taille du texte</div>
      <div class="lx-taille"><b style="font-size:14px">A</b><input type="range" min="70" max="220" step="10" aria-label="Taille du texte"><b style="font-size:22px">A</b></div>
      <div class="lx-lab">Police</div><div class="lx-choix polices"></div></div>
      <div class="lx-lab">Fond</div><div class="lx-choix fonds"></div>
      <div class="lx-lab">Son des pages</div><div class="lx-choix sons"></div>`;
    const curseur = aa.querySelector('input');
    curseur.value = reglages.taille;
    curseur.addEventListener('change', () => { reglages.taille = +curseur.value; enregistrer(); remettre(); });
    const bouton = (texte, quand, style) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = texte;
      if (style) Object.assign(b.style, style);
      b.addEventListener('click', quand); return b;
    };
    const vues = Object.entries(VUES).map(([k, nom]) => { const b = bouton(nom, () => { reglages.affichage = k; enregistrer(); remettre(); }); b.dataset.v = k; return b; });
    const polices = Object.entries(POLICES).map(([k, [nom, famille]]) => { const b = bouton(nom, () => { reglages.police = k; enregistrer(); maj(); remettre(); }, { fontFamily: famille }); b.dataset.v = k; return b; });
    const fonds = Object.entries(FONDS).map(([k, [nom, bg, fg]]) => { const b = bouton(nom, () => { reglages.fond = k; enregistrer(); L.racine.dataset.fond = k; maj(); }, { background: bg, color: fg }); b.dataset.v = k; return b; });
    const sons = [[true, 'Activé'], [false, 'Coupé']].map(([v, nom]) => { const b = bouton(nom, () => { reglages.son = v; enregistrer(); maj(); if (v) bruitPage(); }); b.dataset.v = String(v); return b; });
    aa.querySelector('.vues').append(...vues);
    aa.querySelector('.sons').append(...sons);
    aa.querySelector('.polices').append(...polices);
    aa.querySelector('.fonds').append(...fonds);
    if (L.fixe) aa.querySelector('.lx-bloc-texte').hidden = true;
    function maj() {
      vues.forEach(b => b.setAttribute('aria-pressed', b.dataset.v === reglages.affichage));
      polices.forEach(b => b.setAttribute('aria-pressed', b.dataset.v === reglages.police));
      sons.forEach(b => b.setAttribute('aria-pressed', b.dataset.v === String(reglages.son !== false)));
      fonds.forEach(b => {
        const on = b.dataset.v === reglages.fond;
        b.setAttribute('aria-pressed', on);
        b.style.border = '2px solid ' + (on ? '#2457d6' : (b.dataset.v === 'nuit' ? FONDS.nuit[1] : '#e3e8f0'));
      });
    }
    maj();
    L.majPanneau = maj;

    const chaps = document.createElement('div'); chaps.className = 'lx-panneau'; chaps.hidden = true;
    chaps.setAttribute('role', 'dialog'); chaps.setAttribute('aria-label', 'Chapitres');
    chaps.innerHTML = '<div class="lx-poignee"></div><h2>Chapitres</h2><ul class="lx-chaps"></ul>';
    const ul = chaps.querySelector('ul');
    const remplirChapitres = () => {
      const actuel = chapitreCourant();
      ul.replaceChildren(...L.chapitres.map(c => {
        const li = document.createElement('li');
        const b = bouton(c.titre, async () => { fermerTout(); await afficher(c.index, 0); });
        if (c.titre === actuel) b.setAttribute('aria-current', 'true');
        li.append(b); return li;
      }));
    };

    const fermerTout = () => { aa.hidden = chaps.hidden = voile.hidden = true; };
    const basculer = (p) => {
      const ouvrir = p.hidden;
      fermerTout();
      if (ouvrir) { if (p === chaps) remplirChapitres(); p.hidden = voile.hidden = false; }
    };
    voile.addEventListener('click', e => { e.stopPropagation(); fermerTout(); });
    voile.addEventListener('contextmenu', e => { e.preventDefault(); fermerTout(); });
    [aa, chaps].forEach(p => { p.addEventListener('click', e => e.stopPropagation()); p.addEventListener('contextmenu', e => e.stopPropagation()); });
    return { voile, aa, chaps, basculer, fermerTout };
  }

  const LOGO = '<svg width="34" height="34" viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="11" fill="#2457d6"/><path d="M8 12.5c4-1.6 8.2-1.2 12 1.3v16c-3.8-2.5-8-2.9-12-1.3z" fill="#fff"/><path d="M32 12.5c-4-1.6-8.2-1.2-12 1.3v16c3.8-2.5 8-2.9 12-1.3z" fill="#dbe5ff"/><path d="M24.5 12.2v9l2.2-1.6 2.2 1.6v-9.6" fill="#e5484d"/></svg>';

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
    racine.innerHTML = `<div class="lx-haut">
        <span class="lx-marque">${LOGO}Papyrus</span>
        <button class="lx-rond" data-a="fermer" type="button" aria-label="Fermer le livre">✕</button>
        <div class="lx-titre"><b class="lx-nom">Ouverture…</b><span class="lx-chap"></span></div>
        <button class="lx-rond" data-a="chapitres" type="button" aria-label="Chapitres">☰</button>
        <button class="lx-texte" data-a="chapitres" type="button">☰ Chapitres</button>
        <button class="lx-rond aa" data-a="aa" type="button" aria-label="Réglages de lecture">Aa</button>
        <button class="lx-texte" data-a="fermer2" type="button">✕ Fermer</button></div>
      <div class="lx-scene">
        <button class="lx-cote prec" type="button" aria-label="Page précédente">‹</button>
        <div class="lx-livre"><span class="lx-ruban"></span><div class="lx-cadre"><p class="lx-msg">Ouverture du livre…</p></div><span class="lx-num g"></span><span class="lx-num d"></span></div>
        <button class="lx-cote suiv" type="button" aria-label="Page suivante">›</button>
        <div class="lx-aide" hidden><kbd>clic gauche</kbd> ou <kbd>←</kbd> page précédente · <kbd>clic droit</kbd> ou <kbd>→</kbd> page suivante</div>
      </div>
      <div class="lx-bas"><div class="lx-progres"><i></i></div><div class="lx-infos"><span class="lx-g"></span><span class="lx-d"></span></div>
      <div class="lx-fleches"><button class="lx-fl" data-a="prec" type="button">‹ Précédente</button><button class="lx-fl suiv" data-a="suiv" type="button">Suivante ›</button></div></div>`;
    document.body.append(racine);
    document.documentElement.style.overflow = 'hidden';
    L = { racine, options, livre: racine.querySelector('.lx-livre'), cadre: racine.querySelector('.lx-cadre'), urls: {}, chap: 0, page: 0, nb: 1, cols: 1, chapitres: [] };
    L.large = window.innerWidth >= LARGEUR_ORDINATEUR;
    racine.classList.toggle('large', L.large);
    racine.querySelectorAll('[data-a=fermer],[data-a=fermer2]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); fermer(); }));
    try {
      L.zip = await JSZip.loadAsync(fichier);
      const cont = xml(await L.zip.file('META-INF/container.xml').async('string'));
      const opfChemin = cont.getElementsByTagNameNS('*', 'rootfile')[0].getAttribute('full-path');
      const opf = xml(await L.zip.file(opfChemin).async('string'));
      const items = {};
      let navHref = null;
      for (const it of opf.getElementsByTagNameNS('*', 'item')) {
        items[it.getAttribute('id')] = resoudre(opfChemin, it.getAttribute('href'));
        if (/\bnav\b/.test(it.getAttribute('properties') || '')) navHref = items[it.getAttribute('id')];
      }
      const spine = [...opf.getElementsByTagNameNS('*', 'itemref')].map(r => items[r.getAttribute('idref')]).filter(c => c && L.zip.file(c));
      L.fixe = [...opf.getElementsByTagNameNS('*', 'meta')].some(m => m.getAttribute('property') === 'rendition:layout' && m.textContent.trim() === 'pre-paginated');
      const t = opf.getElementsByTagNameNS('*', 'title')[0];
      const a = opf.getElementsByTagNameNS('*', 'creator')[0];
      L.auteur = a ? a.textContent.trim() : '';
      racine.querySelector('.lx-nom').textContent = t ? t.textContent : 'Livre';
      if (!spine.length) throw new Error('aucune page trouvée');
      L.spine = spine;
      // Texte de chaque partie, et sa longueur (pour la progression et le temps restant)
      L.textes = await Promise.all(spine.map(c => L.zip.file(c).async('string')));
      L.longueurs = L.textes.map(s => Math.max(1, s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').length));
      L.total = L.longueurs.reduce((x, y) => x + y, 0);
      if (navHref && L.zip.file(navHref)) { L.navChemin = navHref; L.navDoc = xml(await L.zip.file(navHref).async('string'), 'application/xhtml+xml'); }
      L.chapitres = L.fixe ? [] : trouverChapitres(opf, opfChemin, items);
      const p = panneaux(); racine.append(p.voile, p.aa, p.chaps);
      L.panneaux = p;
      racine.querySelectorAll('[data-a=chapitres]').forEach(b => {
        if (L.chapitres.length < 2) b.style.display = 'none';
        b.addEventListener('click', e => { e.stopPropagation(); p.basculer(p.chaps); });
      });
      racine.querySelector('[data-a=aa]').addEventListener('click', e => { e.stopPropagation(); p.basculer(p.aa); });
      const d = options.depart;
      const chap = d && d.chap < spine.length ? d.chap : 0;
      await afficher(chap, d ? d.frac || 0 : 0);
      p.majPanneau = L.majPanneau; L.majPanneau();
    } catch (err) {
      console.error(err);
      if (!L) return;
      L.cadre.innerHTML = '<p class="lx-msg"></p>';
      L.cadre.firstChild.textContent = 'Ce fichier EPUB n\'a pas pu être ouvert. (' + (err.message || err) + ')';
      return;
    }

    const arret = f => e => { e.stopPropagation(); f(); };
    racine.querySelector('[data-a=prec]').addEventListener('click', arret(precedente));
    racine.querySelector('[data-a=suiv]').addEventListener('click', arret(suivante));
    racine.querySelector('.lx-cote.prec').addEventListener('click', arret(precedente));
    racine.querySelector('.lx-cote.suiv').addEventListener('click', arret(suivante));
    racine.querySelectorAll('.lx-cote').forEach(b => b.addEventListener('contextmenu', e => e.stopPropagation()));

    const scene = racine.querySelector('.lx-scene');
    if (souris) {
      // Souris : clic gauche = page précédente, clic droit = page suivante
      scene.addEventListener('click', e => { if (e.button === 0 && !window.getSelection().toString()) precedente(); });
      scene.addEventListener('contextmenu', e => { e.preventDefault(); suivante(); });
      let aideVue = false;
      try { aideVue = localStorage.getItem('papyrus-aide') === '1'; localStorage.setItem('papyrus-aide', '1'); } catch (e) {}
      const aide = racine.querySelector('.lx-aide');
      if (!aideVue) { aide.hidden = false; setTimeout(() => aide.classList.add('parti'), 6000); setTimeout(() => { aide.hidden = true; }, 6800); }
    } else {
      // Écran tactile : glisser vers la gauche = page suivante ; toucher les bords = tourner ; centre = barres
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
    }
    L.clavier = e => {
      if (e.key === 'Escape') {
        if (L.panneaux && (!L.panneaux.aa.hidden || !L.panneaux.chaps.hidden)) L.panneaux.fermerTout(); else fermer();
      } else if (['ArrowRight', 'PageDown'].includes(e.key) || e.key === ' ') { e.preventDefault(); suivante(); }
      else if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); precedente(); }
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
    finirTournage();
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
