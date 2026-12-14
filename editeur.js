// Papyrus : modifier un PDF (texte, images, signature, effacer, surligner)
// Tout se passe dans le navigateur : pdf.js affiche les pages, pdf-lib fabrique le nouveau PDF.
const Editeur = (() => {
  const CSS = `
.ed{position:fixed;inset:0;z-index:50;background:#eef2f9;display:flex;flex-direction:column;font-family:Inter,system-ui,-apple-system,sans-serif;color:#1c2a4e}
.ed button{font-family:inherit}
.ed-haut{display:flex;align-items:center;gap:10px;background:#fff;border-bottom:1px solid #e3e8f0;padding:8px 14px;flex:none}
.ed-haut .nomf{flex:1;min-width:0;font-weight:700;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ed-haut .nomf small{display:block;font-weight:500;font-size:12px;color:#5d6a85}
.ed-fermer{border:0;background:#f3f5f9;border-radius:10px;padding:8px 12px;font-weight:700;font-size:14px;color:#1c2a4e;cursor:pointer}
.ed-outils{display:flex;gap:4px;background:#1c2a4e;padding:6px;overflow-x:auto;flex:none;-webkit-overflow-scrolling:touch}
.ed-outils button{flex:1 0 auto;min-width:64px;border:0;background:none;color:#fff;font-weight:600;font-size:11px;padding:6px;border-radius:10px;cursor:pointer;white-space:nowrap}
.ed-outils button b{display:block;font-size:18px;line-height:1.25;font-weight:700}
.ed-outils button.on{background:#2457d6}
.ed-outils button:disabled{opacity:.35;cursor:default}
.ed-aide{background:#e8efff;color:#2457d6;font-size:13px;font-weight:600;text-align:center;padding:7px 12px;flex:none}
.ed-format{display:flex;gap:6px;justify-content:center;align-items:center;background:#fff;border-bottom:1px solid #e3e8f0;padding:6px;flex:none;flex-wrap:wrap}
.ed-format button,.ed-format select{border:1px solid #e3e8f0;background:#fff;border-radius:8px;min-width:36px;height:34px;font-size:14px;font-weight:600;color:#1c2a4e;cursor:pointer}
.ed-format input[type=color]{width:38px;height:34px;border:1px solid #e3e8f0;border-radius:8px;padding:2px;background:#fff}
.ed-format .ok{background:#2457d6;color:#fff;border-color:#2457d6;padding:0 14px}
.ed-defile{flex:1;overflow:auto;-webkit-overflow-scrolling:touch;padding:14px 12px 30px}
.ed-page{position:relative;margin:0 auto 18px;width:calc(var(--zoom,1) * min(100%, 820px));background:#fff;box-shadow:0 8px 30px rgba(28,42,78,.14);border-radius:3px;container-type:inline-size;overflow:hidden}
.ed-page canvas{position:absolute;inset:0;width:100%;height:100%}
.ed-page .num{position:absolute;right:8px;bottom:6px;font-size:11px;color:#9aa5bd;pointer-events:none}
.ed-calque{position:absolute;inset:0}
.ed.m-effacer .ed-calque,.ed.m-surl .ed-calque{touch-action:none;cursor:crosshair}
.ed.m-ajout .ed-calque{cursor:text}
.ed-bloc{position:absolute;border-radius:3px;cursor:text}
.ed.m-texte .ed-bloc{box-shadow:0 0 0 1.5px rgba(36,87,214,.35);background:rgba(36,87,214,.04)}
.ed.m-texte .ed-bloc:hover{box-shadow:0 0 0 2px #2457d6}
.ed-corr{position:absolute;background:#fff;color:#111;outline:none;white-space:pre-wrap;overflow-wrap:break-word;text-align:left;cursor:text}
.ed-corr.serif{font-family:"Times New Roman",Times,"Liberation Serif",serif}
.ed-corr.sans,.ed-obj.txt{font-family:Helvetica,Arial,"Liberation Sans",sans-serif}
.ed-corr[contenteditable=true]{box-shadow:0 0 0 2px #2457d6}
.ed-obj{position:absolute;cursor:move;touch-action:none}
.ed-obj.sel{outline:2px dashed #2457d6;outline-offset:3px}
.ed-obj.txt{white-space:pre;color:#1c2a4e;line-height:1.25;min-width:1em}
.ed-obj.txt[contenteditable=true]{cursor:text;background:#fffbe6;outline:2px solid #2457d6;white-space:pre-wrap}
.ed-obj img{width:100%;height:100%;display:block;pointer-events:none}
.ed-obj.blanc{background:#fff}
.ed-obj.surl{background:rgba(255,226,0,.42);mix-blend-mode:multiply}
.ed-obj .poignee{display:none;position:absolute;right:-11px;bottom:-11px;width:22px;height:22px;background:#2457d6;border:3px solid #fff;border-radius:50%;cursor:nwse-resize;touch-action:none;box-sizing:border-box}
.ed-obj .x{display:none;position:absolute;right:-12px;top:-14px;width:24px;height:24px;background:#e5484d;color:#fff;border-radius:50%;font:700 13px/24px Inter,sans-serif;text-align:center;cursor:pointer}
.ed-obj.sel .poignee,.ed-obj.sel .x{display:block}
.ed-obj.txt[contenteditable=true] .poignee,.ed-obj.txt[contenteditable=true] .x{display:none}
.ed-trace{position:absolute;border:2px dashed #2457d6;pointer-events:none}
.ed-bas{display:flex;gap:10px;align-items:center;background:#fff;border-top:1px solid #e3e8f0;padding:10px 14px calc(10px + env(safe-area-inset-bottom));flex:none}
.ed-bas .info{flex:1;font-size:13px;color:#5d6a85;font-weight:600}
.ed-zoom{display:flex;align-items:center;gap:4px;font-size:13px;font-weight:700;color:#1c2a4e}
.ed-zoom button{border:0;background:#f3f5f9;border-radius:10px;width:36px;height:36px;font-size:18px;font-weight:700;color:#2457d6;cursor:pointer}
.ed-zoom span{min-width:44px;text-align:center}
.ed-btn{border:0;border-radius:14px;min-height:46px;padding:0 20px;font-weight:700;font-size:15px;cursor:pointer;background:#2457d6;color:#fff}
.ed-btn.sec{background:#e8efff;color:#2457d6}
.ed-btn:disabled{opacity:.5;cursor:default}
.ed-voile{position:absolute;inset:0;background:rgba(28,42,78,.45);z-index:5;display:flex;align-items:flex-end;justify-content:center}
.ed-fen{background:#fff;width:100%;max-width:520px;border-radius:22px 22px 0 0;padding:18px 18px calc(22px + env(safe-area-inset-bottom));box-sizing:border-box}
@media(min-width:700px){.ed-voile{align-items:center}.ed-fen{border-radius:22px}}
.ed-choix{display:flex;gap:6px;background:#f3f5f9;border-radius:12px;padding:4px;margin:10px 0}
.ed-choix button{flex:1;border:0;background:none;border-radius:9px;padding:8px;font-weight:700;font-size:14px;color:#5d6a85;cursor:pointer}
.ed-choix button.on{background:#fff;color:#2457d6;box-shadow:0 1px 4px rgba(0,0,0,.08)}
.ed-sig{width:100%;height:170px;border:2px dashed #e3e8f0;border-radius:14px;touch-action:none;background:#fff;display:block;box-sizing:border-box}
.ed-nom{width:100%;box-sizing:border-box;font:600 34px "Snell Roundhand","Segoe Script","Brush Script MT",cursive;border:2px solid #e3e8f0;border-radius:14px;padding:14px;color:#1c2a4e}
.ed-fin{position:absolute;inset:0;z-index:4;background:#f3f5f9;overflow:auto;text-align:center;padding:40px 20px}
.ed-fin h2{font-size:28px;margin:14px 0 6px;font-weight:900}.ed-fin h2 em{font-style:normal;color:#2457d6}
.ed-fin .ed-btn{display:block;width:100%;max-width:420px;margin:10px auto 0}
.ed-fin p{color:#5d6a85}
.ed-toast{position:absolute;left:50%;bottom:86px;transform:translateX(-50%);background:#1c2a4e;color:#fff;padding:10px 16px;border-radius:14px;font-size:14px;max-width:88%;text-align:center;z-index:9;opacity:0;transition:opacity .25s;pointer-events:none}
.ed-toast.vu{opacity:1}
.ed [hidden]{display:none!important}
`;
  const AIDES = {
    texte: 'Touchez un paragraphe pour le corriger : supprimez ou ajoutez des mots comme dans Word.',
    ajout: 'Touchez la page à l\'endroit où écrire.',
    image: 'Choisissez une image, puis déplacez-la et agrandissez-la avec le rond bleu.',
    signer: 'Dessinez ou tapez votre signature, puis placez-la.',
    effacer: 'Faites glisser sur la zone à cacher (un mot, une ligne, une image).',
    surl: 'Faites glisser sur le texte à surligner.'
  };
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const echap = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  let R = null;   // état de la session ouverte

  // ---------- Ouverture ----------
  async function ouvrir(fichier, options = {}) {
    if (!document.getElementById('ed-style')) { const s = el('style'); s.id = 'ed-style'; s.textContent = CSS; document.head.appendChild(s); }
    const octets = new Uint8Array(await fichier.arrayBuffer());
    const pdf = await pdfjsLib.getDocument({ data: octets.slice() }).promise;
    R = { fichier, octets, pdf, options, mode: null, pages: [], objets: [], corrections: {}, histo: [], edition: null, choisi: null, idSuivant: 1, modifie: false, observ: null };
    construire();
    for (let i = 1; i <= pdf.numPages; i++) {
      const p = await pdf.getPage(i);
      const vp = p.getViewport({ scale: 1 });
      const div = el('div', 'ed-page');
      div.style.aspectRatio = vp.width + ' / ' + vp.height;
      div.dataset.n = i;
      const calque = el('div', 'ed-calque');
      div.append(el('canvas'), calque, el('span', 'num', String(i)));
      R.defile.appendChild(div);
      R.pages.push({ n: i, page: p, vp, div, calque, rendu: false, blocs: null });
      brancherCalque(R.pages[i - 1]);
    }
    R.observ = new IntersectionObserver(entrees => entrees.forEach(e => {
      const pg = R.pages[e.target.dataset.n - 1];
      if (e.isIntersecting) rendre(pg); else effacerRendu(pg);
    }), { root: R.defile, rootMargin: '1200px 0px' });
    R.pages.forEach(pg => R.observ.observe(pg.div));
    R.defile.addEventListener('scroll', majInfo, { passive: true });
    majInfo(); majBoutons();
  }

  function construire() {
    const racine = el('div', 'ed');
    racine.innerHTML = `
<div class="ed-haut"><svg width="30" height="30" aria-hidden="true"><use href="#logo"/></svg><div class="nomf"></div><button class="ed-fermer" type="button">✕ Fermer</button></div>
<div class="ed-outils">
 <button data-m="texte" type="button"><b>✎</b>Modifier le texte</button>
 <button data-m="ajout" type="button"><b>T</b>Ajouter du texte</button>
 <button data-m="image" type="button"><b>🖼</b>Image</button>
 <button data-m="signer" type="button"><b>✍</b>Signer</button>
 <button data-m="effacer" type="button"><b>⌫</b>Effacer</button>
 <button data-m="surl" type="button"><b>▍</b>Surligner</button>
 <button class="annuler" type="button"><b>↶</b>Annuler</button>
</div>
<div class="ed-aide">Choisissez un outil dans la barre.</div>
<div class="ed-format" hidden>
 <button data-c="bold" type="button" title="Gras"><b>G</b></button><button data-c="italic" type="button" title="Italique"><i>I</i></button><button data-c="underline" type="button" title="Souligné"><u>S</u></button>
 <select class="taille" title="Taille"><option value="2">Petit</option><option value="3" selected>Normal</option><option value="5">Grand</option><option value="6">Très grand</option></select>
 <input type="color" class="couleur" value="#1c2a4e" title="Couleur">
 <button class="ok" type="button">OK</button>
</div>
<div class="ed-defile"></div>
<div class="ed-bas"><span class="info"></span><div class="ed-zoom"><button type="button" data-z="-1" aria-label="Réduire">−</button><span>100 %</span><button type="button" data-z="1" aria-label="Agrandir">+</button></div><button class="ed-btn" data-fin type="button">Terminer</button></div>
<input type="file" accept="image/*" hidden>
<div class="ed-toast"></div>`;
    document.body.appendChild(racine);
    document.documentElement.style.overflow = 'hidden';
    R.racine = racine;
    R.defile = racine.querySelector('.ed-defile');
    const q = s => racine.querySelector(s);
    q('.nomf').innerHTML = echap(R.fichier.name.replace(/\.pdf$/i, '')) + `<small>${R.pdf.numPages} page${R.pdf.numPages > 1 ? 's' : ''}</small>`;
    racine.querySelectorAll('[data-m]').forEach(b => b.addEventListener('click', () => choisirMode(b.dataset.m)));
    q('.annuler').addEventListener('click', annuler);
    q('.ed-fermer').addEventListener('click', demanderFermeture);
    q('[data-fin]').addEventListener('click', terminer);
    racine.querySelectorAll('.ed-format [data-c]').forEach(b => b.addEventListener('mousedown', e => { e.preventDefault(); document.execCommand(b.dataset.c); }));
    racine.querySelectorAll('.ed-format [data-c]').forEach(b => b.addEventListener('touchend', e => { e.preventDefault(); document.execCommand(b.dataset.c); }));
    q('.taille').addEventListener('change', e => { if (R.edition) { R.edition.focus(); document.execCommand('fontSize', false, e.target.value); } });
    q('.couleur').addEventListener('input', e => { if (R.edition) { R.edition.focus(); document.execCommand('foreColor', false, e.target.value); } });
    q('.ed-format .ok').addEventListener('click', () => finEdition());
    q('input[type=file]').addEventListener('change', imageChoisie);
    racine.querySelectorAll('[data-z]').forEach(b => b.addEventListener('click', () => zoomer(+b.dataset.z)));
    R.defile.addEventListener('pointerdown', e => { if (e.target === R.defile) { selection(null); finEdition(); } });
  }

  // Loupe : agrandit les pages (utile sur téléphone pour toucher un petit texte)
  const ZOOMS = [1, 1.5, 2, 3];
  function zoomer(sens) {
    const k = ZOOMS.indexOf(R.zoom || 1), n = ZOOMS[Math.max(0, Math.min(ZOOMS.length - 1, k + sens))];
    if (n === (R.zoom || 1)) return;
    const d = R.defile, cy = (d.scrollTop + d.clientHeight / 2) / d.scrollHeight, cx = (d.scrollLeft + d.clientWidth / 2) / d.scrollWidth;
    R.zoom = n;
    d.style.setProperty('--zoom', n);
    R.racine.querySelector('.ed-zoom span').textContent = Math.round(n * 100) + ' %';
    d.scrollTop = cy * d.scrollHeight - d.clientHeight / 2; d.scrollLeft = cx * d.scrollWidth - d.clientWidth / 2;
    R.pages.forEach(pg => { if (pg.rendu) { effacerRendu(pg); rendre(pg); } });
  }

  function toast(t) {
    const e = R.racine.querySelector('.ed-toast');
    e.textContent = t; e.classList.add('vu');
    clearTimeout(e.t); e.t = setTimeout(() => e.classList.remove('vu'), 2800);
  }

  // ---------- Affichage des pages (seulement celles proches de l'écran) ----------
  async function rendre(pg) {
    if (pg.rendu) return;
    pg.rendu = true;
    const largeur = pg.div.clientWidth || 600;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const vue = pg.page.getViewport({ scale: Math.min(largeur * ratio, 2400) / pg.vp.width });   // limite la mémoire utilisée
    const c = pg.div.querySelector('canvas');
    c.width = Math.round(vue.width); c.height = Math.round(vue.height);
    try { pg.tache = pg.page.render({ canvasContext: c.getContext('2d'), viewport: vue }); await pg.tache.promise; }
    catch (e) { /* rendu annulé */ }
    if (R && R.mode === 'texte') afficherBlocs(pg);
  }
  function effacerRendu(pg) {
    if (!pg.rendu) return;
    if (pg.tache) pg.tache.cancel();
    const c = pg.div.querySelector('canvas'); c.width = 0; c.height = 0;
    pg.rendu = false;
  }

  function pageVisible() {
    const h = R.defile.getBoundingClientRect();
    let meilleure = R.pages[0], score = -1;
    for (const pg of R.pages) {
      const r = pg.div.getBoundingClientRect();
      const vis = Math.min(r.bottom, h.bottom) - Math.max(r.top, h.top);
      if (vis > score) { score = vis; meilleure = pg; }
      if (r.top > h.bottom) break;
    }
    return meilleure;
  }
  function majInfo() { R.racine.querySelector('.ed-bas .info').textContent = `Page ${pageVisible().n} sur ${R.pages.length}`; }

  // ---------- Modes ----------
  function choisirMode(m) {
    finEdition(); selection(null);
    R.mode = R.mode === m && m !== 'image' && m !== 'signer' ? null : m;
    R.racine.querySelectorAll('.ed-outils [data-m]').forEach(b => b.classList.toggle('on', b.dataset.m === R.mode));
    R.racine.className = 'ed' + (R.mode ? ' m-' + R.mode : '');
    R.racine.querySelector('.ed-aide').textContent = R.mode ? AIDES[R.mode] : 'Choisissez un outil dans la barre.';
    if (R.mode === 'texte') R.pages.filter(p => p.rendu).forEach(afficherBlocs);
    else R.racine.querySelectorAll('.ed-bloc').forEach(b => b.remove());
    if (R.mode === 'image') { R.racine.querySelector('input[type=file]').click(); }
    if (R.mode === 'signer') ouvrirSignature();
  }

  // ---------- Historique (Annuler) ----------
  function memo() { R.histo.push(JSON.stringify({ o: R.objets, c: R.corrections })); R.modifie = true; majBoutons(); }
  function annuler() {
    finEdition(true);
    if (!R.histo.length) return toast('Rien à annuler');
    const h = JSON.parse(R.histo.pop());
    R.objets = h.o; R.corrections = h.c;
    R.pages.forEach(dessinerCalque);
    if (R.mode === 'texte') R.pages.filter(p => p.rendu).forEach(afficherBlocs);
    majBoutons(); toast('Action annulée');
  }
  function majBoutons() { R.racine.querySelector('.annuler').disabled = !R.histo.length; }

  // ---------- Paragraphes existants : lecture du texte de la page ----------
  async function blocsDe(pg) {
    if (pg.blocs) return pg.blocs;
    await pg.page.getOperatorList();
    const contenu = await pg.page.getTextContent();
    const police = nom => {
      try {
        const p = pg.page.commonObjs.get(nom);
        const n = (p.name || p.loadedName || '').toLowerCase();
        const fam = ((contenu.styles[nom] || {}).fontFamily || '').toLowerCase();
        return {
          g: !!(p.bold || /bold|black|heavy|semibold|demi/.test(n)),
          i: !!(p.italic || /italic|oblique/.test(n)),
          serif: /times|serif|roman|garamond|georgia|minion|book|caslon|palatino|cambria|libertin|literata/.test(n) && !/sans/.test(n) || (fam === 'serif')
        };
      } catch (e) { return { g: false, i: false, serif: true }; }
    };
    const items = [];
    for (const it of contenu.items) {
      if (!it.str || !it.str.trim() && !it.str.length) continue;
      const t = pdfjsLib.Util.transform(pg.vp.transform, it.transform);
      if (Math.abs(t[1]) > 0.01 || Math.abs(t[2]) > 0.01 || t[0] <= 0) continue;   // texte non horizontal : ignoré
      const taille = Math.hypot(t[2], t[3]) || Math.abs(t[3]);
      items.push({ s: it.str.replace(/[\u0000-\u001F]/g, c => c === '\u0002' ? '-' : ''), x: t[4], y: t[5], w: it.width * pg.vp.scale, taille, st: police(it.fontName) });
    }
    items.sort((a, b) => a.y - b.y || a.x - b.x);
    // Lignes
    const lignes = [];
    for (const it of items) {
      const l = lignes.find(l => Math.abs(l.y - it.y) < it.taille * 0.35 && it.x >= l.x1 - it.taille * 0.5 && it.x - l.x1 < it.taille * 2.5);
      if (l) {
        const espace = it.x - l.x1 > it.taille * 0.15 && !/\s$/.test(l.items[l.items.length - 1].s) && !/^\s/.test(it.s);
        if (espace) l.items.push({ s: ' ', st: it.st });
        l.items.push(it); l.x1 = Math.max(l.x1, it.x + it.w); l.taille = Math.max(l.taille, it.taille);
      } else lignes.push({ y: it.y, x0: it.x, x1: it.x + it.w, taille: it.taille, items: [it] });
    }
    lignes.forEach(l => { l.texte = l.items.map(i => i.s).join(''); });
    const vraies = lignes.filter(l => l.texte.trim());
    vraies.sort((a, b) => a.y - b.y || a.x0 - b.x0);
    // Paragraphes : bord droit et bord gauche habituels du texte de la page
    const q = (arr, f) => { const t = arr.slice().sort((x, y) => x - y); return t.length ? t[Math.min(t.length - 1, Math.floor(f * t.length))] : 0; };
    const bordDroit = q(vraies.map(l => l.x1), 0.9), bordGauche = q(vraies.map(l => l.x0), 0.1);
    const blocs = [];
    for (const l of vraies) {
      const b = blocs.find(b => {
        const der = b.lignes[b.lignes.length - 1];
        const ecart = l.y - der.y;
        const memeTaille = Math.abs(l.taille - b.taille) < b.taille * 0.15;
        const recouvre = l.x0 < b.x1 && l.x1 > b.x0;
        const courte = der.x1 < Math.max(b.x1, bordDroit) - b.taille * 2 && /[.!?:»”"…]\s*$/.test(der.texte);
        const retrait = l.x0 > Math.min(b.x0, bordGauche) + b.taille * 0.8 && l.x0 < Math.min(b.x0, bordGauche) + b.taille * 4 && l.x1 > bordDroit - b.taille * 2;
        return ecart > 0 && ecart < b.taille * 1.8 && memeTaille && recouvre && !courte && !retrait;
      });
      if (b) { b.lignes.push(l); b.x0 = Math.min(b.x0, l.x0); b.x1 = Math.max(b.x1, l.x1); }
      else blocs.push({ lignes: [l], x0: l.x0, x1: l.x1, taille: l.taille });
    }
    pg.blocs = blocs.map((b, k) => {
      const ls = b.lignes;
      const ecarts = ls.slice(1).map((l, i) => l.y - ls[i].y).sort((a, c) => a - c);
      const interligne = ecarts.length ? ecarts[Math.floor(ecarts.length / 2)] / b.taille : 1.2;
      let html = '', texte = '';
      ls.forEach((l, i) => {
        let lh = l.items.map(it => {
          const t = echap(it.s);
          return it.st.g && it.st.i ? `<b><i>${t}</i></b>` : it.st.g ? `<b>${t}</b>` : it.st.i ? `<i>${t}</i>` : t;
        }).join('').replace(/<\/b>(\s*)<b>/g, '$1').replace(/<\/i>(\s*)<i>/g, '$1');
        if (i === 0) { html = lh; texte = l.texte; return; }
        const prec = ls[i - 1];
        if (prec.x1 < b.x1 - b.taille * 2.5) { html += '<br>' + lh; texte += '\n' + l.texte; }   // ligne courte : on garde le retour à la ligne
        else if (/\p{L}-$/u.test(texte) && /^\p{Ll}/u.test(l.texte)) { html = html.replace(/-(<\/[bi]>)*$/, '$1') + lh; texte = texte.slice(0, -1) + l.texte; }
        else { html += ' ' + lh; texte += ' ' + l.texte; }
      });
      const serifs = ls.flatMap(l => l.items).filter(i => i.st && i.s.trim());
      const serif = serifs.filter(i => i.st.serif).length >= serifs.length / 2;
      return {
        k, n: ls.length, html, texte, serif, taille: b.taille, interligne: Math.min(Math.max(interligne, 1), 2.2),
        x: b.x0, y: ls[0].y - b.taille * 0.9, w: b.x1 - b.x0,
        h: ls[ls.length - 1].y - ls[0].y + b.taille * 1.15
      };
    });
    return pg.blocs;
  }

  async function afficherBlocs(pg) {
    const blocs = await blocsDe(pg);
    if (!R || R.mode !== 'texte') return;
    pg.calque.querySelectorAll('.ed-bloc').forEach(b => b.remove());
    const W = pg.vp.width, H = pg.vp.height;
    for (const b of blocs) {
      if (R.corrections[pg.n + ':' + b.k]) continue;
      const d = el('div', 'ed-bloc');
      Object.assign(d.style, { left: (b.x - 2) / W * 100 + '%', top: (b.y - 2) / H * 100 + '%', width: (b.w + 4) / W * 100 + '%', height: (b.h + 4) / H * 100 + '%' });
      d.addEventListener('click', e => { e.stopPropagation(); corriger(pg, b); });
      pg.calque.appendChild(d);
    }
  }

  // Couleur du fond autour d'une zone, et couleur des lettres dedans (lues sur la page affichée)
  function couleursDe(pg, x, y, w, h) {
    const c = pg.div.querySelector('canvas');
    const res = { fond: [255, 255, 255], encre: [17, 17, 17] };
    if (!pg.rendu || !c.width) return res;
    try {
      const k = c.width / pg.vp.width, ctx = c.getContext('2d', { willReadFrequently: true });
      const X = Math.max(0, Math.floor(x * k)), Y = Math.max(0, Math.floor(y * k));
      const W = Math.min(c.width - X, Math.ceil(w * k)), H = Math.min(c.height - Y, Math.ceil(h * k));
      if (W < 2 || H < 2) return res;
      const d = ctx.getImageData(X, Y, W, H).data;
      const px = (i, j) => { const o = (j * W + i) * 4; return [d[o], d[o + 1], d[o + 2]]; };
      const plusFrequente = liste => {
        const n = new Map(); let best = null, bn = 0;
        for (const c of liste) { const q = c.map(v => v >> 3).join(','); const v = (n.get(q) || 0) + 1; n.set(q, v); if (v > bn) { bn = v; best = c; } }
        return best;
      };
      // Le fond est la couleur la plus présente DANS la zone (les lettres n'en occupent qu'une petite partie)
      const tous = [];
      for (let j = 0; j < H; j += 2) for (let i = 0; i < W; i += 2) tous.push(px(i, j));
      res.fond = plusFrequente(tous) || res.fond;
      const dist = c => Math.abs(c[0] - res.fond[0]) + Math.abs(c[1] - res.fond[1]) + Math.abs(c[2] - res.fond[2]);
      const loin = [];
      for (let j = 2; j < H - 2; j += 2) for (let i = 2; i < W - 2; i += 2) { const c = px(i, j); if (dist(c) > 200) loin.push(c); }
      if (loin.length > 10) { loin.sort((a, b) => dist(b) - dist(a)); res.encre = plusFrequente(loin.slice(0, Math.max(10, loin.length >> 2))); }
    } catch (e) { }
    return res;
  }
  const css = c => `rgb(${c[0]},${c[1]},${c[2]})`;

  function corriger(pg, b) {
    finEdition();
    const coul = couleursDe(pg, b.x, b.y, b.w, b.h);
    memo();
    R.corrections[pg.n + ':' + b.k] = { page: pg.n, k: b.k, x: b.x, y: b.y, w: b.w, h: b.h, taille: b.taille, interligne: b.interligne, n: b.n, serif: b.serif, html: b.html, htmlOrigine: b.html, origine: b.texte, fond: coul.fond, encre: coul.encre };
    dessinerCalque(pg);
    afficherBlocs(pg);
    const d = pg.calque.querySelector(`.ed-corr[data-cle="${pg.n}:${b.k}"]`);
    editer(d);
  }

  // ---------- Calque d'une page : corrections et objets ajoutés ----------
  function dessinerCalque(pg) {
    pg.calque.querySelectorAll('.ed-corr,.ed-obj').forEach(e => e.remove());
    const W = pg.vp.width, H = pg.vp.height;
    for (const [cle, c] of Object.entries(R.corrections)) {
      if (c.page !== pg.n) continue;
      const d = el('div', 'ed-corr ' + (c.serif ? 'serif' : 'sans'), c.html);
      d.dataset.cle = cle;
      Object.assign(d.style, {
        left: c.x / W * 100 + '%', top: c.y / H * 100 + '%', width: c.w / W * 100 + '%', minHeight: c.h / H * 100 + '%',
        fontSize: c.taille * (c.ajust || 1) / W * 100 + 'cqw', lineHeight: c.interligne,
        background: c.fond ? css(c.fond) : '#fff', color: c.encre ? css(c.encre) : '#111'
      });
      d.addEventListener('click', e => { e.stopPropagation(); if (R.mode === 'texte' || R.edition !== d) editer(d); });
      pg.calque.appendChild(d);
    }
    for (const o of R.objets) if (o.page === pg.n) pg.calque.appendChild(vueObjet(pg, o));
  }

  function vueObjet(pg, o) {
    const W = pg.vp.width, H = pg.vp.height;
    const d = el('div', 'ed-obj ' + o.type);
    d.dataset.id = o.id;
    if (o.type === 'txt') { d.innerHTML = o.html; d.style.fontSize = o.taille / W * 100 + 'cqw'; }
    if (o.type === 'blanc' && o.fond) d.style.background = css(o.fond);
    if (o.type === 'image' || o.type === 'signature') d.innerHTML = `<img src="${o.src}" alt="">`;
    d.insertAdjacentHTML('beforeend', '<span class="poignee" contenteditable="false"></span><span class="x" contenteditable="false">✕</span>');
    Object.assign(d.style, { left: o.x / W * 100 + '%', top: o.y / H * 100 + '%' });
    if (o.type !== 'txt') Object.assign(d.style, { width: o.w / W * 100 + '%', height: o.h / H * 100 + '%' });
    if (R.choisi === o.id) d.classList.add('sel');
    brancherObjet(pg, d, o);
    return d;
  }

  function selection(id) {
    R.choisi = id;
    R.racine.querySelectorAll('.ed-obj').forEach(d => d.classList.toggle('sel', d.dataset.id == id));
  }

  function brancherObjet(pg, d, o) {
    d.querySelector('.x').addEventListener('pointerdown', e => {
      e.stopPropagation(); e.preventDefault();
      memo(); R.objets = R.objets.filter(x => x.id !== o.id); dessinerCalque(pg);
    });
    d.addEventListener('pointerdown', e => {
      if (e.target.classList.contains('poignee') || d.isContentEditable) return;
      e.stopPropagation(); e.preventDefault();
      const dejaChoisi = R.choisi === o.id;
      if (R.edition) finEdition();
      selection(o.id);
      const r = pg.div.getBoundingClientRect(), echelle = pg.vp.width / r.width;
      const x0 = e.clientX, y0 = e.clientY, ox = o.x, oy = o.y;
      let bouge = false;
      const mv = ev => {
        const dx = (ev.clientX - x0) * echelle, dy = (ev.clientY - y0) * echelle;
        if (!bouge && Math.hypot(dx, dy) < 3 * echelle) return;
        if (!bouge) { memo(); bouge = true; }
        o.x = ox + dx; o.y = oy + dy;
        d.style.left = o.x / pg.vp.width * 100 + '%'; d.style.top = o.y / pg.vp.height * 100 + '%';
      };
      const up = () => {
        removeEventListener('pointermove', mv); removeEventListener('pointerup', up);
        if (!bouge && dejaChoisi && o.type === 'txt') editer(d);
      };
      addEventListener('pointermove', mv); addEventListener('pointerup', up);
    });
    d.querySelector('.poignee').addEventListener('pointerdown', e => {
      e.stopPropagation(); e.preventDefault();
      memo();
      const r = pg.div.getBoundingClientRect(), echelle = pg.vp.width / r.width;
      const x0 = e.clientX, y0 = e.clientY, w0 = o.w, h0 = o.h, t0 = o.taille;
      const mv = ev => {
        const dx = (ev.clientX - x0) * echelle, dy = (ev.clientY - y0) * echelle;
        if (o.type === 'txt') {                                   // texte : la poignée change la taille des lettres
          o.taille = Math.max(5, t0 * (w0 + dx) / w0);
          d.style.fontSize = o.taille / pg.vp.width * 100 + 'cqw';
          return;
        }
        if (o.ratio) { o.w = Math.max(12, w0 + dx); o.h = o.w * o.ratio; }
        else { o.w = Math.max(4, w0 + dx); o.h = Math.max(3, h0 + dy); }
        d.style.width = o.w / pg.vp.width * 100 + '%'; d.style.height = o.h / pg.vp.height * 100 + '%';
      };
      const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); };
      addEventListener('pointermove', mv); addEventListener('pointerup', up);
    });
  }

  function brancherCalque(pg) {
    pg.calque.addEventListener('pointerdown', e => {
      if (e.target !== pg.calque) return;
      selection(null);
      if (R.edition) { finEdition(); return; }
      const r = pg.div.getBoundingClientRect(), echelle = pg.vp.width / r.width;
      const x = (e.clientX - r.left) * echelle, y = (e.clientY - r.top) * echelle;
      if (R.mode === 'ajout') {
        e.preventDefault();
        memo();
        const o = { id: R.idSuivant++, page: pg.n, type: 'txt', x, y: y - 8, taille: 12, html: '' };
        R.objets.push(o); dessinerCalque(pg);
        const d = pg.calque.querySelector(`.ed-obj[data-id="${o.id}"]`);
        editer(d, true);
        return;
      }
      if (R.mode === 'effacer' || R.mode === 'surl') {
        e.preventDefault();
        const t = el('div', 'ed-trace'); pg.calque.appendChild(t);
        let x2 = x, y2 = y;
        const mv = ev => {
          x2 = (ev.clientX - r.left) * echelle; y2 = (ev.clientY - r.top) * echelle;
          Object.assign(t.style, { left: Math.min(x, x2) / pg.vp.width * 100 + '%', top: Math.min(y, y2) / pg.vp.height * 100 + '%', width: Math.abs(x2 - x) / pg.vp.width * 100 + '%', height: Math.abs(y2 - y) / pg.vp.height * 100 + '%' });
        };
        const up = () => {
          removeEventListener('pointermove', mv); removeEventListener('pointerup', up); t.remove();
          if (Math.abs(x2 - x) < 3 || Math.abs(y2 - y) < 3) return;
          const zone = { x: Math.min(x, x2), y: Math.min(y, y2), w: Math.abs(x2 - x), h: Math.abs(y2 - y) };
          const fond = R.mode === 'effacer' ? couleursDe(pg, zone.x, zone.y, zone.w, zone.h).fond : null;
          memo();
          R.objets.push(Object.assign({ id: R.idSuivant++, page: pg.n, type: R.mode === 'effacer' ? 'blanc' : 'surl', fond }, zone));
          dessinerCalque(pg);
        };
        addEventListener('pointermove', mv); addEventListener('pointerup', up);
      }
    });
  }

  // ---------- Édition d'un texte (paragraphe corrigé ou texte ajouté) ----------
  function editer(d, tout) {
    if (!d || R.edition === d) return;
    finEdition();
    if (d.classList.contains('ed-obj')) memo();
    R.edition = d;
    d.contentEditable = 'true';
    d.querySelectorAll('.poignee,.x').forEach(x => x.remove());
    R.racine.querySelector('.ed-format').hidden = false;
    d.focus();
    const sel = window.getSelection(), rg = document.createRange();
    rg.selectNodeContents(d); if (!tout) rg.collapse(false);
    sel.removeAllRanges(); sel.addRange(rg);
  }

  function finEdition(sansGarder) {
    const d = R && R.edition;
    if (!d) return;
    R.edition = null;
    d.contentEditable = 'false';
    R.racine.querySelector('.ed-format').hidden = true;
    if (sansGarder) return;
    const html = d.innerHTML.replace(/<span class="(poignee|x)"[^>]*>.*?<\/span>/g, '');
    const pg = R.pages[(d.closest('.ed-page').dataset.n) - 1];
    if (d.classList.contains('ed-corr')) {
      const c = R.corrections[d.dataset.cle];
      if (html === c.htmlOrigine) {                      // rien n'a changé : on laisse le paragraphe d'origine
        delete R.corrections[d.dataset.cle]; R.histo.pop(); majBoutons();
        dessinerCalque(pg); if (R.mode === 'texte') afficherBlocs(pg);
        return;
      }
      c.html = html;
      // Texte plus long que l'original : on réduit un peu les lettres pour qu'il tienne à sa place
      const hMax = Math.max(c.h, (c.n || 1) * c.interligne * c.taille) / pg.vp.height * pg.div.getBoundingClientRect().height * 1.04;
      let k = 1; d.style.minHeight = '0';
      d.style.fontSize = c.taille / pg.vp.width * 100 + 'cqw';
      while (d.getBoundingClientRect().height > hMax && k > 0.87) { k -= 0.03; d.style.fontSize = c.taille * k / pg.vp.width * 100 + 'cqw'; }
      if (d.getBoundingClientRect().height > hMax) { k = 1; d.style.fontSize = c.taille / pg.vp.width * 100 + 'cqw'; }
      c.ajust = k;
      if (k === 1 && d.getBoundingClientRect().height > hMax) toast('Le texte est plus long que l\'original : il va déborder sur la suite de la page.');
      else if (k < 1) toast('Texte un peu réduit pour tenir à la place de l\'original.');
      c.runs = lireTexte(d, c.taille * k);
    } else {
      const o = R.objets.find(o => o.id == d.dataset.id);
      if (!d.textContent.trim()) R.objets = R.objets.filter(x => x !== o);
      else {
        o.html = html; o.runs = lireTexte(d, o.taille);
        o.w = d.getBoundingClientRect().width * pg.vp.width / pg.div.getBoundingClientRect().width;
      }
    }
    dessinerCalque(pg);
    if (R.mode === 'texte') afficherBlocs(pg);
  }

  // Transforme le texte modifié en morceaux (gras, italique, souligné, couleur, taille)
  function lireTexte(racine, tailleBase) {
    const morceaux = [];
    const pxBase = parseFloat(getComputedStyle(racine).fontSize) || 16;
    const souligne = n => { for (let e = n; e && e !== racine; e = e.parentElement) if (e.tagName === 'U' || /underline/.test(e.style.textDecoration || '')) return true; return false; };
    const parcours = (n, debutBloc) => {
      for (const c of n.childNodes) {
        if (c.nodeType === 3) {
          if (!c.data) continue;
          const st = getComputedStyle(c.parentElement);
          morceaux.push({ t: c.data, g: parseInt(st.fontWeight) >= 600, i: st.fontStyle === 'italic', u: souligne(c.parentElement), c: st.color, k: parseFloat(st.fontSize) / pxBase });
        } else if (c.nodeType === 1) {
          if (c.classList.contains('poignee') || c.classList.contains('x')) continue;
          if (c.tagName === 'BR') { morceaux.push({ t: '\n' }); continue; }
          const bloc = /^(DIV|P)$/.test(c.tagName);
          if (bloc && morceaux.length && morceaux[morceaux.length - 1].t !== '\n') morceaux.push({ t: '\n' });
          parcours(c);
        }
      }
    };
    parcours(racine);
    while (morceaux.length && morceaux[morceaux.length - 1].t === '\n') morceaux.pop();
    morceaux.forEach(m => { if (m.k) m.taille = tailleBase * m.k; });
    return morceaux;
  }

  // ---------- Image ----------
  function imageChoisie(e) {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    const lecteur = new FileReader();
    lecteur.onload = () => {
      const im = new Image();
      im.onload = () => {
        // On réduit les très grandes photos et on les met en JPEG (PNG si l'image a de la transparence)
        const max = 1600, k = Math.min(1, max / Math.max(im.width, im.height));
        const c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        const png = /png|gif|webp/.test(f.type);
        const src = c.toDataURL(png ? 'image/png' : 'image/jpeg', 0.88);
        poser(png ? 'image' : 'image', src, im.height / im.width, 0.45);
        toast('Image ajoutée : déplacez-la, ou agrandissez-la avec le rond bleu');
      };
      im.onerror = () => toast('Cette image ne peut pas être lue. Essayez une photo en JPEG ou PNG.');
      im.src = lecteur.result;
    };
    lecteur.readAsDataURL(f);
  }

  function poser(type, src, ratio, part, enBas) {
    const pg = pageVisible();
    const w = pg.vp.width * part, h = w * ratio;
    memo();
    const o = { id: R.idSuivant++, page: pg.n, type, src, ratio, w, h, x: (pg.vp.width - w) / 2, y: enBas ? pg.vp.height * 0.72 : (pg.vp.height - h) / 2 };
    // Si la page n'est visible qu'en partie, on pose l'objet dans la partie visible
    const r = pg.div.getBoundingClientRect(), hz = R.defile.getBoundingClientRect(), echelle = pg.vp.width / r.width;
    const hautVisible = Math.max(0, (hz.top - r.top) * echelle), basVisible = Math.min(pg.vp.height, (hz.bottom - r.top) * echelle);
    if (o.y < hautVisible || o.y + h > basVisible) o.y = Math.max(0, (hautVisible + basVisible - h) / 2);
    R.objets.push(o); R.choisi = o.id;
    dessinerCalque(pg);
  }

  // ---------- Signature ----------
  function ouvrirSignature() {
    const memoire = (() => { try { return localStorage.getItem('papyrus-signature'); } catch (e) { return null; } })();
    const v = el('div', 'ed-voile');
    v.innerHTML = `<div class="ed-fen">
<div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:18px">Votre signature</b><button type="button" class="ed-fermer fs">✕</button></div>
${memoire ? `<button type="button" class="ed-btn sec reutil" style="width:100%;margin-top:12px;display:flex;align-items:center;justify-content:center;gap:10px">Utiliser ma signature <img src="${memoire}" style="height:30px"></button>` : ''}
<div class="ed-choix"><button class="on" data-s="d" type="button">Dessiner</button><button data-s="t" type="button">Taper mon nom</button></div>
<div class="sd"><canvas class="ed-sig"></canvas><p style="margin:6px 0 0;display:flex;justify-content:space-between;font-size:13px;color:#5d6a85"><span>Signez avec le doigt ou la souris</span><a href="#" class="eff" style="color:#2457d6">Effacer</a></p></div>
<div class="st" hidden><input class="ed-nom" placeholder="Votre nom" autocomplete="name"></div>
<label style="display:flex;gap:8px;align-items:center;margin:12px 0;font-size:13px;color:#5d6a85"><input type="checkbox" class="garder" checked> Retenir ma signature sur cet appareil</label>
<button class="ed-btn placer" type="button" style="width:100%">Placer la signature</button></div>`;
    R.racine.appendChild(v);
    const q = s => v.querySelector(s);
    const cv = q('canvas'); let vide = true, trace = false, sorte = 'd';
    requestAnimationFrame(() => {
      const r = cv.getBoundingClientRect(); cv.width = r.width * 2; cv.height = r.height * 2;
      const x = cv.getContext('2d'); x.lineWidth = 5; x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#1c2a4e';
      cv.onpointerdown = e => { trace = true; cv.setPointerCapture(e.pointerId); x.beginPath(); x.moveTo(e.offsetX * 2, e.offsetY * 2); };
      cv.onpointermove = e => { if (!trace) return; x.lineTo(e.offsetX * 2, e.offsetY * 2); x.stroke(); vide = false; };
      cv.onpointerup = () => trace = false;
    });
    const fermer = () => { v.remove(); choisirMode(null); R.mode = null; R.racine.className = 'ed'; R.racine.querySelectorAll('.ed-outils [data-m]').forEach(b => b.classList.remove('on')); R.racine.querySelector('.ed-aide').textContent = 'Choisissez un outil dans la barre.'; };
    q('.fs').onclick = fermer;
    q('.eff').onclick = e => { e.preventDefault(); cv.getContext('2d').clearRect(0, 0, cv.width, cv.height); vide = true; };
    v.querySelectorAll('.ed-choix button').forEach(b => b.onclick = () => {
      sorte = b.dataset.s; v.querySelectorAll('.ed-choix button').forEach(x => x.classList.toggle('on', x === b));
      q('.sd').hidden = sorte !== 'd'; q('.st').hidden = sorte !== 't'; if (sorte === 't') q('.ed-nom').focus();
    });
    const placer = src => {
      const im = new Image();
      im.onload = () => { poser('signature', src, im.height / im.width, 0.32, true); toast('Signature placée : déplacez-la où vous voulez'); };
      im.src = src; fermer();
    };
    if (memoire) q('.reutil').onclick = () => placer(memoire);
    q('.placer').onclick = () => {
      let src;
      if (sorte === 'd') { if (vide) return toast('Dessinez votre signature d\'abord'); src = rogner(cv); }
      else {
        const nom = q('.ed-nom').value.trim(); if (!nom) return toast('Tapez votre nom d\'abord');
        const c = document.createElement('canvas'); c.width = 1000; c.height = 240;
        const x = c.getContext('2d'); x.font = '600 120px "Snell Roundhand","Segoe Script","Brush Script MT",cursive'; x.fillStyle = '#1c2a4e'; x.textBaseline = 'middle';
        x.fillText(nom, 20, 125); src = rogner(c);
      }
      if (q('.garder').checked) { try { localStorage.setItem('papyrus-signature', src); } catch (e) { } }
      placer(src);
    };
  }
  // Garde seulement la partie dessinée (sans le grand vide autour)
  function rogner(c) {
    const x = c.getContext('2d'), d = x.getImageData(0, 0, c.width, c.height).data;
    let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
    for (let y = 0; y < c.height; y += 2) for (let i = 0; i < c.width; i += 2) if (d[(y * c.width + i) * 4 + 3] > 20) { x0 = Math.min(x0, i); x1 = Math.max(x1, i); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    if (x1 <= x0) return c.toDataURL('image/png');
    const m = 12, o = document.createElement('canvas');
    o.width = x1 - x0 + 2 * m; o.height = y1 - y0 + 2 * m;
    o.getContext('2d').drawImage(c, x0 - m, y0 - m, o.width, o.height, 0, 0, o.width, o.height);
    return o.toDataURL('image/png');
  }

  // ---------- Fin : fabrication du nouveau PDF ----------
  function resume() {
    const n = { corr: Object.keys(R.corrections).length, txt: 0, image: 0, signature: 0, blanc: 0, surl: 0 };
    R.objets.forEach(o => n[o.type]++);
    const pl = (k, s, p) => k ? k + ' ' + (k > 1 ? p : s) : '';
    return [pl(n.corr, 'paragraphe corrigé', 'paragraphes corrigés'), pl(n.txt, 'texte ajouté', 'textes ajoutés'), pl(n.image, 'image ajoutée', 'images ajoutées'),
      pl(n.signature, 'signature', 'signatures'), pl(n.blanc, 'zone effacée', 'zones effacées'), pl(n.surl, 'passage surligné', 'passages surlignés')].filter(Boolean);
  }

  async function terminer() {
    finEdition(); selection(null);
    const r = resume();
    const f = el('div', 'ed-fin');
    f.innerHTML = `<svg width="56" height="56"><use href="#logo"/></svg><h2>Votre PDF est <em>prêt</em> !</h2><p class="res">${r.length ? r.join(' · ') : 'Aucune modification'}</p>
<button class="ed-btn enr" type="button">⬇ Enregistrer le PDF</button><button class="ed-btn sec conv" type="button">📖 Le convertir en livre (EPUB)</button>
<p style="font-size:13px;margin-top:14px">Votre PDF d'origine n'est pas modifié.</p><p class="etat" style="font-size:13px"></p>
<button class="ed-fermer rev" type="button" style="margin-top:12px">‹ Revenir au document</button>`;
    R.racine.appendChild(f);
    const q = s => f.querySelector(s);
    q('.rev').onclick = () => f.remove();
    let blob = null;
    const fabriquer = async () => {
      if (blob) return blob;
      q('.etat').textContent = 'Fabrication du PDF…';
      f.querySelectorAll('.ed-btn').forEach(b => b.disabled = true);
      try { blob = new Blob([await fabriquerPdf()], { type: 'application/pdf' }); q('.etat').textContent = ''; }
      catch (e) { console.error(e); q('.etat').textContent = 'Le PDF n\'a pas pu être fabriqué : ' + (e.message || e); }
      f.querySelectorAll('.ed-btn').forEach(b => b.disabled = false);
      return blob;
    };
    const nom = R.fichier.name.replace(/\.pdf$/i, '') + ' (modifié).pdf';
    q('.enr').onclick = async () => { const b = await fabriquer(); if (b && R.options.enregistrer) R.options.enregistrer(b, nom); };
    q('.conv').onclick = async () => {
      const b = await fabriquer(); if (!b) return;
      const fichier = new File([b], nom, { type: 'application/pdf' });
      fermer(); if (R0.options.convertir) R0.options.convertir(fichier);
    };
    let R0 = R;
  }

  async function fabriquerPdf() {
    const L = PDFLib;
    const doc = await L.PDFDocument.load(R.octets, { updateMetadata: false });
    const polices = {};
    const police = async (serif, g, i) => {
      const nom = serif ? (g && i ? 'TimesRomanBoldItalic' : g ? 'TimesRomanBold' : i ? 'TimesRomanItalic' : 'TimesRoman')
                        : (g && i ? 'HelveticaBoldOblique' : g ? 'HelveticaBold' : i ? 'HelveticaOblique' : 'Helvetica');
      return polices[nom] || (polices[nom] = await doc.embedFont(L.StandardFonts[nom]));
    };
    const images = {};
    const pages = doc.getPages();
    for (const pg of R.pages) {
      const corr = Object.values(R.corrections).filter(c => c.page === pg.n);
      const objs = R.objets.filter(o => o.page === pg.n);
      if (!corr.length && !objs.length) continue;
      const page = pages[pg.n - 1];
      const rot = ((page.getRotation().angle % 360) + 360) % 360;
      const vers = (x, y) => pg.vp.convertToPdfPoint(x, y);
      // 1. L'ancien texte des paragraphes corrigés est retiré du PDF (pas seulement caché)
      if (corr.length) {
        const zones = corr.map(c => {
          const [ax, ay] = vers(c.x - 1, c.y - 1), [bx, by] = vers(c.x + c.w + 1, c.y + c.h + 1);
          return [Math.min(ax, bx), Math.min(ay, by), Math.max(ax, bx), Math.max(ay, by)];
        });
        try { retirerTexte(doc, page, zones); } catch (e) { console.warn('Texte d\'origine seulement caché', e); }
      }
      const rect = (x, y, w, h, opts) => {
        const [ox, oy] = vers(x, y + h);
        page.drawRectangle(Object.assign({ x: ox, y: oy, width: w, height: h, rotate: L.degrees(rot), borderWidth: 0 }, opts));
      };
      // 2. Fond blanc sous les paragraphes corrigés, puis le nouveau texte
      for (const c of corr) {
        rect(c.x - 1, c.y - 1, c.w + 2, c.h + 2, { color: rgb(c.fond) });
        const runs = c.runs || [{ t: c.texte || '' }];
        await ecrire(page, runs, c.x, c.y, c.w + 1, c.taille * (c.ajust || 1), c.interligne, c.serif, police, vers, rot);
      }
      // 3. Objets ajoutés, dans l'ordre où ils ont été posés
      for (const o of objs) {
        if (o.type === 'blanc') rect(o.x, o.y, o.w, o.h, { color: rgb(o.fond) });
        else if (o.type === 'surl') rect(o.x, o.y, o.w, o.h, { color: L.rgb(1, 0.89, 0), opacity: 0.4, blendMode: L.BlendMode.Multiply });
        else if (o.type === 'txt' && o.runs) await ecrire(page, o.runs, o.x, o.y + 2, (o.w || 200) * 1.08 + 4, o.taille, 1.25, false, police, vers, rot, 4);
        else if (o.type === 'image' || o.type === 'signature') {
          let im = images[o.src];
          if (!im) {
            const octets = await (await fetch(o.src)).arrayBuffer();
            im = images[o.src] = o.src.startsWith('data:image/png') ? await doc.embedPng(octets) : await doc.embedJpg(octets);
          }
          const [ox, oy] = vers(o.x, o.y + o.h);
          page.drawImage(im, { x: ox, y: oy, width: o.w, height: o.h, rotate: L.degrees(rot) });
        }
      }
    }
    return doc.save();
  }

  // Écrit des morceaux de texte avec retour à la ligne automatique dans la largeur donnée
  const ENC = new Map();
  function encodable(ch) {
    if (ENC.has(ch)) return ENC.get(ch);
    const remplace = { ' ': ' ', ' ': ' ', '‑': '-', '‐': '-', '­': '', '​': '' };
    let r = ch in remplace ? remplace[ch] : ch;
    try { if (r && PDFLib.StandardFonts && !/[\u0000-ÿ€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]/.test(r)) r = '?'; } catch (e) { r = '?'; }
    ENC.set(ch, r); return r;
  }
  async function ecrire(page, morceaux, x, y, largeur, tailleBase, interligne, serif, police, vers, rot, marge = 0) {
    const L = PDFLib;
    // Mots avec leur style
    const mots = [];
    for (const m of morceaux) {
      if (m.t === '\n') { mots.push({ nl: true }); continue; }
      const t = [...m.t.replace(/ /g, ' ')].map(encodable).join('');
      for (const part of t.split(/( +)/)) {
        if (!part) continue;
        const f = await police(serif, m.g, m.i);
        const taille = m.taille || tailleBase;
        mots.push({ t: part, esp: /^ +$/.test(part), f, taille, u: m.u, c: couleur(m.c), w: f.widthOfTextAtSize(part, taille) });
      }
    }
    // Lignes
    const lignes = [[]]; let w = 0;
    for (const m of mots) {
      if (m.nl) { lignes.push([]); w = 0; continue; }
      const l = lignes[lignes.length - 1];
      if (!m.esp && w + m.w > largeur && l.some(x => !x.esp)) { while (l.length && l[l.length - 1].esp) l.pop(); lignes.push([m]); w = m.w; continue; }
      if (m.esp && !l.length) continue;
      l.push(m); w += m.w;
    }
    let haut = y + marge * 0;
    const asc = serif ? 0.891 : 0.905, desc = serif ? 0.216 : 0.212;
    for (const l of lignes) {
      const taille = l.length ? Math.max(...l.map(m => m.taille)) : tailleBase;
      const hl = taille * interligne;
      const base = haut + (hl - (asc + desc) * taille) / 2 + asc * taille;
      let cx = x + marge * 0;
      for (const m of l) {
        if (!m.esp) {
          const [px, py] = vers(cx, base);
          page.drawText(m.t, { x: px, y: py, size: m.taille, font: m.f, color: m.c, rotate: L.degrees(rot) });
        }
        if (m.u) {
          const [ax, ay] = vers(cx, base + m.taille * 0.12), [bx, by] = vers(cx + m.w, base + m.taille * 0.12);
          page.drawLine({ start: { x: ax, y: ay }, end: { x: bx, y: by }, thickness: Math.max(0.5, m.taille * 0.06), color: m.c });
        }
        cx += m.w;
      }
      haut += hl;
    }
  }
  function rgb(c) { return c ? PDFLib.rgb(c[0] / 255, c[1] / 255, c[2] / 255) : PDFLib.rgb(1, 1, 1); }
  function couleur(css) {
    const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(css || '');
    return m ? PDFLib.rgb(m[1] / 255, m[2] / 255, m[3] / 255) : PDFLib.rgb(0.07, 0.07, 0.07);
  }

  // ---------- Retirer le texte d'origine d'une zone (lecture du contenu de la page) ----------
  function retirerTexte(doc, page, zones) {
    const L = PDFLib;
    const contenus = page.node.Contents();
    if (!contenus) return;
    const flux = contenus instanceof L.PDFArray ? contenus.asArray().map(r => doc.context.lookup(r)) : [contenus];
    const morceaux = flux.map(f => f instanceof L.PDFRawStream ? L.decodePDFRawStream(f).decode() : null);
    if (morceaux.some(m => !m)) return;
    const total = morceaux.reduce((a, m) => a + m.length + 1, 0);
    const o = new Uint8Array(total); let p = 0;
    for (const m of morceaux) { o.set(m, p); p += m.length; o[p++] = 10; }
    const aRetirer = analyser(o, zones);
    if (!aRetirer.length) return;
    const parts = []; let d = 0;
    for (const [a, b] of aRetirer) { parts.push(o.subarray(d, a)); d = b; }
    parts.push(o.subarray(d));
    const n = new Uint8Array(parts.reduce((s, x) => s + x.length, 0)); p = 0;
    for (const x of parts) { n.set(x, p); p += x.length; }
    const ref = doc.context.register(doc.context.flateStream(n));
    page.node.set(L.PDFName.of('Contents'), ref);
  }

  // Lit les opérations de dessin et repère celles qui écrivent du texte dans une des zones
  function analyser(o, zones) {
    const N = o.length;
    const blanc = c => c === 32 || c === 10 || c === 13 || c === 9 || c === 12 || c === 0;
    const delim = c => c === 40 || c === 41 || c === 60 || c === 62 || c === 91 || c === 93 || c === 123 || c === 125 || c === 47 || c === 37;
    const mul = (m, n) => [m[0] * n[0] + m[1] * n[2], m[0] * n[1] + m[1] * n[3], m[2] * n[0] + m[3] * n[2], m[2] * n[1] + m[3] * n[3], m[4] * n[0] + m[5] * n[2] + n[4], m[4] * n[1] + m[5] * n[3] + n[5]];
    const ID = [1, 0, 0, 1, 0, 0];
    let ctm = ID.slice(), pile = [], tm = ID.slice(), tlm = ID.slice(), tl = 0;
    const res = [];
    let ops = [], debut = -1, i = 0;
    const dans = () => { const m = mul(tm, ctm), x = m[4], y = m[5]; return zones.some(z => x >= z[0] && x <= z[2] && y >= z[1] && y <= z[3]); };
    const td = (tx, ty) => { tlm = mul([1, 0, 0, 1, tx, ty], tlm); tm = tlm.slice(); };
    while (i < N) {
      const c = o[i];
      if (blanc(c)) { i++; continue; }
      if (c === 37) { while (i < N && o[i] !== 10 && o[i] !== 13) i++; continue; }
      const t0 = i;
      if (debut < 0) debut = t0;
      if (c === 40) {                                   // chaîne ( … )
        let prof = 0;
        for (; i < N; i++) { const k = o[i]; if (k === 92) { i++; continue; } if (k === 40) prof++; else if (k === 41 && --prof === 0) { i++; break; } }
        ops.push(null); continue;
      }
      if (c === 60 && o[i + 1] === 60) { ops.push(null); i += 2; continue; }
      if (c === 62 && o[i + 1] === 62) { ops.push(null); i += 2; continue; }
      if (c === 60) { while (i < N && o[i] !== 62) i++; i++; ops.push(null); continue; }
      if (c === 91 || c === 93 || c === 123 || c === 125) { i++; ops.push(null); continue; }
      if (c === 47) { i++; while (i < N && !blanc(o[i]) && !delim(o[i])) i++; ops.push(null); continue; }
      while (i < N && !blanc(o[i]) && !delim(o[i])) i++;
      const mot = String.fromCharCode(...o.subarray(t0, i));
      const nb = Number(mot);
      if (mot !== '' && !isNaN(nb)) { ops.push(nb); continue; }
      if (mot === 'true' || mot === 'false' || mot === 'null') { ops.push(null); continue; }
      // C'est un opérateur
      const a = ops;
      switch (mot) {
        case 'q': pile.push(ctm.slice()); break;
        case 'Q': ctm = pile.pop() || ID.slice(); break;
        case 'cm': if (a.length >= 6) ctm = mul(a.slice(-6), ctm); break;
        case 'BT': tm = ID.slice(); tlm = ID.slice(); break;
        case 'Tm': if (a.length >= 6) { tm = a.slice(-6); tlm = tm.slice(); } break;
        case 'Td': td(a[a.length - 2] || 0, a[a.length - 1] || 0); break;
        case 'TD': tl = -(a[a.length - 1] || 0); td(a[a.length - 2] || 0, a[a.length - 1] || 0); break;
        case 'TL': tl = a[a.length - 1] || 0; break;
        case 'T*': td(0, -tl); break;
        case "'": case '"': td(0, -tl); if (dans()) res.push([debut, i]); break;
        case 'Tj': case 'TJ': if (dans()) res.push([debut, i]); break;
        case 'BI': {                                      // image dans le flux : on saute ses données
          const j = indexDe(o, [73, 68], i); if (j < 0) return [];
          let k = j + 3;
          while (k < N && !(blanc(o[k - 1]) && o[k] === 69 && o[k + 1] === 73 && (k + 2 >= N || blanc(o[k + 2])))) k++;
          i = k + 2; break;
        }
      }
      ops = []; debut = -1;
    }
    return res;
  }
  function indexDe(o, motif, depuis) {
    for (let i = depuis; i < o.length - motif.length; i++) if (motif.every((m, k) => o[i + k] === m) && (i === 0 || o[i - 1] <= 32) && o[i + motif.length] <= 32) return i;
    return -1;
  }

  // ---------- Fermeture ----------
  function demanderFermeture() {
    if (R.modifie && !R.confirme) { R.confirme = true; setTimeout(() => R && (R.confirme = false), 3500); return toast('Touchez encore « Fermer » pour abandonner vos modifications.'); }
    fermer();
  }
  function fermer() {
    if (!R) return;
    R.observ && R.observ.disconnect();
    R.pages.forEach(pg => { const c = pg.div.querySelector('canvas'); c.width = c.height = 0; });
    R.pdf.destroy();
    R.racine.remove();
    document.documentElement.style.overflow = '';
    const cb = R.options.quandFermeture; R = null;
    if (cb) cb();
  }

  return { ouvrir, fermer };
})();
