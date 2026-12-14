// Moteur de conversion PDF vers EPUB (utilisé par index.html)
// Qualité des images : on dessine chaque page 1,5 fois plus grande que sa taille PDF
const ECHELLE = 1.5;
const QUALITE_JPEG = 0.85;

function echapper(t) {
  return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// ---------- Mode « livre » : PDF qui contient du vrai texte ----------

// On regarde quelques pages : s'il y a beaucoup de texte, c'est un livre.
async function estUnLivre(pdf) {
  const n = Math.min(pdf.numPages, 12);
  let lettres = 0;
  for (let i = 1; i <= n; i++) {
    const c = await (await pdf.getPage(i)).getTextContent();
    lettres += c.items.reduce((s, it) => s + (it.str ? it.str.trim().length : 0), 0);
  }
  return lettres / n > 300;
}

// Transforme le texte d'une page en lignes (mots regroupés par hauteur).
function lignesDeLaPage(contenu, styleDe) {
  const morceaux = contenu.items
    .map(it => Object.assign({}, it, { str: (it.str || '').replace(/\u0002/g, '\u2011').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u00AD]/g, '') }))
    .filter(it => it.str.length)
    .map(it => ({ s: it.str, x: it.transform[4], y: it.transform[5],
                  t: Math.hypot(it.transform[2], it.transform[3]) || it.height, l: it.width,
                  st: styleDe(it.fontName) }));
  morceaux.sort((a, b) => (b.y - a.y) || (a.x - b.x));
  const lignes = [];
  for (const m of morceaux) {
    const der = lignes[lignes.length - 1];
    if (der && Math.abs(der.y - m.y) < Math.max(2, m.t * 0.4)) der.m.push(m);
    else lignes.push({ y: m.y, m: [m] });
  }
  return lignes.map(li => {
    li.m.sort((a, b) => a.x - b.x);
    // On garde, pour chaque bout de texte, s'il est en gras (g) ou en italique (i)
    const bouts = [];
    let fin = -Infinity, taille = 0, nb = 0, gras = 0;
    for (const m of li.m) {
      let s = m.s;
      if (bouts.length && m.x - fin > m.t * 0.15 && !/\s$/.test(bouts[bouts.length - 1].s) && !/^\s/.test(s)) s = ' ' + s;
      const der = bouts[bouts.length - 1];
      if (der && der.st === m.st) der.s += s; else bouts.push({ s, st: m.st });
      fin = m.x + m.l;
      taille += m.t * m.s.length; nb += m.s.length;
      if (m.st.includes('g')) gras += m.s.trim().length;
    }
    const texte = bouts.map(b => b.s).join('').replace(/\s+/g, ' ').trim();
    return { texte, html: enHtml(bouts), x0: li.m[0].x, x1: fin, y: li.y,
             taille: taille / Math.max(nb, 1), toutGras: gras >= texte.replace(/\s/g, '').length * 0.9 };
  }).filter(l => l.texte);
}

// Transforme les bouts de texte en HTML, avec <b> pour le gras et <i> pour l'italique
function enHtml(bouts) {
  let html = '';
  bouts.forEach((b, k) => {
    let s = b.s.replace(/\s+/g, ' ');
    if (k === 0) s = s.replace(/^ /, '');
    if (k === bouts.length - 1) s = s.replace(/ $/, '');
    const avant = s.match(/^ */)[0], apres = s.match(/ *$/)[0], coeur = s.trim();
    if (!coeur) { html += s; return; }
    let h = echapper(coeur);
    if (b.st.includes('i')) h = `<i>${h}</i>`;
    if (b.st.includes('g')) h = `<b>${h}</b>`;
    html += avant + h + apres;
  });
  return html.replace(/<\/b>(\s*)<b>/g, '$1').replace(/<\/i>(\s*)<i>/g, '$1');
}

function quantile(valeurs, q) {
  const v = [...valeurs].sort((a, b) => a - b);
  return v[Math.floor(q * (v.length - 1))] || 0;
}

