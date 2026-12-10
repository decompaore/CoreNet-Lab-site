/* =====================================================================
 * CoreNet Lab — examen.js
 * Auteur : Hassami COMPAORE
 * Examens de dépannage notés sur 20 (sans DOM, testable sous Node après
 * workflows, tps.js et perso.js).
 *
 * Un sujet réunit plusieurs parties : chacune est un TP (intégré ou créé avec
 * l'injecteur de pannes) dont la trace est déjà construite, aux étapes
 * renumérotées e1…eN et aux propositions de QCM mélangées pour ce sujet.
 *   - Les corrigés sont SCELLÉS dans le sujet (chiffrement par flot
 *     HMAC-SHA-256) : seule la version enseignant, qui détient le secret
 *     (fichier secret réservé à l'enseignant, hors paquet élève et hors git),
 *     peut les lire.
 *   - Le sujet est SIGNÉ (HMAC-SHA-256) : à la correction, toute modification
 *     du sujet joint à la copie (parties, corrigés, durée, élève) est détectée.
 *   - La copie de l'élève contient le sujet reçu, ses réponses et le journal
 *     de l'épreuve (début, réponses, sorties de la fenêtre, remise).
 *
 * Fichiers échangés (JSON) : { app, kind: 'examen-sujet' | 'examen-copie',
 * version: 1, title, data }. `data` est encodé (XOR + base64) pour ne pas être
 * lisible dans un éditeur de texte ; ce n'est pas lui qui protège les corrigés.
 * ===================================================================== */
