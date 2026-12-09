/* =====================================================================
 * workflows_slicing.js — Network slicing 5G
 * Sélection des tranches à l'enregistrement (NSSF, réallocation d'AMF),
 * PDU Session sur une tranche URLLC (SMF et UPF propres à la tranche),
 * authentification propre à la tranche (NSSAA / NSSAAF / AAA),
 * contrôle d'admission par quota (NSACF).
 * Références : TS 23.501 §5.15 (slicing), 23.502 §4.2.2.2.3 (réallocation
 *              d'AMF), §4.2.9 (NSSAA), §4.2.11 (NSAC), TS 29.531 (Nnssf),
 *              29.526 (Nnssaaf), 29.536 (Nnsacf), 24.501 (NSSAI, causes),
 *              TS 23.503 (URSP)
 * Tranches : eMBB = SST 1 ; URLLC = SST 2, SD 000010 ; MIoT = SST 3 ;
 *            tranche d'entreprise = SST 1, SD 00E001 ;
 *            tranche événementielle = SST 1, SD 000501.
 * ===================================================================== */
(function () {
  "use strict";
  const SIM = (window.SIM = window.SIM || { topologies: {}, workflows: [], tps: [], nodeInfo: {}, ifaceInfo: {} });
  const st = (from, to, msg, o = {}) => Object.assign({ from, to, msg }, o);
  const self = (node, msg, desc, o = {}) => Object.assign({ from: node, to: node, msg, proto: "INTERNAL", iface: "Traitement interne", desc }, o);
  const sbi = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ proto: "HTTP2", stack: "HTTP/2 / TLS / TCP — SBI (JSON)" }, o));
  const nas5 = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ iface: from === "UE" ? "NR-Uu / N2" : "N2 / NR-Uu", proto: "NAS-5GMM",
    stack: from === "UE" ? "RRC / NGAP Uplink NAS Transport / 5GMM (TS 24.501)" : "NGAP Downlink NAS Transport / RRC / 5GMM (TS 24.501)",
    path: from === "UE" ? ["UE", "GNB", to] : [from, "GNB", "UE"] }, o));

  const SUPI = "imsi-001010123456789", GPSI = "msisdn-99970112233";
  const EMBB = "SST 1", URLLC = "SST 2, SD 000010", MIOT = "SST 3", ENTR = "SST 1, SD 00E001", EVT = "SST 1, SD 000501";
  const TAI = "001-01-0x000101";

  /* ---------------- Variantes ---------------- */
  SIM.variantes = Object.assign(SIM.variantes || {}, {
    "Sélection de l'AMF": { libelle: "AMF initiale", options: ["AMF compatible", "Réallocation d'AMF"], defaut: "AMF compatible" },
    "NSSAA": { libelle: "Authentification de la tranche", options: ["NSSAA réussie", "NSSAA en échec"], defaut: "NSSAA réussie" },
    "Quota de tranche": { libelle: "Quota de la tranche", options: ["Quota disponible", "Quota atteint"], defaut: "Quota disponible" },
  });
  const REALLOC = (o) => ({ "Réallocation d'AMF": o });
  const REALLOC_SEUL = { "AMF compatible": { omit: true } };
  const ECHEC = (o) => ({ "NSSAA en échec": o });
  const ATTEINT = (o) => ({ "Quota atteint": o });
  const DISPO_SEUL = { "Quota atteint": { omit: true } };
  const ATTEINT_SEUL = { "Quota disponible": { omit: true } };

  /* =================================================================
   * TOPOLOGIE
   * ================================================================= */
  SIM.topologies["5G-SLICE"] = {
    label: "5GC — Network slicing : NSSF, NSSAAF, NSACF, SMF / UPF par tranche",
    w: 1300, h: 500,
    nodes: {
      UE:     { label: "UE",               sub: "URSP : appli → tranche", x: 50,   y: 250, info: "UE" },
      GNB:    { label: "gNodeB",           sub: "Ressources par tranche", x: 185,  y: 250, info: "GNB" },
      AMF:    { label: "AMF (jeu 1)",      sub: "eMBB, MIoT",             x: 360,  y: 130, info: "AMF" },
      AMF2:   { label: "AMF (jeu 2)",      sub: "eMBB, URLLC",            x: 360,  y: 270, info: "AMF" },
      UPF_U:  { label: "UPF edge",         sub: "Tranche URLLC (usine)",  x: 360,  y: 420, info: "UPF" },
      MEC:    { label: "Application locale", sub: "Pilotage des robots",  x: 185,  y: 420, info: "MEC" },
      NSSF:   { label: "NSSF",             sub: "Sélection des tranches", x: 560,  y: 40,  info: "NSSF" },
      NRF:    { label: "NRF",              sub: "NF Repository",          x: 760,  y: 40,  info: "NRF" },
      AUSF:   { label: "AUSF",             sub: "Authentication Server",  x: 960,  y: 40,  info: "AUSF" },
      UDM:    { label: "UDM",              sub: "Tranches souscrites",    x: 1160, y: 40,  info: "UDM" },
      NSACF:  { label: "NSACF",            sub: "Quotas par tranche",     x: 560,  y: 160, info: "NSACF" },
      PCF:    { label: "PCF",              sub: "Policy Control",         x: 960,  y: 160, info: "PCF" },
      NSSAAF: { label: "NSSAAF",           sub: "Auth. de tranche",       x: 1160, y: 160, info: "NSSAAF" },
      AAA:    { label: "AAA-S entreprise", sub: "Serveur EAP du client",  x: 1160, y: 290, info: "AAA" },
      SMF_E:  { label: "SMF eMBB",         sub: "SST 1",                  x: 760,  y: 290, info: "SMF" },
      SMF_U:  { label: "SMF URLLC",        sub: "SST 2, SD 000010",       x: 560,  y: 290, info: "SMF" },
      UPF_E:  { label: "UPF central",      sub: "Tranche eMBB",           x: 760,  y: 420, info: "UPF" },
      DN:     { label: "DN",               sub: "Internet (N6)",          x: 960,  y: 420, info: "PDN" },
    },
    links: [
      { a: "UE", b: "GNB", iface: "NR-Uu" },
      { a: "GNB", b: "AMF", iface: "N2 (NGAP)" },
      { a: "GNB", b: "AMF2", iface: "N2 (NGAP)" },
      { a: "GNB", b: "UPF_U", iface: "N3" },
      { a: "GNB", b: "UPF_E", iface: "N3" },
      { a: "UPF_U", b: "MEC", iface: "N6" },
      { a: "UPF_E", b: "DN", iface: "N6" },
      { a: "AMF", b: "AMF2", iface: "N14 (Namf)" },
      { a: "AMF", b: "NSSF", iface: "N22 (Nnssf)" },
      { a: "AMF2", b: "NSSF", iface: "N22 (Nnssf)" },
      { a: "AMF", b: "NRF", iface: "Nnrf" },
      { a: "AMF", b: "AUSF", iface: "N12 (Nausf)" },
      { a: "AMF", b: "UDM", iface: "N8 (Nudm)" },
      { a: "AMF2", b: "UDM", iface: "N8 (Nudm)" },
      { a: "AMF", b: "NSACF", iface: "Nnsacf" },
      { a: "AMF", b: "NSSAAF", iface: "N58 (Nnssaaf)" },
      { a: "NSSAAF", b: "AAA", iface: "AAA (EAP)" },
      { a: "AMF", b: "SMF_E", iface: "N11 (Nsmf)" },
      { a: "AMF", b: "SMF_U", iface: "N11 (Nsmf)" },
      { a: "SMF_U", b: "NSACF", iface: "Nnsacf" },
      { a: "SMF_E", b: "NSACF", iface: "Nnsacf" },
      { a: "SMF_U", b: "UDM", iface: "N10 (Nudm)" },
      { a: "SMF_U", b: "PCF", iface: "N7 (Npcf)" },
      { a: "SMF_E", b: "PCF", iface: "N7 (Npcf)" },
      { a: "SMF_U", b: "UPF_U", iface: "N4 (PFCP)" },
      { a: "SMF_E", b: "UPF_E", iface: "N4 (PFCP)" },
    ],
  };

  Object.assign(SIM.nodeInfo, {
    NSSF: { title: "NSSF — Network Slice Selection Function", text: "Choisit les tranches de réseau autorisées pour un UE (Allowed NSSAI) à partir des tranches demandées, souscrites et disponibles dans la zone de suivi. Si l'AMF qui a reçu l'UE ne sert pas toutes ces tranches, elle désigne le jeu d'AMF qui convient (réallocation).", specs: "TS 23.501 §6.2.14, TS 29.531" },
    NSSAAF: { title: "NSSAAF — Network Slice-Specific Authentication and Authorization Function", text: "Relais entre l'AMF et le serveur AAA d'un tiers (entreprise, fournisseur de service) pour authentifier l'utilisateur sur une tranche, en EAP, en plus de l'authentification de l'abonné par l'opérateur.", specs: "TS 23.502 §4.2.9, TS 29.526" },
    AAA: { title: "AAA-S — serveur d'authentification du tiers", text: "Serveur RADIUS ou Diameter de l'entreprise qui utilise la tranche : il authentifie ses propres équipements (EAP-TLS, certificats) et peut révoquer leur accès à tout moment.", specs: "TS 23.502 §4.2.9, RFC 3748 (EAP), RFC 5216 (EAP-TLS)" },
    NSACF: { title: "NSACF — Network Slice Admission Control Function", text: "Compte, pour chaque tranche soumise à quota, le nombre d'UE enregistrés (pour l'AMF) et de PDU Sessions (pour le SMF) et refuse l'admission quand le maximum est atteint.", specs: "TS 23.501 §5.15.11, TS 29.536" },
    MEC: { title: "Application locale (edge / MEC)", text: "Serveur d'application installé près des antennes, derrière un UPF local : le trafic ne remonte pas jusqu'au cœur central, d'où une latence de quelques millisecondes.", specs: "TS 23.548, ETSI MEC" },
  });
  Object.assign(SIM.ifaceInfo, {
    "N22 (Nnssf)": "AMF ↔ NSSF : Nnssf_NSSelection (tranches autorisées, jeu d'AMF cible) et Nnssf_NSSAIAvailability.",
    "N58 (Nnssaaf)": "AMF ↔ NSSAAF : Nnssaaf_NSSAA_Authenticate, transport des messages EAP de l'authentification de tranche.",
    "AAA (EAP)": "NSSAAF ↔ serveur AAA du tiers : RADIUS ou Diameter (EAP), éventuellement par un proxy AAA.",
    "Nnsacf": "AMF ou SMF ↔ NSACF : Nnsacf_NSAC_NumOfUEsUpdate et NumOfPDUsUpdate (contrôle d'admission par quota).",
  });

  /* =================================================================
   * 1. ENREGISTREMENT AVEC SÉLECTION DES TRANCHES
   * ================================================================= */
  const AMF_V = (o) => REALLOC(Object.assign({ from: "AMF2" }, o));
  SIM.workflows.push({
    id: "5g-slice-reg", gen: "5G", topo: "5G-SLICE", category: "Network slicing",
    title: "Enregistrement avec sélection des tranches — Requested / Allowed / Rejected NSSAI, NSSF, réallocation d'AMF",
    description: "Le UE demande trois tranches (eMBB, URLLC, MIoT). L'AMF lit les tranches souscrites à l'UDM et interroge la NSSF, qui décide des tranches autorisées : MIoT n'est pas souscrite et sera rejetée. Variante « Réallocation d'AMF » : l'AMF choisie par le gNodeB ne sert pas la tranche URLLC ; la NSSF désigne un autre jeu d'AMF et la demande y est réacheminée par le gNodeB.",
    nodes: ["UE", "GNB", "AMF", "AUSF", "UDM", "NSSF"],
    steps: [
      st("UE", "AMF", "RRC SETUP COMPLETE → NGAP INITIAL UE MESSAGE [Registration Request]", { id: "sl-req", iface: "NR-Uu / N2", proto: "NGAP", stack: "RRC / NGAP / 5GMM (TS 24.501)", path: ["UE", "GNB", "AMF"],
        desc: "Le UE annonce les tranches qu'il souhaite (Requested NSSAI). Le gNodeB s'en sert aussi pour choisir une AMF.",
        params: { RRC: { "s-NSSAI-List": "SST 1 ; SST 2/000010 ; SST 3" }, "NAS-5GMM": { "5GS registration type": "initial registration", "5GS mobile identity": "SUCI", "Requested NSSAI": { "1": EMBB + " (eMBB)", "2": URLLC + " (URLLC)", "3": MIOT + " (MIoT)" } }, NGAP: { "AMF choisie par le gNodeB": "jeu d'AMF 1 (configuration de la cellule)" } } }),
      sbi("AMF", "AUSF", "Authentification 5G-AKA + sécurité NAS (résumé)", { iface: "N12 (Nausf)", path: ["AMF", "AUSF", "UDM"], desc: "Authentification de l'abonné par l'opérateur, comme pour tout enregistrement (voir le workflow « 5G Initial Registration »).", params: { "Résultat": { "authResult": "AUTHENTICATION_SUCCESS", "SUPI": SUPI, "Sécurité NAS": "NEA2 / NIA2" } } }),
      sbi("AMF", "UDM", "Nudm_SDM_Get (nssai)", { iface: "N8 (Nudm)", desc: "L'AMF lit les tranches souscrites de l'abonné.", params: { HTTP2: { ":method": "GET", ":path": "/nudm-sdm/v2/" + SUPI + "/nssai" } } }),
      sbi("UDM", "AMF", "200 OK (Nssai)", { iface: "N8 (Nudm)", desc: "L'abonné a souscrit eMBB (tranche par défaut) et URLLC, pas MIoT.", params: { HTTP2: { ":status": "200" }, "Nssai": { "defaultSingleNssais": EMBB, "singleNssais": URLLC } } }),
      self("AMF", "AMF : tranches demandées, souscrites et servies", "MIoT est demandée mais pas souscrite. L'AMF consulte la NSSF pour savoir quelles tranches autoriser dans cette zone et si elle peut les servir.", { params: { AMF: { "Demandées et souscrites": EMBB + " ; " + URLLC, "Demandée, non souscrite": MIOT, "Tranches servies par cette AMF": EMBB + ", " + URLLC + ", " + MIOT } },
        variants: REALLOC({ params: { AMF: { "Demandées et souscrites": EMBB + " ; " + URLLC, "Demandée, non souscrite": MIOT, "Tranches servies par cette AMF": EMBB + ", " + MIOT + " (pas URLLC)" } } }) }),
      sbi("AMF", "NSSF", "Nnssf_NSSelection_Get (enregistrement)", { iface: "N22 (Nnssf)", desc: "Demande de sélection des tranches pour cet enregistrement.", params: { HTTP2: { ":method": "GET", ":path": "/nnssf-nsselection/v2/network-slice-information?nf-type=AMF&nf-id=amf-set1-01" }, "sliceInfoRequestForRegistration": { "subscribedNssai": EMBB + " (défaut) ; " + URLLC, "requestedNssai": EMBB + " ; " + URLLC + " ; " + MIOT, "tai": TAI } } }),
      sbi("NSSF", "AMF", "200 OK (AuthorizedNetworkSliceInfo)", { id: "sl-nssf", iface: "N22 (Nnssf)", desc: "Les deux tranches souscrites sont disponibles dans cette zone ; l'AMF actuelle peut les servir.", params: { HTTP2: { ":status": "200" }, "AuthorizedNetworkSliceInfo": { "allowedNssaiList": EMBB + " ; " + URLLC, "configuredNssai": EMBB + " ; " + URLLC } },
        variants: REALLOC({ desc: "Les deux tranches sont autorisées, mais l'AMF actuelle ne sert pas URLLC : la NSSF désigne le jeu d'AMF qui sert toutes les tranches autorisées.", params: { HTTP2: { ":status": "200" }, "AuthorizedNetworkSliceInfo": { "allowedNssaiList": EMBB + " ; " + URLLC, "targetAmfSet": "001-01 / région 0x01 / jeu 0x002", "nrfAmfSet": "https://nrf01.5gc.mnc001.mcc001.3gppnetwork.org" } } }) }),
      sbi("AMF", "NRF", "Nnrf_NFDiscovery (AMF du jeu 2)", { iface: "Nnrf", desc: "L'AMF cherche les AMF du jeu cible.", params: { HTTP2: { ":method": "GET", ":path": "/nnrf-disc/v1/nf-instances?target-nf-type=AMF&amf-set-id=002&amf-region-id=01" }, "SearchResult": { "nfInstances": "amf-set2-01, amf-set2-02" } }, variants: REALLOC_SEUL }),
      st("AMF", "AMF2", "NGAP REROUTE NAS REQUEST", { id: "sl-reroute", iface: "N2 (NGAP)", proto: "NGAP", stack: "SCTP / NGAP (TS 38.413)", path: ["AMF", "GNB", "AMF2"], desc: "Pas de lien direct utilisé : l'AMF renvoie le Registration Request au gNodeB, qui le transmet à une AMF du jeu 2 (réallocation par le RAN).", params: { NGAP: { "Procedure Code": "RerouteNASRequest", "AMF Set ID": "0x002", "Allowed NSSAI": EMBB + " ; " + URLLC, "NGAP message": "InitialUEMessage d'origine (Registration Request)" } }, variants: REALLOC_SEUL }),
      sbi("AMF2", "AMF", "Namf_Communication_UEContextTransfer", { iface: "N14 (Namf)", desc: "La nouvelle AMF récupère le contexte de sécurité établi par la première : pas de nouvelle authentification.", params: { HTTP2: { ":method": "POST", ":path": "/namf-comm/v1/ue-contexts/5g-guti-…/transfer" }, "UeContextTransferRspData": { "ueContext": "SUPI, contexte de sécurité NAS (KAMF)" } }, variants: REALLOC_SEUL }),
      sbi("AMF", "UDM", "Nudm_UECM_Registration (amf-3gpp-access)", { iface: "N8 (Nudm)", desc: "L'AMF qui sert le UE s'enregistre auprès de l'UDM.", params: { HTTP2: { ":method": "PUT", ":path": "/nudm-uecm/v1/" + SUPI + "/registrations/amf-3gpp-access" }, "Amf3GppAccessRegistration": { "amfInstanceId": "amf-set1-01", "guami": "001-01 / 0x01 / 0x001 / 0" } },
        variants: AMF_V({ path: ["AMF2", "UDM"], params: { HTTP2: { ":method": "PUT", ":path": "/nudm-uecm/v1/" + SUPI + "/registrations/amf-3gpp-access" }, "Amf3GppAccessRegistration": { "amfInstanceId": "amf-set2-01", "guami": "001-01 / 0x01 / 0x002 / 0" } } }) }),
      nas5("AMF", "UE", "REGISTRATION ACCEPT", { id: "sl-accept", desc: "Le UE apprend quelles tranches il peut utiliser ici, et pourquoi MIoT est refusée.", params: { "NAS-5GMM": { "5G-GUTI": "001-01 / 0x01 / 0x001 / … / 5G-TMSI 0xC0A80117", "Allowed NSSAI": EMBB + " ; " + URLLC, "Rejected NSSAI": MIOT + " — cause 0 : S-NSSAI not available in the current PLMN", "Configured NSSAI": EMBB + " ; " + URLLC } },
        variants: AMF_V({ path: ["AMF2", "GNB", "UE"], params: { "NAS-5GMM": { "5G-GUTI": "001-01 / 0x01 / 0x002 / … / 5G-TMSI 0xC0A90234 (nouvelle AMF)", "Allowed NSSAI": EMBB + " ; " + URLLC, "Rejected NSSAI": MIOT + " — cause 0 : S-NSSAI not available in the current PLMN", "Configured NSSAI": EMBB + " ; " + URLLC } } }) }),
      nas5("UE", "AMF", "REGISTRATION COMPLETE", { desc: "Le UE confirme son nouveau 5G-GUTI.", params: { "NAS-5GMM": { "Message": "Registration Complete" } },
        variants: REALLOC({ to: "AMF2", path: ["UE", "GNB", "AMF2"] }) }),
      self("UE", "UE : tranches utilisables", "Les règles URSP de l'opérateur associent chaque application à une tranche autorisée.", { params: { URSP: { "Navigation, vidéo": EMBB + " (eMBB)", "Pilotage des robots (appli industrielle)": URLLC + ", DNN industrie", "Capteurs (MIoT)": "aucune tranche : non autorisée" } } }),
    ],
  });

  /* =================================================================
   * 2. PDU SESSION SUR LA TRANCHE URLLC
   * ================================================================= */
  SIM.workflows.push({
    id: "5g-slice-pdu", gen: "5G", topo: "5G-SLICE", category: "Network slicing",
    title: "PDU Session sur une tranche URLLC — SMF et UPF de la tranche (NRF), UPF edge, 5QI 82",
    description: "L'application de pilotage des robots ouvre une session sur la tranche URLLC. L'AMF demande au NRF un SMF qui sert cette tranche et ce DNN ; ce SMF choisit un UPF installé sur le site (edge) : le trafic ne remonte pas au cœur central. Le PCF ajoute un flux garanti 5QI 82 (délai critique).",
    nodes: ["UE", "GNB", "AMF", "NRF", "SMF_U", "UDM", "PCF", "UPF_U", "MEC"],
    steps: [
      self("UE", "UE : règle URSP", "L'application de pilotage démarre : la règle URSP impose la tranche URLLC et le DNN industrie.", { params: { URSP: { "Traffic descriptor": "appli com.usine.robots", "S-NSSAI": URLLC, "DNN": "industrie", "SSC mode": "1" } } }),
      nas5("UE", "AMF", "UL NAS TRANSPORT [PDU Session Establishment Request]", { desc: "Demande de session sur la tranche URLLC.", params: { "NAS-5GMM": { "Payload container type": "N1 SM information", "PDU session ID": "2", "Request type": "initial request", "S-NSSAI": URLLC, "DNN": "industrie" }, "NAS-5GSM": { "PDU session type": "IPv4", "SSC mode": "1" } } }),
      self("AMF", "AMF : tranche autorisée ?", "La tranche demandée figure dans l'Allowed NSSAI du UE : l'AMF cherche un SMF.", { params: { AMF: { "Allowed NSSAI": EMBB + " ; " + URLLC, "S-NSSAI demandée": URLLC + " : autorisée" } } }),
      sbi("AMF", "NRF", "Nnrf_NFDiscovery (SMF, tranche URLLC)", { iface: "Nnrf", desc: "La recherche précise la tranche, le DNN et la zone : seuls les SMF de la tranche répondent.", params: { HTTP2: { ":method": "GET", ":path": "/nnrf-disc/v1/nf-instances?target-nf-type=SMF&snssais=[{sst:2,sd:000010}]&dnn=industrie&tai=" + TAI } } }),
      sbi("NRF", "AMF", "200 OK (NF profiles)", { id: "slp-nrf", iface: "Nnrf", desc: "Un SMF dédié à la tranche URLLC.", params: { HTTP2: { ":status": "200" }, "SearchResult": { "nfInstances": "smf-urllc01 — sNssais [" + URLLC + "], dnnList [industrie]" } } }),
      sbi("AMF", "SMF_U", "Nsmf_PDUSession_CreateSMContext", { iface: "N11 (Nsmf)", desc: "Création du contexte de session dans le SMF de la tranche.", params: { "SmContextCreateData": { "supi": SUPI, "pduSessionId": "2", "sNssai": URLLC, "dnn": "industrie", "servingNfId": "amf-set1-01", "anType": "3GPP_ACCESS" } } }),
      sbi("SMF_U", "UDM", "Nudm_SDM_Get (sm-data, tranche URLLC)", { iface: "N10 (Nudm)", desc: "Données de session souscrites pour cette tranche et ce DNN.", params: { "SessionManagementSubscriptionData": { "singleNssai": URLLC, "dnnConfigurations.industrie": "IPV4, SSC 1, 5QI par défaut 80 (non-GBR, faible latence), Session-AMBR 20 / 20 Mbps" } } }),
      sbi("SMF_U", "PCF", "Npcf_SMPolicyControl_Create", { iface: "N7 (Npcf)", desc: "La politique ajoute un flux garanti pour les commandes des robots.", params: { "SmPolicyContextData": { "sliceInfo": URLLC, "dnn": "industrie" }, "SmPolicyDecision": { "Règle par défaut": "5QI 80", "pccRules": "commandes robots (UDP 30000-30100) → 5QI 82 : GBR à délai critique, PDB 10 ms, MDBV 255 octets, GFBR 2 Mbps" } } }),
      self("SMF_U", "SMF URLLC : choix de l'UPF", "Le SMF choisit un UPF de la tranche installé sur le site de l'usine (DNAI) : chemin N3 très court.", { params: { SMF: { "UPF candidats (tranche URLLC)": "upf-edge-usine (DNAI usine-nord), upf-central-02", "Choix": "upf-edge-usine (même site que la cellule)" } } }),
      st("SMF_U", "UPF_U", "PFCP SESSION ESTABLISHMENT REQUEST / RESPONSE", { iface: "N4 (PFCP)", proto: "PFCP", stack: "UDP 8805 / PFCP (TS 29.244)", desc: "Règles de la session dans l'UPF edge.", params: { PFCP: { "Create PDR (UL)": "N3 → FAR vers N6 (réseau local de l'usine)", "Create QER": "QFI 1 (5QI 80), QFI 2 (5QI 82, GBR 2 Mbps)", "F-TEID N3": "10.200.5.1 / 0x00002001" } } }),
      sbi("SMF_U", "AMF", "Namf_Communication_N1N2MessageTransfer", { iface: "N11 (Nsmf)", desc: "Le SMF confie à l'AMF l'acceptation pour le UE (N1) et la demande de ressources pour le gNodeB (N2).", params: { "N1N2MessageTransferReqData": { "n1Message": "PDU Session Establishment Accept", "n2Info": "PDU Session Resource Setup Request Transfer (S-NSSAI " + URLLC + ")" } } }),
      st("AMF", "GNB", "NGAP PDU SESSION RESOURCE SETUP REQUEST", { iface: "N2 (NGAP)", proto: "NGAP", stack: "SCTP / NGAP (TS 38.413)", desc: "Le gNodeB reçoit la tranche de la session : il lui applique ses ressources radio réservées (ordonnancement, priorité).", params: { NGAP: { "PDU Session ID": "2", "S-NSSAI": URLLC, "UL NG-U UP TNL Information": "10.200.5.1 / 0x00002001 (UPF edge)", "QoS Flow Setup Request List": "QFI 1 : 5QI 80 ; QFI 2 : 5QI 82, GFBR 2 Mbps" } } }),
      st("GNB", "UE", "RRC RECONFIGURATION [PDU Session Establishment Accept]", { iface: "NR-Uu", proto: "RRC", stack: "RRC / NAS 5GSM", desc: "Porteuses radio de la tranche URLLC (configuration à faible latence).", params: { RRC: { "DRB": "DRB 3 (QFI 1), DRB 4 (QFI 2, mini-slots, répétitions)" }, "NAS-5GSM": { "PDU address": "IPv4 10.77.0.25", "S-NSSAI": URLLC, "Authorized QoS rules": "QFI 2 pour les commandes des robots" } } }),
      st("GNB", "AMF", "NGAP PDU SESSION RESOURCE SETUP RESPONSE", { iface: "N2 (NGAP)", proto: "NGAP", stack: "SCTP / NGAP", desc: "Adresse du gNodeB pour le sens descendant.", params: { NGAP: { "DL NG-U UP TNL Information": "10.10.0.15 / 0x00009012" } } }),
      sbi("AMF", "SMF_U", "Nsmf_PDUSession_UpdateSMContext", { iface: "N11 (Nsmf)", desc: "Transmission du tunnel descendant au SMF.", params: { "SmContextUpdateData": { "n2SmInfoType": "PDU_RES_SETUP_RSP" } } }),
      st("SMF_U", "UPF_U", "PFCP SESSION MODIFICATION REQUEST / RESPONSE", { iface: "N4 (PFCP)", proto: "PFCP", stack: "PFCP", desc: "L'UPF edge connaît maintenant le gNodeB : la session est complète.", params: { PFCP: { "Update FAR (DL)": "Outer header creation : GTP-U 10.10.0.15 / 0x00009012" } } }),
      st("UE", "MEC", "Trafic URLLC — boucle locale", { iface: "NR-Uu ↔ N3 ↔ N6 (local)", proto: "GTPU", stack: "IP / GTP-U / UDP", path: ["UE", "GNB", "UPF_U", "MEC"], desc: "Les commandes des robots restent sur le site : quelques millisecondes aller-retour, sans passer par le cœur central.", params: { "Plan usager": { "QoS Flow": "QFI 2, 5QI 82", "Latence mesurée": "≈ 4 ms aller-retour" } } }),
    ],
  });

  /* =================================================================
   * 3. AUTHENTIFICATION PROPRE À LA TRANCHE (NSSAA)
   * ================================================================= */
  const EAP_CHEMIN = ["AAA", "NSSAAF", "AMF", "GNB", "UE"];
  SIM.workflows.push({
    id: "5g-slice-nssaa", gen: "5G", topo: "5G-SLICE", category: "Network slicing",
    title: "Authentification propre à la tranche (NSSAA) — Pending NSSAI, EAP via NSSAAF et AAA de l'entreprise",
    description: "La tranche privée d'une entreprise (SST 1, SD 00E001) exige que l'entreprise authentifie elle-même chaque équipement. Le UE s'enregistre : la tranche reste « en attente » (Pending NSSAI) pendant que l'AMF relaie un échange EAP-TLS entre le UE et le serveur AAA de l'entreprise, par la NSSAAF. Variante « NSSAA en échec » : le certificat de l'équipement a été révoqué, la tranche est rejetée (cause #2).",
    nodes: ["UE", "GNB", "AMF", "UDM", "NSSAAF", "AAA"],
    steps: [
      st("UE", "AMF", "Registration Request (Requested NSSAI) + authentification de l'abonné (résumé)", { iface: "NR-Uu / N2 / N12", proto: "NAS-5GMM", stack: "RRC / NGAP / 5GMM", path: ["UE", "GNB", "AMF"], desc: "Enregistrement habituel : l'opérateur authentifie l'abonné (5G-AKA) et active la sécurité NAS.", params: { "NAS-5GMM": { "Requested NSSAI": EMBB + " ; " + ENTR + " (tranche de l'entreprise Usine-Nord)", "Résultat 5G-AKA": "succès" } } }),
      sbi("UDM", "AMF", "200 OK (Nssai) — tranche soumise à NSSAA", { iface: "N8 (Nudm)", path: ["UDM", "AMF"], desc: "Le profil indique que la tranche de l'entreprise exige une authentification par l'entreprise.", params: { "Nssai": { "defaultSingleNssais": EMBB, "singleNssais": ENTR }, "Indication": { "Subject to NSSAA": ENTR } } }),
      nas5("AMF", "UE", "REGISTRATION ACCEPT", { desc: "eMBB est autorisée tout de suite ; la tranche de l'entreprise est en attente.", params: { "NAS-5GMM": { "Allowed NSSAI": EMBB, "Pending NSSAI": ENTR + " (authentification de tranche en cours)" } } }),
      nas5("UE", "AMF", "REGISTRATION COMPLETE", { desc: "Enregistrement terminé ; l'authentification de tranche commence.", params: { "NAS-5GMM": { "Message": "Registration Complete" } } }),
      nas5("AMF", "UE", "NETWORK SLICE-SPECIFIC AUTHENTICATION COMMAND [EAP-Request/Identity]", { desc: "L'AMF demande l'identité EAP de l'équipement pour cette tranche.", params: { "NAS-5GMM": { "S-NSSAI": ENTR, "EAP message": "EAP-Request / Identity" } } }),
      nas5("UE", "AMF", "NETWORK SLICE-SPECIFIC AUTHENTICATION COMPLETE [EAP-Response/Identity]", { desc: "Identité de l'équipement dans le domaine de l'entreprise (indépendante du SUPI).", params: { "NAS-5GMM": { "S-NSSAI": ENTR, "EAP message": "EAP-Response / Identity : robot-17@usine-nord.example" } } }),
      sbi("AMF", "NSSAAF", "Nnssaaf_NSSAA_Authenticate", { id: "nssaa-auth", iface: "N58 (Nnssaaf)", desc: "L'AMF transmet le message EAP à la NSSAAF, avec le GPSI (jamais le SUPI vers le tiers).", params: { HTTP2: { ":method": "POST", ":path": "/nnssaaf-nssaa/v1/slice-authentications" }, "SliceAuthInfo": { "gpsi": GPSI, "snssai": ENTR, "eapIdRsp": "robot-17@usine-nord.example" } } }),
      st("NSSAAF", "AAA", "DIAMETER DER (EAP-Response/Identity)", { id: "nssaa-der", iface: "AAA (EAP)", proto: "DIAMETER", stack: "Diameter EAP (RFC 4072) — ou RADIUS", desc: "La NSSAAF trouve le serveur AAA de l'entreprise à partir de la tranche et du domaine de l'identité.", params: { Diameter: { "Command-Code": "268 (DER)", "Destination-Realm": "usine-nord.example", "EAP-Payload": "EAP-Response / Identity", "Calling-Station-Id": GPSI } } }),
      st("AAA", "UE", "Échanges EAP-TLS (plusieurs allers-retours)", { iface: "AAA / N58 / N2 / NR-Uu", proto: "NAS-5GMM", stack: "EAP-TLS dans Diameter, SBI et 5GMM", path: EAP_CHEMIN, desc: "Le serveur de l'entreprise et l'équipement s'authentifient mutuellement par certificats ; chaque message traverse la NSSAAF et l'AMF.", params: { "EAP-TLS": { "Serveur": "certificat aaa.usine-nord.example", "Client": "certificat robot-17, émis par l'AC de l'entreprise" } } }),
      st("AAA", "NSSAAF", "DIAMETER DEA (EAP-Success)", { id: "nssaa-res", iface: "AAA (EAP)", proto: "DIAMETER", stack: "Diameter EAP", desc: "L'entreprise accepte l'équipement.", params: { Diameter: { "Result-Code": "2001 DIAMETER_SUCCESS", "EAP-Payload": "EAP-Success" } },
        variants: ECHEC({ msg: "DIAMETER DEA (EAP-Failure)", desc: "L'entreprise refuse l'équipement : son certificat figure dans la liste de révocation.", params: { Diameter: { "Result-Code": "4001 DIAMETER_AUTHENTICATION_REJECTED", "EAP-Payload": "EAP-Failure", "Motif (journal AAA)": "certificat robot-17 révoqué le 02/12" } } }) }),
      sbi("NSSAAF", "AMF", "200 OK (authResult)", { iface: "N58 (Nnssaaf)", desc: "Résultat transmis à l'AMF.", params: { "SliceAuthConfirmationResponse": { "authResult": "EAP_SUCCESS", "eapMessage": "EAP-Success" } },
        variants: ECHEC({ params: { "SliceAuthConfirmationResponse": { "authResult": "EAP_FAILURE", "eapMessage": "EAP-Failure" } } }) }),
      nas5("AMF", "UE", "NETWORK SLICE-SPECIFIC AUTHENTICATION RESULT [EAP-Success]", { desc: "Le UE reçoit le résultat EAP.", params: { "NAS-5GMM": { "S-NSSAI": ENTR, "EAP message": "EAP-Success" } },
        variants: ECHEC({ msg: "NETWORK SLICE-SPECIFIC AUTHENTICATION RESULT [EAP-Failure]", params: { "NAS-5GMM": { "S-NSSAI": ENTR, "EAP message": "EAP-Failure" } } }) }),
      nas5("AMF", "UE", "CONFIGURATION UPDATE COMMAND", { desc: "L'AMF met à jour les tranches autorisées du UE.", params: { "NAS-5GMM": { "Allowed NSSAI": EMBB + " ; " + ENTR } },
        variants: ECHEC({ desc: "La tranche de l'entreprise est rejetée pour ce UE.", params: { "NAS-5GMM": { "Allowed NSSAI": EMBB, "Rejected NSSAI": ENTR + " — cause 2 : S-NSSAI not available due to the failed or revoked NSSAA" } } }) }),
      nas5("UE", "AMF", "CONFIGURATION UPDATE COMPLETE", { desc: "Le UE confirme.", params: { "NAS-5GMM": { "Message": "Configuration Update Complete" } } }),
      self("UE", "UE : tranche de l'entreprise utilisable", "Le robot peut ouvrir une PDU Session sur la tranche de l'entreprise. Le serveur AAA pourra plus tard révoquer cet accès, ou demander une nouvelle authentification.", { params: { UE: { "Tranches autorisées": EMBB + " ; " + ENTR } },
        variants: ECHEC({ msg: "UE : tranche de l'entreprise refusée", desc: "Le robot reste enregistré (eMBB) mais ne peut pas joindre le réseau de l'entreprise ; il ne redemandera pas cette tranche avant un changement de configuration.", params: { UE: { "Tranches autorisées": EMBB, "Tranche rejetée": ENTR + " (cause 2)" } } }) }),
    ],
  });

  /* =================================================================
   * 4. QUOTA DE TRANCHE (NSACF)
   * ================================================================= */
  SIM.workflows.push({
    id: "5g-slice-nsacf", gen: "5G", topo: "5G-SLICE", category: "Network slicing",
    title: "Quota de tranche (NSACF) — nombre maximal d'UE et de PDU Sessions, cause #3",
    description: "Une tranche événementielle (SST 1, SD 000501, diffusion au stade) est limitée à 5 000 UE et 2 000 sessions. À l'enregistrement, l'AMF demande à la NSACF d'ajouter le UE au compteur de la tranche ; à l'ouverture de la session, le SMF fait de même pour les sessions. Variante « Quota atteint » : la tranche est rejetée avec la cause #3 et un délai avant un nouvel essai.",
    nodes: ["UE", "GNB", "AMF", "UDM", "NSACF"],   // SMF, UPF et DN s'ajoutent quand la session est ouverte
    steps: [
      st("UE", "AMF", "Registration Request (Requested NSSAI) + authentification de l'abonné (résumé)", { iface: "NR-Uu / N2 / N12", proto: "NAS-5GMM", stack: "RRC / NGAP / 5GMM", path: ["UE", "GNB", "AMF"], desc: "Le spectateur arrive au stade ; son téléphone demande la tranche événementielle.", params: { "NAS-5GMM": { "Requested NSSAI": EMBB + " ; " + EVT + " (diffusion au stade)", "Résultat 5G-AKA": "succès" } } }),
      sbi("UDM", "AMF", "200 OK (Nssai)", { iface: "N8 (Nudm)", path: ["UDM", "AMF"], desc: "Les deux tranches sont souscrites (option « stade » de l'offre).", params: { "Nssai": { "defaultSingleNssais": EMBB, "singleNssais": EVT } } }),
      self("AMF", "AMF : tranche soumise au contrôle d'admission", "La configuration de l'AMF indique que cette tranche est soumise au quota de la NSACF (NSAC).", { params: { AMF: { "S-NSSAI": EVT, "Contrôle d'admission": "nombre maximal d'UE (NSACF nsacf01)" } } }),
      sbi("AMF", "NSACF", "Nnsacf_NSAC_NumOfUEsUpdate (INCREASE)", { iface: "Nnsacf", desc: "Ajouter ce UE au compteur de la tranche.", params: { HTTP2: { ":method": "POST", ":path": "/nnsacf-nsac/v1/ues" }, "UeACRequestData": { "snssai": EVT, "ueId": SUPI, "updateFlag": "INCREASE", "anType": "3GPP_ACCESS", "nfId": "amf-set1-01" } } }),
      self("NSACF", "NSACF : compteur d'UE de la tranche", "Le nombre d'UE enregistrés sur la tranche est comparé au maximum configuré.", { id: "nsac-ue", params: { NSACF: { "UE enregistrés": "3 412 / 5 000", "Décision": "admis (compteur → 3 413)" } },
        variants: ATTEINT({ params: { NSACF: { "UE enregistrés": "5 000 / 5 000", "Décision": "refusé (maximum atteint)" } } }) }),
      sbi("NSACF", "AMF", "200 OK (ACCEPTED)", { iface: "Nnsacf", desc: "Le UE est admis sur la tranche.", params: { HTTP2: { ":status": "200" }, "UeACResponseData": { "acResult": EVT + " : ACCEPTED" } },
        variants: ATTEINT({ msg: "200 OK (REJECTED)", desc: "Le UE n'est pas admis sur la tranche.", params: { HTTP2: { ":status": "200" }, "UeACResponseData": { "acResult": EVT + " : REJECTED (MAX_UE_REACHED)" } } }) }),
      nas5("AMF", "UE", "REGISTRATION ACCEPT", { desc: "Les deux tranches sont autorisées.", params: { "NAS-5GMM": { "Allowed NSSAI": EMBB + " ; " + EVT } },
        variants: ATTEINT({ desc: "Seule eMBB est autorisée ; la tranche événementielle est rejetée, avec un délai avant un nouvel essai.", params: { "NAS-5GMM": { "Allowed NSSAI": EMBB, "Rejected NSSAI": EVT + " — cause 3 : S-NSSAI not available due to maximum number of UEs reached", "Back-off timer (T3526)": "15 min" } } }) }),
      nas5("UE", "AMF", "REGISTRATION COMPLETE", { desc: "Enregistrement terminé.", params: { "NAS-5GMM": { "Message": "Registration Complete" } } }),
      nas5("UE", "AMF", "UL NAS TRANSPORT [PDU Session Establishment Request]", { desc: "L'application du stade ouvre sa session sur la tranche.", params: { "NAS-5GMM": { "PDU session ID": "3", "S-NSSAI": EVT, "DNN": "stade" } }, variants: DISPO_SEUL }),
      sbi("AMF", "SMF_E", "Nsmf_PDUSession_CreateSMContext", { iface: "N11 (Nsmf)", desc: "Le SMF eMBB sert aussi cette tranche (SST 1).", params: { "SmContextCreateData": { "supi": SUPI, "sNssai": EVT, "dnn": "stade" } }, variants: DISPO_SEUL }),
      sbi("SMF_E", "NSACF", "Nnsacf_NSAC_NumOfPDUsUpdate (INCREASE)", { iface: "Nnsacf", desc: "Le SMF demande d'ajouter la session au compteur de sessions de la tranche.", params: { HTTP2: { ":method": "POST", ":path": "/nnsacf-nsac/v1/pdus" }, "PduACRequestData": { "snssai": EVT, "ueId": SUPI, "pduSessionId": "3", "updateFlag": "INCREASE" } }, variants: DISPO_SEUL }),
      sbi("NSACF", "SMF_E", "200 OK (ACCEPTED)", { id: "nsac-pdu", iface: "Nnsacf", desc: "Sessions de la tranche : 812 / 2 000, la session est admise.", params: { HTTP2: { ":status": "200" }, "PduACResponseData": { "acResult": "ACCEPTED", "Compteur": "813 / 2 000" } }, variants: DISPO_SEUL }),
      st("SMF_E", "UE", "PFCP, N1N2MessageTransfer, PDU Session Resource Setup (résumé)", { iface: "N4 / N11 / N2 / NR-Uu", proto: "PFCP", stack: "PFCP — SBI — NGAP — RRC", path: ["SMF_E", "AMF", "GNB", "UE"], desc: "Suite habituelle de l'établissement de session (voir le workflow « PDU Session Establishment »).", params: { "Session": { "PDU address": "10.45.8.201", "QoS Flow": "5QI 7 (vidéo en direct)" } }, variants: DISPO_SEUL }),
      st("UE", "DN", "Diffusion vidéo sur la tranche événementielle", { iface: "NR-Uu ↔ N3 ↔ N6", proto: "GTPU", stack: "IP / GTP-U / UDP", path: ["UE", "GNB", "UPF_E", "DN"], desc: "À la déconnexion ou au départ du stade, l'AMF et le SMF diminuent les compteurs (DECREASE).", params: { "Plan usager": { "S-NSSAI": EVT } }, variants: DISPO_SEUL }),
      self("UE", "UE : tranche refusée, nouvel essai plus tard", "Le téléphone fonctionne sur eMBB ; l'application du stade attendra la fin du délai (ou une place libérée) pour redemander la tranche.", { params: { UE: { "Tranches autorisées": EMBB, "Tranche rejetée": EVT + " (cause 3, T3526 15 min)" } }, variants: ATTEINT_SEUL }),
    ],
  });
})();