async function livreEnZip(pdf, zip, manifeste, ordre) {
  const n = pdf.numPages;
  const pages = [];
  for (let i = 1; i <= n; i++) {
    signaler(`Lecture du texte, page ${i} sur ${n}`);
    const page = await pdf.getPage(i);
    await page.getOperatorList();   // charge les polices de la page
    const styleDe = nom => {
      try {
        const p = page.commonObjs.get(nom);
        const n = (p.name || p.loadedName || '').toLowerCase();
        return (p.bold || /bold|black|heavy|semibold|demi/.test(n) ? 'g' : '')
             + (p.italic || /italic|oblique/.test(n) ? 'i' : '');
      } catch (e) { return ''; }
    };
    let lignes = lignesDeLaPage(await page.getTextContent(), styleDe);
    // Enlève les numéros de page (un nombre seul en haut ou en bas)
    lignes = lignes.filter((l, k) => !((k === 0 || k === lignes.length - 1) && /^\d{1,4}$/.test(l.texte)));
    pages.push(lignes);
    page.cleanup();
    signaler(null, i / n * 0.9);
  }

  // Mesures du texte « normal » : taille des lettres et marges gauche/droite
  const toutes = pages.flat();
  const tailles = toutes.map(l => Math.round(l.taille * 2) / 2);
  const compte = {};
  tailles.forEach(t => compte[t] = (compte[t] || 0) + 1);
  const corps = +Object.keys(compte).sort((a, b) => compte[b] - compte[a])[0];
  const normales = toutes.filter(l => Math.abs(l.taille - corps) < corps * 0.1);
  const gauche = quantile(normales.map(l => l.x0), 0.1);
  const droite = quantile(normales.map(l => l.x1), 0.9);
  const largeur = droite - gauche;

  // Recolle les lignes en paragraphes
  const blocs = [];          // { type: 'titre' | 'p', texte }
  let courant = null, precedente = null;
  const ponctuationFinale = /[.!?…:»"”)]$/;
  for (const lignes of pages) {
    lignes.forEach((l, k) => {
      if (l.taille > corps * 1.25) {                    // Plus gros que le texte normal : un titre
        const dernier = blocs[blocs.length - 1];
        if (dernier && dernier.type === 'titre' && courant === null && k > 0) dernier.texte += ' ' + l.texte;
        else blocs.push({ type: 'titre', texte: l.texte });
        courant = null; precedente = null; return;
      }
      let nouveau = !courant;
      if (!nouveau && precedente) {
        const courte = precedente.x1 < droite - largeur * 0.12 && ponctuationFinale.test(precedente.texte);
        const retrait = l.x0 > gauche + corps * 0.8 && l.x0 < gauche + largeur * 0.3;
        const ecart = k > 0 && (lignes[k - 1].y - l.y) > corps * 2.2;
        const tresCourte = precedente.x1 < gauche + largeur * 0.7;            // titre ou ligne isolée
        const liste = /^(\d{1,2}|[a-z])[.)]\s/.test(l.texte);                  // « 1. », « a. »…
        const changeDeStyle = l.toutGras !== precedente.toutGras;              // passage gras / normal
        nouveau = courte || retrait || ecart || tresCourte || liste || changeDeStyle;
      }
      if (nouveau) { courant = { type: 'p', texte: l.texte, html: l.html }; blocs.push(courant); }
      else if (/\u2011$/.test(courant.html)) {             // vrai trait d'union en fin de ligne : on recolle sans espace
        courant.texte += l.texte; courant.html += l.html;
      } else if (/\p{L}-$/u.test(courant.html) && /^\p{Ll}/u.test(l.texte)) {
        courant.texte = courant.texte.slice(0, -1) + l.texte; courant.html = courant.html.slice(0, -1) + l.html;
      } else { courant.texte += ' ' + l.texte; courant.html += ' ' + l.html; }
      precedente = l;
    });
  }

  // Certains PDF codent le trait d'union avec un caractère spécial : on remet un vrai « - »
  for (const b of blocs) { b.texte = b.texte.replace(/\u2011/g, '-'); if (b.html) b.html = b.html.replace(/\u2011/g, '-'); }

  // Découpe en plusieurs fichiers : un nouveau à chaque titre, ou tous les ~60 000 caractères
  const fichiers = [];
  let actuel = [], taille = 0;
  for (const b of blocs) {
    if ((b.type === 'titre' && actuel.length) || taille > 60000) { fichiers.push(actuel); actuel = []; taille = 0; }
    actuel.push(b); taille += b.texte.length;
  }
  if (actuel.length) fichiers.push(actuel);

  zip.file('OEBPS/livre.css',
    'p{margin:0;text-indent:1.5em;text-align:justify}\nh2{text-align:center;margin:2em 0 1em;page-break-before:always}\n');
  manifeste.push('<item id="css" href="livre.css" media-type="text/css"/>');

  // Couverture : la première page du PDF, en image, déclarée comme couverture du livre
  signaler('Création de la couverture');
  const premiere = await pdf.getPage(1);
  const v1 = premiere.getViewport({ scale: 1 });
  const vue = premiere.getViewport({ scale: 1600 / v1.height });
  const toile = document.createElement('canvas');
  toile.width = Math.round(vue.width); toile.height = Math.round(vue.height);
  const ctx = toile.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, toile.width, toile.height);
  await premiere.render({ canvasContext: ctx, viewport: vue }).promise;
  zip.file('OEBPS/images/couverture.jpg', await new Promise(r => toile.toBlob(r, 'image/jpeg', 0.9)));
  zip.file('OEBPS/couverture.xhtml',
`<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="fr" lang="fr">
<head><meta charset="utf-8"/><title>Couverture</title>
<style>html,body{margin:0;padding:0;height:100%;text-align:center}img{max-width:100%;max-height:100%}</style></head>
<body epub:type="cover"><img src="images/couverture.jpg" alt="Couverture"/></body>
</html>`);
  manifeste.push('<item id="couverture" href="images/couverture.jpg" media-type="image/jpeg" properties="cover-image"/>');
  manifeste.push('<item id="page-couverture" href="couverture.xhtml" media-type="application/xhtml+xml"/>');
  ordre.push('<itemref idref="page-couverture" linear="yes"/>');
  fichiers.forEach((contenu, i) => {
    const num = String(i + 1).padStart(4, '0');
    const corpsHtml = contenu.map(b => b.type === 'titre'
      ? `<h2>${echapper(b.texte)}</h2>` : `<p>${b.html.replace(/<\/b>(\s*)<b>/g, '$1').replace(/<\/i>(\s*)<i>/g, '$1')}</p>`).join('\n');
    zip.file(`OEBPS/texte${num}.xhtml`,
`<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="fr" lang="fr">
<head><meta charset="utf-8"/><title>Partie ${i + 1}</title><link rel="stylesheet" href="livre.css"/></head>
<body>
${corpsHtml}
</body>
</html>`);
    manifeste.push(`<item id="t${num}" href="texte${num}.xhtml" media-type="application/xhtml+xml"/>`);
    ordre.push(`<itemref idref="t${num}"/>`);
  });
  signaler(null, 1);
}

