// Bibliothèque Papyrus : garde une copie des livres et la page atteinte, sur cet appareil uniquement
// (base de données du navigateur). Si le navigateur la refuse, tout marche quand même, sans étagère.
const Bibliotheque = (() => {
  let base = null;

  function ouvrirBase() {
    if (base) return base;
    base = new Promise((ok, ko) => {
      try {
        const r = indexedDB.open('papyrus', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('livres', { keyPath: 'id' });
        r.onsuccess = () => ok(r.result);
        r.onerror = () => ko(r.error);
      } catch (e) { ko(e); }
    });
    base.catch(() => {});
    return base;
  }

  async function action(mode, f) {
    const db = await ouvrirBase();
    return new Promise((ok, ko) => {
      const t = db.transaction('livres', mode);
      const r = f(t.objectStore('livres'));
      t.oncomplete = () => ok(r && r.result);
      t.onerror = () => ko(t.error);
    });
  }

  function lireXml(texte) { return new DOMParser().parseFromString(texte, 'application/xml'); }
  function resoudre(base, rel) {
    try { return decodeURIComponent(new URL(rel, 'http://x/' + base).pathname.slice(1)); } catch (e) { return rel; }
  }

  // Titre, auteur et couverture lus dans l'EPUB
  async function infos(epub) {
    const zip = await JSZip.loadAsync(epub);
    const cont = lireXml(await zip.file('META-INF/container.xml').async('string'));
    const opfChemin = cont.getElementsByTagNameNS('*', 'rootfile')[0].getAttribute('full-path');
    const opf = lireXml(await zip.file(opfChemin).async('string'));
    const t = opf.getElementsByTagNameNS('*', 'title')[0];
    const a = opf.getElementsByTagNameNS('*', 'creator')[0];
    const items = [...opf.getElementsByTagNameNS('*', 'item')];
    let couv = items.find(i => /cover-image/.test(i.getAttribute('properties') || ''));
    if (!couv) {
      const meta = [...opf.getElementsByTagNameNS('*', 'meta')].find(m => m.getAttribute('name') === 'cover');
      if (meta) couv = items.find(i => i.getAttribute('id') === meta.getAttribute('content'));
    }
    let couverture = null;
    if (couv) {
      const f = zip.file(resoudre(opfChemin, couv.getAttribute('href')));
      if (f) couverture = new Blob([await f.async('uint8array')], { type: couv.getAttribute('media-type') || 'image/jpeg' });
    }
    return { titre: t ? t.textContent.trim() : 'Livre sans titre', auteur: a ? a.textContent.trim() : '', couverture };
  }

  // Ajoute (ou retrouve) un livre ; renvoie sa fiche
  async function ajouter(epub, nom) {
    const i = await infos(epub);
    if (i.titre === 'Livre sans titre' && nom) i.titre = nom.replace(/\.epub$/i, '');
    const id = i.titre + '|' + epub.size;
    let fiche = null;
    try { fiche = await action('readonly', s => s.get(id)); } catch (e) {}
    fiche = Object.assign({ id, position: null, pourcent: 0 }, fiche || {}, i, { epub, majLe: Date.now() });
    try { await action('readwrite', s => s.put(fiche)); } catch (e) { fiche.horsBase = true; }
    return fiche;
  }

  async function lister() {
    try {
      const tous = await action('readonly', s => s.getAll());
      return (tous || []).sort((a, b) => b.majLe - a.majLe);
    } catch (e) { return null; }
  }

  async function memoriser(id, position, pourcent) {
    try {
      const f = await action('readonly', s => s.get(id));
      if (!f) return;
      f.position = position; f.pourcent = pourcent; f.majLe = Date.now();
      await action('readwrite', s => s.put(f));
    } catch (e) {}
  }

  // Écoute : phrase atteinte, gardée à part de la page lue
  async function memoriserEcoute(id, phrase, pourcent) {
    try {
      const f = await action('readonly', s => s.get(id));
      if (!f) return;
      f.ecoute = { phrase, pourcent }; f.majLe = Date.now();
      await action('readwrite', s => s.put(f));
    } catch (e) {}
  }

  async function retirer(id) { try { await action('readwrite', s => s.delete(id)); } catch (e) {} }

  return { ajouter, lister, memoriser, memoriserEcoute, retirer };
})();
