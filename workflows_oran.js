/* =====================================================================
 * workflows_oran.js — Open RAN : gNodeB désagrégé et near-RT RIC
 * Démarrage d'un gNodeB en CU / DU (NG Setup, E1 Setup, F1 Setup),
 * enregistrement et PDU Session à travers le DU et le CU (F1AP, E1AP),
 * E2 Setup, surveillance E2SM-KPM, commande E2SM-RC (quota de PRB),
 * boucle fermée pilotée par une politique A1.
 * Valeurs reprises du TP réel (module M13, docs/tp-oran) : srsRAN CU / DU,
 * RIC O-RAN SC, nœud E2 « gnbd_001_001_00019b_0 », cellule FDD bande 3, 52 PRB.
 * Références : TS 38.401 (architecture NG-RAN), 38.473 (F1AP), 38.463 (E1AP),
 *              38.413 (NGAP), 38.331 (RRC) ; O-RAN.WG3.E2AP, E2SM-KPM,
 *              E2SM-RC ; O-RAN.WG2.A1AP ; O-RAN.WG1 (architecture).
 * ===================================================================== */
(function () {
  "use strict";
  const SIM = (window.SIM = window.SIM || { topologies: {}, workflows: [], tps: [], nodeInfo: {}, ifaceInfo: {} });
  const st = (from, to, msg, o = {}) => Object.assign({ from, to, msg }, o);
  const self = (node, msg, desc, o = {}) => Object.assign({ from: node, to: node, msg, proto: "INTERNAL", iface: "Traitement interne", desc }, o);
  const sbi = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ proto: "HTTP2", stack: "HTTP/2 / TLS / TCP — SBI (JSON)" }, o));
  const ng = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ iface: "N2 (NGAP)", proto: "NGAP", stack: "SCTP 38412 / NGAP (TS 38.413)" }, o));
  const f1 = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ iface: "F1-C (F1AP)", proto: "F1AP", stack: "SCTP 38472 / F1AP (TS 38.473)" }, o));
  const e1 = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ iface: "E1 (E1AP)", proto: "E1AP", stack: "SCTP 38462 / E1AP (TS 38.463)" }, o));
  // RRC entre l'UE et le CU : le DU le transporte sans l'interpréter (conteneur F1AP)
  const rrc = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ iface: "NR-Uu / F1-C", proto: "RRC",
    stack: from === "UE" ? "RRC (TS 38.331) → F1AP UL RRC Message Transfer (RRC-Container)" : "F1AP DL RRC Message Transfer (RRC-Container) → RRC (TS 38.331)",
    path: from === "UE" ? ["UE", "ODU", to] : [from, "ODU", "UE"] }, o));
  // E2AP entre le DU et le RIC ; vers une xApp, l'E2 Termination relaie le message par RMR
  const e2 = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ iface: "E2 (E2AP)", proto: "E2AP", stack: "SCTP 36421 / E2AP (O-RAN.WG3.E2AP)" }, o));
  const e2x = (from, to, msg, type, o = {}) => e2(from, to, msg, Object.assign({ iface: "E2 (E2AP) / RMR", stack: "SCTP 36421 / E2AP ⇄ RMR " + type + " (E2 Termination)", path: from === "ODU" ? ["ODU", "E2T", to] : [from, "E2T", "ODU"] }, o));
  const rmr = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ iface: "RMR (messagerie du RIC)", proto: "RMR", stack: "RMR (RIC Message Router) / TCP" }, o));
  const rest = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ iface: "API REST du RIC", proto: "REST", stack: "HTTP / TCP — JSON" }, o));

  const SUPI = "imsi-001011234567897", SUCI = "suci-0-001-01-0000-0-0-1234567897";
  const PLMN = "001-01 (MCC 001, MNC 01)", TAI = "001-01-0x000001", NCI = "0x00066C000 (gNB 411 = 0x19B sur 22 bits, cellule 0)";
  const NODE = "gnbd_001_001_00019b_0";
  const KPM = "2 — E2SM-KPM v3 (OID 1.3.6.1.4.1.53148.1.2.2.2)", RC = "3 — E2SM-RC v1 (OID 1.3.6.1.4.1.53148.1.1.2.3)";
  const IDS = { "gNB-CU UE F1AP ID": "0", "gNB-DU UE F1AP ID": "0" };
  const E1IDS = { "gNB-CU-CP UE E1AP ID": "0", "gNB-CU-UP UE E1AP ID": "0" };
  const NGIDS = { "AMF UE NGAP ID": "1", "RAN UE NGAP ID": "0" };

  /* ---------------- Variantes ---------------- */
  SIM.variantes = Object.assign(SIM.variantes || {}, {
    "Retour du DU": { libelle: "Reconnexion du DU au RIC", options: ["Après 60 s", "Aussitôt après un arrêt brutal"], defaut: "Après 60 s" },
  });
  const TROP_TOT = (o) => ({ "Aussitôt après un arrêt brutal": o });
  const TROP_TOT_SEUL = { "Après 60 s": { omit: true } };
  const NORMAL_SEUL = { "Aussitôt après un arrêt brutal": { omit: true } };

  /* =================================================================
   * TOPOLOGIE
   * ================================================================= */
  SIM.topologies["5G-ORAN"] = {
    label: "Open RAN — gNodeB désagrégé (O-DU, O-CU-CP, O-CU-UP), near-RT RIC et xApps, cœur 5G",
    w: 1300, h: 500,
    nodes: {
      UE:     { label: "UE",                 sub: "srsUE (abonné C)",           x: 50,   y: 300, info: "UE" },
      ODU:    { label: "O-DU",               sub: "RLC, MAC, PHY haute",        x: 220,  y: 300, info: "ODU" },
      CUCP:   { label: "O-CU-CP",            sub: "RRC, PDCP-C",                x: 420,  y: 210, info: "OCUCP" },
      CUUP:   { label: "O-CU-UP",            sub: "SDAP, PDCP-U",               x: 420,  y: 400, info: "OCUUP" },
      AMF:    { label: "AMF",                sub: "Access & Mobility",          x: 640,  y: 210, info: "AMF" },
      SMF:    { label: "SMF",                sub: "Session Management",         x: 640,  y: 310, info: "SMF" },
      UPF:    { label: "UPF",                sub: "User Plane Function",        x: 640,  y: 420, info: "UPF" },
      DN:     { label: "DN",                 sub: "192.168.100.1 (N6)",         x: 840,  y: 420, info: "PDN" },
      E2T:    { label: "E2 Termination",     sub: "near-RT RIC",                x: 420,  y: 60,  info: "E2T" },
      SUBMGR: { label: "Subscription Mgr",   sub: "near-RT RIC",                x: 640,  y: 40,  info: "SUBMGR" },
      XKPM:   { label: "xApp KPM",           sub: "Supervision (E2SM-KPM)",     x: 860,  y: 110,  info: "XKPM" },
      XRC:    { label: "xApp RC",            sub: "Quota de PRB (E2SM-RC)",         x: 860,  y: 230, info: "XRC" },
      A1M:    { label: "A1 Mediator",        sub: "near-RT RIC",                x: 1060, y: 230, info: "A1M" },
      SMO:    { label: "SMO / non-RT RIC",   sub: "Politiques (rApps)",         x: 1230, y: 230, info: "SMO" },
    },
    links: [
      { a: "UE", b: "ODU", iface: "NR-Uu" },
      { a: "ODU", b: "CUCP", iface: "F1-C (F1AP)" },
      { a: "ODU", b: "CUUP", iface: "F1-U (GTP-U)" },
      { a: "CUCP", b: "CUUP", iface: "E1 (E1AP)" },
      { a: "CUCP", b: "AMF", iface: "N2 (NGAP)" },
      { a: "CUUP", b: "UPF", iface: "N3" },
      { a: "AMF", b: "SMF", iface: "N11 (Nsmf)" },
      { a: "SMF", b: "UPF", iface: "N4 (PFCP)" },
      { a: "UPF", b: "DN", iface: "N6" },
      { a: "ODU", b: "E2T", iface: "E2 (E2AP)" },
      { a: "E2T", b: "SUBMGR", iface: "RMR (messagerie du RIC)" },
      { a: "SUBMGR", b: "XKPM", iface: "API REST du RIC" },
      { a: "SUBMGR", b: "XRC", iface: "API REST du RIC" },
      { a: "E2T", b: "XKPM", iface: "RMR (messagerie du RIC)" },
      { a: "E2T", b: "XRC", iface: "RMR (messagerie du RIC)" },
      { a: "XRC", b: "A1M", iface: "RMR (messagerie du RIC)" },
      { a: "A1M", b: "SMO", iface: "A1 (A1AP)" },
    ],
  };

  Object.assign(SIM.nodeInfo, {
    ODU: { title: "O-DU — Distributed Unit (Open RAN)", text: "Partie temps réel du gNodeB : RLC, MAC (dont l'ordonnanceur, qui distribue les blocs de ressources PRB à chaque créneau) et couche physique haute. Il connaît la cellule (fréquence, PCI, MIB, SIB1) et la déclare au CU par F1 Setup. Il transporte le RRC sans l'interpréter. Dans le TP réel, c'est aussi le nœud E2 du RIC (srsdu).", specs: "TS 38.401, 38.473 ; O-RAN.WG1" },
    OCUCP: { title: "O-CU-CP — Central Unit, plan de contrôle", text: "Termine le RRC et le PDCP de signalisation, et l'interface N2 vers l'AMF. Il commande le DU (F1AP) et le CU-UP (E1AP) : création des contextes d'UE et des porteuses. Dans srsRAN (srscu), CU-CP et CU-UP sont dans le même processus : l'E1 y est interne.", specs: "TS 38.401, 38.463, 38.473" },
    OCUUP: { title: "O-CU-UP — Central Unit, plan usager", text: "Termine SDAP et PDCP des données (chiffrement, réordonnancement) ; relie le tunnel F1-U vers le DU au tunnel N3 vers l'UPF. Piloté par le CU-CP sur E1.", specs: "TS 38.401, 38.463" },
    E2T: { title: "E2 Termination — near-RT RIC", text: "Termine les associations SCTP E2 des nœuds RAN et convertit les messages E2AP en messages RMR pour les composants du RIC et les xApps. L'E2 Manager tient la liste des nœuds et de leur état (CONNECTED, DISCONNECTED).", specs: "O-RAN.WG3.E2AP, O-RAN SC (ric-plt-e2, e2mgr)" },
    SUBMGR: { title: "Subscription Manager — near-RT RIC", text: "Reçoit les demandes d'abonnement des xApps (API REST), les traduit en RIC Subscription Request vers le nœud E2 et fusionne les abonnements identiques de plusieurs xApps.", specs: "O-RAN.WG3.RICARCH, O-RAN SC (ric-plt-submgr)" },
    XKPM: { title: "xApp KPM — supervision", text: "Application du near-RT RIC qui s'abonne aux mesures E2SM-KPM d'un nœud (PRB utilisés, débits…) et les reçoit en RIC Indication périodiques. Dans le TP réel : kpm_mon_xapp.py.", specs: "O-RAN.WG3.E2SM-KPM" },
    XRC: { title: "xApp de quota de PRB — commande", text: "Application du near-RT RIC qui envoie des RIC Control Request E2SM-RC : ici la part minimale et maximale des PRB que l'ordonnanceur du DU peut donner à un UE (Slice-level PRB quota). Dans le TP réel : quota_prb_xapp.py.", specs: "O-RAN.WG3.E2SM-RC" },
    A1M: { title: "A1 Mediator — near-RT RIC", text: "Termine l'interface A1 : reçoit les politiques du non-RT RIC (types et instances, en JSON), les transmet aux xApps concernées par RMR et en remonte l'état d'application.", specs: "O-RAN.WG2.A1AP, O-RAN SC (ric-plt-a1)" },
    SMO: { title: "SMO / non-RT RIC", text: "Service Management and Orchestration : gestion et configuration du réseau d'accès (O1) et, avec le non-RT RIC et ses rApps, décisions à plus d'une seconde : politiques A1 données au near-RT RIC (objectifs de débit, quotas, priorités).", specs: "O-RAN.WG1, O-RAN.WG2" },
  });
  Object.assign(SIM.ifaceInfo, {
    "F1-C (F1AP)": "O-DU ↔ O-CU-CP : F1AP sur SCTP 38472. F1 Setup (déclaration des cellules), contextes d'UE, transport du RRC (RRC-Container). Interface 3GPP (TS 38.473).",
    "F1-U (GTP-U)": "O-DU ↔ O-CU-UP : données des porteuses radio (DRB) en GTP-U, un tunnel par DRB (TS 38.470, 38.425).",
    "E1 (E1AP)": "O-CU-CP ↔ O-CU-UP : E1AP sur SCTP 38462. Setup du CU-UP, création et modification des contextes de porteuses (tunnels F1-U et N3, sécurité PDCP). Interface 3GPP (TS 38.463).",
    "E2 (E2AP)": "Nœud RAN (O-DU, O-CU) ↔ near-RT RIC : E2AP sur SCTP 36421. E2 Setup (fonctions RAN), abonnements et indications, commandes. Contenu défini par les modèles de service E2SM (KPM, RC). Interface O-RAN (WG3).",
    "A1 (A1AP)": "non-RT RIC (SMO) ↔ near-RT RIC : API REST en JSON. Types et instances de politiques, état d'application. Interface O-RAN (WG2).",
    "RMR (messagerie du RIC)": "Messagerie interne du near-RT RIC d'O-RAN SC (RIC Message Router) : chaque message porte un type numérique (12010 RIC_SUB_REQ, 12050 RIC_INDICATION, 12040 RIC_CONTROL_REQ, 20010 A1_POLICY_REQ…).",
    "API REST du RIC": "API HTTP / JSON du near-RT RIC pour les xApps : abonnements (Subscription Manager), état des nœuds (E2 Manager, port 3800).",
  });

  /* =================================================================
   * 1. DÉMARRAGE D'UN gNodeB DÉSAGRÉGÉ
   * ================================================================= */
  SIM.workflows.push({
    id: "5g-oran-demarrage", gen: "5G", topo: "5G-ORAN", category: "Open RAN",
    title: "Démarrage d'un gNodeB désagrégé — NG Setup (CU-CP), E1 Setup (CU-UP), F1 Setup (DU) avec MIB et SIB1",
    description: "Le gNodeB est découpé en trois fonctions. Le CU-CP se présente d'abord à l'AMF (NG Setup), puis le CU-UP se déclare au CU-CP (E1 Setup). Le DU arrive ensuite : il déclare sa cellule au CU (F1 Setup), avec le MIB et le SIB1 qu'il a construits ; le CU accepte d'activer la cellule. Ce n'est qu'alors que la cellule émet.",
    nodes: ["ODU", "CUCP", "CUUP", "AMF"],
    steps: [
      self("CUCP", "CU-CP : démarrage, association SCTP vers l'AMF", "Le CU ouvre une association SCTP vers l'AMF (port 38412). Le DU et la cellule n'existent pas encore pour le cœur.", { params: { "CU-CP": { "Adresse N2 locale": "172.22.0.1", "AMF": "172.22.0.10 : 38412 (SCTP)", "gNB ID": "411 (0x19B), 22 bits", "Nom": "cu_corenet" } } }),
      ng("CUCP", "AMF", "NGAP NG SETUP REQUEST", { id: "or-ng", desc: "Le gNodeB (représenté par son CU) se présente au cœur : identité, zones de suivi et tranches servies.", params: { NGAP: { "Procedure Code": "21 (NGSetup)", "Global RAN Node ID": "gNB 411 (0x19B), PLMN " + PLMN, "RAN Node Name": "cu_corenet", "Supported TA List": { "TAC": "0x000001", "Broadcast PLMN": "001-01", "Slice Support": "SST 1" }, "Default Paging DRX": "v128" } } }),
      ng("AMF", "CUCP", "NGAP NG SETUP RESPONSE", { desc: "L'AMF accepte le gNodeB et donne son identité (GUAMI) et sa capacité.", params: { NGAP: { "AMF Name": "open5gs-amf0", "Served GUAMI List": "001-01 / région 0x02 / jeu 0x040 / pointeur 0", "Relative AMF Capacity": "255", "PLMN Support List": "001-01 : SST 1" } } }),
      e1("CUUP", "CUCP", "E1AP GNB-CU-UP E1 SETUP REQUEST", { id: "or-e1", desc: "Le CU-UP se déclare au CU-CP : son identifiant et les tranches qu'il peut porter. Dans srsRAN, CU-CP et CU-UP sont dans le même processus (srscu) : l'E1 est interne mais suit la même norme.", params: { E1AP: { "Procedure Code": "3 (gNB-CU-UP E1 Setup)", "gNB-CU-UP ID": "0", "gNB-CU-UP Name": "srs_cu_up", "CN Support": "c-5gc", "Supported PLMNs": "001-01 : SST 1" } } }),
      e1("CUCP", "CUUP", "E1AP GNB-CU-UP E1 SETUP RESPONSE", { desc: "Le CU-CP accepte le CU-UP : il pourra y créer des contextes de porteuses.", params: { E1AP: { "gNB-CU-CP Name": "cu_corenet", "Transaction ID": "0" } } }),
      self("ODU", "DU : démarrage, association SCTP F1-C vers le CU", "Le DU construit la configuration de sa cellule (fréquence, largeur, PCI, MIB, SIB1), puis ouvre l'association F1-C vers le CU.", { params: { "DU": { "gNB-DU ID": "0", "Adresse F1 locale": "127.0.10.2", "CU-CP": "127.0.10.1 : 38472 (SCTP)", "Cellule": "FDD bande n3, NR-ARFCN 368500, 10 MHz, SCS 15 kHz, 52 PRB, PCI 1" } } }),
      f1("ODU", "CUCP", "F1AP F1 SETUP REQUEST", { id: "or-f1req", desc: "Le DU déclare la cellule qu'il sert. Le MIB et le SIB1 sont construits par le DU, qui seul connaît la configuration radio ; le CU les reprendra dans le RRC.", params: { F1AP: { "Procedure Code": "1 (F1Setup)", "gNB-DU ID": "0", "gNB-DU Name": "srsdu", "gNB-DU Served Cells List": { "NR CGI": "PLMN 001-01, NR Cell Identity " + NCI, "NR PCI": "1", "5GS TAC": "0x000001", "Served PLMNs": "001-01 : SST 1", "FDD Info": "UL / DL NR-ARFCN 349500 / 368500, 52 PRB, SCS 15 kHz", "gNB-DU System Information": "MIB (SFN, SCS commune, CORESET 0), SIB1 (accès, PRACH, tranches)" }, "gNB-DU RRC version": "17.3.0" } } }),
      f1("CUCP", "ODU", "F1AP F1 SETUP RESPONSE", { id: "or-f1rsp", desc: "Le CU accepte le DU et lui demande d'activer la cellule.", params: { F1AP: { "gNB-CU Name": "cu_corenet", "Cells to be Activated List": "NR CGI " + NCI + ", PCI 1", "gNB-CU RRC version": "17.3.0" } } }),
      self("ODU", "DU : cellule active", "La cellule émet ses signaux de synchronisation (SSB) avec le MIB, puis le SIB1 : les UE peuvent la trouver et s'y attacher.", { params: { "DU": { "SSB": "toutes les 20 ms, PCI 1", "SIB1": "toutes les 160 ms", "État": "cellule en service" } } }),
    ],
  });

  /* =================================================================
   * 2. ENREGISTREMENT ET PDU SESSION À TRAVERS LE DU ET LE CU
   * ================================================================= */
  SIM.workflows.push({
    id: "5g-oran-attach", gen: "5G", topo: "5G-ORAN", category: "Open RAN",
    title: "Enregistrement et PDU Session à travers le DU et le CU — RRC dans F1AP, NAS dans NGAP, contextes F1 et E1",
    description: "Un UE s'attache à la cellule du gNodeB désagrégé. Le DU attribue les ressources radio (C-RNTI, configuration MAC / RLC) mais transporte le RRC sans le lire ; le CU-CP termine le RRC mais transporte le NAS sans le lire. Pour la PDU Session, le CU-CP crée la porteuse dans le CU-UP (E1) puis dans le DU (F1) : deux tunnels, F1-U et N3, se rejoignent dans le CU-UP.",
    nodes: ["UE", "ODU", "CUCP", "CUUP", "AMF", "SMF", "UPF", "DN"],
    steps: [
      st("UE", "ODU", "RRC SETUP REQUEST (après l'accès aléatoire)", { iface: "NR-Uu", proto: "RRC", stack: "PRACH → RAR → Msg3 : RRC sur SRB0 (TS 38.331)", desc: "Après le préambule PRACH, l'UE envoie sa première demande RRC. Le DU lui attribue un C-RNTI.", params: { RRC: { "ue-Identity": "randomValue 0x3F 2A91 B7C0", "establishmentCause": "mo-Signalling" }, MAC: { "C-RNTI attribué par le DU": "0x4601" } } }),
      f1("ODU", "CUCP", "F1AP INITIAL UL RRC MESSAGE TRANSFER", { id: "or-initul", desc: "Le DU crée l'UE de son côté (C-RNTI, configuration radio CellGroupConfig) et transmet le RRC au CU, qui seul l'interprète.", params: { F1AP: { "Procedure Code": "11 (InitialULRRCMessageTransfer)", "gNB-DU UE F1AP ID": "0", "NR CGI": NCI, "C-RNTI": "0x4601", "RRC-Container": "RRCSetupRequest", "DU to CU RRC Container": "CellGroupConfig (RLC, MAC, PHY de SRB1)" } } }),
      rrc("CUCP", "UE", "RRC SETUP", { desc: "Le CU construit le RRC Setup en reprenant la configuration radio fournie par le DU.", params: { F1AP: Object.assign({ "Procedure Code": "13 (DLRRCMessageTransfer)", "SRB ID": "0" }, IDS), RRC: { "radioBearerConfig": "SRB1", "masterCellGroup": "CellGroupConfig du DU" } } }),
      rrc("UE", "CUCP", "RRC SETUP COMPLETE [Registration Request]", { desc: "Le NAS de l'UE voyage dans le RRC, lui-même dans F1AP.", params: { F1AP: Object.assign({ "Procedure Code": "12 (ULRRCMessageTransfer)", "SRB ID": "1" }, IDS), RRC: { "selectedPLMN-Identity": "1", "dedicatedNAS-Message": "Registration Request" }, "NAS-5GMM": { "5GS registration type": "initial registration", "5GS mobile identity": SUCI } } }),
      ng("CUCP", "AMF", "NGAP INITIAL UE MESSAGE [Registration Request]", { desc: "Le CU-CP transmet le NAS à l'AMF sans le lire.", params: { NGAP: { "RAN UE NGAP ID": "0", "NAS-PDU": "Registration Request", "User Location Information": "NR-CGI " + NCI + ", TAI " + TAI, "RRC Establishment Cause": "mo-Signalling" } } }),
      st("AMF", "UE", "Authentification 5G-AKA et sécurité NAS (résumé)", { iface: "N2 / F1-C / NR-Uu", proto: "NAS-5GMM", stack: "NGAP / F1AP / RRC / 5GMM (TS 24.501)", path: ["AMF", "CUCP", "ODU", "UE"], desc: "Échanges habituels (voir « 5G Initial Registration ») ; chaque message traverse le CU et le DU sans y être lu.", params: { "NAS-5GMM": { "SUPI": SUPI, "Résultat": "authentification réussie, sécurité NAS NEA2 / NIA2" } } }),
      ng("AMF", "CUCP", "NGAP INITIAL CONTEXT SETUP REQUEST [Registration Accept]", { desc: "L'AMF crée le contexte de l'UE dans le gNodeB et donne la clé de sécurité de l'accès radio.", params: { NGAP: Object.assign({ "Security Key (KgNB)": "256 bits", "UE Security Capabilities": "NEA1-2, NIA1-2", "Allowed NSSAI": "SST 1", "NAS-PDU": "Registration Accept" }, NGIDS) } }),
      f1("CUCP", "ODU", "F1AP UE CONTEXT SETUP REQUEST [Security Mode Command]", { desc: "Le CU-CP demande au DU de créer le contexte complet de l'UE (SRB2) et lui confie la commande de sécurité RRC.", params: { F1AP: Object.assign({ "Procedure Code": "5 (UEContextSetup)", "SRBs to be Setup": "SRB2", "RRC-Container": "SecurityModeCommand (NEA2, NIA2)" }, IDS) } }),
      f1("ODU", "CUCP", "F1AP UE CONTEXT SETUP RESPONSE", { desc: "Le DU renvoie la nouvelle configuration radio de l'UE.", params: { F1AP: Object.assign({ "DU to CU RRC Information": "CellGroupConfig (SRB2)" }, IDS) } }),
      rrc("UE", "CUCP", "RRC SECURITY MODE COMPLETE", { desc: "La sécurité RRC est active : la suite est chiffrée par le PDCP du CU.", params: { F1AP: Object.assign({ "SRB ID": "1" }, IDS), RRC: { "Message": "SecurityModeComplete" } } }),
      rrc("CUCP", "UE", "RRC RECONFIGURATION [Registration Accept]", { desc: "Ajout de SRB2 et remise du NAS Registration Accept.", params: { F1AP: Object.assign({ "SRB ID": "1" }, IDS), RRC: { "radioBearerConfig": "SRB2", "dedicatedNAS-MessageList": "Registration Accept" }, "NAS-5GMM": { "5G-GUTI": "001-01 / 0x02 / 0x040 / … / 5G-TMSI 0xC0000001", "Allowed NSSAI": "SST 1" } } }),
      ng("CUCP", "AMF", "NGAP INITIAL CONTEXT SETUP RESPONSE", { desc: "Le contexte de l'UE existe dans le CU et dans le DU.", params: { NGAP: NGIDS } }),
      st("UE", "AMF", "REGISTRATION COMPLETE, puis PDU SESSION ESTABLISHMENT REQUEST", { iface: "NR-Uu / F1-C / N2", proto: "NAS-5GSM", stack: "RRC / F1AP / NGAP / 5GSM (TS 24.501)", path: ["UE", "ODU", "CUCP", "AMF"], desc: "L'UE confirme l'enregistrement et demande une session de données.", params: { "NAS-5GSM": { "PDU session ID": "1", "Request type": "initial request", "DNN": "internet", "S-NSSAI": "SST 1", "PDU session type": "IPv4" } } }),
      sbi("AMF", "SMF", "Nsmf_PDUSession_CreateSMContext + PFCP vers l'UPF (résumé)", { iface: "N11 (Nsmf)", path: ["AMF", "SMF", "UPF"], desc: "Le SMF crée la session, choisit l'UPF et y installe les règles (voir « 5G PDU Session »).", params: { "SmContextCreateData": { "supi": SUPI, "pduSessionId": "1", "dnn": "internet", "sNssai": "SST 1" }, PFCP: { "Adresse de l'UE": "192.168.100.2", "F-TEID N3 de l'UPF": "172.22.0.8 / 0x00000001" } } }),
      ng("AMF", "CUCP", "NGAP PDU SESSION RESOURCE SETUP REQUEST", { desc: "Le CU-CP reçoit le tunnel N3 montant de l'UPF et le flux QoS à créer.", params: { NGAP: Object.assign({ "PDU Session ID": "1", "S-NSSAI": "SST 1", "UL NG-U UP TNL Information": "172.22.0.8 / TEID 0x00000001 (UPF)", "QoS Flow Setup Request List": "QFI 1 : 5QI 9 (non-GBR)", "NAS-PDU": "PDU Session Establishment Accept" }, NGIDS) } }),
      e1("CUCP", "CUUP", "E1AP BEARER CONTEXT SETUP REQUEST", { id: "or-e1bc", desc: "Le CU-CP crée la porteuse dans le CU-UP : sécurité PDCP, tunnel N3 vers l'UPF, DRB et flux QoS.", params: { E1AP: Object.assign({ "Procedure Code": "8 (BearerContextSetup)", "Security Information": "NEA2 / NIA2, clés du plan usager", "UE DL Aggregate Maximum Bit Rate": "1 Gbit/s", "PDU Session Resource To Setup": { "PDU Session ID": "1", "S-NSSAI": "SST 1", "NG UL UP TNL Information": "172.22.0.8 / 0x00000001", "DRB To Setup": "DRB 1 — QFI 1, PDCP SN 18 bits, RLC AM" } }, { "gNB-CU-CP UE E1AP ID": "0" }) } }),
      e1("CUUP", "CUCP", "E1AP BEARER CONTEXT SETUP RESPONSE", { desc: "Le CU-UP donne ses deux extrémités de tunnel : vers l'UPF (N3, sens descendant) et vers le DU (F1-U, sens montant).", params: { E1AP: Object.assign({ "NG DL UP TNL Information": "172.22.0.1 / TEID 0x00000101 (N3 du CU-UP)", "DRB Setup List": "DRB 1 — UL UP Parameters : 127.0.10.1 / TEID 0x00000201 (F1-U du CU-UP)" }, E1IDS) } }),
      f1("CUCP", "ODU", "F1AP UE CONTEXT MODIFICATION REQUEST", { desc: "Le CU-CP crée le DRB dans le DU, avec l'adresse F1-U montante du CU-UP.", params: { F1AP: Object.assign({ "Procedure Code": "7 (UEContextModification)", "DRBs to be Setup": "DRB 1 — RLC AM, QoS 5QI 9, UL UP TNL 127.0.10.1 / 0x00000201" }, IDS) } }),
      f1("ODU", "CUCP", "F1AP UE CONTEXT MODIFICATION RESPONSE", { desc: "Le DU donne son extrémité F1-U descendante et la configuration radio du DRB.", params: { F1AP: Object.assign({ "DRBs Setup List": "DRB 1 — DL UP TNL 127.0.10.2 / TEID 0x00000301", "DU to CU RRC Information": "CellGroupConfig (DRB 1, RLC AM, LCID 4)" }, IDS) } }),
      e1("CUCP", "CUUP", "E1AP BEARER CONTEXT MODIFICATION REQUEST / RESPONSE", { desc: "Le CU-CP transmet au CU-UP l'adresse F1-U du DU : le tunnel F1-U est complet.", params: { E1AP: Object.assign({ "DRB To Modify": "DRB 1 — DL UP Parameters : 127.0.10.2 / 0x00000301 (DU)" }, E1IDS) } }),
      rrc("CUCP", "UE", "RRC RECONFIGURATION [PDU Session Establishment Accept]", { desc: "L'UE reçoit son DRB et son adresse IP.", params: { F1AP: Object.assign({ "SRB ID": "1" }, IDS), RRC: { "radioBearerConfig": "DRB 1 (SDAP : QFI 1)", "masterCellGroup": "CellGroupConfig du DU" }, "NAS-5GSM": { "PDU address": "IPv4 192.168.100.2", "Authorized QoS rules": "QFI 1, 5QI 9" } } }),
      ng("CUCP", "AMF", "NGAP PDU SESSION RESOURCE SETUP RESPONSE", { desc: "Le CU-CP donne au cœur l'adresse N3 descendante du CU-UP.", params: { NGAP: Object.assign({ "PDU Session ID": "1", "DL NG-U UP TNL Information": "172.22.0.1 / TEID 0x00000101 (CU-UP)" }, NGIDS) } }),
      sbi("AMF", "SMF", "Nsmf_PDUSession_UpdateSMContext + PFCP Modification (résumé)", { iface: "N11 (Nsmf)", path: ["AMF", "SMF", "UPF"], desc: "L'UPF apprend l'adresse du CU-UP pour le sens descendant.", params: { PFCP: { "Update FAR (DL)": "GTP-U vers 172.22.0.1 / 0x00000101" } } }),
      st("UE", "DN", "Plan usager : ping 192.168.100.1", { iface: "NR-Uu ↔ F1-U ↔ N3 ↔ N6", proto: "GTPU", stack: "IP / PDCP / RLC / MAC (radio) — IP / GTP-U / UDP (F1-U, N3)", path: ["UE", "ODU", "CUUP", "UPF", "DN"], desc: "Deux tunnels GTP-U se suivent : F1-U entre DU et CU-UP, N3 entre CU-UP et UPF. Le CU-UP passe de l'un à l'autre (et chiffre le PDCP).", params: { "Plan usager": { "Source": "192.168.100.2 (UE)", "F1-U": "TEID 0x00000301 (DL) / 0x00000201 (UL)", "N3": "TEID 0x00000101 (DL) / 0x00000001 (UL)", "Résultat": "0 % de perte, 60 à 150 ms (radio simulée ZMQ)" } } }),
    ],
  });

  /* =================================================================
   * 3. E2 SETUP : LE DU REJOINT LE near-RT RIC
   * ================================================================= */
  SIM.workflows.push({
    id: "5g-oran-e2setup", gen: "5G", topo: "5G-ORAN", category: "Open RAN",
    title: "E2 Setup — le DU déclare ses fonctions RAN (E2SM-KPM, E2SM-RC) au near-RT RIC",
    description: "Le DU ouvre une association SCTP vers l'E2 Termination du RIC et s'y déclare : identité du nœud et fonctions RAN qu'il offre, chacune décrite par un modèle de service (OID). Le RIC n'a pas d'autre moyen de savoir ce que le nœud sait mesurer ou commander. Variante « Aussitôt après un arrêt brutal » : le RIC connaît encore l'ancienne connexion du même nœud et refuse la nouvelle (E2 Setup Failure).",
    nodes: ["ODU", "E2T", "SUBMGR", "XKPM"],
    steps: [
      self("ODU", "DU : agent E2, association SCTP vers le RIC", "Avec la cellule en service, l'agent E2 du DU se connecte à l'E2 Termination (SCTP 36421).", { id: "or-e2sctp", params: { "Agent E2": { "Adresse locale": "10.30.0.1 (réseau du RIC)", "E2 Termination": "10.30.0.10 : 36421 (SCTP)", "Modèles de service": "E2SM-KPM, E2SM-RC" } },
        variants: TROP_TOT({ params: { "Agent E2": { "Adresse locale": "10.30.0.1 (réseau du RIC)", "E2 Termination": "10.30.0.10 : 36421 (SCTP)", "Arrêt précédent du DU": "processus tué (pkill), sans fermeture de l'association E2", "Redémarrage": "4 s plus tard" } } }) }),
      e2("ODU", "E2T", "E2AP E2 SETUP REQUEST", { id: "or-e2req", desc: "Le DU se présente et déclare ses fonctions RAN.", params: { E2AP: { "Procedure Code": "1 (E2setup)", "Transaction ID": "0", "Global E2 Node ID": "gNB-DU : PLMN 001-01, gNB ID 411 (0x19B), gNB-DU ID 0", "RAN Functions Added": { "1": KPM + " : mesures DRB.UEThpDl / Ul, RRU.PrbUsedDl / Ul… ; styles de rapport 1 à 5", "2": RC + " : Control Style 2 (Radio Resource Allocation), action 6 (Slice-level PRB quota)" }, "E2 Node Component Configuration": "F1 : gNB-DU 0 (F1 Setup Request / Response)" } } }),
      e2("E2T", "ODU", "E2AP E2 SETUP RESPONSE", { id: "or-e2rsp", desc: "Le RIC accepte le nœud et ses deux fonctions RAN.", params: { E2AP: { "Transaction ID": "0", "Global RIC ID": "PLMN 001-01, near-RT RIC ID 0x00001", "RAN Functions Accepted": "2 (KPM), 3 (RC)", "E2 Node Component Configuration Ack": "succès" } },
        variants: TROP_TOT({ msg: "E2AP E2 SETUP FAILURE", desc: "Le RIC refuse : il considère encore le nœud comme connecté par l'ancienne association, jamais fermée.", params: { E2AP: { "Transaction ID": "0", "Cause": "misc : unspecified", "Time To Wait": "v60s", "Critical Diagnostics": "absent" } } }) }),
      self("E2T", "RIC : nœud enregistré", "L'E2 Manager ajoute le nœud à sa liste ; les xApps peuvent le désigner par son nom.", { params: { "E2 Manager (GET /v1/nodeb/states)": { "inventoryName": NODE, "connectionStatus": "CONNECTED", "Fonctions RAN": "2 (KPM), 3 (RC)" } },
        variants: TROP_TOT({ msg: "RIC : nouvelle connexion refusée", desc: "L'E2 Manager garde l'état de l'ancienne connexion du nœud ; la nouvelle association est fermée.", params: { "E2 Manager (GET /v1/nodeb/states)": { "inventoryName": NODE, "connectionStatus": "DISCONNECTED (ancienne connexion en cours de libération)" } } }) }),
      rest("XKPM", "E2T", "GET /v1/nodeb/states (E2 Manager)", { path: ["XKPM", "SUBMGR", "E2T"], desc: "Avant de s'abonner, l'xApp vérifie que le nœud est connecté.", params: { HTTP: { "Réponse": "200 OK", "Nœuds": NODE + " : CONNECTED" } }, variants: NORMAL_SEUL }),
      self("ODU", "DU : E2 Setup échoué, pas de nouvelle tentative", "La cellule reste en service, mais sans lien E2 : le RIC ne reçoit plus aucune mesure de ce DU et ne peut plus le commander. Il faut relancer le DU après le délai d'attente.", { params: { "Journal du DU": { "Message": "unsuccessfulOutcome.E2setupFailure", "Suite": "E2 Setup procedure failed", "Cellule": "en service (les UE ne voient rien)" } }, variants: TROP_TOT_SEUL }),
    ],
  });

  /* =================================================================
   * 4. SURVEILLANCE E2SM-KPM
   * ================================================================= */
  SIM.workflows.push({
    id: "5g-oran-kpm", gen: "5G", topo: "5G-ORAN", category: "Open RAN",
    title: "Surveillance E2SM-KPM — RIC Subscription, RIC Indication périodiques, Subscription Delete",
    description: "L'xApp de supervision s'abonne, par le Subscription Manager, aux mesures du DU : PRB utilisés et débit descendant, mesurés chaque seconde. Le DU envoie alors des RIC Indication que l'E2 Termination relaie à l'xApp par RMR. À l'arrêt, l'xApp se désabonne.",
    nodes: ["ODU", "E2T", "SUBMGR", "XKPM"],
    steps: [
      rest("XKPM", "E2T", "Lecture des fonctions RAN du nœud (E2 Manager)", { id: "kpm-fonctions", path: ["XKPM", "SUBMGR", "E2T"], desc: "L'xApp vérifie que le nœud offre E2SM-KPM et quelles mesures il sait produire (déclarées à l'E2 Setup).", params: { HTTP: { "Requête": "GET /v1/nodeb/" + NODE, "connectionStatus": "CONNECTED" }, "Fonction RAN 2 (E2SM-KPM)": { "Mesures déclarées": "DRB.UEThpDl, DRB.UEThpUl, RRU.PrbUsedDl, RRU.PrbUsedUl, DRB.RlcSduDelayDl, CQI…", "Styles de rapport": "1 (nœud), 2 à 5 (UE)" } } }),
      rest("XKPM", "SUBMGR", "POST /ric/v1/subscriptions", { desc: "L'xApp demande un abonnement de style 1 (mesures du nœud), avec une période de 1 s.", params: { HTTP: { "Méthode": "POST", "Chemin": "/ric/v1/subscriptions", "ClientEndpoint": "python_xapp_runner : HTTP 8092, RMR 4562" }, "Abonnement": { "Meid": NODE, "RANFunctionID": "2", "Mesures": "DRB.UEThpDl, RRU.PrbUsedDl", "Style de rapport": "1", "Période": "1000 ms" } } }),
      e2x("SUBMGR", "ODU", "E2AP RIC SUBSCRIPTION REQUEST", "12010 RIC_SUB_REQ", { id: "kpm-req", path: ["SUBMGR", "E2T", "ODU"], desc: "Le Subscription Manager construit l'abonnement E2 ; l'E2 Termination l'envoie au DU.", params: { E2AP: { "Procedure Code": "8 (RICsubscription)", "RIC Request ID": "Requestor 1, Instance 1", "RAN Function ID": "2 (E2SM-KPM)", "RIC Event Trigger Definition": "format 1 : période de rapport 1000 ms" }, "RIC Action": { "Action ID": "1", "Action Type": "report", "Action Definition": "format 1 — mesures DRB.UEThpDl, RRU.PrbUsedDl ; granulPeriod 1000 ms" } } }),
      e2x("ODU", "SUBMGR", "E2AP RIC SUBSCRIPTION RESPONSE", "12011 RIC_SUB_RESP", { id: "kpm-rsp", path: ["ODU", "E2T", "SUBMGR"], desc: "Le DU accepte l'action : il commence à mesurer.", params: { E2AP: { "RIC Request ID": "Requestor 1, Instance 1", "RAN Function ID": "2", "RIC Actions Admitted": "1" } } }),
      rest("SUBMGR", "XKPM", "Notification d'abonnement (succès)", { desc: "L'xApp reçoit l'identifiant de son abonnement.", params: { HTTP: { "SubscriptionId": "3NTrVq…", "E2EventInstanceID": "1", "ErrorCause": "aucune" } } }),
      e2x("ODU", "XKPM", "E2AP RIC INDICATION (rapport n° 1)", "12050 RIC_INDICATION", { id: "kpm-ind1", desc: "Premier rapport : l'UE télécharge (iperf), la cellule est chargée.", params: { E2AP: { "Procedure Code": "5 (RICindication)", "RIC Request ID": "Requestor 1, Instance 1", "RIC Indication SN": "1", "RIC Indication Type": "report" }, "E2SM-KPM": { "Indication Header": "collectStartTime 2026-12-14 21:46:35", "Indication Message": "format 1", "DRB.UEThpDl": "28 841 kbit/s", "RRU.PrbUsedDl": "44 (sur 52)" } } }),
      e2x("ODU", "XKPM", "E2AP RIC INDICATION (rapport n° 2)", "12050 RIC_INDICATION", { desc: "Les rapports suivent au rythme demandé.", params: { E2AP: { "RIC Indication SN": "2", "RIC Indication Type": "report" }, "E2SM-KPM": { "DRB.UEThpDl": "28 841 kbit/s", "RRU.PrbUsedDl": "44 (sur 52)" } } }),
      self("XKPM", "xApp KPM : affichage", "L'xApp affiche chaque rapport. DRB.UEThpDl est calculé sur le temps où l'UE avait des données à recevoir : il dépasse le débit moyen mesuré par iperf.", { params: { "Sortie de l'xApp": { "Ligne 1": "RIC Indication Received from " + NODE + ", KPM Report Style: 1", "Ligne 2": "--Metric: DRB.UEThpDl, Value: [28841.0]", "Ligne 3": "--Metric: RRU.PrbUsedDl, Value: [44]" } } }),
      e2x("SUBMGR", "ODU", "E2AP RIC SUBSCRIPTION DELETE REQUEST / RESPONSE", "12020 RIC_SUB_DEL_REQ", { path: ["XKPM", "SUBMGR", "E2T", "ODU"], desc: "Arrêtée par Ctrl-C, l'xApp supprime son abonnement : le DU cesse les rapports.", params: { E2AP: { "Procedure Code": "9 (RICsubscriptionDelete)", "RIC Request ID": "Requestor 1, Instance 1", "RAN Function ID": "2", "Réponse": "RICsubscriptionDeleteResponse" } } }),
    ],
  });

  /* =================================================================
   * 5. COMMANDE E2SM-RC : QUOTA DE PRB
   * ================================================================= */
  const CTRL = (max) => ({ E2AP: { "Procedure Code": "4 (RICcontrol)", "RIC Request ID": "Requestor 2, Instance 1", "RAN Function ID": "3 (E2SM-RC)", "RIC Control Ack Request": "ack" },
    "E2SM-RC Control Header": { "format": "1", "UE ID": "gNB-DU UE ID : gNB-CU UE F1AP ID 0", "RIC Style Type": "2 (Radio Resource Allocation Control)", "Control Action ID": "6 (Slice-level PRB quota)" },
    "E2SM-RC Control Message": { "RRM Policy Member": "PLMN 001-01, S-NSSAI SST 1", "Min PRB Policy Ratio": "0 %", "Max PRB Policy Ratio": max + " %", "Dedicated PRB Policy Ratio": "100 %" } });
  SIM.workflows.push({
    id: "5g-oran-rc", gen: "5G", topo: "5G-ORAN", category: "Open RAN",
    title: "Commande E2SM-RC — quota de PRB d'un UE (RIC Control), effet sur l'ordonnanceur du DU",
    description: "Pendant un téléchargement, une xApp limite à 20 % la part des 52 PRB que l'ordonnanceur du DU peut donner à l'UE (Control Style 2, action 6). Le DU acquitte ; quelques secondes plus tard, l'xApp KPM voit les PRB utilisés tomber de 44 à 9, et le débit baisser. Une seconde commande rétablit 100 %.",
    nodes: ["UE", "ODU", "CUUP", "UPF", "DN", "E2T", "XKPM", "XRC"],
    steps: [
      e2x("ODU", "XKPM", "E2AP RIC INDICATION (avant la commande)", "12050 RIC_INDICATION", { id: "rc-avant", desc: "L'xApp KPM est abonnée (voir « Surveillance E2SM-KPM ») : la cellule est chargée par l'UE.", params: { E2AP: { "RIC Indication SN": "31", "RIC Indication Type": "report" }, "E2SM-KPM": { "DRB.UEThpDl": "28 841 kbit/s", "RRU.PrbUsedDl": "44 (sur 52)" } } }),
      self("XRC", "xApp quota PRB : démarrage", "L'xApp est lancée avec le nœud, l'UE et le quota voulus ; elle charge le modèle E2SM-RC (10 à 20 s de démarrage).", { params: { "Ligne de commande": { "Commande": "python3 quota_prb_xapp.py --max_prb 20", "--e2_node_id": NODE, "--ran_func_id": "3", "--ue_id": "0", "Ports": "HTTP 8090, RMR 4560" } } }),
      e2x("XRC", "ODU", "E2AP RIC CONTROL REQUEST (quota 20 %)", "12040 RIC_CONTROL_REQ", { id: "rc-req", desc: "La commande fixe la part maximale des PRB que l'ordonnanceur peut donner à cet UE.", params: CTRL(20) }),
      self("ODU", "DU : ordonnanceur limité", "L'ordonnanceur MAC applique le quota dès les créneaux suivants : au plus 20 % des 52 PRB pour cet UE.", { params: { "Ordonnanceur (MAC)": { "UE": "C-RNTI 0x4601", "PRB max par créneau": "≈ 10 (20 % de 52)", "Délai d'application": "quelques ms" } } }),
      e2x("ODU", "XRC", "E2AP RIC CONTROL ACKNOWLEDGE", "12041 RIC_CONTROL_ACK", { id: "rc-ack", desc: "Le DU confirme : l'xApp affiche « Received RIC_CONTROL_ACK » et s'arrête.", params: { E2AP: { "Procedure Code": "4 (RICcontrol)", "RIC Request ID": "Requestor 2, Instance 1", "RAN Function ID": "3", "RIC Control Outcome": "succès" } } }),
      e2x("ODU", "XKPM", "E2AP RIC INDICATION (après la commande)", "12050 RIC_INDICATION", { id: "rc-apres", desc: "Moins de 5 s après l'acquittement, les PRB utilisés et le débit chutent.", params: { E2AP: { "RIC Indication SN": "36", "RIC Indication Type": "report" }, "E2SM-KPM": { "DRB.UEThpDl": "6 502 kbit/s", "RRU.PrbUsedDl": "9 (sur 52)" } } }),
      st("DN", "UE", "Plan usager : iperf limité", { id: "rc-iperf", iface: "NR-Uu ↔ F1-U ↔ N3 ↔ N6", proto: "GTPU", stack: "IP / GTP-U / UDP", path: ["DN", "UPF", "CUUP", "ODU", "UE"], desc: "Le téléchargement continue, mais plus lentement : l'UE reçoit moins de PRB.", params: { "iperf (par 10 s)": { "Avant (quota 100 %)": "4,6 à 4,9 Mbit/s", "Après (quota 20 %)": "0,5 à 1,3 Mbit/s", "ping": "0 % de perte" } } }),
      e2x("XRC", "ODU", "E2AP RIC CONTROL REQUEST / ACKNOWLEDGE (retour à 100 %)", "12040 / 12041", { desc: "Une seconde commande rétablit le quota : l'xApp KPM revoit 44 PRB.", params: CTRL(100) }),
    ],
  });

  /* =================================================================
   * 6. BOUCLE FERMÉE : POLITIQUE A1 → xApp → KPM → RC
   * ================================================================= */
  SIM.workflows.push({
    id: "5g-oran-boucle", gen: "5G", topo: "5G-ORAN", category: "Open RAN",
    title: "Boucle fermée — politique A1 du non-RT RIC, mesure KPM et commande RC par une xApp",
    description: "Le non-RT RIC (dans le SMO) fixe un objectif sans connaître le détail de la cellule : « un UE ne doit pas prendre plus de 20 % des PRB quand la cellule est chargée ». L'A1 Mediator remet la politique à l'xApp, qui s'abonne aux mesures KPM, détecte le dépassement et envoie elle-même la commande RC. Le non-RT RIC décide en plus d'une seconde, le near-RT RIC entre 10 ms et 1 s, l'ordonnanceur du DU à chaque créneau.",
    nodes: ["UE", "ODU", "E2T", "SUBMGR", "XRC", "A1M", "SMO"],
    steps: [
      rest("SMO", "A1M", "A1-P : PUT policytypes/21000/policies/cellule-chargee", { iface: "A1 (A1AP)", proto: "A1AP", stack: "HTTP / TCP — JSON (O-RAN.WG2.A1AP)", desc: "Le non-RT RIC crée une instance de politique du type 21000, déclaré par l'xApp à son démarrage.", params: { HTTP: { "Méthode": "PUT", "Chemin": "/A1-P/v2/policytypes/21000/policies/cellule-chargee" }, "Politique (JSON)": { "scope": "cellule NR-CGI " + NCI, "seuil_prb_cellule": "40 PRB", "quota_max_ue_pct": "20" } } }),
      rest("A1M", "SMO", "202 Accepted", { iface: "A1 (A1AP)", proto: "A1AP", stack: "HTTP / TCP — JSON", desc: "La politique est acceptée ; son application est asynchrone.", params: { HTTP: { ":status": "202" } } }),
      rmr("A1M", "XRC", "RMR A1_POLICY_REQ (20010)", { desc: "L'A1 Mediator transmet la politique à l'xApp qui gère ce type.", params: { RMR: { "Type de message": "20010 A1_POLICY_REQ", "policy_type_id": "21000", "policy_instance_id": "cellule-chargee", "operation": "CREATE" } } }),
      rmr("XRC", "A1M", "RMR A1_POLICY_RESP (20011)", { desc: "L'xApp confirme qu'elle applique la politique.", params: { RMR: { "Type de message": "20011 A1_POLICY_RESP", "status": "OK" } } }),
      e2x("SUBMGR", "ODU", "E2AP RIC SUBSCRIPTION REQUEST / RESPONSE (KPM)", "12010 / 12011", { path: ["XRC", "SUBMGR", "E2T", "ODU"], desc: "Pour appliquer la politique, l'xApp a besoin des mesures : elle s'abonne elle-même à E2SM-KPM.", params: { E2AP: { "RAN Function ID": "2 (E2SM-KPM)", "Action Definition": "RRU.PrbUsedDl, DRB.UEThpDl ; 1000 ms", "RIC Actions Admitted": "1" } } }),
      e2x("ODU", "XRC", "E2AP RIC INDICATION", "12050 RIC_INDICATION", { desc: "L'UE télécharge : la cellule dépasse le seuil de la politique.", params: { E2AP: { "RIC Indication Type": "report" }, "E2SM-KPM": { "RRU.PrbUsedDl": "44 (sur 52)", "DRB.UEThpDl": "28 841 kbit/s" } } }),
      self("XRC", "xApp : décision", "44 PRB > 40 : la politique impose de limiter l'UE à 20 %.", { params: { "Règle": { "Mesure": "RRU.PrbUsedDl = 44", "Seuil": "40", "Décision": "quota 20 % pour l'UE 0" } } }),
      e2x("XRC", "ODU", "E2AP RIC CONTROL REQUEST (quota 20 %)", "12040 RIC_CONTROL_REQ", { desc: "La commande est la même que celle envoyée à la main dans « Commande E2SM-RC ».", params: CTRL(20) }),
      e2x("ODU", "XRC", "E2AP RIC CONTROL ACKNOWLEDGE", "12041 RIC_CONTROL_ACK", { desc: "Le DU applique le quota.", params: { E2AP: { "RAN Function ID": "3", "RIC Control Outcome": "succès" } } }),
      e2x("ODU", "XRC", "E2AP RIC INDICATION (boucle vérifiée)", "12050 RIC_INDICATION", { desc: "La mesure suivante confirme l'effet : la cellule repasse sous le seuil.", params: { "E2SM-KPM": { "RRU.PrbUsedDl": "9 (sur 52)", "DRB.UEThpDl": "6 502 kbit/s" } } }),
      rest("SMO", "A1M", "A1-P : GET …/policies/cellule-chargee/status", { iface: "A1 (A1AP)", proto: "A1AP", stack: "HTTP / TCP — JSON", desc: "Le non-RT RIC vérifie que la politique est appliquée.", params: { HTTP: { "Réponse": "200 OK" }, "Status": { "instance_status": "IN EFFECT", "has_been_deleted": "false" } } }),
    ],
  });
  /* =================================================================
   * 7. ÉCONOMIE D'ÉNERGIE : VEILLE ET RÉVEIL D'UNE CELLULE DE CAPACITÉ (module M16)
   * Une cellule de capacité (le DU du TP) est superposée à une cellule de couverture
   * (gNB voisin). La nuit, une rApp du SMO l'endort par O1 ; le CU la désactive par
   * F1AP et prévient le voisin par XnAP. Le réveil vient de la rApp (prévision) ou
   * du voisin (Cell Activation Request). srsRAN n'a pas ces procédures : dans le TP
   * réel, la veille arrête le CU et le DU (docs/tp-energie).
   * Références : TS 38.300 § 15.4 (économie d'énergie), 38.473 (F1AP gNB-CU
   * Configuration Update), 38.423 (XnAP NG-RAN Node Configuration Update, Cell
   * Activation), 28.310 et 28.541 (gestion de l'économie d'énergie, O1), 3GPP TR
   * 38.864 (modèle de puissance) ; O-RAN.WG1 (cas d'usage Network Energy Saving).
   * ================================================================= */
  const o1 = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ iface: "O1 (NETCONF / VES)", proto: "O1", stack: "NETCONF sur SSH (YANG 3GPP TS 28.541) — notifications VES (HTTP / JSON)" }, o));
  const xn = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ iface: "Xn (XnAP)", proto: "XNAP", stack: "SCTP 38422 / XnAP (TS 38.423)" }, o));
  const NCI_COUV = "0x0006A0001 (gNB 424, cellule 1)";
  const CELLULE = "NR CGI 001-01 / " + NCI + ", PCI 1";

  SIM.variantes = Object.assign(SIM.variantes || {}, {
    "Réveil": { libelle: "Déclencheur du réveil de la cellule", options: ["Prévision de la rApp (O1)", "Demande de la cellule voisine (Xn)"], defaut: "Prévision de la rApp (O1)" },
  });
  const PAR_RAPP = { "Demande de la cellule voisine (Xn)": { omit: true } };
  const PAR_VOISIN = { "Prévision de la rApp (O1)": { omit: true } };

  SIM.topologies["5G-ORAN-ES"] = {
    label: "Open RAN — économie d'énergie : cellule de capacité (O-DU, O-CU), cellule de couverture voisine, near-RT RIC, SMO et rApp énergie",
    w: 1100, h: 440,
    nodes: {
      UE:    { label: "UE",                sub: "abonné de nuit",                   x: 60,   y: 330, info: "UE" },
      ODU:   { label: "O-DU",              sub: "cellule de capacité (PCI 1)",     x: 260,  y: 210, info: "ODU" },
      GNBCV: { label: "gNB couverture",    sub: "cellule voisine (PCI 7)",         x: 260,  y: 380, info: "GNBCV" },
      CUCP:  { label: "O-CU-CP",           sub: "RRC, décision de veille",         x: 500,  y: 290, info: "OCUCP" },
      AMF:   { label: "AMF",               sub: "Access & Mobility",               x: 740,  y: 380, info: "AMF" },
      E2T:   { label: "E2 Termination",    sub: "near-RT RIC",                     x: 500,  y: 70,  info: "E2T" },
      XKPM:  { label: "xApp KPM",          sub: "mesures de charge",               x: 740,  y: 70,  info: "XKPM" },
      SMO:   { label: "SMO / non-RT RIC",  sub: "rApp économie d'énergie",         x: 980,  y: 210, info: "SMOES" },
    },
    links: [
      { a: "UE", b: "ODU", iface: "NR-Uu" },
      { a: "UE", b: "GNBCV", iface: "NR-Uu" },
      { a: "ODU", b: "CUCP", iface: "F1-C (F1AP)" },
      { a: "GNBCV", b: "CUCP", iface: "Xn (XnAP)" },
      { a: "CUCP", b: "AMF", iface: "N2 (NGAP)" },
      { a: "GNBCV", b: "AMF", iface: "N2 (NGAP)" },
      { a: "ODU", b: "E2T", iface: "E2 (E2AP)" },
      { a: "E2T", b: "XKPM", iface: "RMR (messagerie du RIC)" },
      { a: "XKPM", b: "SMO", iface: "O1 (NETCONF / VES)" },
      { a: "SMO", b: "CUCP", iface: "O1 (NETCONF / VES)" },
    ],
  };

  Object.assign(SIM.nodeInfo, {
    GNBCV: { title: "gNB de couverture — cellule voisine", text: "Cellule basse fréquence, à grande portée, qui reste toujours allumée : elle garantit la couverture quand la cellule de capacité dort. Elle est reliée au CU de la cellule de capacité par Xn : elle apprend qu'elle a été désactivée (Deactivation Indication) et peut demander son réveil (Cell Activation Request) si elle se charge.", specs: "TS 38.300 § 15.4, 38.423" },
    SMOES: { title: "SMO / non-RT RIC — rApp d'économie d'énergie", text: "Application du non-RT RIC qui suit la charge des cellules (mesures remontées par O1 ou par les xApps), prévoit les heures creuses et décide d'endormir ou de réveiller une cellule de capacité. Elle agit par O1 sur l'attribut energySavingControl de la cellule (gestion centralisée de l'économie d'énergie, TS 28.310). Dans le TP réel, c'est veille.py.", specs: "TS 28.310, 28.541 ; O-RAN.WG1, WG2" },
  });
  Object.assign(SIM.ifaceInfo, {
    "O1 (NETCONF / VES)": "SMO ↔ fonctions du RAN (O-CU, O-DU) : gestion et configuration. NETCONF / YANG pour écrire les attributs (modèle 3GPP TS 28.541, par exemple energySavingControl d'une cellule), notifications VES en JSON pour remonter les changements d'état et les mesures. Interface O-RAN (WG10).",
  });

  SIM.workflows.push({
    id: "5g-oran-es-veille", gen: "5G", topo: "5G-ORAN-ES", category: "Open RAN",
    title: "Économie d'énergie — mise en veille d'une cellule de capacité : rApp (O1), F1AP gNB-CU Configuration Update, XnAP Deactivation Indication",
    description: "À 01:30, la cellule de capacité ne sert plus personne et la prévision de la rApp annonce une charge nulle jusqu'au matin. La rApp vérifie ses garde-fous (aucun UE en mode connecté, cellule de couverture disponible, veille assez longue) et demande par O1 l'économie d'énergie. Le CU désactive la cellule dans le DU (F1AP), prévient la cellule voisine (XnAP) et confirme au SMO. La cellule n'émet plus ni SSB ni SIB1 : l'amplificateur peut s'éteindre.",
    nodes: ["UE", "ODU", "GNBCV", "CUCP", "E2T", "XKPM", "SMO"],
    steps: [
      e2x("ODU", "XKPM", "E2AP RIC INDICATION (charge de nuit)", "12050 RIC_INDICATION", { id: "es-kpm", path: ["ODU", "E2T", "XKPM"], desc: "Les mesures de la cellule de capacité sont nulles depuis 40 min.", params: { E2AP: { "RIC Indication Type": "report", "RIC Indication SN": "8 412" }, "E2SM-KPM": { "RRU.PrbUsedDl": "0 (sur 52)", "DRB.UEThpDl": "0 kbit/s", "RRC.ConnMean": "0", "Période": "01:29:00 – 01:30:00" } } }),
      o1("XKPM", "SMO", "O1 VES : rapport de mesures (fichier PM)", { desc: "Les mesures remontent au SMO, qui garde l'historique (le TP AIOps, M14, y a appris la prévision de la charge).", params: { VES: { "domain": "measurement", "sourceName": "gnbd_001_001_00019b_0", "PrbUsedDl moyen (15 min)": "0 %", "RRC.ConnMean": "0" } } }),
      self("SMO", "rApp énergie : décision de veille", "La prévision et les garde-fous autorisent la veille.", { id: "es-decision", params: { "rApp économie d'énergie": { "Charge prévue 01:30 – 06:00": "0 % (profil appris sur 28 nuits)", "Garde-fou 1 — UE connectés": "0 (RRC_CONNECTED) : OK", "Garde-fou 2 — couverture": "cellule PCI 7 en service, charge 6 % : OK", "Garde-fou 3 — durée": "4 h 30 prévues ≥ 30 min minimum : OK", "Réveil programmé": "05:45 (reprise prévue 06:00, temps de réveil mesuré 4 min, marge 11 min)" } } }),
      o1("SMO", "CUCP", "O1 NETCONF <edit-config> energySavingControl = toBeEnergySaving", { id: "es-o1", desc: "La rApp écrit l'attribut de gestion de la cellule (gestion centralisée de l'économie d'énergie, TS 28.310).", params: { NETCONF: { "Opération": "edit-config (datastore running)", "Objet géré": "ManagedElement=site-campus, GNBCUCPFunction=1, NRCellCU=1", "CESManagementFunction.energySavingControl": "toBeEnergySaving", "Session": "SSH, port 830" } } }),
      self("CUCP", "CU : vérifications avant désactivation", "Le CU contrôle à son tour qu'aucun UE n'est servi ; s'il en restait, il les transférerait d'abord vers la cellule de couverture (handover Xn).", { params: { "CU-CP": { "UE en RRC_CONNECTED sur PCI 1": "0", "UE en RRC_INACTIVE ancrés": "0", "Cellule de repli": "PCI 7 (gNB 424), même zone TAC 0x000001" } } }),
      f1("CUCP", "ODU", "F1AP GNB-CU CONFIGURATION UPDATE (Cells to be Deactivated)", { id: "es-f1", desc: "Le CU demande au DU d'arrêter la cellule.", params: { F1AP: { "Procedure Code": "20 (gNBCUConfigurationUpdate)", "Transaction ID": "17", "Cells to be Deactivated List": { "NR CGI": "001-01 / " + NCI } } } }),
      f1("ODU", "CUCP", "F1AP GNB-CU CONFIGURATION UPDATE ACKNOWLEDGE", { id: "es-f1ack", desc: "Le DU a arrêté la cellule.", params: { F1AP: { "Transaction ID": "17", "Cells Failed to be Activated List": "vide" } } }),
      self("ODU", "DU : cellule désactivée, radio en sommeil", "Plus de SSB ni de SIB1 : la cellule disparaît pour les UE. Le DU peut couper l'amplificateur et garder le reste au chaud pour un réveil rapide.", { params: { "O-DU / O-RU": { "Cellule PCI 1": "désactivée (F1 et E2 restent établis)", "SSB, SIB1": "plus émis", "Amplificateur": "coupé", "Puissance (modèle EARTH, 3 secteurs)": "≈ 390 W → ≈ 225 W (veille)" } } }),
      xn("CUCP", "GNBCV", "XnAP NG-RAN NODE CONFIGURATION UPDATE (Deactivation Indication)", { id: "es-xn", desc: "Le CU prévient la cellule voisine : elle ne doit plus proposer de transfert vers PCI 1, et peut demander son réveil.", params: { XnAP: { "Procedure Code": "9 (NGRANnodeConfigurationUpdate)", "Served Cells To Modify": { "Old NR CGI": "001-01 / " + NCI, "Deactivation Indication": "deactivated" } } } }),
      xn("GNBCV", "CUCP", "XnAP NG-RAN NODE CONFIGURATION UPDATE ACKNOWLEDGE", { desc: "La voisine retire PCI 1 de ses candidats de transfert.", params: { XnAP: { "Résultat": "succès" } } }),
      o1("CUCP", "SMO", "O1 VES : notifyAttributeValueChanges energySavingState = isEnergySaving", { id: "es-notif", desc: "Le CU confirme l'état au SMO ; la rApp commence à compter l'énergie économisée.", params: { VES: { "domain": "notification", "changeIdentifier": "NRCellCU=1", "energySavingState": "isEnergySaving", "eventTime": "01:30:14" } } }),
    ],
  });

  SIM.workflows.push({
    id: "5g-oran-es-reveil", gen: "5G", topo: "5G-ORAN-ES", category: "Open RAN",
    title: "Économie d'énergie — réveil d'une cellule de capacité : par la rApp (O1) ou par la cellule voisine (XnAP Cell Activation)",
    description: "Le matin, la cellule de capacité doit être en service avant que la demande ne reprenne. Le réveil vient soit de la rApp, qui l'a programmé d'après sa prévision (O1), soit de la cellule de couverture, qui se charge et demande l'activation par Xn. Le CU réactive la cellule dans le DU (F1AP) ; elle émet de nouveau SSB et SIB1, et les UE peuvent y être transférés. Choisissez le déclencheur avec le sélecteur de variante.",
    nodes: ["UE", "ODU", "GNBCV", "CUCP", "E2T", "XKPM", "SMO"],
    steps: [
      self("SMO", "rApp énergie : réveil programmé", "05:45 : la prévision annonce la reprise à 06:00 ; la rApp réveille la cellule avec la marge prévue.", { id: "rv-decision", params: { "rApp économie d'énergie": { "Reprise prévue": "06:00", "Temps de réveil mesuré": "4 min (amplificateur, puis cellule)", "Heure de réveil": "05:45" } }, variants: PAR_RAPP }),
      o1("SMO", "CUCP", "O1 NETCONF <edit-config> energySavingControl = toBeNotEnergySaving", { id: "rv-o1", desc: "La rApp demande la fin de l'économie d'énergie.", params: { NETCONF: { "Opération": "edit-config", "Objet géré": "NRCellCU=1", "CESManagementFunction.energySavingControl": "toBeNotEnergySaving" } }, variants: PAR_RAPP }),
      self("GNBCV", "Cellule de couverture : surcharge", "05:20 : un événement imprévu charge la cellule de couverture au-delà de son seuil.", { id: "rv-surcharge", params: { "gNB 424, PCI 7": { "PRB occupés": "88 % (seuil d'activation 70 %)", "UE en RRC_CONNECTED": "41" } }, variants: PAR_VOISIN }),
      xn("GNBCV", "CUCP", "XnAP CELL ACTIVATION REQUEST", { id: "rv-xnreq", desc: "La voisine demande le réveil de la cellule de capacité qu'elle sait désactivée.", params: { XnAP: { "Procedure Code": "11 (cellActivation)", "Served Cells To Activate": { "NR CGI": "001-01 / " + NCI } } }, variants: PAR_VOISIN }),
      f1("CUCP", "ODU", "F1AP GNB-CU CONFIGURATION UPDATE (Cells to be Activated)", { id: "rv-f1", desc: "Le CU demande au DU de remettre la cellule en service.", params: { F1AP: { "Procedure Code": "20 (gNBCUConfigurationUpdate)", "Transaction ID": "18", "Cells to be Activated List": { "NR CGI": "001-01 / " + NCI, "NR PCI": "1" } } } }),
      self("ODU", "DU : réveil de la radio", "L'amplificateur est rallumé et stabilisé avant que la cellule ne réémette.", { id: "rv-radio", params: { "O-DU / O-RU": { "Amplificateur": "rallumé, stable après 3 min 40 s", "SSB, SIB1": "émis de nouveau", "Puissance (modèle EARTH)": "≈ 225 W → ≈ 390 W à vide" } } }),
      f1("ODU", "CUCP", "F1AP GNB-CU CONFIGURATION UPDATE ACKNOWLEDGE", { id: "rv-f1ack", desc: "Le DU confirme : la cellule est en service.", params: { F1AP: { "Transaction ID": "18", "Cells Failed to be Activated List": "vide" } } }),
      f1("ODU", "CUCP", "F1AP GNB-DU CONFIGURATION UPDATE (Cells Status)", { id: "rv-statut", desc: "Le DU annonce l'état de la cellule.", params: { F1AP: { "Procedure Code": "7 (gNBDUConfigurationUpdate)", "Cells Status List": { "NR CGI": "001-01 / " + NCI, "Service Status": "in-service" } } } }),
      xn("CUCP", "GNBCV", "XnAP CELL ACTIVATION RESPONSE", { desc: "La voisine apprend que la cellule est active ; elle peut y transférer des UE.", params: { XnAP: { "Activated Served Cells": "001-01 / " + NCI } }, variants: { "Prévision de la rApp (O1)": { msg: "XnAP NG-RAN NODE CONFIGURATION UPDATE (cellule réactivée)", params: { XnAP: { "Served Cells To Modify": { "Old NR CGI": "001-01 / " + NCI, "Deactivation Indication": "absent (cellule active)" } } } } } }),
      o1("CUCP", "SMO", "O1 VES : notifyAttributeValueChanges energySavingState = isNotEnergySaving", { id: "rv-notif", desc: "Le SMO enregistre la fin de la veille et sa durée.", params: { VES: { "domain": "notification", "changeIdentifier": "NRCellCU=1", "energySavingState": "isNotEnergySaving", "Durée de la veille": "4 h 15 min" } } }),
      e2x("ODU", "XKPM", "E2AP RIC INDICATION (reprise)", "12050 RIC_INDICATION", { id: "rv-kpm", path: ["ODU", "E2T", "XKPM"], desc: "Les mesures reprennent : la cellule sert de nouveau du trafic.", params: { "E2SM-KPM": { "RRU.PrbUsedDl": "9 (sur 52)", "DRB.UEThpDl": "4 210 kbit/s", "RRC.ConnMean": "3" } } }),
    ],
  });
})();
