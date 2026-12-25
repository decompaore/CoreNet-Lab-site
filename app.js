/* =====================================================================
 * CoreNet Lab — app.js
 * Auteur : Hassami COMPAORE
 * Interface : sélection génération / workflow, vue topologique animée (SVG),
 * diagramme de séquence, inspecteur protocolaire, lecteur pas à pas.
 * IIFE privée, état global dans l'objet S. Données : window.SIM (workflows_*.js).
 * ===================================================================== */
(function () {
  'use strict';

  const SIM = window.SIM;
  const ED = window.CNLEdition;
  const TP = window.CNLTP;
  const PERSO = window.CNLPerso;
  const EX = window.CNLExamen;
  const TEACHER = ED.role === 'enseignant';

  /* ---------------- Utilitaires ---------------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n, d) => Number(n).toFixed(d).replace('.', ',');
  const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
  const store = {
    get(k, d) { try { const v = localStorage.getItem('cnl-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('cnl-' + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  };

  /* ---------------- Familles de protocoles (couleurs) ---------------- */
  const FAMILLES = [
    { nom: 'Radio (RR, RRC)', c: '#60a5fa', p: ['RR', 'RRC'] },
    { nom: 'NAS mobilité (MM, GMM, EMM, 5GMM)', c: '#a78bfa', p: ['MM', 'GMM', 'NAS-EMM', 'NAS-5GMM'] },
    { nom: 'NAS appel / SS (CC, SS)', c: '#e879f9', p: ['CC', 'SS'] },
    { nom: 'NAS session (SM, ESM, 5GSM)', c: '#818cf8', p: ['SM', 'NAS-ESM', 'NAS-5GSM'] },
    { nom: 'Accès (BSSMAP, RANAP, S1AP, NGAP, XnAP)', c: '#2dd4bf', p: ['BSSMAP', 'RANAP', 'S1AP', 'NGAP', 'XNAP'] },
    { nom: 'MAP / CAP', c: '#fbbf24', p: ['MAP', 'CAP'] },
    { nom: 'Diameter', c: '#fb923c', p: ['DIAMETER'] },
    { nom: 'ISUP / BICC', c: '#f472b6', p: ['ISUP', 'BICC'] },
    { nom: 'MTP / SCTP / M3UA', c: '#d6a36b', p: ['MTP2', 'MTP3', 'SCTP', 'M3UA'] },
    { nom: 'GTP-C / PFCP', c: '#4ade80', p: ['GTPC', 'PFCP'] },
    { nom: 'H.248 (Mc)', c: '#a3e635', p: ['H248'] },
    { nom: 'SGsAP', c: '#38bdf8', p: ['SGSAP'] },
    { nom: 'SIP / HTTP2 (SBI) / TLS', c: '#22d3ee', p: ['SIP', 'HTTP2', 'TLS'] },
    { nom: 'DNS', c: '#c084fc', p: ['DNS'] },
    { nom: 'RAN désagrégé et RIC (F1AP, E1AP, E2AP, A1, O1, RMR)', c: '#f87171', p: ['F1AP', 'E1AP', 'E2AP', 'A1AP', 'O1', 'RMR', 'REST'] },
    { nom: 'Plan usager', c: '#94a3b8', p: ['GTPU', 'VOICE', 'IUUP'] },
    { nom: 'Traitement interne', c: '#64748b', p: ['INTERNAL'] },
  ];
  const couleur = (p) => (FAMILLES.find((f) => f.p.includes(p)) || { c: '#94a3b8' }).c;
  const DUREE_PROTO = { RR: 12, RRC: 12, VOICE: 0, GTPU: 0, INTERNAL: 2 };

  /* ---------------- Matrice des services (prompt) ---------------- */
  const MATRICE = {
    '2G': [
      { cat: 'Mobilité & Sécurité', items: ['2g-lu', '2g-lu-intervlr'] },
      { cat: 'Service Voix (CS)', items: ['2g-moc', '2g-moc-oacsu', '2g-mtc'] },
      { cat: 'Services Supplémentaires — renvois d\'appel', items: ['2g-cfu', '2g-cfb', '2g-cfnry', '2g-cfnrc', '2g-cfnrc-hlr', '2g-ss-ops'] },
      { cat: 'Service Data (PS)', items: ['2g-gprs-pdp'] },
      { cat: 'Itinérance internationale', items: ['2g-itn-lu', '2g-itn-mtc', '2g-itn-sms', '2g-itn-gprs'] },
      { cat: 'Interconnexion nationale', items: ['2g-icx-mnp', '2g-icx-sms'] },
      { cat: 'Itinérance nationale', items: ['2g-nat-lu', '2g-nat-moc', '2g-nat-mtc'] },
    ],
    '3G': [
      { cat: 'Mobilité & Sécurité', items: ['3g-lu', '3g-rau'] },
      { cat: 'Service Voix (CS) — R4', items: ['3g-moc', '3g-mtc'] },
      { cat: 'Services Supplémentaires', items: ['3g-cfu', '3g-cfb', '3g-cfnry', '3g-cfnrc', '3g-cfnrc-hlr', '3g-cw-hold'] },
      { cat: 'Service Data (PS)', items: ['3g-pdp', '3g-pdp-dt', '3g-pdp-secondary'] },
      { cat: 'Itinérance internationale', items: ['3g-itn-camel', '3g-itn-data'] },
    ],
    '4G': [
      { cat: 'Mobilité & Data', items: ['4g-attach', '4g-tau'] },
      { cat: 'Service Voix — CSFB', items: ['4g-csfb-mo', '4g-csfb-mt'] },
      { cat: 'Service Voix — VoLTE (IMS)', items: ['4g-volte-reg', '4g-volte-mo', '4g-volte-mt', '4g-srvcc'] },
      { cat: 'Services Supplémentaires IMS (CDIV)', items: ['4g-cdiv-cfu', '4g-cdiv-cfb', '4g-cdiv-cfnr', '4g-cdiv-cfnrc'] },
      { cat: 'Itinérance internationale', items: ['4g-itn-attach', '4g-itn-volte', '4g-sor'] },
      { cat: 'Interconnexion nationale', items: ['4g-icx-volte'] },
      { cat: 'Itinérance nationale', items: ['4g-nat-volte'] },
    ],
    '5G': [
      { cat: 'Mobilité & Sécurité', items: ['5g-reg', '5g-mru', '5g-dereg-ue', '5g-dereg-nw'] },
      { cat: 'Mobilité en connexion', items: ['5g-ho-xn', '5g-ho-n2'] },
      { cat: 'Interfonctionnement 4G / 5G', items: ['5g-iwk-ho-5g4g', '5g-iwk-idle-4g5g', '5g-iwk-ho-4g5g'] },
      { cat: 'Service Data', items: ['5g-pdu', '5g-sr'] },
      { cat: 'Service Voix (IMS)', items: ['5g-vonr', '5g-epsfb'] },
      { cat: 'Messagerie (SMS)', items: ['5g-sms'] },
      { cat: 'Network slicing', items: ['5g-slice-reg', '5g-slice-pdu', '5g-slice-nssaa', '5g-slice-nsacf'] },
      { cat: 'Open RAN', items: ['5g-oran-demarrage', '5g-oran-attach', '5g-oran-e2setup', '5g-oran-kpm', '5g-oran-rc', '5g-oran-boucle', '5g-oran-es-veille', '5g-oran-es-reveil'] },
      { cat: 'Sécurité 5G', items: ['5g-sec-oauth', '5g-sec-intrus'] },
      { cat: 'Edge et réseau privé', items: ['5g-mec-ulcl', '5g-mec-coupure'] },
      { cat: 'Banc de services', items: ['5g-srv-sms-ims', '5g-srv-qos-n5', '5g-srv-sba-ouvert'] },
      { cat: 'Itinérance internationale', items: ['5g-itn-reg', '5g-itn-pdu', '5g-sor', '5g-itn-vonr', '5g-itn-sms', '5g-itn-n32', '5g-itn-trombone', '5g-itn-panne'] },
      { cat: 'Interconnexion nationale', items: ['5g-icx-vonr'] },
    ],
    // Interconnexion entre opérateurs (Master / Ingénieur)
    'ICX': [
      { cat: 'TDM / SS7 — interconnexion nationale', items: ['icx-ss7-alignement', 'icx-ss7-appel', 'icx-ss7-circuits'] },
      { cat: 'TDM / SS7 — interconnexion internationale', items: ['icx-ss7-int-appel'] },
      { cat: 'SIGTRAN — interconnexion nationale', items: ['icx-sigtran-assoc', 'icx-sigtran-appel', 'icx-sigtran-panne'] },
      { cat: 'SIGTRAN — interconnexion internationale', items: ['icx-sigtran-int'] },
      { cat: 'SIP / SBC — interconnexion nationale', items: ['icx-sip-options', 'icx-sip-appel', 'icx-sip-codecs'] },
      { cat: 'SIP / SBC — interconnexion internationale', items: ['icx-sip-int'] },
    ],
  };

  /* ---------------- État ---------------- */
  const S = {
    gen: '2G', wf: null, steps: [], times: [], cols: [],
    idx: -1, playing: false, speed: 1, token: 0, panel: 'sim',
    variantes: {},   // choix de l'utilisateur par groupe (ex. { Nc: 'BICC' })
    tp: null,        // TP en cours : { id, debut, eleve, classe, reponses, analyse, indices, vus }
    exam: null,      // examen en cours : { exam, eleve, debut, partie, parties: [état TP], journal, rendu, copie, tempsEcoule }
  };
  const optionDe = (g) => S.variantes[g] || SIM.variantes[g].defaut;

  // Applique les variantes choisies (ex. Nc en BICC) ; une variante { omit: true } retire l'étape
  function appliquerVariantes(steps, forcees) {
    const choix = Object.keys(SIM.variantes || {}).map((g) => (forcees && forcees[g]) || optionDe(g));
    return steps.map((s) => {
      if (!s.variants) return s;
      const opt = choix.find((o) => s.variants[o]);
      const r = opt ? Object.assign({}, s, s.variants[opt]) : Object.assign({}, s);
      delete r.variants;
      return r;
    }).filter((s) => !s.omit);
  }
  // Groupes de variantes utilisés par un workflow
  function groupesDe(wf) {
    if (!wf) return [];
    return Object.keys(SIM.variantes || {}).filter((g) => wf.steps.some((s) => s.variants && SIM.variantes[g].options.some((o) => s.variants[o])));
  }

  const workflows = () => SIM.workflows;
  // Matrice des services + workflows personnalisés de la génération
  function categories(gen) {
    const persos = SIM.workflows.filter((w) => w.perso && w.gen === gen).map((w) => w.id);
    const generes = SIM.workflows.filter((w) => w.genere && w.gen === gen).map((w) => w.id);   // traces du configurateur de trunks
    return (MATRICE[gen] || []).concat(generes.length ? [{ cat: 'Configurateur de trunks', items: generes }] : [], persos.length ? [{ cat: 'Workflows personnalisés', items: persos, perso: true }] : []);
  }
  const getWf = (id) => workflows().find((w) => w.id === id) || null;
  const topo = () => SIM.topologies[S.wf ? S.wf.topo : S.gen];
  const nodeLabel = (id) => { const n = topo().nodes[id]; return n ? n.label : id; };

  /* =================================================================
   * CHARGEMENT D'UN WORKFLOW
   * ================================================================= */
  const traceDe = (wf, forcees) => appliquerVariantes(JSON.parse(JSON.stringify(wf.steps)), forcees);

  function chargerWorkflow(id) {
    const wf = getWf(id);
    stop();
    S.wf = wf;
    if (wf) S.gen = wf.gen;
    preparer(wf ? traceDe(wf) : []);
    store.set('session', { wf: wf ? wf.id : null, gen: S.gen });
    renderTout();
  }

  // Colonnes, horodatage et position de départ d'une trace
  function preparer(steps) {
    const wf = S.wf;
    S.steps = steps;
    // colonnes du diagramme : nœuds déclarés + nœuds utilisés par les étapes
    S.cols = wf ? wf.nodes.slice() : [];
    S.steps.forEach((s) => [s.from, s.to].forEach((n) => { if (!S.cols.includes(n)) S.cols.push(n); }));
    // horodatage simulé (ms) ; une étape peut fixer son délai (dt, en ms : temporisations, sonnerie, conversation)
    let t = 0;
    S.times = S.steps.map((s) => { t += typeof s.dt === 'number' && s.dt >= 0 ? s.dt : (DUREE_PROTO[s.proto] != null ? DUREE_PROTO[s.proto] : 5); return t; });
    S.idx = -1;
  }

  function choisirGeneration(gen) {
    S.gen = gen;
    const premier = categories(gen).flatMap((c) => c.items).find((i) => typeof i === 'string' && getWf(i));
    if (premier) chargerWorkflow(premier);
    else { stop(); S.wf = null; S.steps = []; S.cols = []; S.idx = -1; store.set('session', { wf: null, gen }); renderTout(); }
  }

  /* =================================================================
   * RENDU GÉNÉRAL
   * ================================================================= */
  function renderTout() {
    $$('.gen-tab').forEach((b) => b.classList.toggle('active', b.dataset.gen === S.gen));
    renderSelecteur();
    renderEntete();
    renderPanneau();
    renderTopo();
    renderSequence();
    renderInspecteur();
    renderControles();
    
  }

  function renderSelecteur() {
    const sel = $('#service-select');
    let h = '';
    categories(S.gen).forEach((c) => {
      h += `<optgroup label="${esc(c.cat)}">`;
      c.items.forEach((it) => {
        if (typeof it === 'string') {
          const w = getWf(it);
          if (w) h += `<option value="${esc(w.id)}"${S.wf && S.wf.id === w.id ? ' selected' : ''}>${esc(w.title)}</option>`;
        } else h += `<option disabled>${esc(it.prevu)} — prévu</option>`;
      });
      h += '</optgroup>';
    });
    if (!S.wf) h = '<option selected disabled>— Aucun workflow disponible pour cette génération —</option>' + h;
    sel.innerHTML = h;
  }

  function renderEntete() {
    const wf = S.wf;
    $('#wf-gen').textContent = S.gen;
    if (S.tp) {
      const tp = TP.get(S.tp.id);
      $('#wf-category').textContent = S.exam ? `Examen · partie ${S.exam.partie + 1} / ${S.exam.parties.length}` : 'TP de dépannage · ' + tp.level;
      $('#wf-title').textContent = tp.title;
      $('#wf-desc').textContent = 'Mission : ' + tp.mission;
      $('#variant-bar').hidden = true;
      $('#wf-pdf').hidden = true;   // pas de fiche pendant un TP ou un examen
      return;
    }
    $('#wf-pdf').hidden = !wf || !window.CNLFiche;
    $('#wf-category').textContent = wf ? wf.category : '';
    $('#wf-title').textContent = wf ? wf.title : 'Aucun workflow disponible';
    $('#wf-desc').textContent = wf ? wf.description : `Les workflows ${S.gen} sont prévus dans la feuille de route. La topologie de référence est affichée.`;
    const bar = $('#variant-bar');
    const groupes = groupesDe(wf);
    bar.hidden = !groupes.length;
    bar.innerHTML = groupes.map((g) => `<span>${esc(SIM.variantes[g].libelle)} :</span><div class="segmented">` +
      SIM.variantes[g].options.map((o) => `<button data-groupe="${esc(g)}" data-option="${esc(o)}" class="${optionDe(g) === o ? 'active' : ''}">${esc(o)}</button>`).join('') + '</div>').join('');
  }

  /* =================================================================
   * PANNEAU LATÉRAL
   * ================================================================= */
  function renderPanneau() {
    // Pendant un examen : onglet Examen, fiches et, si le sujet l'autorise, workflows de référence
    if (S.exam && !['exam', 'fiches'].concat(S.exam.exam.references ? ['sim'] : []).includes(S.panel)) S.panel = 'exam';
    $$('.side-tab').forEach((b) => b.classList.toggle('active', b.dataset.panel === S.panel));
    const box = $('#side-content');
    if (S.panel === 'sim') box.innerHTML = panneauWorkflows();
    else if (S.panel === 'fiches') box.innerHTML = panneauFiches();
    else if (S.panel === 'tp') { box.innerHTML = S.tp ? panneauTPEnCours() : panneauTPListe(); majEtapesTP(); }
    else if (S.panel === 'exam') { box.innerHTML = panneauExamen(); majEtapesTP(); }
    
    
    else { S.panel = 'sim'; renderPanneau(); }
  }

  

  

  /* =================================================================
   * CONTENUS PERSONNALISÉS (fichiers .json : workflows, sujets de TP)
   * ================================================================= */
  function enregistrerWf(w) {
    const i = SIM.workflows.findIndex((x) => x.id === w.id);
    if (i >= 0 && !SIM.workflows[i].perso) throw new Error('Identifiant de workflow réservé.');
    if (i >= 0) SIM.workflows[i] = w; else SIM.workflows.push(w);
  }
  function sauverWfPerso() {
    if (!store.set('wf-perso', SIM.workflows.filter((w) => w.perso))) statut('Stockage du navigateur plein : workflow non mémorisé (exportez-le en .json).');
  }
  function retirerWf(id) {
    const i = SIM.workflows.findIndex((w) => w.id === id && w.perso);
    if (i >= 0) SIM.workflows.splice(i, 1);
    sauverWfPerso();
    if (S.wf && S.wf.id === id && !S.tp) choisirGeneration(S.gen); else renderTout();
  }
  const sujetsOuverts = () => store.get('tp-perso', []);
  // Recharge les contenus mémorisés dans le navigateur (validés à nouveau)
  function chargerPersos() {
    store.get('wf-perso', []).forEach((w) => { try { enregistrerWf(PERSO.validerWorkflow(w, SIM)); } catch (e) { /* contenu ignoré */ } });
    sujetsOuverts().forEach((t) => { try { TP.ajouter(PERSO.validerSujet(t, SIM)); } catch (e) { /* contenu ignoré */ } });
    
  }
  function lireFichierInput(input, fn) {
    const f = input.files[0];
    input.value = '';
    if (!f) return;
    if (f.size > 5e6) { modal('Fichier refusé', '<p>Fichier trop volumineux (5 Mo au maximum).</p>'); return; }
    f.text().then((txt) => { try { fn(txt); } catch (e) { modal('Fichier refusé', `<p>${esc(e.message)}</p>`); } });
  }
  function ouvrirWorkflowFichier(txt) {
    const w = PERSO.validerWorkflow(PERSO.lireFichier(txt, ['workflow']).workflow, SIM);
    if (!quitterTPSi()) return;
    enregistrerWf(w); sauverWfPerso();
    S.panel = 'sim';
    chargerWorkflow(w.id);
    statut(`Workflow « ${w.title} » ouvert.`);
  }
  function ouvrirSujetFichier(txt) {
    const tp = PERSO.validerSujet(PERSO.lireFichier(txt, ['tp-sujet']).tp, SIM);
    TP.ajouter(tp);
    store.set('tp-perso', sujetsOuverts().filter((t) => t.id !== tp.id).concat([tp]));
    renderPanneau();
    statut(`TP « ${tp.title} » ajouté à la liste.`);
  }
  function retirerSujet(id) {
    store.set('tp-perso', sujetsOuverts().filter((t) => t.id !== id));
    TP.retirer(id);
    chargerPersos();
    renderPanneau();
  }
  const datalistProtos = () => `<datalist id="dl-protos">${[...new Set(FAMILLES.flatMap((f) => f.p))].map((p) => `<option value="${p}">`).join('')}</datalist>`;
  const optionsNoeuds = (t, v) => Object.keys(t.nodes).map((k) => `<option value="${esc(k)}"${k === v ? ' selected' : ''}>${esc(k)} — ${esc(t.nodes[k].label)}</option>`).join('');

  /* =================================================================
   * TP DE DÉPANNAGE (élève)
   * Règle : la panne n'est jamais nommée ni signalée ; seule la trace
   * (symptômes) est visible. Réponses et corrigés : corriges.js (enseignant).
   * ================================================================= */
  const genDe = (tp) => { if (tp.gen) return tp.gen; const w = getWf(tp.workflowId); return w ? w.gen : '?'; };

  function panneauTPListe() {
    let h = '<div class="side-section"><p class="tp-intro">Chaque TP rejoue un call flow dans lequel une panne a été introduite. Seuls ses <b>symptômes</b> sont visibles : rejouez la trace, inspectez les messages, puis répondez et exportez votre rapport. <a href="#" data-doc="methode">📖 Méthode de dépannage</a></p>';
    PERSO.GENS.forEach((g) => {
      const liste = TP.liste.filter((t) => genDe(t) === g && !t.examen);
      if (!liste.length) return;
      h += `<h3>${g}</h3>`;
      liste.forEach((t) => {
        const ouvert = t.perso && sujetsOuverts().some((x) => x.id === t.id);
        h += `<div class="tp-card"><div class="tp-card-head"><span class="badge">${esc(g)}</span><span class="tag">${t.perso ? 'TP de l\'enseignant · ' : ''}${esc(t.level)}</span></div>` +
          `<b>${esc(t.title)}</b><p>${esc(t.mission)}</p><div class="tp-actions"><button class="btn primary" data-tp-start="${esc(t.id)}">Commencer</button>` +
          (ouvert ? `<button class="btn" data-tp-suppr="${esc(t.id)}">Retirer</button>` : '') + '</div></div>';
      });
    });
    h += '<h3>TP fourni par l\'enseignant</h3><label class="btn file-btn">Ouvrir un TP (.json)…<input type="file" id="tp-sujet-fichier" accept=".json,application/json" hidden></label>';
    return h + '</div>';
  }

  function panneauTPEnCours() {
    const tp = TP.get(S.tp.id);
    const r = S.tp;
    let h = `<div class="side-section tp-box"><h3>Mission</h3><p class="tp-mission">${esc(tp.mission)}</p>` +
      `<div class="tp-ident"><label>Nom et prénom<input id="tp-eleve" value="${esc(r.eleve)}" autocomplete="name"></label>` +
      `<label>Classe<input id="tp-classe" value="${esc(r.classe)}"></label></div>` +
      `<p class="tp-aide">Étapes consultées : <b id="tp-vus">${r.vus.length}</b> / ${S.steps.length}</p>`;
    h += blocQuestions(tp, r, {});
    h += '<div class="tp-actions">' +
      '<button class="btn primary" data-tp-act="html">Rapport HTML</button>' +
      '<button class="btn" data-tp-act="pdf">Imprimer / PDF</button>' +
      '<button class="btn" data-tp-act="json">Rapport JSON</button>';
    let corr = '';
    
    return h + corr + '<button class="btn danger" data-tp-act="quitter">Quitter le TP</button></div></div>';
  }

  // Questions, analyse et indices d'un TP ou d'une partie d'examen. o = { indices: false (masqués), verrou: true (lecture seule) }
  function blocQuestions(tp, r, o) {
    const dis = o.verrou ? ' disabled' : '';
    let h = '';
    tp.questions.forEach((q, i) => {
      h += `<div class="tp-q"><div class="tp-q-titre">${i + 1}. ${esc(q.q)} <span class="tag">${q.points} pts</span></div>`;
      
      if (q.type === 'step') {
        h += `<select class="tp-etape" data-q="${i}"${dis}></select><button class="btn" data-tp-act="etape-courante" data-q="${i}"${dis}>Prendre l'étape affichée</button>`;
      } else {
        TP.ordre(q.options.length, r.id + '|' + r.debut + '|' + i).forEach((k) => {
          h += `<label class="tp-opt"><input type="radio" name="tp-q${i}" data-q="${i}" value="${k}"${r.reponses[i] === k ? ' checked' : ''}${dis}><span>${esc(q.options[k])}</span></label>`;
        });
      }
      h += '</div>';
    });
    h += `<div class="tp-q"><div class="tp-q-titre">Analyse et diagnostic (cause racine, raisonnement)</div><textarea id="tp-analyse" rows="5" placeholder="Décrivez les symptômes observés, votre raisonnement et la cause racine proposée."${dis}>${esc(r.analyse)}</textarea></div>`;
    if (o.indices === false || !tp.hints.length) return h;
    h += '<div class="tp-q"><div class="tp-q-titre">Indices <span class="tag">−' + TP.PENALITE_INDICE + ' pts chacun</span></div>';
    tp.hints.slice(0, r.indices).forEach((t, k) => { h += `<p class="tp-indice">💡 ${k + 1}. ${esc(t)}</p>`; });
    if (r.indices < tp.hints.length) h += `<button class="btn" data-tp-act="indice"${dis}>Afficher un indice</button>`;
    return h + '</div>';
  }

  // Met à jour la liste des étapes proposées (seulement celles déjà consultées)
  function majEtapesTP() {
    if (!S.tp) return;
    const maxVu = S.tp.vus.length ? Math.max.apply(null, S.tp.vus) : -1;
    $$('.tp-etape').forEach((sel) => {
      const i = +sel.dataset.q;
      const v = S.tp.reponses[i];
      let h = '<option value="">— choisir une étape consultée —</option>';
      for (let k = 0; k <= maxVu; k++) h += `<option value="${k}"${v === k ? ' selected' : ''}>${k + 1}. ${esc(S.steps[k].msg)}</option>`;
      sel.innerHTML = h;
    });
    const n = $('#tp-vus'); if (n) n.textContent = S.tp.vus.length;
  }

  function sauverTP() { if (S.exam) sauverExamen(); else store.set('tp', S.tp); }

  function demarrerTP(id) {
    const tp = TP.get(id);
    if (!tp || !quitterTPSi()) return;
    S.tp = { id, debut: Date.now(), eleve: store.get('eleve', ''), classe: store.get('classe', ''), reponses: [], analyse: '', indices: 0, vus: [] };
    chargerTP();
    statut('TP démarré : rejouez la trace (Espace) et inspectez chaque message.');
  }

  function chargerTP() {
    const tp = TP.get(S.tp.id);
    stop();
    // TP personnalisé : la trace est fournie ; pseudo-workflow pour la topologie et les colonnes.
    // TP intégré du paquet élève (trace déjà construite) : topologie du workflow d'origine.
    S.wf = tp.steps && !tp.integre ? { id: tp.workflowId || tp.id, gen: tp.gen, topo: tp.topo, nodes: tp.nodes, title: tp.title, description: '', category: '', steps: [] } : getWf(tp.workflowId);
    S.gen = S.wf.gen; S.panel = S.exam ? 'exam' : 'tp';
    preparer(TP.construire(tp, tp.steps ? null : traceDe(S.wf, TP.variantesDe(tp))));
    sauverTP();
    renderTout();
  }

  // Avant de changer de workflow : confirmer l'abandon du TP en cours
  function quitterTPSi() {
    if (S.exam) {
      // Examen : seuls les workflows de référence (si le sujet l'autorise) peuvent être consultés
      if (!S.exam.exam.references) { statut('Examen en cours : les workflows de référence ne sont pas consultables.'); return false; }
      if (S.tp) { journal('reference', 'Consultation des workflows de référence'); S.tp = null; sauverExamen(); }
      return true;
    }
    if (!S.tp) return true;
    if (!window.confirm('Quitter le TP en cours ? Pensez à exporter votre rapport avant.')) return false;
    S.tp = null; sauverTP();
    return true;
  }

  function rapportCourant() {
    const tp = TP.get(S.tp.id);
    return TP.rapport({ tp, eleve: S.tp.eleve, classe: S.tp.classe, debut: S.tp.debut, fin: Date.now(), reponses: S.tp.reponses,
      analyse: S.tp.analyse, indices: S.tp.indices, vus: S.tp.vus, steps: S.steps, edition: ED.role + ' ' + ED.numero, variantes: TP.variantesDe(tp) });
  }

  const slug = (t) => String(t || 'eleve').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'eleve';

  function telecharger(texte, nom, type) {
    const url = URL.createObjectURL(new Blob([texte], { type }));
    const a = document.createElement('a');
    a.href = url; a.download = nom; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  // Impression : le document (fiche, schéma, rapport) est inséré dans la page, isolé dans un shadow DOM,
  // et window.print() est appelé dans le clic lui-même. Les navigateurs (Safari surtout) refusent
  // d'imprimer hors d'un geste de l'utilisateur ; les fenêtres surgissantes sont bloquées.
  // Dans la boîte d'impression, « Enregistrer au format PDF » produit le PDF.
  function imprimer(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const css = Array.from(doc.querySelectorAll('style')).map((x) => x.textContent).join('\n');
    const pages = (css.match(/@page\s*\{[^}]*\}/g) || []).join('\n');
    const cssZone = css.replace(/@page\s*\{[^}]*\}/g, '').replace(/(^|[\s,}])(html|body)(?=[\s,{.:])/g, '$1:host');
    doc.querySelectorAll('script').forEach((x) => x.remove());
    let zone = $('#zone-impression');
    if (zone) zone.remove();
    zone = document.createElement('div');
    zone.id = 'zone-impression';
    zone.attachShadow({ mode: 'open' }).innerHTML = `<style>:host { display: block; background: #fff; color: #0f172a; }\n${cssZone}</style>${doc.body.innerHTML}`;
    document.body.appendChild(zone);
    let st = $('#style-impression');
    if (!st) { st = document.createElement('style'); st.id = 'style-impression'; document.head.appendChild(st); }
    st.textContent = `@media screen { #zone-impression { display: none; } }
      @media print { ${pages} html, body { height: auto !important; overflow: visible !important; background: #fff !important; }
        body > *:not(#zone-impression) { display: none !important; } #zone-impression { display: block !important; } }`;
    const titre = document.title;
    if (doc.title) document.title = doc.title;   // nom proposé pour le fichier PDF
    const fin = () => { window.removeEventListener('afterprint', fin); zone.remove(); st.textContent = ''; document.title = titre; };
    window.addEventListener('afterprint', fin);
    statut('Boîte d\'impression : choisissez « Enregistrer au format PDF » (ou « PDF » en bas à gauche sur Safari), puis Enregistrer.');
    try { window.print(); } catch (e) { fin(); statut('Impression impossible dans ce navigateur : utilisez « Rapport HTML », puis imprimez le fichier.'); }
  }

  function actionTP(act, btn) {
    const tp = TP.get(S.tp.id);
    if (S.exam && (examVerrou() || !['indice', 'etape-courante'].includes(act))) return;
    if (S.exam) journal(act === 'indice' ? 'indice' : 'reponse', act === 'indice' ? `Partie ${S.exam.partie + 1} : indice` : `Partie ${S.exam.partie + 1}, question ${+btn.dataset.q + 1}`);
    
    if (act === 'quitter') { if (quitterTPSi()) { S.panel = 'tp'; if (getWf(tp.workflowId)) chargerWorkflow(tp.workflowId); else choisirGeneration(S.gen); } return; }
    if (act === 'indice') { S.tp.indices = Math.min(tp.hints.length, S.tp.indices + 1); sauverTP(); renderPanneau(); return; }
    if (act === 'etape-courante') {
      if (S.idx < 0) { statut('Affichez d\'abord une étape (▶| ou clic sur une flèche).'); return; }
      S.tp.reponses[+btn.dataset.q] = S.idx; sauverTP(); majEtapesTP(); return;
    }
    if (['html', 'pdf', 'json'].includes(act)) {
      if (!S.tp.eleve.trim()) { statut('Indiquez votre nom et prénom avant d\'exporter le rapport.'); const i = $('#tp-eleve'); if (i) i.focus(); return; }
      const rap = rapportCourant();
      const nom = `rapport-${tp.id}-${slug(S.tp.eleve)}`;
      if (act === 'json') telecharger(JSON.stringify(rap, null, 2), nom + '.json', 'application/json');
      else {
        const html = TP.rapportHTML(rap, { signature: ED.auteur.signature });
        if (act === 'html') telecharger(html, nom + '.html', 'text/html');
        else { imprimer(html); return; }   // imprimer() affiche son propre message
      }
      statut('Rapport exporté. Remettez le fichier JSON (ou HTML / PDF) à votre enseignant.');
      return;
    }
    
  }

  /* =================================================================
   * EXAMEN — passer l'épreuve (élève et enseignant)
   * Le sujet (fichier signé, corrigés scellés) est ouvert dans l'onglet 🎓 Examen ;
   * chaque partie se joue comme un TP ; la copie (réponses + journal) est rendue
   * en fichier .json. Pendant l'épreuve : pas de TP libres, pas de workflows
   * (sauf si le sujet autorise les workflows de référence), fiches consultables.
   * ================================================================= */
  let examSujet = null;   // sujet ouvert, épreuve pas encore commencée
  const dateHeure = (iso) => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }); };
  const examVerrou = () => !!(S.exam && (S.exam.rendu || S.exam.tempsEcoule));
  function journal(k, txt) {
    if (!S.exam || S.exam.rendu) return;
    S.exam.journal.push({ t: new Date().toISOString(), k, txt: txt || '' });
  }
  function sauverExamen() {
    if (!store.set('examen', S.exam)) statut('Stockage du navigateur plein : rendez votre copie dès que possible.');
    renderPartiesExamen();
  }
  function modeExamen() {
    document.body.classList.toggle('examen', !!S.exam);
    document.body.classList.toggle('examen-refs', !!(S.exam && S.exam.exam.references));
    majBadgeExamen();
  }
  function chrono(ms) {
    const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
    return (h ? h + ':' + String(m).padStart(2, '0') : String(m)) + ':' + String(x).padStart(2, '0');
  }
  function texteChrono() {
    if (!S.exam) return '';
    if (S.exam.rendu) return 'Copie rendue';
    const r = EX.restant(S.exam.exam, S.exam.debut, Date.now());
    return r === Infinity ? 'Durée libre' : r > 0 ? '⏱ ' + chrono(r) : 'Temps écoulé';
  }
  function majBadgeExamen() {
    const b = $('#ex-badge');
    if (!b) return;
    b.hidden = !S.exam;
    if (!S.exam) return;
    const r = S.exam.rendu ? Infinity : EX.restant(S.exam.exam, S.exam.debut, Date.now());
    b.textContent = '🎓 ' + texteChrono();
    b.classList.toggle('alerte', r < 5 * 60000);
    const c = $('#ex-chrono'); if (c) c.textContent = texteChrono();
  }
  function inscrireParties(exam) {
    exam.parties.forEach((t) => { TP.retirer(t.id); TP.ajouter(Object.assign({}, t, { perso: true, examen: true })); });
  }
  const partieFaite = (p) => { const tp = TP.get(p.id); return !!tp && tp.questions.every((q, i) => p.reponses[i] != null); };
  function renderPartiesExamen() {
    const box = $('#ex-parties');
    if (!box || !S.exam) return;
    box.innerHTML = partiesHTML();
  }
  const partiesHTML = () => S.exam.parties.map((p, k) => `<button class="btn${S.tp === p ? ' primary' : ''}" data-ex="partie" data-k="${k}">Partie ${k + 1}${partieFaite(p) ? ' ✓' : ''}</button>`).join('');
  function reglesHTML(e) {
    return `<ul class="ex-regles"><li>${e.parties.length} partie(s), chacune notée comme un TP de dépannage ; note finale sur 20.</li>` +
      `<li>Durée : <b>${e.duree ? e.duree + ' min' : 'libre'}</b>${e.duree ? ' (le chronomètre part au clic sur « Commencer » ; à la fin du temps, les réponses sont verrouillées)' : ''}.</li>` +
      `<li>Indices : ${e.indices ? `autorisés (−${TP.PENALITE_INDICE} points chacun)` : 'non autorisés'}.</li>` +
      `<li>Workflows de référence et documentation : ${e.references ? 'consultables' : 'non consultables'} ; fiches des équipements et interfaces consultables.</li>` +
      '<li>Les sorties de la fenêtre de l\'examen sont notées dans le journal de l\'épreuve.</li></ul>' +
      (e.consignes ? `<h4>Consignes</h4><p class="ex-consignes">${esc(e.consignes)}</p>` : '');
  }

  function ouvrirSujetExamen(txt) {
    if (S.exam) throw new Error('Un examen est déjà en cours.');
    const f = EX.lire(txt, SIM);
    if (f.kind !== 'sujet') throw new Error('Ce fichier est une copie d\'examen, pas un sujet. Remettez-la à votre enseignant.');
    examSujet = f.data;
    const e = examSujet, id = store.get('examen-ident', { nom: '', prenom: '', classe: store.get('classe', '') });
    modal('Examen — ' + e.title,
      (e.eleve ? `<p>Sujet nominatif : <b>${esc(e.eleve)}</b></p>` : '') + reglesHTML(e) +
      '<div class="ed-grid3"><label>Nom<input id="ex-nom" value="' + esc(id.nom) + '" autocomplete="family-name"></label>' +
      '<label>Prénom<input id="ex-prenom" value="' + esc(id.prenom) + '" autocomplete="given-name"></label>' +
      '<label>Classe<input id="ex-classe" value="' + esc(id.classe) + '"></label></div>' +
      '<p class="ed-erreur" id="ex-erreur" role="alert"></p><div class="tp-actions"><button class="btn primary" data-ex="commencer">Commencer l\'examen</button></div>', true);
  }
  function commencerExamen() {
    if (!examSujet) return;
    const nom = $('#ex-nom').value.trim(), prenom = $('#ex-prenom').value.trim(), classe = $('#ex-classe').value.trim();
    if (!nom || !prenom) { $('#ex-erreur').textContent = 'Indiquez votre nom et votre prénom.'; return; }
    if (S.tp && !window.confirm('Quitter le TP en cours pour commencer l\'examen ?')) return;
    S.tp = null; store.set('tp', null);
    store.set('examen-ident', { nom, prenom, classe });
    const debut = Date.now();
    S.exam = {
      exam: examSujet, eleve: { nom, prenom, classe }, debut, partie: 0, journal: [], rendu: null, copie: null, tempsEcoule: false,
      parties: examSujet.parties.map((t) => ({ id: t.id, debut, eleve: `${prenom} ${nom}`, classe, reponses: [], analyse: '', indices: 0, vus: [] })),
    };
    examSujet = null;
    inscrireParties(S.exam.exam);
    journal('debut', `${prenom} ${nom}${classe ? ' (' + classe + ')' : ''}`);
    $('#modal').hidden = true;
    modeExamen();
    allerPartie(0);
    statut('Examen commencé : rejouez chaque partie, répondez, puis rendez votre copie.');
  }
  function allerPartie(k) {
    if (!S.exam || !S.exam.parties[k]) return;
    if (S.tp === S.exam.parties[k]) return;
    S.exam.partie = k;
    S.tp = S.exam.parties[k];
    journal('partie', 'Partie ' + (k + 1));
    chargerTP();
  }
  function restaurerExamen() {
    const x = store.get('examen', null);
    if (!x || !x.exam) return false;
    try {
      x.exam = EX.normExam(x.exam, SIM);
      if (!Array.isArray(x.parties) || x.parties.length !== x.exam.parties.length || !Array.isArray(x.journal)) throw new Error('état');
      S.exam = x;
      inscrireParties(x.exam);
      modeExamen();
      S.exam.partie = Math.max(0, Math.min(x.parties.length - 1, +x.partie || 0));
      S.tp = x.parties[S.exam.partie];
      chargerTP();
      return true;
    } catch (e) {
      S.exam = null; store.set('examen', null); modeExamen();
      return false;
    }
  }
  function telechargerCopie() {
    const X = S.exam;
    telecharger(X.copie, `copie-${slug(X.exam.title)}-${slug(X.eleve.nom + ' ' + X.eleve.prenom)}.json`, 'application/json');
    statut('Copie enregistrée (dossier Téléchargements) : remettez ce fichier .json à votre enseignant.');
  }
  function rendreCopie() {
    const X = S.exam;
    if (!X || X.rendu) return;
    const vides = X.parties.reduce((n, p) => { const tp = TP.get(p.id); return n + (tp ? tp.questions.filter((q, i) => p.reponses[i] == null).length : 0); }, 0);
    if (!window.confirm(`Rendre votre copie ?${vides ? ` ${vides} question(s) sans réponse.` : ''} Vous ne pourrez plus modifier vos réponses.`)) return;
    journal('rendu', 'Copie rendue');
    X.rendu = new Date().toISOString();
    X.copie = JSON.stringify(EX.creerCopie(X.exam, X));
    sauverExamen();
    $('#modal').hidden = true;
    telechargerCopie();
    majBadgeExamen();
    renderPanneau();
  }
  function terminerExamen() {
    if (!S.exam) return;
    if (!S.exam.rendu && !window.confirm('Abandonner l\'examen sans rendre de copie ? Vos réponses seront effacées.')) return;
    if (S.exam.rendu && !window.confirm('Terminer l\'examen ? Vérifiez d\'abord que la copie est bien dans votre dossier Téléchargements.')) return;
    S.exam.parties.forEach((p) => TP.retirer(p.id));
    S.exam = null; S.tp = null;
    store.set('examen', null);
    modeExamen();
    S.panel = 'exam';
    choisirGeneration(S.gen);
  }
  function tickExamen() {
    if (!S.exam || S.exam.rendu) return;
    majBadgeExamen();
    if (!S.exam.tempsEcoule && EX.restant(S.exam.exam, S.exam.debut, Date.now()) <= 0) {
      journal('temps', 'Fin du temps imparti');
      S.exam.tempsEcoule = true;
      sauverExamen(); renderPanneau();
      modal('Temps écoulé', '<p>Le temps imparti est écoulé : vos réponses sont verrouillées. Rendez maintenant votre copie.</p><div class="tp-actions"><button class="btn primary" data-ex="rendre">Rendre la copie</button></div>');
    }
  }

  function panneauExamen() {
    if (!S.exam) {
      let prof = '';
      
      return '<div class="side-section"><h3>Passer un examen</h3><p class="tp-intro">Ouvrez le sujet remis par votre enseignant (fichier .json), identifiez-vous, puis commencez. ' +
        'Chaque partie est un TP de dépannage : rejouez la trace, désignez l\'étape en échec, répondez et rédigez votre analyse. À la fin, rendez votre copie (fichier .json) à l\'enseignant.</p>' +
        '<p class="tp-aide"><a href="#" data-doc="examen">📖 Comment se déroule un examen</a></p><label class="btn primary file-btn">🎓 Ouvrir un sujet d\'examen…<input type="file" id="ex-sujet-fichier" accept=".json,application/json" hidden></label></div>' + prof;
    }
    const X = S.exam, e = X.exam, verrou = examVerrou();
    let h = `<div class="side-section tp-box"><div class="ex-tete"><b>${esc(e.title)}</b><span class="ex-chrono" id="ex-chrono">${esc(texteChrono())}</span></div>` +
      `<p class="tp-aide">${esc(X.eleve.prenom)} ${esc(X.eleve.nom)}${X.eleve.classe ? ' · ' + esc(X.eleve.classe) : ''}</p><div class="ex-parties" id="ex-parties">${partiesHTML()}</div>`;
    if (S.tp) {
      const tp = TP.get(S.tp.id);
      h += `<h3>Partie ${X.partie + 1} — Mission</h3><p class="tp-mission">${esc(tp.mission)}</p>` +
        `<p class="tp-aide">Étapes consultées : <b id="tp-vus">${S.tp.vus.length}</b> / ${S.steps.length}</p>` +
        blocQuestions(tp, S.tp, { indices: e.indices ? undefined : false, verrou });
    } else h += '<p class="tp-aide">Consultation des workflows de référence : choisissez une partie pour reprendre l\'épreuve.</p>';
    if (X.rendu) h += `<p class="tp-aide">Copie rendue le ${esc(dateHeure(X.rendu))} : remettez le fichier .json à votre enseignant.</p>`;
    else if (X.tempsEcoule) h += '<p class="ed-erreur">Temps écoulé : vos réponses sont verrouillées. Rendez votre copie.</p>';
    h += '<div class="tp-actions"><button class="btn" data-ex="consignes">Consignes</button>' +
      (X.rendu ? '<button class="btn primary" data-ex="copie">Télécharger à nouveau la copie</button><button class="btn danger" data-ex="terminer">Terminer l\'examen</button>'
        : '<button class="btn primary" data-ex="rendre">Rendre la copie</button><button class="btn danger" data-ex="terminer">Abandonner</button>');
    return h + '</div></div>';
  }
  function actionExamen(act, el) {
    if (act === 'commencer') { commencerExamen(); return; }
    
    if (!S.exam) return;
    if (act === 'partie') allerPartie(+el.dataset.k);
    else if (act === 'consignes') modal('Consignes — ' + S.exam.exam.title, reglesHTML(S.exam.exam));
    else if (act === 'rendre') rendreCopie();
    else if (act === 'copie') telechargerCopie();
    else if (act === 'terminer') terminerExamen();
  }

  

  

  function panneauWorkflows() {
    let h = '<div class="side-section">';
    categories(S.gen).forEach((c) => {
      h += `<h3>${esc(c.cat)}</h3>`;
      c.items.forEach((it) => {
        const w = typeof it === 'string' ? getWf(it) : null;
        const bouton = w ? `<button class="wf-item${S.wf && S.wf.id === w.id ? ' active' : ''}" data-wf="${esc(w.id)}">${esc(w.title)}<span class="tag">${w.steps.length} étapes</span></button>` : '';
        if (w && c.perso) h += `<div class="wf-row">${bouton}<button class="btn icon" data-wf-suppr="${esc(w.id)}" title="Retirer ce workflow">✕</button></div>`;
        else if (w) h += bouton;
        else h += `<div class="wf-item planned">${esc(it.prevu || it)}<span class="tag">Prévu</span></div>`;
      });
    });
    h += '<h3>Workflow fourni en fichier</h3><label class="btn file-btn">Ouvrir un workflow (.json)…<input type="file" id="wf-fichier" accept=".json,application/json" hidden></label>';
    h += '<h3>Légende des protocoles</h3><div class="legend">';
    FAMILLES.forEach((f) => { h += `<span><i style="background:${f.c}"></i>${esc(f.nom)}</span>`; });
    return h + '</div></div>';
  }

  function panneauFiches() {
    const t = topo();
    let h = `<div class="side-section"><h3>Équipements — ${esc(t.label)}</h3>`;
    const vus = new Set();
    Object.values(t.nodes).forEach((n) => {
      if (vus.has(n.info)) return; vus.add(n.info);
      const f = SIM.nodeInfo[n.info];
      if (f) h += `<details class="fiche"><summary>${esc(f.title)}</summary><p>${esc(f.text)}</p><p class="specs">${esc(f.specs)}</p></details>`;
    });
    h += '<h3>Interfaces</h3>';
    const ifs = new Set(t.links.map((l) => l.iface));
    ifs.forEach((i) => {
      const txt = SIM.ifaceInfo[i];
      if (txt) h += `<details class="fiche"><summary>${esc(i)}</summary><p>${esc(txt)}</p></details>`;
    });
    return h + '</div>';
  }

  function ouvrirFiche(nodeId) {
    const n = topo().nodes[nodeId];
    const f = n && SIM.nodeInfo[n.info];
    if (!f) return;
    const ifs = topo().links.filter((l) => l.a === nodeId || l.b === nodeId)
      .map((l) => `<li><b>${esc(l.iface)}</b> vers ${esc(nodeLabel(l.a === nodeId ? l.b : l.a))}</li>`).join('');
    modal(f.title, `<p>${esc(f.text)}</p><p class="specs">Spécifications : ${esc(f.specs)}</p><h4>Interfaces dans cette topologie</h4><ul>${ifs}</ul>`);
  }

  /* =================================================================
   * VUE TOPOLOGIQUE
   * ================================================================= */
  const cle = (a, b) => (a < b ? a + '|' + b : b + '|' + a);

  function renderTopo() {
    const t = topo();
    const svg = $('#topo-svg');
    // nœuds utilisés : émetteurs, destinataires et nœuds traversés (chemins)
    const utilises = new Set(S.cols.concat(...(S.steps || []).map((s) => s.path || [])));
    // cadrage sur les nœuds du workflow (toute la topologie si aucun workflow)
    const pts = Object.entries(t.nodes).filter(([id]) => !utilises.size || utilises.has(id)).map(([, n]) => n);
    const x0 = Math.min(...pts.map((n) => n.x)) - 70, x1 = Math.max(...pts.map((n) => n.x)) + 70;
    // avec des zones, le cadrage vertical couvre tous les nœuds : un nœud inutilisé ne recouvre pas le nom des zones
    const ptsY = t.zones ? Object.values(t.nodes) : pts;
    const y0 = Math.min(...ptsY.map((n) => n.y)) - 40, y1 = Math.max(...ptsY.map((n) => n.y)) + 40 + (t.zones ? 18 : 0);   // place pour le nom des zones
    svg.setAttribute('viewBox', `${x0} ${y0} ${x1 - x0} ${y1 - y0}`);
    const dim = (id) => utilises.size && !utilises.has(id);
    // zones de fond (ex. réseau visité / transit international / réseau nominal)
    let h = '<g class="zones">';
    (t.zones || []).forEach((z) => {
      const zx0 = Math.max(z.x0, x0 + 4), zx1 = Math.min(z.x1, x0 + (x1 - x0) - 4);
      if (zx1 - zx0 < 40) return;
      h += `<g class="zone ${esc(z.cls || '')}"><rect x="${zx0}" y="${y0 + 4}" width="${zx1 - zx0}" height="${y1 - y0 - 8}" rx="10"/>` +
        `<text x="${zx0 + 10}" y="${y1 - 12}">${esc(z.label)}</text></g>`;
    });
    h += '</g><g>';
    t.links.forEach((l) => {
      const A = t.nodes[l.a], B = t.nodes[l.b];
      if (!A || !B) return;
      const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
      h += `<g class="link${dim(l.a) || dim(l.b) ? ' dim' : ''}" data-k="${cle(l.a, l.b)}">` +
        `<line x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}"/><text x="${mx}" y="${my - 5}">${esc(l.etiquette || l.iface)}</text></g>`;
    });
    h += '</g><g>';
    Object.entries(t.nodes).forEach(([id, n]) => {
      h += `<g class="node${dim(id) ? ' dim' : ''}" data-id="${esc(id)}" transform="translate(${n.x},${n.y})">` +
        `<title>${esc(n.label)} — cliquez pour la fiche technique</title>` +
        `<rect x="-52" y="-22" width="104" height="44" rx="8"/>` +
        `<text class="n-label" y="-3">${esc(n.label)}</text><text class="n-sub" y="12">${esc(n.sub)}</text></g>`;
    });
    h += '</g><circle id="packet" class="packet" r="8" cx="-50" cy="-50" visibility="hidden"/>';
    svg.innerHTML = h;
    $('#topo-iface').textContent = '—';
  }

  // Plus court chemin (en nombre de liens) dans la topologie
  function chemin(from, to) {
    const t = topo();
    const prec = { [from]: null };
    const file = [from];
    while (file.length) {
      const n = file.shift();
      if (n === to) break;
      t.links.forEach((l) => {
        const v = l.a === n ? l.b : l.b === n ? l.a : null;
        if (v && !(v in prec)) { prec[v] = n; file.push(v); }
      });
    }
    if (!(to in prec)) return null;
    const p = [];
    for (let n = to; n != null; n = prec[n]) p.unshift(n);
    return p;
  }

  function effacerSurbrillance() {
    $$('#topo-svg .link.active').forEach((g) => { g.classList.remove('active'); g.querySelector('line').style.stroke = ''; });
    $$('#topo-svg .node.src, #topo-svg .node.dst').forEach((g) => g.classList.remove('src', 'dst'));
    const p = $('#packet'); if (p) p.setAttribute('visibility', 'hidden');
  }

  // Met en évidence le chemin d'une étape ; anime le paquet si demandé
  function animerTopo(step, anime, token) {
    effacerSurbrillance();
    const t = topo();
    const c = couleur(step.proto);
    const nodeEl = (id) => $(`#topo-svg .node[data-id="${CSS.escape(id)}"]`);
    if (step.from === step.to) {
      const g = nodeEl(step.from);
      if (g) { g.classList.add('src'); g.classList.remove('pulse'); void g.getBBox(); g.classList.add('pulse'); }
      $('#topo-iface').textContent = `${nodeLabel(step.from)} : traitement interne`;
      return attendre(anime ? 500 / S.speed : 0, token);
    }
    const p = step.path || chemin(step.from, step.to) || [step.from, step.to];
    const ifaces = [];
    for (let i = 0; i < p.length - 1; i++) {
      const g = $(`#topo-svg .link[data-k="${cle(p[i], p[i + 1])}"]`);
      if (g) { g.classList.add('active'); g.querySelector('line').style.stroke = c; ifaces.push(g.querySelector('text').textContent); }
    }
    const gs = nodeEl(step.from), gd = nodeEl(step.to);
    if (gs) gs.classList.add('src');
    if (gd) gd.classList.add('dst');
    $('#topo-iface').textContent = 'Interface : ' + (ifaces.length ? ifaces.join(' → ') : step.iface || '—');
    if (!anime) return Promise.resolve();

    const pts = p.map((id) => t.nodes[id]).filter(Boolean);
    const seg = [];
    let total = 0;
    for (let i = 0; i < pts.length - 1; i++) { const d = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y); seg.push(d); total += d; }
    const duree = (500 + 220 * seg.length) / S.speed;
    const pk = $('#packet');
    pk.style.fill = c;
    pk.setAttribute('visibility', 'visible');
    return new Promise((resolve) => {
      const t0 = performance.now();
      const frame = (now) => {
        if (token !== S.token) { resolve(); return; }
        let d = Math.min(1, (now - t0) / duree) * total;
        let i = 0;
        while (i < seg.length - 1 && d > seg[i]) { d -= seg[i]; i++; }
        const r = seg[i] ? Math.min(1, d / seg[i]) : 1;
        pk.setAttribute('cx', pts[i].x + (pts[i + 1].x - pts[i].x) * r);
        pk.setAttribute('cy', pts[i].y + (pts[i + 1].y - pts[i].y) * r);
        if (now - t0 < duree) requestAnimationFrame(frame);
        else { pk.setAttribute('visibility', 'hidden'); resolve(); }
      };
      requestAnimationFrame(frame);
    });
  }

  /* =================================================================
   * DIAGRAMME DE SÉQUENCE
   * ================================================================= */
  const ROW = 40, TOP = 14;

  function geometrie() {
    const n = Math.max(1, S.cols.length);
    const largeur = Math.max($('#seq-scroll').clientWidth - 2, n * 108);
    const colW = largeur / n;
    return { largeur, colW, x: (id) => colW * S.cols.indexOf(id) + colW / 2 };
  }

  function renderSequence(animIdx) {
    const g = geometrie();
    const head = $('#seq-head-svg'), body = $('#seq-svg');
    head.setAttribute('width', g.largeur);
    head.innerHTML = S.cols.map((id) => {
      const x = g.x(id);
      const w = Math.min(108, g.colW - 8);
      return `<g class="col-head"><rect x="${x - w / 2}" y="7" width="${w}" height="32" rx="6"/><text x="${x}" y="28">${esc(nodeLabel(id))}</text></g>`;
    }).join('');
    const hauteur = TOP + S.steps.length * ROW + 20;
    body.setAttribute('width', g.largeur);
    body.setAttribute('height', hauteur);
    let h = S.cols.map((id) => `<line class="lifeline" x1="${g.x(id)}" y1="0" x2="${g.x(id)}" y2="${hauteur}"/>`).join('');
    for (let i = 0; i <= S.idx && i < S.steps.length; i++) h += flecheSVG(S.steps[i], i, g, i === animIdx);
    body.innerHTML = h;
    // faire défiler pour garder l'étape courante visible
    if (S.idx >= 0) {
      const sc = $('#seq-scroll');
      const y = TOP + S.idx * ROW;
      if (y < sc.scrollTop || y > sc.scrollTop + sc.clientHeight - 90) sc.scrollTop = Math.max(0, y - sc.clientHeight / 2);
      // défilement horizontal : garder la flèche courante (de l'émetteur au destinataire) dans la vue
      const s = S.steps[S.idx];
      const xa = Math.min(g.x(s.from), g.x(s.to)) - g.colW / 2, xb = Math.max(g.x(s.from), g.x(s.to)) + g.colW / 2;
      if (xa < sc.scrollLeft || xb > sc.scrollLeft + sc.clientWidth) {
        sc.scrollLeft = xb - xa > sc.clientWidth ? xa : Math.max(0, (xa + xb) / 2 - sc.clientWidth / 2);
      }
    }
  }

  function flecheSVG(s, i, g, anime) {
    const c = couleur(s.proto);
    const y = TOP + i * ROW + 22;
    const cls = `seq-step${i === S.idx ? ' current' : ''}${anime ? ' draw' : ''}`;
    const dur = (450 / S.speed / 1000).toFixed(2) + 's';
    const fond = `<rect class="row-bg" x="0" y="${y - 21}" width="${g.largeur}" height="${ROW}"/>`;
    const num = `${i + 1}. `;
    const x1 = g.x(s.from), x2 = g.x(s.to);
    const plan = ['VOICE', 'GTPU', 'IUUP'].includes(s.proto);
    if (s.from === s.to) {
      const len = 26 + 14 + 26;
      return `<g class="${cls}" data-i="${i}" style="--len:${len};--dur:${dur}">${fond}` +
        `<path class="arrow" d="M${x1} ${y - 8} h26 v14 h-26" fill="none" stroke="${c}" stroke-width="2"/>` +
        `<polygon class="head" points="${x1},${y + 6} ${x1 + 8},${y + 2} ${x1 + 8},${y + 10}" fill="${c}"/>` +
        `<text class="lbl" x="${x1 + 32}" y="${y + 3}" fill="${c}">${esc(num + s.msg)}</text></g>`;
    }
    const dir = x2 > x1 ? 1 : -1;
    const len = Math.abs(x2 - x1);
    const xl = Math.min(x1, x2) + 8;
    return `<g class="${cls}" data-i="${i}" style="--len:${len};--dur:${dur}">${fond}` +
      `<line class="arrow" x1="${x1}" y1="${y}" x2="${x2 - dir * 7}" y2="${y}" stroke="${c}" stroke-width="${plan ? 4 : 2}"${plan ? ' stroke-opacity=".6"' : ''}/>` +
      `<polygon class="head" points="${x2},${y} ${x2 - dir * 9},${y - 5} ${x2 - dir * 9},${y + 5}" fill="${c}"/>` +
      `<text class="lbl" x="${xl}" y="${y - 6}" fill="${c}">${esc(num + s.msg)}</text>` +
      `<text class="ifc" x="${xl}" y="${y + 13}">${esc(s.iface || '')}</text></g>`;
  }

  /* =================================================================
   * INSPECTEUR PROTOCOLAIRE
   * ================================================================= */
  function arbre(obj) {
    return Object.entries(obj).map(([k, v]) => isObj(v)
      ? `<details open><summary>${esc(k)}</summary>${arbre(v)}</details>`
      : `<div class="tree-row"><span class="k">${esc(k)}</span><span class="v">${esc(v)}</span></div>`).join('');
  }

  // Bandeau de légende du mode présentation (étape courante en gros caractères)
  function majLegende() {
    const cap = $('#pres-caption');
    if (!cap || cap.hidden) return;
    const s = S.steps[S.idx];
    cap.innerHTML = !s ? `<b>${esc(S.wf ? S.wf.title : '')}</b> — appuyez sur → pour commencer.`
      : `<span class="proto-chip" style="background:${couleur(s.proto)}">${esc(s.proto)}</span> <b>${S.idx + 1}. ${esc(s.msg)}</b> — ${esc(s.desc || '')}`;
  }

  function renderInspecteur() {
    const box = $('#inspector');
    majLegende();
    if (S.idx < 0 || !S.steps[S.idx]) {
      box.innerHTML = `<p class="empty">${S.wf ? 'Appuyez sur ▶ (ou Espace) pour dérouler le call flow, ou sur ▶| pour avancer étape par étape.' : 'Aucun workflow à inspecter.'}</p>`;
      $('#insp-time').textContent = 't = 0,000 s';
      return;
    }
    const s = S.steps[S.idx];
    const c = couleur(s.proto);
    const t = S.times[S.idx] / 1000;
    $('#insp-time').textContent = `t = ${fmt(t, 3)} s`;
    const route = s.from === s.to
      ? `${esc(nodeLabel(s.from))} · traitement interne`
      : `${esc(nodeLabel(s.from))} → ${esc(nodeLabel(s.to))} · ${esc(s.iface || '')}`;
    let note = '';
    
    const couches = s.params ? Object.entries(s.params).map(([k, v]) => isObj(v)
      ? `<details open><summary>${esc(k)}</summary>${arbre(v)}</details>`
      : `<div class="tree-row"><span class="k">${esc(k)}</span><span class="v">${esc(v)}</span></div>`).join('') : '';
    box.innerHTML =
      `<div class="insp-summary"><div class="msg"><span class="proto-chip" style="background:${c}">${esc(s.proto)}</span>${esc(s.msg)}</div>` +
      `<div class="route">Étape ${S.idx + 1} / ${S.steps.length} · ${route}</div></div>` +
      (s.desc ? `<div class="insp-desc">${esc(s.desc)}</div>` : '') + note +
      `<div class="tree"><div class="frame">Trame ${S.idx + 1} · t = ${fmt(t, 3)} s · ${esc(s.stack || s.proto)}</div>${couches}</div>`;
  }

  /* =================================================================
   * LECTEUR
   * ================================================================= */
  function attendre(ms, token) {
    return new Promise((r) => setTimeout(r, ms)).then(() => token === S.token);
  }

  // Affiche l'étape i ; anime = animation du paquet et de la flèche
  function allerA(i, anime) {
    i = Math.max(-1, Math.min(S.steps.length - 1, i));
    S.idx = i;
    if (S.tp && i >= 0 && !S.tp.vus.includes(i)) { S.tp.vus.push(i); sauverTP(); majEtapesTP(); }
    
    const token = ++S.token;
    renderSequence(anime ? i : -1);
    renderInspecteur();
    renderControles();
    if (i < 0) { effacerSurbrillance(); $('#topo-iface').textContent = '—'; return Promise.resolve(); }
    return animerTopo(S.steps[i], anime, token);
  }

  async function lecture() {
    if (S.playing || !S.steps.length) return;
    if (S.idx >= S.steps.length - 1) S.idx = -1;
    S.playing = true;
    renderControles();
    while (S.playing && S.idx < S.steps.length - 1) {
      await allerA(S.idx + 1, true);
      if (!S.playing) break;
      const token = S.token;
      if (!(await attendre(700 / S.speed, token)) || !S.playing) break;
    }
    S.playing = false;
    renderControles();
    if (S.idx === S.steps.length - 1) statut('Fin du workflow.');
  }

  function stop() { S.playing = false; S.token++; }
  function pause() { if (S.playing) { S.playing = false; renderControles(); } }

  function renderControles() {
    const n = S.steps.length;
    $('#btn-play').textContent = S.playing ? '⏸' : '▶';
    $('#btn-prev').disabled = S.idx < 0;
    $('#btn-next').disabled = S.idx >= n - 1;
    const pr = $('#progress');
    pr.max = n; pr.value = S.idx + 1;
    $('#step-counter').textContent = `Étape ${S.idx + 1} / ${n}`;
  }

  /* =================================================================
   * DIVERS : modale, statut, thème
   * ================================================================= */
  function modal(titre, html, large) {
    $('#modal .modal').classList.toggle('large', !!large);
    $('#modal-title').textContent = titre;
    $('#modal-body').innerHTML = html;
    $('#modal').hidden = false;
  }
  function statut(txt) { $('#sb-status').textContent = txt; }

  /* ---------------- Documentation intégrée (docs.js) ---------------- */
  const DOCS = window.CNLDocs || { groupes: [], chapitres: [] };
  const docState = { chap: null, q: '' };
  const docNorm = (t) => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const docTexte = (h) => String(h).replace(/<[^>]+>/g, ' ');
  // Ouvre la documentation sur un chapitre (et une section)
  function ouvrirDocs(chapId, secId) {
    const ch = DOCS.chapitres;
    const content = $('#docs-content');
    if (!ch.length) { content.innerHTML = '<p>Documentation absente (docs.js).</p>'; $('#docs').hidden = false; return; }
    const cur = ch.find((c) => c.id === chapId) || ch.find((c) => c.id === docState.chap) || ch[0];
    // Examen sans références autorisées : documentation bloquée
    if (S.exam && !S.exam.exam.references) { statut('Examen en cours : la documentation n\'est pas consultable pour ce sujet.'); return; }
    const premiere = $('#docs').hidden;
    docState.chap = cur.id;
    renderDocsNav();
    content.innerHTML = `<div class="doc-groupe">${esc(cur.groupe)}</div><h2>${esc(cur.titre)}</h2>${cur.intro || ''}` +
      cur.sections.map((x) => `<section id="doc-${esc(cur.id)}-${esc(x.id)}"><h3>${esc(x.titre)}</h3>${x.html}</section>`).join('');
    content.scrollTop = 0;
    $('#docs').hidden = false;
    if (premiere && S.exam && !S.exam.rendu) { journal('documentation', 'Consultation de la documentation'); sauverExamen(); }
    if (secId) { const t = document.getElementById(`doc-${cur.id}-${secId}`); if (t) t.scrollIntoView({ block: 'start' }); }
  }
  // Sommaire par rubriques, filtré par la recherche
  function renderDocsNav() {
    const q = docNorm(docState.q.trim());
    const ok = (txt) => !q || docNorm(txt).includes(q);
    let h = '';
    DOCS.groupes.forEach((g) => {
      const liste = DOCS.chapitres.filter((c) => c.groupe === g && ok(c.titre + ' ' + docTexte(c.intro || '') + ' ' + c.sections.map((x) => x.titre + ' ' + docTexte(x.html)).join(' ')));
      if (!liste.length) return;
      h += `<div class="docs-groupe">${esc(g)}</div>`;
      liste.forEach((c) => {
        const actif = c.id === docState.chap;
        h += `<button class="docs-item${actif ? ' active' : ''}" data-doc="${esc(c.id)}">${esc(c.titre)}</button>`;
        if (actif || q) c.sections.filter((x) => ok(x.titre + ' ' + docTexte(x.html))).forEach((x) => { h += `<button class="docs-item docs-sub" data-doc="${esc(c.id)}" data-sec="${esc(x.id)}">${esc(x.titre)}</button>`; });
      });
    });
    $('#docs-toc').innerHTML = h || '<p class="tp-aide">Aucun résultat.</p>';
  }

  function appliquerTheme(th) {
    document.documentElement.dataset.theme = th;
    store.set('theme', th);
  }

  /* =================================================================
   * ÉVÉNEMENTS
   * ================================================================= */
  function brancher() {
    $('#gen-tabs').addEventListener('click', (e) => { const b = e.target.closest('.gen-tab'); if (b && quitterTPSi()) choisirGeneration(b.dataset.gen); });
    $('#service-select').addEventListener('change', (e) => { if (quitterTPSi()) chargerWorkflow(e.target.value); else renderSelecteur(); });
    // Bouton 🖨 : menu « Schéma du workflow » / « Fiche complète »
    const menuImpr = (ouvrir) => { $('#wf-pdf-menu').hidden = !ouvrir; $('#wf-pdf-btn').setAttribute('aria-expanded', String(ouvrir)); };
    $('#wf-pdf-btn').addEventListener('click', (e) => { e.stopPropagation(); menuImpr($('#wf-pdf-menu').hidden); });
    document.addEventListener('click', (e) => { if (!e.target.closest('#wf-pdf')) menuImpr(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') menuImpr(false); });
    $('#wf-pdf-menu').addEventListener('click', (e) => {
      const b = e.target.closest('[data-impr], [data-pdf]');
      if (!b) return;
      menuImpr(false);
      if (!S.wf || S.tp || S.exam || !window.CNLFiche) return;
      const choix = {};
      groupesDe(S.wf).forEach((g) => { choix[g] = optionDe(g); });
      const o = { SIM, couleur, choix, edition: 'v' + ED.numero, notes: false };
      
      if (b.dataset.pdf) {
        // PDF fabriqué par l'application (pdf.js) et téléchargé directement
        if (!window.CNLPdf) return;
        try {
          const nom = window.CNLPdf.nomFichier(S.wf, b.dataset.pdf);
          telecharger(window.CNLPdf[b.dataset.pdf](S.wf, S.steps, o), nom, 'application/pdf');
          statut(`PDF téléchargé : ${nom} (dossier Téléchargements).`);
        } catch (err) { statut('Fabrication du PDF impossible : utilisez « Imprimer… ».'); }
        return;
      }
      imprimer(b.dataset.impr === 'schema' ? window.CNLFiche.schema(S.wf, S.steps, o) : window.CNLFiche.html(S.wf, S.steps, o));
    });
    $('#variant-bar').addEventListener('click', (e) => {
      const b = e.target.closest('[data-option]');
      if (!b || !S.wf) return;
      S.variantes[b.dataset.groupe] = b.dataset.option;
      store.set('variantes', S.variantes);
      chargerWorkflow(S.wf.id);
      statut(`${SIM.variantes[b.dataset.groupe].libelle} : ${b.dataset.option}`);
    });
    $('#side-nav').addEventListener('click', (e) => { const b = e.target.closest('.side-tab'); if (b) { S.panel = b.dataset.panel; renderPanneau(); } });
    $('#side-content').addEventListener('click', (e) => {
      const b = e.target.closest('[data-wf]');
      if (b) { if (quitterTPSi()) chargerWorkflow(b.dataset.wf); return; }
      const d = e.target.closest('[data-tp-start]');
      if (d) { demarrerTP(d.dataset.tpStart); return; }
      const x = e.target.closest('[data-wf-suppr]');
      if (x) { const w = getWf(x.dataset.wfSuppr); if (w && window.confirm(`Retirer le workflow « ${w.title} » de ce navigateur ?`)) retirerWf(w.id); return; }
      const y = e.target.closest('[data-tp-suppr]');
      if (y) { if (window.confirm('Retirer ce TP de la liste ?')) retirerSujet(y.dataset.tpSuppr); return; }
      const a = e.target.closest('[data-tp-act]');
      if (a && S.tp) actionTP(a.dataset.tpAct, a);
    });
    // Saisie des réponses du TP (mémorisées à chaque modification)
    $('#side-content').addEventListener('input', (e) => {
      if (!S.tp || examVerrou()) return;
      const t = e.target;
      if (t.id === 'tp-eleve') { S.tp.eleve = t.value; store.set('eleve', t.value); }
      else if (t.id === 'tp-classe') { S.tp.classe = t.value; store.set('classe', t.value); }
      else if (t.id === 'tp-analyse') S.tp.analyse = t.value;
      else return;
      sauverTP();
    });
    $('#side-content').addEventListener('change', (e) => {
      const t = e.target;
      if (t.id === 'wf-fichier') { lireFichierInput(t, ouvrirWorkflowFichier); return; }
      if (t.id === 'tp-sujet-fichier') { lireFichierInput(t, ouvrirSujetFichier); return; }
      
      if (t.id === 'ex-sujet-fichier') { lireFichierInput(t, ouvrirSujetExamen); return; }
      if (!S.tp || t.dataset.q == null) return;
      if (examVerrou()) { renderPanneau(); return; }
      const i = +t.dataset.q;
      if (t.classList.contains('tp-etape')) S.tp.reponses[i] = t.value === '' ? null : +t.value;
      else if (t.type === 'radio') S.tp.reponses[i] = +t.value;
      if (S.exam) { journal('reponse', `Partie ${S.exam.partie + 1}, question ${i + 1}`); renderPartiesExamen(); }
      sauverTP();
    });
    $('#topo-svg').addEventListener('click', (e) => { const g = e.target.closest('.node'); if (g) ouvrirFiche(g.dataset.id); });
    $('#seq-svg').addEventListener('click', (e) => { const g = e.target.closest('.seq-step'); if (g) { pause(); allerA(+g.dataset.i, false); } });

    $('#btn-play').addEventListener('click', () => (S.playing ? pause() : lecture()));
    $('#btn-next').addEventListener('click', () => { pause(); allerA(S.idx + 1, true); });
    $('#btn-prev').addEventListener('click', () => { pause(); allerA(S.idx - 1, false); });
    $('#btn-reset').addEventListener('click', () => { stop(); allerA(-1, false); });
    $('#progress').addEventListener('input', (e) => { pause(); allerA(+e.target.value - 1, false); });
    $('#speed').addEventListener('change', (e) => { S.speed = +e.target.value; store.set('vitesse', S.speed); });
    $('#btn-theme').addEventListener('click', () => appliquerTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'));

    $('#modal-close').addEventListener('click', () => { $('#modal').hidden = true; });
    // un clic hors d'une fenêtre d'édition (large) ne la ferme pas : la saisie serait perdue
    $('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal' && !$('#modal .modal').classList.contains('large')) $('#modal').hidden = true; });

    

    document.addEventListener('keydown', (e) => {
      if (e.key === 'F1') { e.preventDefault(); ouvrirDocs(); return; }
      if (!$('#docs').hidden) { if (e.key === 'Escape') $('#docs').hidden = true; return; }
      
      if (e.target instanceof Element && e.target.closest('input, select, textarea')) return;
      if (e.key === 'Escape' && !$('#modal').hidden) { $('#modal').hidden = true; return; }
      if (!$('#modal').hidden) return;
      
      if (e.key === ' ') { e.preventDefault(); S.playing ? pause() : lecture(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); pause(); allerA(S.idx + 1, true); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); pause(); allerA(S.idx - 1, false); }
      else if (e.key === 'Home') { e.preventDefault(); stop(); allerA(-1, false); }
    });

    // Documentation : bouton, liens internes (data-doc) partout, recherche, fermeture
    $('#btn-docs').addEventListener('click', () => ouvrirDocs());
    document.addEventListener('click', (e) => {
      const a = e.target.closest('[data-doc]');
      if (!a) return;
      e.preventDefault();
      const memeChap = a.dataset.doc === docState.chap && !$('#docs').hidden;
      if (memeChap && a.dataset.sec) { const t = document.getElementById(`doc-${a.dataset.doc}-${a.dataset.sec}`); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); renderDocsNav(); }
      else ouvrirDocs(a.dataset.doc, a.dataset.sec);
    });
    // Cours : bouton ▶ qui ouvre un call flow depuis la documentation
    document.addEventListener('click', (e) => {
      const b = e.target.closest('[data-voir-wf]');
      if (!b) return;
      if (S.exam && !S.exam.rendu) { statut('Examen en cours : ouvrez les call flows depuis le panneau de l\'épreuve.'); return; }
      if (!getWf(b.dataset.voirWf) || !quitterTPSi()) return;
      $('#docs').hidden = true;
      S.panel = 'sim';
      chargerWorkflow(b.dataset.voirWf);
      statut('Call flow ouvert depuis le cours : rejouez-le avec ▶, puis rouvrez la documentation (F1).');
    });
    $('#docs-search').addEventListener('input', (e) => { docState.q = e.target.value; renderDocsNav(); });
    $('#docs-close').addEventListener('click', () => { $('#docs').hidden = true; });
    $('#docs').addEventListener('click', (e) => { if (e.target.id === 'docs') $('#docs').hidden = true; });

    // Examen : boutons (panneau et fenêtres), chronomètre, sorties de la fenêtre
    document.addEventListener('click', (e) => { const b = e.target.closest('[data-ex]'); if (b && !b.disabled) actionExamen(b.dataset.ex, b); });
    setInterval(tickExamen, 1000);
    document.addEventListener('visibilitychange', () => {
      if (!S.exam || S.exam.rendu) return;
      journal(document.hidden ? 'sortie' : 'retour', document.hidden ? 'Fenêtre de l\'examen quittée' : 'Retour dans la fenêtre');
      sauverExamen();
    });

    let timer = null;
    window.addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(() => renderSequence(-1), 150); });
  }

  /* =================================================================
   * DÉMARRAGE
   * ================================================================= */
  function demarrer() {
    appliquerTheme(store.get('theme', 'dark'));
    document.body.classList.add(TEACHER ? 'ed-enseignant' : 'ed-eleve');
    $('#sb-edition').textContent = (TEACHER ? 'Version enseignant' : 'Version élève') + ' · v' + ED.numero;
    $('#sb-author').textContent = ED.auteur.signature;
    $('#edition').textContent = TEACHER ? 'Version enseignant' : 'Signalisation Core Network CS / PS';
    S.speed = store.get('vitesse', 1);
    S.variantes = store.get('variantes', {});
    $('#speed').value = String(S.speed);
    brancher();
    chargerPersos();
    
    const sess = store.get('session', null);
    const tpEnCours = store.get('tp', null);
    if (restaurerExamen()) { /* examen en cours repris */ }
    else if (tpEnCours && TP.get(tpEnCours.id)) { S.tp = tpEnCours; chargerTP(); }
    else if (sess && sess.wf && getWf(sess.wf)) chargerWorkflow(sess.wf);
    else if (sess && sess.gen && MATRICE[sess.gen]) choisirGeneration(sess.gen);
    else chargerWorkflow('2g-lu');
    statut('Prêt — Espace : lecture / pause, ← → : étape précédente / suivante, F1 : documentation.');
  }

  demarrer();
})();