(function (global) {
  'use strict';
  const APP = 'CoreNet Lab';
  const KEY = 'CoreNet-Lab/Hassami-COMPAORE';
  const ID_PARTIE = /^examen-\d+$/;
  const MAX_PARTIES = 20;   // parties d'un sujet
  const CHAMPS_ETAPE = ['from', 'to', 'msg', 'iface', 'proto', 'stack', 'path', 'desc', 'params'];

  const clone = (o) => JSON.parse(JSON.stringify(o));
  const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const str = (v) => (typeof v === 'string' ? v : v == null ? '' : String(v));
  const err = (m) => { throw new Error(m); };

  /* ---------------- Octets, UTF-8, base64 (sans dépendance) ---------------- */
  function utf8(s) { const b = unescape(encodeURIComponent(s)); const o = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) o[i] = b.charCodeAt(i); return o; }
  function deUtf8(o) { let s = ''; for (let i = 0; i < o.length; i++) s += String.fromCharCode(o[i]); return decodeURIComponent(escape(s)); }
  const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  function versB64(o) {
    let s = '';
    for (let i = 0; i < o.length; i += 3) {
      const n = (o[i] << 16) | ((o[i + 1] || 0) << 8) | (o[i + 2] || 0);
      s += B64[n >> 18 & 63] + B64[n >> 12 & 63] + (i + 1 < o.length ? B64[n >> 6 & 63] : '=') + (i + 2 < o.length ? B64[n & 63] : '=');
    }
    return s;
  }
  function deB64(s) {
    s = String(s).replace(/[^A-Za-z0-9+/]/g, '');
    const o = new Uint8Array(Math.floor(s.length * 3 / 4));
    let p = 0;
    for (let i = 0; i < s.length; i += 4) {
      const n = (B64.indexOf(s[i]) << 18) | (B64.indexOf(s[i + 1]) << 12) | ((B64.indexOf(s[i + 2]) & 63) << 6) | (B64.indexOf(s[i + 3]) & 63);
      if (p < o.length) o[p++] = n >> 16 & 255;
      if (p < o.length && i + 2 < s.length) o[p++] = n >> 8 & 255;
      if (p < o.length && i + 3 < s.length) o[p++] = n & 255;
    }
    return o.subarray(0, p);
  }
  const hexVersOctets = (h) => { const o = new Uint8Array(h.length / 2); for (let i = 0; i < o.length; i++) o[i] = parseInt(h.substr(i * 2, 2), 16); return o; };

  /* ---------------- Encodage des fichiers (lisibilité seulement) ---------------- */
  function xor(o) {
    const k = utf8(KEY), r = new Uint8Array(o.length);
    for (let i = 0; i < o.length; i++) r[i] = o[i] ^ k[i % k.length] ^ (i * 31 & 255);
    return r;
  }
  const encode = (obj) => versB64(xor(utf8(JSON.stringify(obj))));
  const decode = (s) => JSON.parse(deUtf8(xor(deB64(s))));

  /* ---------------- SHA-256 et HMAC (synchrones) ---------------- */
  const K256 = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
  function sha256(bytes) {
    const n = bytes.length, len = ((n + 9 + 63) >> 6) << 6;
    const m = new Uint8Array(len); m.set(bytes); m[n] = 0x80;
    const dv = new DataView(m.buffer);
    dv.setUint32(len - 8, Math.floor(n / 0x20000000)); dv.setUint32(len - 4, (n << 3) >>> 0);
    const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    const W = new Uint32Array(64);
    const rotr = (x, r) => (x >>> r) | (x << (32 - r));
    for (let o = 0; o < len; o += 64) {
      for (let i = 0; i < 16; i++) W[i] = dv.getUint32(o + i * 4);
      for (let i = 16; i < 64; i++) {
        const s0 = rotr(W[i - 15], 7) ^ rotr(W[i - 15], 18) ^ (W[i - 15] >>> 3), s1 = rotr(W[i - 2], 17) ^ rotr(W[i - 2], 19) ^ (W[i - 2] >>> 10);
        W[i] = (W[i - 16] + s0 + W[i - 7] + s1) | 0;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        const t1 = (h + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K256[i] + W[i]) | 0;
        const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      [a, b, c, d, e, f, g, h].forEach((v, i) => { H[i] = (H[i] + v) | 0; });
    }
    const out = new Uint8Array(32), ov = new DataView(out.buffer);
    H.forEach((v, i) => ov.setUint32(i * 4, v >>> 0));
    return out;
  }
  /** HMAC-SHA-256 (texte, texte) → hexadécimal. */
  function hmac(key, msg) {
    let k = utf8(key); if (k.length > 64) k = sha256(k);
    const kb = new Uint8Array(64); kb.set(k);
    const m = utf8(msg);
    const inner = new Uint8Array(64 + m.length), outer = new Uint8Array(96);
    for (let i = 0; i < 64; i++) { inner[i] = kb[i] ^ 0x36; outer[i] = kb[i] ^ 0x5c; }
    inner.set(m, 64); outer.set(sha256(inner), 64);
    return Array.from(sha256(outer), (x) => x.toString(16).padStart(2, '0')).join('');
  }
  /** Forme canonique (clés triées) : la signature ne dépend pas de l'ordre des champs. */
  function canon(v) {
    if (Array.isArray(v)) return '[' + v.map((x) => (x === undefined ? 'null' : canon(x))).join(',') + ']';
    if (v && typeof v === 'object') return '{' + Object.keys(v).filter((k) => v[k] !== undefined).sort().map((k) => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}';
    const s = JSON.stringify(v); return s === undefined ? 'null' : s;
  }
  const sansSig = (exam) => { const o = Object.assign({}, exam); delete o.sig; return canon(JSON.parse(JSON.stringify(o))); };

  /* ---------------- Aléa et mélanges reproductibles ---------------- */
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function alea(graine) {
    let a = hash(String(graine)) || 1;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function melange(n, graine) {
    const rnd = alea(graine), r = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; }
    return r;
  }
  function nouvelId() {
    const c = global.crypto;
    if (c && c.getRandomValues) return Array.from(c.getRandomValues(new Uint8Array(9)), (x) => x.toString(16).padStart(2, '0')).join('');
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  }

  /* ---------------- Lecture des fichiers ---------------- */
  // Sujet reçu : chaque partie est validée et reconstruite champ par champ (perso.js)
  function normExam(e, SIM) {
    if (!isObj(e) || !Array.isArray(e.parties) || !e.parties.length || e.parties.length > MAX_PARTIES) err('Sujet d\'examen invalide.');
    const parties = e.parties.map((p, k) => {
      try { const t = global.CNLPerso.validerSujet(p, SIM, ID_PARTIE); delete t.perso; return t; }
      catch (x) { err(`Partie ${k + 1} : ${x.message}`); }
    });
    const duree = Math.round(+e.duree || 0);
    return {
      id: str(e.id).slice(0, 40), title: str(e.title).slice(0, 200) || 'Examen de dépannage', consignes: str(e.consignes).slice(0, 5000),
      duree: duree > 0 && duree <= 600 ? duree : 0, indices: e.indices === true, references: e.references === true,
      eleve: str(e.eleve).slice(0, 120), lot: str(e.lot).slice(0, 40), createdAt: str(e.createdAt).slice(0, 40),
      parties, cache: str(e.cache), sig: str(e.sig),
    };
  }
  // Copie reçue : elle vient du poste de l'élève, chaque champ reçoit le type attendu
  function normCopie(c, SIM) {
    if (!isObj(c)) err('Copie illisible.');
    const exam = normExam(c.exam, SIM);
    const el = isObj(c.eleve) ? c.eleve : {};
    const parts = Array.isArray(c.parties) ? c.parties : [];
    return {
      eleve: { nom: str(el.nom).trim().slice(0, 80), prenom: str(el.prenom).trim().slice(0, 80), classe: str(el.classe).trim().slice(0, 80) },
      debut: str(c.debut), renduLe: str(c.renduLe), exam,
      parties: exam.parties.map((tp, k) => {
        const p = isObj(parts[k]) ? parts[k] : {};
        const rep = Array.isArray(p.reponses) ? p.reponses : [];
        return {
          reponses: tp.questions.map((q, i) => {
            const v = rep[i];
            const max = q.type === 'step' ? tp.steps.length : q.options.length;
            return Number.isInteger(v) && v >= 0 && v < max ? v : null;
          }),
          analyse: str(p.analyse).slice(0, 10000),
          indices: exam.indices ? Math.max(0, Math.min(tp.hints.length, Math.round(+p.indices || 0))) : 0,
          vus: Array.isArray(p.vus) ? p.vus.filter((x) => Number.isInteger(x) && x >= 0 && x < tp.steps.length).length : 0,
        };
      }),
      journal: (Array.isArray(c.journal) ? c.journal : []).filter(isObj).slice(0, 5000).map((e) => ({ t: str(e.t), k: str(e.k), txt: str(e.txt).slice(0, 300) })),
    };
  }
  /** Fichier sujet ou copie → { kind, data } ; erreur explicite sinon. */
  function lire(txt, SIM) {
    let f;
    try { f = JSON.parse(txt); } catch (x) { err('Fichier illisible : ce n\'est pas un fichier JSON.'); }
    if (!isObj(f) || f.app !== APP || (f.kind !== 'examen-sujet' && f.kind !== 'examen-copie') || typeof f.data !== 'string') err('Ce fichier n\'est ni un sujet ni une copie d\'examen CoreNet Lab.');
    if (f.version !== 1) err('Version de fichier non prise en charge.');
    let brut;
    try { brut = decode(f.data); } catch (x) { err('Fichier d\'examen endommagé.'); }
    if (f.kind === 'examen-sujet') {
      const data = normExam(brut, SIM);
      
      return { kind: 'sujet', data };
    }
    const data = normCopie(brut, SIM);
    
    return { kind: 'copie', data };
  }

  /* ---------------- Copie de l'élève ---------------- */
  /** etat = { eleve: {nom, prenom, classe}, debut, parties: [{ reponses, analyse, indices, vus }], journal } */
  function creerCopie(exam, etat) {
    const e = clone(exam); delete e.signature;
    const copie = {
      eleve: { nom: str(etat.eleve.nom).trim(), prenom: str(etat.eleve.prenom).trim(), classe: str(etat.eleve.classe).trim() },
      debut: new Date(etat.debut).toISOString(), renduLe: new Date().toISOString(),
      exam: e,
      parties: etat.parties.map((p) => ({ reponses: clone(p.reponses || []), analyse: str(p.analyse), indices: p.indices || 0, vus: clone(p.vus || []) })),
      journal: clone(etat.journal || []),
    };
    return { app: APP, kind: 'examen-copie', version: 1, title: exam.title, data: encode(copie) };
  }

  /* ---------------- Utilitaires ---------------- */
  const sansAccents = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '');
  const slug = (s) => sansAccents(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'sans-nom';
  /** Le nom de la copie correspond-il à l'élève du sujet nominatif ? */
  function memeEleve(sujetEleve, eleve) {
    if (!sujetEleve) return true;
    const mots = (s) => sansAccents(s).toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
    const ref = mots(sujetEleve), got = mots(`${eleve.nom} ${eleve.prenom}`);
    return got.length > 0 && got.every((w) => ref.includes(w));
  }
  /** Temps restant (ms) d'une épreuve commencée à `debut` ; Infinity sans limite. */
  const restant = (exam, debut, maintenant) => (exam.duree > 0 ? debut + exam.duree * 60000 - maintenant : Infinity);

  const api = { APP, encode, decode, hmac, sha256, canon, melange, lire, normExam, normCopie, creerCopie, memeEleve, restant, slug };

  

  global.CNLExamen = api;
})(typeof window !== 'undefined' ? window : globalThis);
