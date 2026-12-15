// Papyrus : fabrique un fichier MP3 à partir des phrases d'un livre, avec la voix
// française « F5 » de Supertonic 3 (Supertone, licence MIT), qui tourne dans l'appareil
// grâce à sherpa-onnx. Rien n'est envoyé sur internet : tout est calculé ici.
import createSherpaModule from './sherpa-runtime.js';
import { createOfflineTts } from './sherpa-api.js';
import { Mp3Encoder } from './lamejs.mjs';

const VOIX = 4;              // F5 : voix de femme grave et posée (choisie par Zineb)
const VITESSE = 1.2;         // lecture vive et fluide, comme on parle (choix de Zineb)
const ETAPES = 8;            // qualité pour l'écoute directe (rapide, pour éviter les attentes)
const ETAPES_MP3 = 16;       // qualité « meilleure » pour les fichiers MP3 (choix de Zineb)
const PAUSE_PARAGRAPHE = 0.5; // silence entre deux paragraphes, en secondes
const PAUSE_CHAPITRE = 1.5;
const DEBIT_KBPS = 48;

// Fichiers du modèle, publiés en morceaux base64 (voir preparer-publication.sh)
const FICHIERS = {
  'duration_predictor.onnx': 1, 'text_encoder.onnx': 3, 'vector_estimator.onnx': 5,
  'vocoder.onnx': 2, 'tts.json': 1, 'unicode_indexer.bin': 1, 'voice.bin': 1,
};

let tts = null;
let pret = null;
let arret = false;

async function charger(base, nom, Module, progres) {
  const parts = [];
  for (let k = 0; k < FICHIERS[nom]; k++) {
    const r = await fetch(base + 'modele/' + nom + '.' + k + '.b64.txt');
    if (!r.ok) throw new Error('voix introuvable (' + nom + ')');
    parts.push(await r.text());
    progres();
  }
  const bin = atob(parts.join(''));
  parts.length = 0;
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  Module.FS.writeFile('/voix/' + nom, out);
}

function initialiser(base) {
  if (!pret) pret = initialiserVraiment(base).catch(e => { pret = null; throw e; });
  return pret;
}
async function initialiserVraiment(base) {
  const Module = await createSherpaModule({ print: () => {}, printErr: () => {} });
  Module.FS.mkdirTree('/voix');
  const total = Object.values(FICHIERS).reduce((a, b) => a + b, 0);
  let fait = 0;
  const progres = () => postMessage({ type: 'chargement', fait: ++fait, total });
  for (const nom of Object.keys(FICHIERS)) await charger(base, nom, Module, progres);
  const at = n => '/voix/' + n;
  tts = createOfflineTts(Module, {
    offlineTtsModelConfig: {
      numThreads: 1, debug: 0, provider: 'cpu',
      offlineTtsSupertonicModelConfig: {
        durationPredictor: at('duration_predictor.onnx'), textEncoder: at('text_encoder.onnx'),
        vectorEstimator: at('vector_estimator.onnx'), vocoder: at('vocoder.onnx'),
        ttsJson: at('tts.json'), unicodeIndexer: at('unicode_indexer.bin'), voiceStyle: at('voice.bin'),
      },
    },
    ruleFsts: '', ruleFars: '', maxNumSentences: 3,
  });
  // Le moteur a tout lu : on libère les copies pour épargner la mémoire du téléphone.
  for (const nom of Object.keys(FICHIERS)) { try { Module.FS.unlink(at(nom)); } catch (e) { } }
}

// 44,1 kHz -> 22,05 kHz (moyenne de deux échantillons) puis entiers 16 bits
function versEntiers(pcm) {
  const n = pcm.length >> 1, out = new Int16Array(n);
  for (let i = 0; i < n; i++) {
    const v = (pcm[2 * i] + pcm[2 * i + 1]) / 2;
    out[i] = v >= 1 ? 32767 : v <= -1 ? -32768 : (v * 32767) | 0;
  }
  return out;
}

// chapitres : [{ titre, phrases: [{ t, finParagraphe }] }]
async function fabriquer({ chapitres }) {
  const taux = 22050;
  const enc = new Mp3Encoder(1, taux, DEBIT_KBPS);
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
    // Lecture par paragraphe entier : les phrases s'enchaînent naturellement.
    const paragraphes = [];
    let cours = [];
    for (const ph of chapitres[c].phrases) {
      cours.push(typeof ph === 'string' ? ph : ph.t);
      if (typeof ph === 'string' || ph.finParagraphe) { paragraphes.push(cours); cours = []; }
    }
    if (cours.length) paragraphes.push(cours);
    for (const para of paragraphes) {
      if (arret) return null;
      const audio = tts.generateWithConfig(para.join(' '), { sid: VOIX, speed: VITESSE, numSteps: ETAPES_MP3, extra: { lang: 'fr' } });
      const pcm16 = versEntiers(audio.samples);
      encoder(pcm16);
      silence(PAUSE_PARAGRAPHE);
      secondes += pcm16.length / taux + PAUSE_PARAGRAPHE;
      fait += para.length;
      postMessage({ type: 'progression', fait, total, chapitre: c, secondes, ecoule: (Date.now() - debut) / 1000 });
      await new Promise(r => setTimeout(r, 0)); // laisse passer « Arrêter »
    }
  }
  const fin = enc.flush();
  if (fin.length) morceaux.push(new Uint8Array(fin));
  return { morceaux, secondes };
}

onmessage = async ({ data }) => {
  // Écoute directe : un paragraphe à la fois, renvoyé tel quel (44,1 kHz)
  if (data.type === 'dire') {
    try {
      await initialiser(data.base);
      const audio = tts.generateWithConfig(data.texte, { sid: VOIX, speed: VITESSE, numSteps: ETAPES, extra: { lang: 'fr' } });
      const samples = new Float32Array(audio.samples);
      postMessage({ type: 'dit', id: data.id, samples, taux: audio.sampleRate }, [samples.buffer]);
    } catch (e) {
      postMessage({ type: 'erreur-dit', id: data.id, message: String(e && e.message || e) });
    }
    return;
  }
  try {
    if (data.type === 'fabriquer') {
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