// ---------- Conversion ----------

// Avance de la conversion : la page affiche ce que la fonction signaler reçoit.
let signaler = () => {};
function surProgression(f) { signaler = (texte, fraction) => f(texte, fraction); }

// Convertit un fichier PDF et renvoie { epub, nomFichier, titre, auteur, pages, livre }.
async function convertir(fichier) {
  {
    signaler('Lecture du PDF', 0);

    const donnees = new Uint8Array(await fichier.arrayBuffer());
    const pdf = await pdfjsLib.getDocument({ data: donnees }).promise;

    // Titre : celui enregistré dans le PDF, sinon le nom du fichier
    const meta = await pdf.getMetadata().catch(() => ({}));
    const titre = (meta.info && meta.info.Title && meta.info.Title.trim())
      || fichier.name.replace(/\.pdf$/i, '');
    const auteur = (meta.info && meta.info.Author && meta.info.Author !== 'Unknown') ? meta.info.Author.trim() : '';

    // Livre « texte » (vrai texte dans le PDF) ou BD scannée (images) ?
    const livre = await estUnLivre(pdf);
    const zip = new JSZip();
    // Le fichier « mimetype » doit être le premier et non compressé
    zip.file('mimetype', 'application/epub+zip', { compression: 'STORE' });
    zip.file('META-INF/container.xml',
`<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles>
</container>`);
    // Indique à Livres (Apple) que les pages sont à mise en page fixe
    if (!livre) zip.file('META-INF/com.apple.ibooks.display-options.xml',
`<?xml version="1.0" encoding="UTF-8"?>
<display_options><platform name="*"><option name="fixed-layout">true</option></platform></display_options>`);

    const n = pdf.numPages;
    const manifeste = [], ordre = [];
    let largeurRef = 0, hauteurRef = 0;

    if (livre) {
      await livreEnZip(pdf, zip, manifeste, ordre);
    } else for (let i = 1; i <= n; i++) {
      signaler(`Page ${i} sur ${n}`);
      const page = await pdf.getPage(i);
      const vue = page.getViewport({ scale: ECHELLE });
      const toile = document.createElement('canvas');
      toile.width = Math.round(vue.width);
      toile.height = Math.round(vue.height);
      const ctx = toile.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, toile.width, toile.height);
      await page.render({ canvasContext: ctx, viewport: vue }).promise;
      const image = await new Promise(r => toile.toBlob(r, 'image/jpeg', QUALITE_JPEG));
      page.cleanup();

      const W = toile.width, H = toile.height;
      if (i === 1) { largeurRef = W; hauteurRef = H; }
      const num = String(i).padStart(4, '0');
      zip.file(`OEBPS/images/page${num}.jpg`, image);
      zip.file(`OEBPS/page${num}.xhtml`,
`<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=${W}, height=${H}"/>
<title>Page ${i}</title>
<style>html,body{margin:0;padding:0;width:${W}px;height:${H}px;overflow:hidden}img{display:block;width:${W}px;height:${H}px}</style>
</head>
<body><img src="images/page${num}.jpg" alt="Page ${i}"/></body>
</html>`);
      manifeste.push(`<item id="img${num}" href="images/page${num}.jpg" media-type="image/jpeg"${i === 1 ? ' properties="cover-image"' : ''}/>`);
      manifeste.push(`<item id="p${num}" href="page${num}.xhtml" media-type="application/xhtml+xml"/>`);
      ordre.push(`<itemref idref="p${num}"/>`);
      signaler(null, i / n);
    }

    zip.file('OEBPS/nav.xhtml',
`<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops">
<head><meta charset="utf-8"/><title>${echapper(titre)}</title></head>
<body><nav epub:type="toc"><ol><li><a href="${livre ? 'texte0001' : 'page0001'}.xhtml">${echapper(titre)}</a></li></ol></nav></body>
</html>`);

    const id = 'urn:uuid:' + (crypto.randomUUID ? crypto.randomUUID() : Date.now());
    const maintenant = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
    zip.file('OEBPS/content.opf',
`<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="bookid" xml:lang="fr">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="bookid">${id}</dc:identifier>
    <dc:title>${echapper(titre)}</dc:title>
    ${auteur ? `<dc:creator>${echapper(auteur)}</dc:creator>` : ''}
    <dc:language>fr</dc:language>
    <meta property="dcterms:modified">${maintenant}</meta>
    ${livre ? '' : `<meta property="rendition:layout">pre-paginated</meta>
    <meta property="rendition:orientation">auto</meta>
    <meta property="rendition:spread">auto</meta>`}
    <meta name="cover" content="${livre ? 'couverture' : 'img0001'}"/>
  </metadata>
  <manifest>
    <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
    ${manifeste.join('\n    ')}
  </manifest>
  <spine>
    ${ordre.join('\n    ')}
  </spine>
</package>`);

    signaler('Fabrication du fichier EPUB', 1);
    const epub = await zip.generateAsync({ type: 'blob', mimeType: 'application/epub+zip', compression: 'DEFLATE' });
    const nomFichier = titre.replace(/[\\/:*?"<>|]/g, '').trim() + '.epub';
    const imgCouv = zip.file('OEBPS/images/couverture.jpg') || zip.file('OEBPS/images/page0001.jpg');
    const couverture = imgCouv ? await imgCouv.async('blob') : null;
    return { epub, nomFichier, titre, auteur, pages: n, livre, couverture };
  }
}
