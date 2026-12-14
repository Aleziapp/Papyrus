// Papyrus : fabrique un fichier MP3 à partir des phrases d'un livre,
// avec une voix française (Piper « siwis ») qui tourne dans le téléphone.
// Rien n'est envoyé sur internet : tout est calculé ici.
'use strict';

importScripts('phonemiseur.js', 'ort.wasm.min.js', 'lamejs.js');

const DEBIT_KBPS = 48;          // qualité MP3 (voix seule, mono)
const PAUSE_PHRASE = 0.30;      // silence entre deux phrases, en secondes
const PAUSE_CHAPITRE = 1.4;     // silence entre deux chapitres

let phonemiseur = null;
let session = null;
let config = null;
let arret = false;
let maxId = 0;

// Les gros fichiers sont publiés en texte base64 découpé en morceaux (voir preparer-publication.sh).
const MORCEAUX = { 'fr-gilles-low.onnx': 4, 'piper_phonemize.data': 2 };
async function charger(base, nom) {
  const parts = [];
  for (let k = 0; k < MORCEAUX[nom]; k++) {
    const r = await fetch(base + nom + '.' + k + '.b64.txt');
    if (!r.ok) throw new Error('voix introuvable (' + nom + ')');
    parts.push(await r.text());
  }
  const bin = atob(parts.join(''));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function initialiser(base) {
  if (session) return;
  ort.env.wasm.wasmPaths = base;
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.proxy = false;
  const [modele, json, donnees] = await Promise.all([
    charger(base, 'fr-gilles-low.onnx'),
    fetch(base + 'fr-gilles-low.onnx.json').then(r => r.json()),
    charger(base, 'piper_phonemize.data'),
  ]);
  config = json;
  maxId = Math.max(...Object.values(json.phoneme_id_map).map(v => v[0]));
  session = await ort.InferenceSession.create(modele, { executionProviders: ['wasm'] });
  phonemiseur = new self.PhonemiseurPiper({ basePath: base });
  await phonemiseur.loadModule(null, URL.createObjectURL(new Blob([donnees])));
}

function phonemiser(texte) {
  return phonemiseur.phonemize(texte, [config]);
}

async function dire(texte, vitesse) {
  const brut = (await phonemiser(texte)).phoneme_ids || [];
  // La voix ne connaît que les sons numérotés de 0 à 129 : on retire les autres
  // (et le séparateur 0 qui les suit), comme le fait Piper.
  const ids = [];
  for (let k = 0; k < brut.length; k++) {
    if (brut[k] > maxId) { if (brut[k + 1] === 0) k++; continue; }
    ids.push(brut[k]);
  }
  if (!ids || ids.length < 3) return new Float32Array(0);
  const inf = config.inference;
  const feeds = {
    input: new ort.Tensor('int64', BigInt64Array.from(ids.map(BigInt)), [1, ids.length]),
    input_lengths: new ort.Tensor('int64', BigInt64Array.from([BigInt(ids.length)]), [1]),
    scales: new ort.Tensor('float32', Float32Array.from([inf.noise_scale, inf.length_scale / vitesse, inf.noise_w]), [3]),
  };
  const sortie = await session.run(feeds);
  return sortie.output.data;
}

function versEntiers(pcm) {
  const out = new Int16Array(pcm.length);
  for (let i = 0; i < pcm.length; i++) {
    const v = pcm[i];
    out[i] = v >= 1 ? 32767 : v <= -1 ? -32768 : (v * 32767) | 0;
  }
  return out;
}

// chapitres : [{ titre, phrases: [texte, ...] }]
async function fabriquer({ chapitres, vitesse }) {
  const taux = config.audio.sample_rate;
  const enc = new lamejs.Mp3Encoder(1, taux, DEBIT_KBPS);
  const morceaux = [];
  const encoder = (pcm16) => {
    for (let i = 0; i < pcm16.length; i += 1152 * 20) {
      const b = enc.encodeBuffer(pcm16.subarray(i, i + 1152 * 20));
      if (b.length) morceaux.push(new Uint8Array(b));
    }
  };
  const silence = (s) => encoder(new Int16Array(Math.round(s * taux)));
  const total = chapitres.reduce((n, c) => n + c.phrases.length, 0);
  let fait = 0, secondes = 0;
  const debut = Date.now();
  for (let c = 0; c < chapitres.length; c++) {
    if (c > 0) { silence(PAUSE_CHAPITRE); secondes += PAUSE_CHAPITRE; }
    for (const phrase of chapitres[c].phrases) {
      if (arret) return null;
      const pcm = await dire(phrase, vitesse);
      encoder(versEntiers(pcm));
      silence(PAUSE_PHRASE);
      secondes += pcm.length / taux + PAUSE_PHRASE;
      fait++;
      postMessage({ type: 'progression', fait, total, chapitre: c, secondes, ecoule: (Date.now() - debut) / 1000 });
    }
  }
  const fin = enc.flush();
  if (fin.length) morceaux.push(new Uint8Array(fin));
  return { morceaux, secondes };
}

onmessage = async ({ data }) => {
  try {
    if (data.type === 'preparer') {
      await initialiser(data.base);
      postMessage({ type: 'pret' });
    } else if (data.type === 'fabriquer') {
      arret = false;
      await initialiser(data.base);
      const res = await fabriquer(data);
      if (!res) return postMessage({ type: 'arrete' });
      postMessage({ type: 'termine', morceaux: res.morceaux, secondes: res.secondes },
        res.morceaux.map(m => m.buffer));
    } else if (data.type === 'arreter') {
      arret = true;
    }
  } catch (e) {
    postMessage({ type: 'erreur', message: String(e && e.message || e) });
  }
};
