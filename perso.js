/* =====================================================================
 * CoreNet Lab — perso.js
 * Auteur : Hassami COMPAORE
 *
 * Contenus personnalisés (sans DOM, testable sous Node) :
 *   - workflows créés avec l'éditeur, échangés en fichier .json ;
 *   - TP de dépannage créés avec l'injecteur de pannes : un « sujet » pour
 *     l'élève (trace déjà fabriquée, étapes renumérotées e1, e2… : le fichier
 *     ne désigne pas l'étape en défaut, ni la bonne réponse des QCM) et un
 *     « corrigé » réservé à l'enseignant.
 * Tout fichier ouvert est validé et reconstruit champ par champ : rien d'autre
 * que les champs attendus n'entre dans l'application.
 *
 * Paramètres d'une étape, format texte (une ligne par valeur) :
 *   Couche > Sous-élément > Clé = valeur
 * ===================================================================== */
(function (global) {
  'use strict';
  const APP = 'CoreNet Lab';
  // Générations (onglets) : 2G à 5G, plus l'interconnexion (ICX) si le module Master / Ingénieur est chargé
  const GENS = ['2G', '3G', '4G', '5G'].concat(global.SIM && global.SIM.topologies && global.SIM.topologies.ICX ? ['ICX'] : []);
  const NIVEAUX = ['Débutant', 'Intermédiaire', 'Avancé', 'Master / Ingénieur'];
  const INTERDITES = ['__proto__', 'constructor', 'prototype'];
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

  function err(msg) { throw new Error(msg); }
  function texte(v, nom, max, vide) {
    if (v == null) v = '';
    if (typeof v !== 'string' && typeof v !== 'number') err(`${nom} : texte attendu.`);
    v = String(v).trim();
    if (!vide && !v) err(`${nom} : champ obligatoire.`);
    if (v.length > max) err(`${nom} : ${max} caractères au maximum.`);
    return v;
  }

  /* ---------------- Paramètres : objet ↔ texte ---------------- */
  function paramsVersTexte(params, prefixe) {
    if (!isObj(params)) return '';
    return Object.entries(params).map(([k, v]) => {
      const chemin = prefixe ? prefixe + ' > ' + k : k;
      return isObj(v) ? paramsVersTexte(v, chemin) : `${chemin} = ${v}`;
    }).filter(Boolean).join('\n');
  }
  function texteVersParams(txt) {
    const out = {};
    String(txt || '').split(/\r?\n/).forEach((ligne, n) => {
      if (!ligne.trim()) return;
      const i = ligne.indexOf(' = ');
      if (i < 0) err(`Paramètres, ligne ${n + 1} : format attendu « Couche > Clé = valeur ».`);
      const chemin = ligne.slice(0, i).split(' > ').map((x) => x.trim());
      const valeur = ligne.slice(i + 3).trim();
      if (chemin.some((c) => !c || INTERDITES.includes(c))) err(`Paramètres, ligne ${n + 1} : nom vide ou interdit.`);
      let o = out;
      chemin.slice(0, -1).forEach((c) => {
        if (!isObj(o[c])) o[c] = {};
        o = o[c];
      });
      o[chemin[chemin.length - 1]] = valeur;
    });
    return out;
  }
  // Copie sûre d'un objet de paramètres (profondeur et tailles bornées)
  function nettoyerParams(p, prof) {
    if (p == null) return undefined;
    if (!isObj(p)) err('Paramètres : objet attendu.');
    if (prof > 6) err('Paramètres : imbrication trop profonde.');
    const out = {};
    Object.keys(p).slice(0, 200).forEach((k) => {
      if (INTERDITES.includes(k) || k.length > 120) return;
      const v = p[k];
      if (isObj(v)) out[k] = nettoyerParams(v, prof + 1);
      else if (v != null && typeof v !== 'object') out[k] = String(v).slice(0, 1000);
    });
    return out;
  }

  /* ---------------- Étapes et workflows ---------------- */
  function validerEtape(s, noeuds, i) {
    const e = `Étape ${i + 1}`;
    if (!isObj(s)) err(`${e} : objet attendu.`);
    const from = texte(s.from, `${e} (émetteur)`, 20), to = texte(s.to, `${e} (destinataire)`, 20);
    [from, to].forEach((n) => { if (!noeuds[n]) err(`${e} : équipement « ${n} » absent de la topologie.`); });
    const r = {
      from, to,
      msg: texte(s.msg, `${e} (message)`, 200),
      iface: texte(s.iface, `${e} (interface)`, 120, true),
      proto: texte(s.proto, `${e} (protocole)`, 16).toUpperCase(),
      stack: texte(s.stack, `${e} (pile)`, 120, true),
      desc: texte(s.desc, `${e} (description)`, 3000, true),
    };
    if (!/^[A-Z0-9-]+$/.test(r.proto)) err(`${e} : protocole « ${r.proto} » invalide (lettres, chiffres, tiret).`);
    if (s.id != null && s.id !== '') { if (!/^[\w-]{1,40}$/.test(String(s.id))) err(`${e} : identifiant invalide.`); r.id = String(s.id); }
    if (Array.isArray(s.path)) {
      if (s.path.length > 12 || s.path.some((n) => !noeuds[n])) err(`${e} : chemin invalide.`);
      r.path = s.path.slice();
    }
    const params = nettoyerParams(s.params, 1);
    if (params && Object.keys(params).length) r.params = params;
    if (s.note) r.note = texte(s.note, `${e} (note)`, 2000, true);
    return r;
  }
  function validerEtapes(steps, noeuds) {
    if (!Array.isArray(steps) || !steps.length) err('Aucune étape.');
    if (steps.length > 400) err('400 étapes au maximum.');
    const out = steps.map((s, i) => validerEtape(s, noeuds, i));
    const ids = out.map((s) => s.id).filter(Boolean);
    if (new Set(ids).size !== ids.length) err('Deux étapes portent le même identifiant.');
    return out;
  }
  function colonnes(steps, declares, noeuds) {
    const cols = (Array.isArray(declares) ? declares : []).filter((n) => noeuds[n]);
    steps.forEach((s) => [s.from, s.to].forEach((n) => { if (!cols.includes(n)) cols.push(n); }));
    return cols;
  }

  function validerWorkflow(w, SIM) {
    if (!isObj(w)) err('Workflow invalide.');
    const gen = texte(w.gen, 'Génération', 3);
    if (!GENS.includes(gen)) err(`Génération « ${gen} » inconnue.`);
    const topo = SIM.topologies[w.topo];
    if (!topo) err(`Topologie « ${w.topo} » inconnue.`);
    let id = texte(w.id, 'Identifiant', 60);
    if (!/^[\w-]+$/.test(id)) err('Identifiant : lettres, chiffres, tiret ou souligné uniquement.');
    if (!id.startsWith('perso-')) id = 'perso-' + id;
    const steps = validerEtapes(w.steps, topo.nodes);
    return {
      id, gen, topo: w.topo, perso: true,
      category: texte(w.category, 'Catégorie', 120, true) || 'Workflows personnalisés',
      title: texte(w.title, 'Titre', 200),
      description: texte(w.description, 'Description', 3000, true),
      nodes: colonnes(steps, w.nodes, topo.nodes),
      steps,
    };
  }

  /* ---------------- TP personnalisés (sujet élève) ---------------- */
  // motif : forme de l'identifiant (TP de l'enseignant « perso-… » ; partie d'examen « examen-N »)
  function validerSujet(t, SIM, motif) {
    if (!isObj(t)) err('TP invalide.');
    const id = texte(t.id, 'Identifiant du TP', 80);
    if (!(motif || /^perso-[\w-]+$/).test(id)) err('Identifiant du TP invalide.');
    const gen = texte(t.gen, 'Génération', 3);
    if (!GENS.includes(gen)) err(`Génération « ${gen} » inconnue.`);
    const topo = SIM.topologies[t.topo];
    if (!topo) err(`Topologie « ${t.topo} » inconnue.`);
    const steps = validerEtapes(t.steps, topo.nodes).map((s) => { delete s.note; return s; });
    if (!Array.isArray(t.questions) || t.questions.length < 1 || t.questions.length > 10) err('Questions : de 1 à 10.');
    const questions = t.questions.map((q, i) => {
      const n = `Question ${i + 1}`;
      const points = Number(q && q.points);
      if (!Number.isInteger(points) || points < 0 || points > 100) err(`${n} : points invalides.`);
      if (q.type === 'step') return { type: 'step', q: texte(q.q, n, 300), points };
      if (!Array.isArray(q.options) || q.options.length < 2 || q.options.length > 6) err(`${n} : de 2 à 6 propositions.`);
      return { q: texte(q.q, n, 300), options: q.options.map((o, k) => texte(o, `${n}, proposition ${k + 1}`, 300)), points };
    });
    if (questions.filter((q) => q.type === 'step').length > 1) err('Une seule question « étape en défaut ».');
    if (!questions.some((q) => q.points > 0)) err('Aucun point attribué.');
    return {
      id, gen, topo: t.topo, perso: true,
      workflowId: texte(t.workflowId, 'Workflow d\'origine', 80, true),
      level: NIVEAUX.includes(t.level) ? t.level : 'Intermédiaire',
      title: texte(t.title, 'Titre', 200),
      mission: texte(t.mission, 'Mission', 3000),
      nodes: colonnes(steps, t.nodes, topo.nodes),
      steps,
      questions,
      hints: (Array.isArray(t.hints) ? t.hints : []).slice(0, 6).map((h, i) => texte(h, `Indice ${i + 1}`, 500)).filter(Boolean),
    };
  }

  /* ---------------- Fichiers ---------------- */
  function enveloppe(kind, contenu) { return Object.assign({ app: APP, kind, version: 1 }, contenu); }
  function lireFichier(txt, kinds) {
    let o;
    try { o = JSON.parse(txt); } catch (e) { err('Fichier illisible : ce n\'est pas un fichier JSON.'); }
    if (!isObj(o) || o.app !== APP || !kinds.includes(o.kind)) err('Ce fichier n\'est pas un fichier CoreNet Lab du type attendu.');
    if (o.version !== 1) err('Version de fichier non prise en charge.');
    return o;
  }

  const api = { GENS, NIVEAUX, paramsVersTexte, texteVersParams, validerWorkflow, validerSujet, enveloppe, lireFichier };

  

  global.CNLPerso = api;
})(typeof window !== 'undefined' ? window : globalThis);
