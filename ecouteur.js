// Papyrus : écouter un EPUB à voix haute avec la voix de l'appareil (synthèse vocale du navigateur)
const Ecouteur = (() => {
  const CSS = `
.ec{position:fixed;inset:0;z-index:50;background:#f3f5f9;display:flex;flex-direction:column;font-family:Inter,system-ui,-apple-system,sans-serif;color:#1c2a4e}
.ec button,.ec select{font-family:inherit}
.ec-haut{display:flex;align-items:center;gap:12px;background:#fff;border-bottom:1px solid #e3e8f0;padding:10px 14px;flex:none}
.ec-couv{width:46px;aspect-ratio:2/3;border-radius:6px;object-fit:cover;flex:none;background:linear-gradient(160deg,#2457d6,#7ea0f5);box-shadow:0 3px 10px rgba(28,42,78,.18)}
.ec-titre{flex:1;min-width:0}
.ec-titre b{display:block;font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ec-titre span{display:block;font-size:12px;color:#5d6a85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ec-b{border:0;background:#f3f5f9;border-radius:10px;padding:8px 12px;font-weight:700;font-size:14px;color:#1c2a4e;cursor:pointer;white-space:nowrap}
.ec-texte{flex:1;overflow:auto;-webkit-overflow-scrolling:touch;padding:18px 16px 30px}
.ec-page{max-width:720px;margin:0 auto;background:#fff;border-radius:18px;padding:22px 20px;box-shadow:0 4px 18px rgba(28,42,78,.06);font-family:Literata,Georgia,"Times New Roman",serif;font-size:19px;line-height:1.7}
.ec-page h3{font-family:Nunito,Inter,sans-serif;font-size:17px;color:#2457d6;margin:0 0 12px}
.ec-page p{margin:0 0 14px}
.ec-ph{border-radius:5px;cursor:pointer;transition:background .2s,color .2s}
.ec-ph.lue{color:#9aa5bd}
.ec-ph.en{background:#fff1a8;color:#1c2a4e}
.ec-aide{max-width:720px;margin:10px auto 0;text-align:center;font-size:13px;color:#5d6a85}
.ec-bas{background:#fff;border-top:1px solid #e3e8f0;padding:12px 16px calc(14px + env(safe-area-inset-bottom));box-shadow:0 -8px 30px rgba(28,42,78,.06);flex:none}
.ec-bas .in{max-width:720px;margin:0 auto}
.ec-barre{height:8px;border-radius:9px;background:#e3e8f0;overflow:hidden;cursor:pointer;touch-action:none}
.ec-barre i{display:block;height:100%;width:0;background:#2457d6}
.ec-temps{display:flex;justify-content:space-between;font-size:12px;color:#5d6a85;margin:6px 0 8px;font-weight:600}
.ec-cmd{display:flex;align-items:center;justify-content:center;gap:18px}
.ec-cmd button{border:0;cursor:pointer}
.ec-rond{width:66px;height:66px;border-radius:50%;background:#2457d6;color:#fff;font-size:26px;box-shadow:0 8px 20px rgba(36,87,214,.35);display:flex;align-items:center;justify-content:center}
.ec-saut{width:48px;height:48px;border-radius:50%;background:#e8efff;color:#2457d6;font-size:20px}
.ec-regl{display:flex;gap:8px;justify-content:center;margin-top:10px;flex-wrap:wrap}
.ec-regl button,.ec-regl select{border:1px solid #e3e8f0;background:#fff;border-radius:99px;padding:7px 12px;font-weight:600;font-size:13px;color:#1c2a4e;cursor:pointer;max-width:190px}
.ec-regl .on{background:#e8efff;color:#2457d6;border-color:#c9d7fb}
.ec-voile{position:absolute;inset:0;background:rgba(28,42,78,.45);z-index:5;display:flex;align-items:flex-end;justify-content:center}
.ec-fen{background:#fff;width:100%;max-width:520px;border-radius:22px 22px 0 0;padding:18px 18px calc(22px + env(safe-area-inset-bottom));max-height:72vh;overflow:auto;box-sizing:border-box}
@media(min-width:700px){.ec-voile{align-items:center}.ec-fen{border-radius:22px}}
.ec-fen .ch{display:block;width:100%;text-align:left;border:0;background:#f3f5f9;border-radius:12px;padding:12px;margin:6px 0;font-weight:600;font-size:15px;color:#1c2a4e;cursor:pointer}
.ec-fen .ch.on{background:#e8efff;color:#2457d6}
.ec-toast{position:absolute;left:50%;bottom:200px;transform:translateX(-50%);background:#1c2a4e;color:#fff;padding:10px 16px;border-radius:14px;font-size:14px;max-width:88%;text-align:center;z-index:9;opacity:0;transition:opacity .25s;pointer-events:none}
.ec-toast.vu{opacity:1}
.ec-fen .ligne{display:flex;align-items:center;gap:10px;background:#f3f5f9;border-radius:12px;padding:10px 12px;margin:6px 0;font-size:15px;cursor:pointer}
.ec-fen .ligne input{width:20px;height:20px;accent-color:#2457d6;flex:none}
.ec-fen .ligne span{flex:1;min-width:0;font-weight:600}
.ec-fen .ligne small{color:#5d6a85;font-size:12px;white-space:nowrap}
.ec-fen .info{font-size:14px;color:#5d6a85;line-height:1.5;margin:4px 0 10px}
.ec-fen .liens{display:flex;gap:8px;margin:4px 0}
.ec-fen .liens button{border:0;background:none;color:#2457d6;font-weight:700;font-size:14px;cursor:pointer;padding:4px 0}
.ec-fen .grand{display:block;width:100%;border:0;border-radius:14px;padding:14px;font-size:16px;font-weight:800;background:#2457d6;color:#fff;cursor:pointer;margin-top:12px}
.ec-fen .grand:disabled{background:#b9c6e6}
.ec-fen .grand.doux{background:#f3f5f9;color:#1c2a4e}
.ec-fen .prog{height:10px;border-radius:9px;background:#e3e8f0;overflow:hidden;margin:14px 0 8px}
.ec-fen .prog i{display:block;height:100%;width:0;background:#2457d6;transition:width .3s}
.ec-fen .etat{display:flex;justify-content:space-between;font-size:13px;color:#5d6a85;font-weight:600}
.ec-fen .pret{text-align:center;font-size:44px;margin:6px 0}
.ec-attente{display:flex;align-items:center;justify-content:center;gap:8px;font-size:13px;color:#2457d6;font-weight:700;min-height:0;margin-bottom:6px}
.ec-attente:empty{display:none}
.ec-attente .rond{width:14px;height:14px;border:2px solid #c9d7fb;border-top-color:#2457d6;border-radius:50%;animation:ec-t .8s linear infinite;flex:none}
@keyframes ec-t{to{transform:rotate(360deg)}}
.ec-fen h4{margin:16px 0 6px;font-size:13px;font-weight:800;color:#5d6a85;text-transform:uppercase;letter-spacing:.04em}
.ec-fen .v{display:flex;align-items:center;gap:10px;width:100%;text-align:left;border:0;background:#f3f5f9;border-radius:12px;padding:12px;margin:6px 0;font-size:15px;color:#1c2a4e;cursor:pointer}
.ec-fen .v.on{background:#e8efff;color:#2457d6;box-shadow:inset 0 0 0 2px #2457d6}
.ec-fen .v>span:first-child{flex:1}.ec-fen .v b{display:block}.ec-fen .v small{display:block;color:#5d6a85;font-size:12px;margin-top:2px;font-weight:500}
.ec-fen .badge{display:inline-block;background:#e5484d;color:#fff;border-radius:99px;font-size:11px;font-weight:800;padding:3px 8px;margin-left:4px;vertical-align:1px}
.ec-vide{max-width:520px;margin:40px auto;text-align:center;background:#fff;border-radius:18px;padding:24px;font-size:15px;color:#5d6a85}
`;
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const echap = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const FABRICATION = 0.45;          // vitesse de fabrication du MP3 par rapport à l'écoute (mesurée)
  const VITESSES = [0.75, 1, 1.25, 1.5, 1.75, 2];
  const SIGNES_PAR_SECONDE = 15;   // vitesse de lecture moyenne d'une voix, pour estimer le temps restant
  let E = null;

  // ---------- Lecture de l'EPUB : chapitres, paragraphes, phrases ----------
  const lireXml = t => new DOMParser().parseFromString(t, 'application/xml');
  const resoudre = (base, rel) => { try { return decodeURIComponent(new URL(rel, 'http://x/' + base).pathname.slice(1)); } catch (e) { return rel; } };

  function couper(texte) {
    const morceaux = texte.match(/[^.!?…]+(?:[.!?…]+[»”"’)\]]*|$)\s*/g) || [texte];
    const res = [];
    for (let m of morceaux) {
      m = m.trim(); if (!m) continue;
      if (res.length && (m.length < 4 || /^[»”")\]]/.test(m))) { res[res.length - 1] += ' ' + m; continue; }
      // Phrases très longues : on coupe aux points-virgules ou aux virgules (certaines voix s'arrêtent sinon)
      while (m.length > 260) {
        let k = m.lastIndexOf(';', 240); if (k < 80) k = m.lastIndexOf(',', 240); if (k < 80) k = m.lastIndexOf(' ', 240); if (k < 40) k = 240;
        res.push(m.slice(0, k + 1).trim()); m = m.slice(k + 1).trim();
      }
      if (m) res.push(m);
    }
    return res;
  }

  async function analyser(epub) {
    const zip = await JSZip.loadAsync(epub);
    const cont = lireXml(await zip.file('META-INF/container.xml').async('string'));
    const opfChemin = cont.getElementsByTagNameNS('*', 'rootfile')[0].getAttribute('full-path');
    const opf = lireXml(await zip.file(opfChemin).async('string'));
    const t = opf.getElementsByTagNameNS('*', 'title')[0], a = opf.getElementsByTagNameNS('*', 'creator')[0];
    const items = {}; [...opf.getElementsByTagNameNS('*', 'item')].forEach(i => items[i.getAttribute('id')] = i);
    const spine = [...opf.getElementsByTagNameNS('*', 'itemref')].map(r => items[r.getAttribute('idref')]).filter(Boolean);
    const chapitres = [], phrases = [];
    let chap = null, para = 0, titres = 0;
    for (const [n, it] of spine.entries()) {
      const f = zip.file(resoudre(opfChemin, it.getAttribute('href')));
      if (!f) continue;
      const src = await f.async('string');
      let doc = new DOMParser().parseFromString(src, 'application/xhtml+xml');
      if (doc.getElementsByTagName('parsererror').length) doc = new DOMParser().parseFromString(src, 'text/html');
      const corps = doc.getElementsByTagName('body')[0];
      if (!corps) continue;
      const blocs = [...corps.querySelectorAll('h1,h2,h3,h4,h5,h6,p,li,blockquote,dt,dd,figcaption,pre')]
        .filter(b => !b.parentElement.closest('p,li,blockquote,dt,dd,figcaption,pre'));
      if (!blocs.length && corps.textContent.trim()) blocs.push(corps);
      for (const b of blocs) {
        const texte = b.textContent.replace(/\s+/g, ' ').trim();
        if (!texte) continue;
        const titre = /^H[1-3]$/i.test(b.tagName);
        if (titre || !chap) {
          if (titre) titres++;
          chap = { titre: titre ? texte : 'Début', debut: phrases.length, phrases: 0 };
          chapitres.push(chap);
        }
        for (const s of couper(texte)) { phrases.push({ t: s, c: chapitres.length - 1, p: para, titre, f: n }); chap.phrases++; }
        para++;
      }
    }
    // Pas de titres dans le livre : un chapitre par fichier (« Partie 1 », « Partie 2 »…)
    if (!titres && phrases.length) {
      chapitres.length = 0; let f = null;
      phrases.forEach((p, i) => { if (p.f !== f) { f = p.f; chapitres.push({ titre: 'Partie ' + (chapitres.length + 1), debut: i, phrases: 0 }); } p.c = chapitres.length - 1; chapitres[p.c].phrases++; });
    }
    let cumul = 0;
    phrases.forEach(p => { p.avant = cumul; cumul += p.t.length; });
    return { titre: t ? t.textContent.trim() : 'Livre', auteur: a ? a.textContent.trim() : '', chapitres, phrases, total: cumul };
  }

  // ---------- Ouverture ----------
  async function ouvrir(epub, options = {}) {
    if (!document.getElementById('ec-style')) { const s = el('style'); s.id = 'ec-style'; s.textContent = CSS; document.head.appendChild(s); }
    const livre = await analyser(epub);
    E = { livre, options, f5: { cache: new Map(), audio: null, courant: null }, idx: 0, lecture: false, jeton: 0, vitesse: 1, voix: null, minuterie: null, finChapitre: false, verrou: null, chapAffiche: -1 };
    try { const r = JSON.parse(localStorage.getItem('papyrus-ecoute-reglages') || '{}'); if (VITESSES.includes(r.vitesse)) E.vitesse = r.vitesse; E.nomVoix = r.voixChoisie || 'papyrus'; } catch (e) { }
    if (options.depart != null && options.depart < livre.phrases.length) E.idx = options.depart;
    construire(options.couverture);
    if (!livre.phrases.length) {
      E.texte.innerHTML = '<div class="ec-vide"><b style="font-size:18px;color:#1c2a4e">Pas de texte à lire</b><br>Ce livre ne contient que des images (une BD par exemple) : la voix n\'a rien à lire.</div>';
      E.racine.querySelector('.ec-bas').hidden = true;
      return;
    }
    chargerVoix();
    if (window.speechSynthesis) speechSynthesis.onvoiceschanged = chargerVoix;
    afficher(true);
    if (E.idx > 0) toast('Reprise là où vous vous étiez arrêtée. Touchez ▶ pour écouter.');
  }

  function construire(couverture) {
    const r = el('div', 'ec');
    const L = E.livre;
    r.innerHTML = `
<div class="ec-haut"><div class="ec-couv"></div><div class="ec-titre"><b>${echap(L.titre)}</b><span class="nomchap"></span></div>
<button class="ec-b chap" type="button">☰ Chapitres</button><button class="ec-b fermer" type="button">✕</button></div>
<div class="ec-texte"><div class="ec-page"></div><p class="ec-aide">Touchez une phrase pour l'écouter à partir de là.</p></div>
<div class="ec-bas"><div class="in">
 <div class="ec-attente"></div>
 <div class="ec-barre" role="slider" aria-label="Avancement"><i></i></div>
 <div class="ec-temps"><span class="pos"></span><span class="reste"></span></div>
 <div class="ec-cmd"><button class="ec-saut prec" type="button" aria-label="Phrase précédente">⏮</button><button class="ec-rond play" type="button" aria-label="Lecture">▶</button><button class="ec-saut suiv" type="button" aria-label="Phrase suivante">⏭</button></div>
 <div class="ec-regl"><button class="vit" type="button"></button><button class="voixb" type="button">🎙 Voix</button><button class="minu" type="button">⏾ Minuterie</button><button class="mp3" type="button">⬇ Fichier audio</button></div>
</div></div>
<div class="ec-toast"></div>`;
    document.body.appendChild(r);
    document.documentElement.style.overflow = 'hidden';
    E.racine = r; E.texte = r.querySelector('.ec-texte'); E.page = r.querySelector('.ec-page');
    if (couverture) {
      const im = el('img', 'ec-couv'); E.urlCouv = URL.createObjectURL(couverture); im.src = E.urlCouv; im.alt = '';
      r.querySelector('.ec-couv').replaceWith(im);
    }
    const q = s => r.querySelector(s);
    q('.fermer').onclick = fermer;
    q('.chap').onclick = menuChapitres;
    q('.play').onclick = () => E.lecture ? pause() : jouer();
    q('.prec').onclick = () => aller(E.idx - 1);
    q('.suiv').onclick = () => aller(E.idx + 1);
    q('.vit').onclick = () => { E.vitesse = VITESSES[(VITESSES.indexOf(E.vitesse) + 1) % VITESSES.length]; garderReglages(); majReglages(); if (E.f5.audio) E.f5.audio.playbackRate = E.vitesse; if (E.lecture && !papyrus()) relancer(); else majEtat(); };
    q('.voixb').onclick = menuVoix;
    q('.minu').onclick = menuMinuterie;
    q('.mp3').onclick = menuAudio;
    const barre = q('.ec-barre');
    barre.onpointerdown = e => {
      const viser = ev => { const b = barre.getBoundingClientRect(); const f = Math.min(1, Math.max(0, (ev.clientX - b.left) / b.width)); aller(positionDe(f), true); };
      viser(e); barre.setPointerCapture(e.pointerId);
      barre.onpointermove = ev => viser(ev);
      barre.onpointerup = () => { barre.onpointermove = null; if (E.lecture) relancer(); };
    };
    E.clavier = e => {
      if (!E || e.target.tagName === 'SELECT') return;
      if (e.key === ' ') { e.preventDefault(); E.lecture ? pause() : jouer(); }
      else if (e.key === 'ArrowRight') aller(E.idx + 1);
      else if (e.key === 'ArrowLeft') aller(E.idx - 1);
      else if (e.key === 'Escape') { const v = r.querySelector('.ec-voile'); v ? v.remove() : fermer(); }
    };
    document.addEventListener('keydown', E.clavier);
    E.visibilite = () => { if (document.visibilityState === 'visible' && E && E.lecture) garderEcranAllume(); };
    document.addEventListener('visibilitychange', E.visibilite);
    majReglages();
  }

  function toast(t) {
    const e = E.racine.querySelector('.ec-toast');
    e.textContent = t; e.classList.add('vu');
    clearTimeout(e.t); e.t = setTimeout(() => e.classList.remove('vu'), 3000);
  }

  // Position dans le livre à partir d'une fraction (selon le nombre de lettres)
  function positionDe(f) {
    const cible = f * E.livre.total, P = E.livre.phrases;
    let lo = 0, hi = P.length - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (P[m].avant <= cible) lo = m; else hi = m - 1; }
    return lo;
  }

  // ---------- Affichage du chapitre en cours ----------
  function afficher(defiler) {
    const P = E.livre.phrases, c = P[E.idx].c;
    if (c !== E.chapAffiche) {
      E.chapAffiche = c;
      const ch = E.livre.chapitres[c], fin = c + 1 < E.livre.chapitres.length ? E.livre.chapitres[c + 1].debut : P.length;
      let html = '', p = -1, ouvert = false;
      for (let i = ch.debut; i < fin; i++) {
        const ph = P[i];
        if (ph.p !== p) {
          html += (ouvert ? (P[i - 1].titre ? '</h3>' : '</p>') : '') + (ph.titre ? '<h3>' : '<p>');
          ouvert = true; p = ph.p;
        }
        html += `<span class="ec-ph" data-i="${i}">${echap(ph.t)}</span> `;
      }
      if (ouvert) html += P[fin - 1].titre ? '</h3>' : '</p>';
      E.page.innerHTML = html;
      E.page.onclick = e => { const s = e.target.closest('.ec-ph'); if (s) { aller(+s.dataset.i, true); jouer(); } };
      E.racine.querySelector('.nomchap').textContent = (E.livre.auteur ? E.livre.auteur + ' · ' : '') + ch.titre;
    }
    E.page.querySelectorAll('.ec-ph').forEach(s => { const i = +s.dataset.i; s.classList.toggle('en', i === E.idx); s.classList.toggle('lue', i < E.idx); });
    const cur = E.page.querySelector('.ec-ph.en');
    if (cur && defiler !== false) cur.scrollIntoView({ block: 'center', behavior: E.lecture ? 'smooth' : 'auto' });
    majEtat();
  }

  function majEtat() {
    const P = E.livre.phrases, ph = P[E.idx];
    const f = ph.avant / E.livre.total;
    E.racine.querySelector('.ec-barre i').style.width = (f * 100) + '%';
    const s = (E.livre.total - ph.avant) / (SIGNES_PAR_SECONDE * E.vitesse);
    const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60);
    E.racine.querySelector('.ec-temps .pos').textContent = Math.round(f * 100) + ' %';
    E.racine.querySelector('.ec-temps .reste').textContent = (h ? h + ' h ' + String(m).padStart(2, '0') : Math.max(1, m) + ' min') + ' restantes';
    const b = E.racine.querySelector('.play'); b.textContent = E.lecture ? '❚❚' : '▶'; b.setAttribute('aria-label', E.lecture ? 'Pause' : 'Lecture');
    clearTimeout(E.memo);
    E.memo = setTimeout(memoriser, 800);
  }
  function memoriser() {
    if (!E) return;
    clearTimeout(E.memo);
    if (E.options.quandPosition) E.options.quandPosition(E.idx, Math.round(E.livre.phrases[E.idx].avant / E.livre.total * 100));
  }

  function majReglages() {
    E.racine.querySelector('.vit').textContent = 'Vitesse ' + String(E.vitesse).replace('.', ',') + '×';
    E.racine.querySelector('.voixb').textContent = '🎙 Voix : ' + (papyrus() ? 'Papyrus' : E.voix ? nomCourt(E.voix) : 'appareil');
  }
  function garderReglages() { try { localStorage.setItem('papyrus-ecoute-reglages', JSON.stringify({ vitesse: E.vitesse, voixChoisie: E.nomVoix })); } catch (e) { } }

  function chargerVoix() {
    if (!E) return;
    const toutes = window.speechSynthesis ? speechSynthesis.getVoices() : [];
    let liste = toutes.filter(v => /^fr/i.test(v.lang));
    if (!liste.length) liste = toutes;
    // Les voix « améliorées » ou « premium » d'abord
    liste.sort((a, b) => (/premium|enhanced|améliorée|natural|neural/i.test(b.name) - /premium|enhanced|améliorée|natural|neural/i.test(a.name)) || (b.localService - a.localService));
    E.voixListe = liste;
    const k = liste.findIndex(v => v.voiceURI === E.nomVoix || v.name === E.nomVoix);
    E.voix = liste[k >= 0 ? k : 0] || null;
    majReglages();
  }
  const papyrus = () => !E.nomVoix || E.nomVoix === 'papyrus';
  const qualite = v => /premium/i.test(v.voiceURI + v.name) ? 2 : /enhanced|améliorée|natural|neural/i.test(v.voiceURI + v.name) ? 1 : 0;
  const nomCourt = v => v.name.replace(/\s*\((Français|French)[^)]*(\)[^)]*)?\)\s*/i, ' ').replace(/\s*\((Enhanced|Premium|améliorée)\)/i, '').trim();
  const libelle = v => nomCourt(v) + (qualite(v) ? ' (améliorée)' : '') + (/^fr/i.test(v.lang) ? '' : ' (' + v.lang + ')');
  function menuVoix() {
    const enLecture = E.lecture;
    const v = el('div', 'ec-voile'), f = el('div', 'ec-fen');
    const liste = (E.voixListe || []).slice().sort((a, b) => nomCourt(a).localeCompare(nomCourt(b)) || qualite(a) - qualite(b));
    f.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:18px">Choisir la voix</b><button class="ec-b x" type="button">✕</button></div>
<h4>Voix Papyrus</h4>
<button class="v${papyrus() ? ' on' : ''}" data-v="papyrus" type="button"><span><b>Papyrus · F5<span class="badge">recommandée</span></b><small>Voix de femme douce et naturelle. Parfois une courte attente entre deux paragraphes.</small></span></button>
${liste.length ? '<h4>Voix de l\'appareil · sans attente</h4>' : ''}
${liste.map(x => `<button class="v${!papyrus() && E.voix === x ? ' on' : ''}" data-v="${echap(x.voiceURI)}" type="button"><span><b>${echap(libelle(x))}</b><small>${['Qualité simple', 'Meilleure qualité', 'Meilleure qualité'][qualite(x)]}</small></span></button>`).join('')}
${liste.length ? '<p class="info" style="font-size:12px;margin-top:10px">Plus de voix sur iPhone : Réglages › Accessibilité › Contenu énoncé › Voix › Français.</p>' : ''}`;
    f.querySelector('.x').onclick = () => v.remove();
    v.onclick = e => { if (e.target === v) v.remove(); };
    f.querySelectorAll('.v').forEach(b => b.onclick = () => {
      if (enLecture) arreter();
      if (b.dataset.v === 'papyrus') { E.nomVoix = 'papyrus'; }
      else { E.voix = liste.find(x => x.voiceURI === b.dataset.v) || E.voix; E.nomVoix = E.voix && E.voix.voiceURI; }
      garderReglages(); majReglages(); v.remove();
      toast('Voix choisie : ' + (papyrus() ? 'Papyrus · F5' : libelle(E.voix)));
      if (enLecture) jouer();
    });
    v.appendChild(f); E.racine.appendChild(v);
  }

  // ---------- Lecture ----------
  function jouer() {
    if (!papyrus() && !window.speechSynthesis) return toast('Ce navigateur ne sait pas lire à voix haute. Choisissez la voix Papyrus.');
    E.lecture = true;
    garderEcranAllume(); sessionMedia();
    // Reprise après une pause : on repart du même endroit du paragraphe, sans le refabriquer
    const c = E.f5.courant;
    if (papyrus() && c && E.f5.audio && !E.f5.audio.ended && E.idx >= c.debut && E.idx < c.fin) {
      const jeton = ++E.jeton; ecouterF5(c, jeton); E.f5.audio.play().catch(() => { arreter(); toast('Touchez ▶ pour démarrer la lecture.'); }); afficher(); return;
    }
    relancer();
  }
  function relancer() {
    const jeton = ++E.jeton;
    if (window.speechSynthesis) speechSynthesis.cancel();
    couperF5();
    setTimeout(() => { if (E && E.jeton === jeton && E.lecture) (papyrus() ? direF5 : dire)(jeton); }, 60);
  }

  // ---------- Voix Papyrus (F5) : fabriquée sur l'appareil, paragraphe par paragraphe ----------
  function attente(t) {
    const a = E && E.racine.querySelector('.ec-attente');
    if (a) a.innerHTML = t ? '<span class="rond"></span>' + echap(t) : '';
  }
  // Morceau à lire : de la phrase i jusqu'à la fin de son paragraphe
  function morceau(i) {
    const P = E.livre.phrases; let j = i + 1;
    while (j < P.length && P[j].p === P[i].p && P[j].c === P[i].c && j - i < 12) j++;
    return { debut: i, fin: j, texte: P.slice(i, j).map(x => x.t).join(' ') };
  }
  function preparerF5(m) {
    let pr = E.f5.cache.get(m.debut);
    if (!pr) {
      pr = synthetiser(m.texte).then(d => ({ url: URL.createObjectURL(enWav(d.samples, d.taux)), duree: d.samples.length / d.taux }));
      pr.catch(() => { });
      E.f5.cache.set(m.debut, pr);
    }
    return pr;
  }
  function couperF5() {
    const a = E.f5.audio;
    if (a) { a.onended = a.ontimeupdate = a.onerror = null; a.pause(); }
    E.f5.audio = null; E.f5.courant = null;
    attente('');
  }
  async function direF5(jeton) {
    if (!E || jeton !== E.jeton || !E.lecture) return;
    const P = E.livre.phrases;
    if (E.idx >= P.length) { E.idx = P.length - 1; arreter(); return toast('Fin du livre'); }
    if (!/[\p{L}\p{N}]/u.test(P[E.idx].t)) { E.idx++; return direF5(jeton); }
    afficher();
    const m = morceau(E.idx);
    const pr = preparerF5(m);
    let pret = false; pr.then(() => pret = true, () => pret = true);
    await new Promise(r => setTimeout(r, 0));
    if (!pret) attente(moteur && moteur.pret ? 'Préparation du paragraphe…' : 'Préparation de la voix…');
    let son;
    try { son = await pr; }
    catch (e) { E.f5.cache.delete(m.debut); if (E && jeton === E.jeton) { arreter(); toast('La voix Papyrus n\'a pas pu démarrer. Essayez une voix de l\'appareil.'); } return; }
    if (!E || jeton !== E.jeton || !E.lecture) return;
    attente('');
    if (m.fin < P.length) preparerF5(morceau(m.fin));   // le paragraphe suivant se prépare pendant l'écoute
    const a = new Audio(son.url);
    a.playbackRate = E.vitesse; a.preservesPitch = true;
    E.f5.audio = a; E.f5.courant = m;
    ecouterF5(m, jeton);
    a.play().catch(() => { arreter(); toast('Touchez ▶ pour démarrer la lecture.'); });
  }
  function ecouterF5(m, jeton) {
    const a = E.f5.audio, P = E.livre.phrases;
    // Phrase surlignée : estimée d'après la longueur des phrases du paragraphe
    const poids = []; let tot = 0;
    for (let k = m.debut; k < m.fin; k++) { tot += P[k].t.length + 1; poids.push(tot); }
    a.ontimeupdate = () => {
      if (!E || jeton !== E.jeton || !a.duration) return;
      const f = a.currentTime / a.duration * tot;
      let k = 0; while (k < poids.length - 1 && poids[k] < f) k++;
      if (m.debut + k !== E.idx) { E.idx = m.debut + k; afficher(); }
    };
    a.onended = () => {
      if (!E || jeton !== E.jeton || !E.lecture) return;
      const pr = E.f5.cache.get(m.debut); E.f5.cache.delete(m.debut);
      if (pr) pr.then(s => URL.revokeObjectURL(s.url), () => { });
      const chap = P[m.debut].c;
      E.idx = Math.min(m.fin, P.length);
      E.f5.audio = null; E.f5.courant = null;
      if (E.idx >= P.length) { E.idx = P.length - 1; arreter(); return toast('Fin du livre'); }
      if (E.minuterie && Date.now() >= E.minuterie) { E.minuterie = null; majMinuterie(); arreter(); return toast('Minuterie : lecture arrêtée'); }
      if (E.finChapitre && P[E.idx].c !== chap) { E.finChapitre = false; majMinuterie(); arreter(); return toast('Fin du chapitre : lecture arrêtée'); }
      direF5(jeton);
    };
    a.onerror = () => { if (E && jeton === E.jeton) { arreter(); toast('Lecture interrompue.'); } };
  }
  function dire(jeton) {
    if (!E || jeton !== E.jeton || !E.lecture) return;
    const P = E.livre.phrases;
    if (E.idx >= P.length) { E.idx = P.length - 1; arreter(); return toast('Fin du livre'); }
    afficher();
    const u = new SpeechSynthesisUtterance(P[E.idx].t);
    u.lang = (E.voix && E.voix.lang) || 'fr-FR'; u.rate = E.vitesse;
    if (E.voix) u.voice = E.voix;
    u.onend = () => {
      if (!E || jeton !== E.jeton || !E.lecture) return;
      if (E.minuterie && Date.now() >= E.minuterie) { E.minuterie = null; majMinuterie(); E.idx = Math.min(E.idx + 1, P.length - 1); arreter(); return toast('Minuterie : lecture arrêtée'); }
      const chap = P[E.idx].c;
      E.idx++;
      if (E.finChapitre && E.idx < P.length && P[E.idx].c !== chap) { E.finChapitre = false; majMinuterie(); arreter(); return toast('Fin du chapitre : lecture arrêtée'); }
      dire(jeton);
    };
    u.onerror = e => {
      if (!E || jeton !== E.jeton) return;
      if (e.error === 'interrupted' || e.error === 'canceled') return;
      if (e.error === 'not-allowed') { arreter(); return toast('Touchez ▶ pour démarrer la lecture.'); }
      E.idx++; dire(jeton);   // phrase illisible : on passe à la suivante
    };
    speechSynthesis.speak(u);
  }
  function pause() { arreter(); }
  function arreter() {
    if (!E) return;
    E.lecture = false; E.jeton++;
    if (window.speechSynthesis) speechSynthesis.cancel();
    if (E.f5.audio) E.f5.audio.pause();   // garde le paragraphe : ▶ reprend au même endroit
    attente('');
    if (!E.mp3) lacherEcran();
    afficher(false); memoriser();
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
  }
  function aller(i, sansRelance) {
    const P = E.livre.phrases;
    E.idx = Math.max(0, Math.min(P.length - 1, i));
    if (E.f5.courant && !E.lecture) couperF5();
    afficher();
    if (E.lecture && !sansRelance) relancer();
    else if (E.lecture && sansRelance) relancer();
  }

  // L'écran reste allumé pendant l'écoute (sinon l'iPhone se verrouille et la voix s'arrête)
  async function garderEcranAllume() {
    try { if ('wakeLock' in navigator && !E.verrou) { E.verrou = await navigator.wakeLock.request('screen'); E.verrou.addEventListener('release', () => { if (E) E.verrou = null; }); } } catch (e) { }
  }
  function lacherEcran() { try { if (E.verrou) { E.verrou.release(); E.verrou = null; } } catch (e) { } }

  function sessionMedia() {
    if (!('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({ title: E.livre.titre, artist: E.livre.auteur || 'Papyrus', artwork: E.urlCouv ? [{ src: E.urlCouv }] : [] });
      navigator.mediaSession.playbackState = 'playing';
      navigator.mediaSession.setActionHandler('play', () => jouer());
      navigator.mediaSession.setActionHandler('pause', () => pause());
      navigator.mediaSession.setActionHandler('nexttrack', () => aller(E.idx + 1));
      navigator.mediaSession.setActionHandler('previoustrack', () => aller(E.idx - 1));
    } catch (e) { }
  }

  // ---------- Fenêtres : chapitres et minuterie ----------
  function fenetre(titre, choix, quand) {
    const v = el('div', 'ec-voile'), f = el('div', 'ec-fen');
    f.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><b style="font-size:18px">${titre}</b><button class="ec-b x" type="button">✕</button></div>`;
    choix.forEach((c, i) => { const b = el('button', 'ch' + (c.on ? ' on' : ''), echap(c.t)); b.type = 'button'; b.onclick = () => { v.remove(); quand(i); }; f.appendChild(b); });
    f.querySelector('.x').onclick = () => v.remove();
    v.onclick = e => { if (e.target === v) v.remove(); };
    v.appendChild(f); E.racine.appendChild(v);
    const on = f.querySelector('.ch.on'); if (on) on.scrollIntoView({ block: 'center' });
  }
  function menuChapitres() {
    const c = E.livre.phrases[E.idx].c;
    fenetre('Chapitres', E.livre.chapitres.map((ch, i) => ({ t: ch.titre, on: i === c })), i => aller(E.livre.chapitres[i].debut));
  }
  function menuMinuterie() {
    const opts = [5, 15, 30, 45, 60];
    fenetre('Arrêter la lecture dans…', [...opts.map(m => ({ t: m + ' minutes' })), { t: 'À la fin du chapitre' }, { t: 'Désactiver la minuterie' }], i => {
      E.minuterie = null; E.finChapitre = false;
      if (i < opts.length) { E.minuterie = Date.now() + opts[i] * 60000; toast('La lecture s\'arrêtera dans ' + opts[i] + ' minutes'); }
      else if (i === opts.length) { E.finChapitre = true; toast('La lecture s\'arrêtera à la fin du chapitre'); }
      majMinuterie();
    });
  }
  function majMinuterie() {
    const b = E.racine.querySelector('.minu');
    b.classList.toggle('on', !!(E.minuterie || E.finChapitre));
    b.textContent = E.minuterie ? '⏾ ' + new Date(E.minuterie).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : E.finChapitre ? '⏾ Fin du chapitre' : '⏾ Minuterie';
  }

  // ---------- Moteur de la voix Papyrus (un seul, partagé par l'écoute et le MP3) ----------
  let moteur = null;
  function moteurF5() {
    if (moteur) return moteur;
    const w = new Worker(new URL('voix/st/voix-worker.mjs', location.href), { type: 'module' });
    const m = moteur = { w, attente: new Map(), n: 0, fab: null, pret: false };
    w.onmessage = ({ data }) => {
      if (data.type === 'chargement') {
        if (data.fait === data.total) m.pret = true;
        if (E && E.lecture && !E.f5.audio) attente(`Préparation de la voix… ${Math.round(data.fait / data.total * 100)} %`);
        if (m.fab) m.fab(data);
        return;
      }
      if (data.type === 'dit' || data.type === 'erreur-dit') {
        const r = m.attente.get(data.id); m.attente.delete(data.id);
        if (r) data.type === 'dit' ? r.ok(data) : r.ko(new Error(data.message));
        return;
      }
      if (m.fab) m.fab(data);
    };
    w.onerror = e => {
      const err = new Error(e.message || 'erreur de la voix');
      for (const r of m.attente.values()) r.ko(err);
      m.attente.clear();
      if (m.fab) m.fab({ type: 'erreur', message: err.message });
      w.terminate(); moteur = null;
    };
    return m;
  }
  function synthetiser(texte) {
    const m = moteurF5(), id = ++m.n;
    return new Promise((ok, ko) => { m.attente.set(id, { ok, ko }); m.w.postMessage({ type: 'dire', id, texte, base: new URL('voix/st/', location.href).href }); });
  }
  function enWav(f32, taux) {
    const n = f32.length, v = new DataView(new ArrayBuffer(44 + n * 2));
    const ecrire = (o, t) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
    ecrire(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); ecrire(8, 'WAVE'); ecrire(12, 'fmt ');
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, taux, true);
    v.setUint32(28, taux * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); ecrire(36, 'data'); v.setUint32(40, n * 2, true);
    for (let i = 0, o = 44; i < n; i++, o += 2) { const x = f32[i]; v.setInt16(o, x >= 1 ? 32767 : x <= -1 ? -32768 : (x * 32767) | 0, true); }
    return new Blob([v.buffer], { type: 'audio/wav' });
  }

  // ---------- Fichier audio (MP3) fabriqué sur l'appareil ----------
  const duree = s => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60); return h ? h + ' h ' + String(m).padStart(2, '0') : Math.max(1, m) + ' min'; };
  function lettresDu(c) {
    const P = E.livre.phrases, ch = E.livre.chapitres, fin = c + 1 < ch.length ? ch[c + 1].debut : P.length;
    let n = 0; for (let k = ch[c].debut; k < fin; k++) n += P[k].t.length; return n;
  }
  function menuAudio() {
    if (E.lecture) pause();
    if (E.mp3) return E.racine.appendChild(E.mp3.voile);
    const v = el('div', 'ec-voile'), f = el('div', 'ec-fen');
    const ch = E.livre.chapitres, cEnCours = E.livre.phrases[E.idx].c;
    f.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:18px">Télécharger en audio</b><button class="ec-b x" type="button">✕</button></div>
<p class="info">Une voix française gratuite lit le livre et en fait un fichier MP3, directement sur votre appareil : rien n'est envoyé sur internet. La première fois, Papyrus charge la voix (environ 200 Mo, de préférence en Wi-Fi).</p>
<div class="liens"><button type="button" class="tout">Tout cocher</button><span style="color:#c3cbe0">·</span><button type="button" class="rien">Tout décocher</button></div>
<div class="liste"></div>
<p class="info resume" style="margin-top:10px"></p>
<button class="grand go" type="button">Fabriquer le MP3</button>`;
    const liste = f.querySelector('.liste');
    ch.forEach((c, i) => {
      const l = el('label', 'ligne');
      l.innerHTML = `<input type="checkbox"${i === cEnCours ? ' checked' : ''}><span>${echap(c.titre)}</span><small>≈ ${duree(lettresDu(i) / SIGNES_PAR_SECONDE)}</small>`;
      liste.appendChild(l);
    });
    const cases = [...liste.querySelectorAll('input')];
    const choisis = () => cases.map((x, i) => x.checked ? i : -1).filter(i => i >= 0);
    const resume = () => {
      const c = choisis(), s = c.reduce((n, i) => n + lettresDu(i), 0) / SIGNES_PAR_SECONDE;
      f.querySelector('.resume').innerHTML = c.length ? `${c.length} chapitre${c.length > 1 ? 's' : ''} · environ <b>${duree(s)}</b> d'écoute. Fabrication : compter à peu près ${duree(s / FABRICATION)} sur un téléphone récent, écran allumé.` : 'Cochez au moins un chapitre.';
      f.querySelector('.go').disabled = !c.length;
    };
    cases.forEach(x => x.onchange = resume);
    f.querySelector('.tout').onclick = () => { cases.forEach(x => x.checked = true); resume(); };
    f.querySelector('.rien').onclick = () => { cases.forEach(x => x.checked = false); resume(); };
    f.querySelector('.x').onclick = () => v.remove();
    v.onclick = e => { if (e.target === v && !E.mp3) v.remove(); };
    f.querySelector('.go').onclick = () => fabriquerMp3(v, f, choisis());
    resume();
    v.appendChild(f); E.racine.appendChild(v);
  }
  function fabriquerMp3(v, f, choix) {
    const P = E.livre.phrases, ch = E.livre.chapitres;
    const chapitres = choix.map(c => {
      const fin = c + 1 < ch.length ? ch[c + 1].debut : P.length;
      const phrases = []; for (let k = ch[c].debut; k < fin; k++) if (/[\p{L}\p{N}]/u.test(P[k].t)) phrases.push({ t: P[k].t, finParagraphe: k + 1 >= fin || P[k + 1].p !== P[k].p });
      return { titre: ch[c].titre, phrases };
    });
    f.innerHTML = `<b style="font-size:18px">Fabrication du fichier audio</b>
<p class="info etape">Chargement de la voix…</p>
<div class="prog"><i></i></div><div class="etat"><span class="pc">0 %</span><span class="rest"></span></div>
<p class="info" style="margin-top:12px">Gardez Papyrus ouvert et l'écran allumé. Vous pouvez fermer cette fenêtre : la fabrication continue, et le bouton « ⬇ Fichier audio » la rouvre.</p>
<button class="grand doux cacher" type="button">Fermer la fenêtre</button><button class="grand doux stop" type="button" style="color:#c62f34">Arrêter</button>`;
    const mo = moteurF5(), w = mo.w;
    E.mp3 = { voile: v, w };
    garderEcranAllume();
    const q = s => f.querySelector(s);
    const finir = (stop) => { if (stop) w.postMessage({ type: 'arreter' }); mo.fab = null; if (E) { E.mp3 = null; if (!E.lecture) lacherEcran(); } };
    q('.cacher').onclick = () => v.remove();
    q('.stop').onclick = () => { finir(true); v.remove(); toast('Fabrication arrêtée'); };
    mo.fab = (data) => {
      if (!E) return finir(true);
      if (data.type === 'chargement') { q('.etape').textContent = `Chargement de la voix… ${Math.round(data.fait / data.total * 100)} %`; return; }
      if (data.type === 'progression') {
        const pc = data.fait / data.total;
        q('.prog i').style.width = (pc * 100).toFixed(1) + '%';
        q('.pc').textContent = Math.floor(pc * 100) + ' %';
        q('.etape').textContent = `${chapitres[data.chapitre].titre} (${data.chapitre + 1} sur ${chapitres.length})`;
        if (data.fait >= 3) q('.rest').textContent = 'encore ≈ ' + duree(data.ecoule / pc * (1 - pc));
      } else if (data.type === 'termine') {
        finir();
        const blob = new Blob(data.morceaux, { type: 'audio/mpeg' });
        const nomFichier = (E.livre.titre || 'livre').replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 80)
          + (choix.length === 1 && ch.length > 1 ? ' - ' + ch[choix[0]].titre.replace(/[\\/:*?"<>|]+/g, ' ').slice(0, 40) : '') + '.mp3';
        f.innerHTML = `<div class="pret">🎧</div><b style="font-size:18px;display:block;text-align:center">Votre livre audio est prêt</b>
<p class="info" style="text-align:center">${duree(data.secondes)} d'écoute · ${(blob.size / 1048576).toFixed(1).replace('.', ',')} Mo</p>
<button class="grand enr" type="button">Enregistrer le MP3</button><button class="grand doux x" type="button">Fermer</button>`;
        f.querySelector('.enr').onclick = () => E.options.enregistrer ? E.options.enregistrer(blob, nomFichier) : (() => { const a = el('a'); a.href = URL.createObjectURL(blob); a.download = nomFichier; a.click(); })();
        f.querySelector('.x').onclick = () => v.remove();
        if (!v.isConnected) { E.racine.appendChild(v); }
      } else if (data.type === 'erreur') {
        finir();
        f.innerHTML = `<b style="font-size:18px">La fabrication n'a pas abouti</b><p class="info">${echap(data.message)}</p><p class="info">Vérifiez votre connexion pour le premier chargement de la voix, puis réessayez.</p><button class="grand doux x" type="button">Fermer</button>`;
        f.querySelector('.x').onclick = () => v.remove();
        if (!v.isConnected) E.racine.appendChild(v);
      }
    };
    w.postMessage({ type: 'fabriquer', base: new URL('voix/st/', location.href).href, chapitres });
  }

  function fermer() {
    if (!E) return;
    if (E.mp3) { E.mp3.w.postMessage({ type: 'arreter' }); if (moteur) moteur.fab = null; E.mp3 = null; }
    arreter();
    couperF5();
    for (const pr of E.f5.cache.values()) pr.then(s => URL.revokeObjectURL(s.url), () => { });
    document.removeEventListener('keydown', E.clavier);
    document.removeEventListener('visibilitychange', E.visibilite);
    if (window.speechSynthesis) speechSynthesis.onvoiceschanged = null;
    if (E.urlCouv) URL.revokeObjectURL(E.urlCouv);
    E.racine.remove();
    document.documentElement.style.overflow = '';
    const cb = E.options.quandFermeture; E = null;
    if (cb) cb();
  }

  return { ouvrir, fermer, analyser };
})();
