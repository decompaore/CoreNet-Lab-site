/* =====================================================================
 * workflows_edge.js — Edge et réseau privé 5G (MEC)
 * Sortie locale du trafic d'une usine : influence de trafic demandée par
 * l'application (AF, via la NEF), insertion d'un classificateur montant
 * (ULCL) et d'une seconde ancre de session sur l'UPF du site ; coupure du
 * lien site ↔ cœur central : le site survit sur son UPF, le retour du lien.
 * Valeurs reprises du TP réel (module M17, docs/tp-edge) : Open5GS v2.8,
 * UPF central 172.22.0.8, UPF du site 172.22.0.60, application du site .61,
 * application centrale .62, SMF .7, AMF .10, gNB .23 ; lien site ↔ cœur de
 * 20 ms aller-retour ; boucle de commande à 100 Hz, budget 10 ms.
 * Références : TS 23.501 §5.6.4 (ULCL, point de branchement), §5.6.7 (influence
 *              de trafic par l'AF), §5.13 (edge computing) ; TS 23.502 §4.3.5.4
 *              (ajout d'une ancre et d'un ULCL), §4.3.6 (AF influence) ;
 *              TS 29.522 §5.4 (Nnef_TrafficInfluence), TS 29.519 (influenceData),
 *              TS 29.512 (Npcf_SMPolicyControl, trafficControlDecs), TS 29.244
 *              (PFCP), TS 23.548 (découverte des applications edge), ETSI MEC 003.
 * ===================================================================== */
(function () {
  "use strict";
  const SIM = (window.SIM = window.SIM || { topologies: {}, workflows: [], tps: [], nodeInfo: {}, ifaceInfo: {} });
  const st = (from, to, msg, o = {}) => Object.assign({ from, to, msg }, o);
  const self = (node, msg, desc, o = {}) => Object.assign({ from: node, to: node, msg, proto: "INTERNAL", iface: "Traitement interne", desc }, o);
  const sbi = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ proto: "HTTP2", stack: "HTTP/2 / TCP — SBI (JSON)" }, o));
  const pfcp = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ iface: "N4 (PFCP)", proto: "PFCP", stack: "UDP 8805 / PFCP (TS 29.244)" }, o));
  const ngap = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ iface: "N2 (NGAP)", proto: "NGAP", stack: "SCTP / NGAP (TS 38.413)" }, o));
  const gtpu = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ proto: "GTPU", stack: "IP / GTP-U / UDP 2152" }, o));

  const SUPI = "imsi-001011234567895";
  const UE_IP = "192.168.100.2";
  const DNAI = "usine-nord";
  const APP_E = "172.22.0.61", APP_C = "172.22.0.62", UPF_E = "172.22.0.60", UPF_C = "172.22.0.8", GNB_IP = "172.22.0.23";
  const FILTRE = "permit out ip from " + APP_E + " to any";

  /* ---------------- Variantes ---------------- */
  SIM.variantes = Object.assign(SIM.variantes || {}, {
    "Plan de contrôle": { libelle: "AMF et SMF de l'usine", options: ["Au cœur central", "Sur le site"], defaut: "Au cœur central" },
  });
  const LOCAL = (o) => ({ "Sur le site": o });
  const CENTRAL_SEUL = { "Sur le site": { omit: true } };
  const LOCAL_SEUL = { "Au cœur central": { omit: true } };

  /* =================================================================
   * TOPOLOGIE
   * ================================================================= */
  SIM.topologies["5G-EDGE"] = {
    label: "5GC, Edge et réseau privé : UPF et application sur le site de l'usine, cœur central à 20 ms",
    w: 1300, h: 520,
    nodes: {
      UE:    { label: "Automate (UE)",       sub: "boucle 100 Hz",            x: 50,   y: 320, info: "UE" },
      GNB:   { label: "gNodeB du site",      sub: GNB_IP,                     x: 190,  y: 320, info: "GNB" },
      UPF_E: { label: "UPF du site",         sub: UPF_E + " — ULCL + ancre",  x: 380,  y: 320, info: "UPF_E" },
      APP_E: { label: "Application edge",    sub: APP_E + " — DNAI " + DNAI,  x: 380,  y: 470, info: "APP_E" },
      AF:    { label: "AF (plateforme MEC)", sub: "sur le site",              x: 380,  y: 110, info: "AF" },
      AMF:   { label: "AMF",                 sub: "172.22.0.10",              x: 700,  y: 320, info: "AMF" },
      SMF:   { label: "SMF",                 sub: "172.22.0.7",               x: 860,  y: 230, info: "SMF" },
      PCF:   { label: "PCF",                 sub: "172.22.0.27",              x: 1020, y: 230, info: "PCF" },
      UDR:   { label: "UDR",                 sub: "172.22.0.14",              x: 1180, y: 230, info: "UDR" },
      NEF:   { label: "NEF",                 sub: "exposition",               x: 1020, y: 110, info: "NEF" },
      UPF_C: { label: "UPF central",         sub: UPF_C + " — ancre internet", x: 860, y: 420, info: "UPF_C" },
      APP_C: { label: "Application centrale", sub: APP_C,                    x: 1060, y: 470, info: "APP_C" },
      WAN:   { label: "Lien site ↔ cœur",    sub: "20 ms aller-retour",       x: 540,  y: 420, info: "WAN" },
    },
    links: [
      { a: "UE", b: "GNB", iface: "NR-Uu" },
      { a: "GNB", b: "UPF_E", iface: "N3 (GTP-U)" },
      { a: "UPF_E", b: "APP_E", iface: "N6 (local)" },
      { a: "AF", b: "APP_E", iface: "Plateforme MEC" },
      { a: "AF", b: "NEF", iface: "N33 (Nnef)" },
      { a: "GNB", b: "AMF", iface: "N2 (NGAP)" },
      { a: "AMF", b: "SMF", iface: "N11 (Nsmf)" },
      { a: "SMF", b: "PCF", iface: "N7 (Npcf)" },
      { a: "PCF", b: "UDR", iface: "N36 (Nudr)" },
      { a: "NEF", b: "UDR", iface: "N37 (Nudr)" },
      { a: "SMF", b: "UPF_E", iface: "N4 (PFCP)" },
      { a: "SMF", b: "UPF_C", iface: "N4 (PFCP)" },
      { a: "UPF_E", b: "WAN", iface: "N9 (GTP-U)" },
      { a: "WAN", b: "UPF_C", iface: "N9 (GTP-U)" },
      { a: "UPF_C", b: "APP_C", iface: "N6" },
    ],
  };

  Object.assign(SIM.nodeInfo, {
    UPF_E: { title: "UPF du site (edge)", text: "UPF installé dans l'usine. Il peut jouer deux rôles : classificateur montant (ULCL), qui oriente chaque paquet selon sa destination, et ancre locale de la session (PSA), qui fait sortir le trafic de l'usine sur le réseau du site (N6 local). Il garde ses sessions même s'il perd le contact avec le SMF.", specs: "TS 23.501 §5.6.4, §5.13 ; TP réel M17 : 172.22.0.60" },
    APP_E: { title: "Application edge", text: "Application installée sur le site, au plus près des automates : contrôle-commande, vision par caméra, réalité augmentée. Elle est repérée dans le réseau par sa DNAI (Data Network Access Identifier), le nom du point d'accès local au réseau de données.", specs: "TS 23.501 §5.6.7, ETSI MEC 003" },
    AF: { title: "AF : plateforme MEC du site", text: "Fonction applicative (Application Function) qui gère les applications du site. Elle demande au réseau, par la NEF, de faire sortir localement le trafic vers ses applications (influence de trafic) et s'abonne aux changements de chemin de l'abonné.", specs: "TS 23.501 §5.6.7, TS 29.522" },
    NEF: { title: "NEF : Network Exposure Function", text: "Porte d'entrée des applications tierces dans le cœur : authentifie l'AF, traduit ses demandes (adresse d'application → DNAI, groupe d'abonnés) et les range dans l'UDR, où le PCF les lit.", specs: "TS 23.501 §6.2.5, TS 29.522" },
    UPF_C: { title: "UPF central", text: "UPF du cœur central, ancre de la session internet. Avec un ULCL, il reste l'ancre principale (PSA1) : le trafic qui ne va pas vers l'application du site continue de lui parvenir, par N9, à travers le lien du site.", specs: "TS 23.501 §5.6.4 ; TP réel M17 : 172.22.0.8" },
    APP_C: { title: "Application centrale", text: "La même application, installée au cœur central (ou dans le cloud). Dans le TP réel, la boucle de commande y met 23 à 30 ms au lieu de 3,7 ms : elle sort du budget de 10 ms.", specs: "TP réel M17 : 172.22.0.62" },
    WAN: { title: "Lien site ↔ cœur central", text: "Liaison de transport entre l'usine et le centre de données de l'opérateur (fibre, faisceau hertzien, satellite). Sa latence (20 ms dans le TP), sa gigue et sa disponibilité décident de ce qui peut rester au cœur.", specs: "TP réel M17 : tc netem, mesuré par deployer-edge.sh" },
  });
  Object.assign(SIM.ifaceInfo, {
    "N3 (GTP-U)": "gNodeB ↔ UPF : tunnel GTP-U du plan usager. Avec un ULCL, le gNodeB envoie le trafic montant au classificateur du site, qui l'oriente.",
    "N6 (local)": "UPF du site ↔ réseau local de l'usine : le trafic sort sans quitter le site (local breakout).",
    "N9 (GTP-U)": "UPF ↔ UPF : tunnel GTP-U entre le classificateur du site et l'ancre centrale, à travers le lien du site.",
    "N33 (Nnef)": "AF ↔ NEF : API d'exposition (Nnef_TrafficInfluence, Nnef_EventExposure), en HTTP/2 ou HTTP/1.1, authentifiée par OAuth 2.0.",
    "N37 (Nudr)": "NEF ↔ UDR : la NEF range les demandes d'influence de trafic (application data / influenceData).",
    "Plateforme MEC": "AF ↔ applications du site : déploiement, adresses, état (ETSI MEC 010 / 011 ; hors 3GPP).",
  });

  /* =================================================================
   * 1. INFLUENCE DE TRAFIC ET INSERTION D'UN ULCL
   * ================================================================= */
  SIM.workflows.push({
    id: "5g-mec-ulcl", gen: "5G", topo: "5G-EDGE", category: "Edge et réseau privé",
    title: "Edge : l'application demande une sortie locale (influence de trafic par l'AF et la NEF, insertion d'un ULCL)",
    description: "Les automates de l'usine ont une seule session (DNN internet), ancrée à l'UPF central, à 20 ms du site : leur boucle de commande sort du budget de 10 ms. La plateforme MEC du site (AF) demande au réseau, par la NEF, de faire sortir localement le trafic vers l'application edge. Le PCF en fait une règle de routage ; le SMF insère sur l'UPF du site un classificateur montant (ULCL) et une seconde ancre : le trafic vers l'application reste sur le site, le reste continue vers le cœur par N9.",
    nodes: ["UE", "GNB", "UPF_E", "APP_E", "AF", "AMF", "SMF", "PCF", "UDR", "NEF", "UPF_C", "APP_C", "WAN"],
    steps: [
      gtpu("UE", "APP_C", "Boucle de commande — par le cœur central", { id: "ul-avant", iface: "NR-Uu ↔ N3 ↔ N6", path: ["UE", "GNB", "UPF_E", "WAN", "UPF_C", "APP_C"],
        desc: "Avant : la seule ancre de la session est l'UPF central. Chaque consigne fait l'aller-retour jusqu'au cœur.",
        params: { "Session": { "SUPI": SUPI, "DNN": "internet", "Adresse de l'UE": UE_IP, "Ancre (PSA)": "UPF central " + UPF_C }, "Mesure (TP réel, lien de 20 ms)": { "aller-retour médian": "23,5 ms", "99e centile": "30 ms", "consignes hors budget (10 ms)": "100 %" } } }),
      sbi("AF", "NEF", "Nnef_TrafficInfluence_Create", { id: "ul-af", iface: "N33 (Nnef)",
        desc: "La plateforme MEC demande que le trafic des automates vers son application sorte au point d'accès local de l'usine (DNAI). Elle s'abonne aussi aux changements de chemin.",
        params: { HTTP2: { ":method": "POST", ":path": "/3gpp-traffic-influence/v1/mec-usine/subscriptions", "authorization": "Bearer eyJ… (jeton OAuth 2.0 de l'AF)" },
          "TrafficInfluSub (TS 29.522)": { "afAppId": "controle-robots", "dnn": "internet", "snssai": "SST 1", "anyUeInd": "true (tous les automates de l'usine)", "trafficFilters": "flowId 1 : " + FILTRE, "trafficRoutes": "dnai " + DNAI + " — routeInfo " + APP_E, "subscribedEvents": "UP_PATH_CHANGE", "notificationDestination": "https://mec.usine/notifications" } } }),
      sbi("NEF", "UDR", "Nudr_DM_Create (application-data/influenceData)", { iface: "N37 (Nudr)",
        desc: "La NEF a authentifié l'AF et vérifié qu'elle a le droit d'agir sur ce DNN et cette tranche. Elle range la demande dans l'UDR (anyUeInd : la demande vaut pour tous les abonnés concernés).",
        params: { HTTP2: { ":method": "PUT", ":path": "/nudr-dr/v1/application-data/influenceData/controle-robots-1" }, "TrafficInfluData (TS 29.519)": { "dnn": "internet", "snssai": "SST 1", "trafficFilters": FILTRE, "trafficRoutes": "dnai " + DNAI, "upPathChgNotifUri": "NEF → AF" } } }),
      sbi("NEF", "AF", "201 Created", { iface: "N33 (Nnef)", desc: "La demande est enregistrée.",
        params: { HTTP2: { ":status": "201", "location": "/3gpp-traffic-influence/v1/mec-usine/subscriptions/1" } } }),
      sbi("UDR", "PCF", "Nudr_DM_Notify (influenceData)", { iface: "N36 (Nudr)",
        desc: "Le PCF s'était abonné aux données d'influence de ce DNN : l'UDR le prévient.",
        params: { "DataChangeNotify": { "resUri": "/application-data/influenceData/controle-robots-1", "trafficRoutes": "dnai " + DNAI } } }),
      self("PCF", "PCF : règle de routage du trafic", "Le PCF traduit la demande en règle PCC : un filtre de flux et une décision de routage vers la DNAI du site, pour chaque session concernée.",
        { id: "ul-pcc", params: { "Règle PCC": { "pccRuleId": "edge-controle-robots", "flowInfos": FILTRE, "precedence": "50" }, "trafficControlDecs": { "routeToLocs": "dnai " + DNAI + " (routeInfo " + APP_E + ")", "upPathChgEvent": "notifier l'AF (early et late)" } } }),
      sbi("PCF", "SMF", "Npcf_SMPolicyControl_UpdateNotify", { iface: "N7 (Npcf)",
        desc: "Le PCF pousse la nouvelle règle à la session de l'automate.",
        params: { HTTP2: { ":method": "POST", ":path": "/nsmf-policy/v1/sm-policies/1/update" }, "SmPolicyDecision": { "pccRules": "edge-controle-robots", "traffContDecs": "routeToLocs [" + DNAI + "]" } } }),
      self("SMF", "SMF : choix d'un ULCL et d'une ancre locale", "Pour sortir à la DNAI demandée, le SMF choisit un UPF qui la sert. Il l'insère dans la session comme classificateur montant (ULCL) et seconde ancre (PSA2) ; l'UPF central reste l'ancre principale.",
        { params: { SMF: { "DNAI demandée": DNAI, "UPF qui la sert": "upf-site " + UPF_E, "Rôles": "ULCL + PSA2 (même UPF)", "Ancre principale (PSA1)": "UPF central " + UPF_C + " — inchangée : l'adresse de l'UE ne change pas" } } }),
      pfcp("SMF", "UPF_E", "PFCP SESSION ESTABLISHMENT REQUEST (ULCL + PSA2)", { id: "ul-pfcp-ulcl",
        desc: "Règles du classificateur : en montant, ce qui va vers l'application sort localement (N6) ; tout le reste part vers l'UPF central par N9. En descendant, les deux flux sont renvoyés vers le gNodeB.",
        params: { PFCP: { "Create PDR 1 (montant, local)": "source N3, SDF filter « " + FILTRE + " » (sens montant : vers " + APP_E + "), précédence 50 → FAR 1", "FAR 1": "forward → N6 local (réseau de l'usine)", "Create PDR 2 (montant, reste)": "source N3, sans filtre, précédence 255 → FAR 2", "FAR 2": "forward → N9, GTP-U vers " + UPF_C, "Create PDR 3 / 4 (descendant)": "source N6 local / N9 → FAR 3 (vers le gNodeB, une fois connu)", "F-TEID N3 (ULCL)": UPF_E + " / 0x00000c41" } } }),
      pfcp("UPF_E", "SMF", "PFCP SESSION ESTABLISHMENT RESPONSE", { desc: "Le classificateur est prêt.", params: { PFCP: { "Cause": "Request accepted", "F-TEID N3": UPF_E + " / 0x00000c41", "F-TEID N9": UPF_E + " / 0x00000c42" } } }),
      pfcp("SMF", "UPF_C", "PFCP SESSION MODIFICATION REQUEST", {
        desc: "L'ancre centrale renvoie désormais le trafic descendant vers le classificateur du site (N9) au lieu du gNodeB.",
        params: { PFCP: { "Update FAR (descendant)": "Outer header creation : GTP-U " + UPF_E + " / 0x00000c42 (N9)", "Update PDR (montant)": "source N9 (depuis l'ULCL)" } } }),
      pfcp("UPF_C", "SMF", "PFCP SESSION MODIFICATION RESPONSE", { desc: "Ancre centrale à jour.", params: { PFCP: { "Cause": "Request accepted" } } }),
      sbi("SMF", "AMF", "Namf_Communication_N1N2MessageTransfer (N2 SM : nouveau tunnel montant)", { iface: "N11 (Nsmf)",
        desc: "Le gNodeB doit maintenant envoyer le trafic montant au classificateur du site. L'UE n'est pas prévenu : sa session et son adresse ne changent pas.",
        params: { "N1N2MessageTransferReqData": { "n2InfoContainer": "PDU Session Resource Modify Request Transfer", "UL NG-U UP TNL Information": UPF_E + " / 0x00000c41" } } }),
      ngap("AMF", "GNB", "NGAP PDU SESSION RESOURCE MODIFY REQUEST", { desc: "Nouveau point d'arrivée du tunnel montant.",
        params: { NGAP: { "PDU Session ID": "1", "UL NG-U UP TNL Information": "GTP-U " + UPF_E + " / 0x00000c41" } } }),
      ngap("GNB", "AMF", "NGAP PDU SESSION RESOURCE MODIFY RESPONSE", { desc: "Le gNodeB a basculé.", params: { NGAP: { "PDU Session ID": "1", "DL NG-U UP TNL Information": "GTP-U " + GNB_IP + " / 0x00000001 (inchangé)" } } }),
      sbi("AMF", "SMF", "Nsmf_PDUSession_UpdateSMContext", { iface: "N11 (Nsmf)", desc: "Retour du gNodeB transmis au SMF.", params: { "SmContextUpdateData": { "n2SmInfoType": "PDU_RES_MOD_RSP" } } }),
      pfcp("SMF", "UPF_E", "PFCP SESSION MODIFICATION REQUEST (tunnel descendant)", { desc: "Le classificateur connaît le gNodeB : la session est complète.", params: { PFCP: { "Update FAR 3 (descendant)": "Outer header creation : GTP-U " + GNB_IP + " / 0x00000001" } } }),
      sbi("SMF", "NEF", "Nsmf_EventExposure_Notify (UP_PATH_CH)", { iface: "N29 (Nsmf)",
        desc: "Le chemin a changé : le SMF prévient la NEF, qui transmet à l'AF. L'application sait que les automates de l'usine sortent désormais chez elle (et peut, par exemple, transférer leur contexte).",
        params: { "EventNotification": { "event": "UP_PATH_CH", "dnaiChgType": "PERMANENT", "sourceDnai": "(aucune : ancre centrale)", "targetDnai": DNAI, "ueIpv4Addr": UE_IP } } }),
      sbi("NEF", "AF", "Nnef_TrafficInfluence_Notify (UP_PATH_CHANGE)", { iface: "N33 (Nnef)", desc: "Notification relayée à la plateforme MEC.",
        params: { "EventNotification": { "afTransId": "1", "dnaiChgType": "PERMANENT", "targetDnai": DNAI, "ueIpv4Addr": UE_IP } } }),
      gtpu("UE", "APP_E", "Boucle de commande — sortie locale", { id: "ul-apres", iface: "NR-Uu ↔ N3 ↔ N6 local", path: ["UE", "GNB", "UPF_E", "APP_E"],
        desc: "Les consignes vers l'application restent sur le site : le classificateur les fait sortir localement.",
        params: { "Classificateur du site": { "Destination": APP_E, "PDR": "1 (filtre de l'application) → N6 local" }, "Mesure (TP réel, chemin local)": { "aller-retour médian": "3,7 ms", "99e centile": "6,3 ms", "consignes hors budget (10 ms)": "0 %" } } }),
      gtpu("UE", "APP_C", "Autre trafic — toujours par le cœur central", { iface: "NR-Uu ↔ N3 ↔ N9 ↔ N6", path: ["UE", "GNB", "UPF_E", "WAN", "UPF_C", "APP_C"],
        desc: "Le reste du trafic (messagerie, mises à jour, Internet) continue vers l'ancre centrale, par N9 : la même session, la même adresse.",
        params: { "Classificateur du site": { "Destination": APP_C + " (ou Internet)", "PDR": "2 (sans filtre) → N9 vers " + UPF_C } } }),
    ],
  });

  /* =================================================================
   * 2. COUPURE DU LIEN SITE ↔ CŒUR CENTRAL
   * ================================================================= */
  SIM.workflows.push({
    id: "5g-mec-coupure", gen: "5G", topo: "5G-EDGE", category: "Edge et réseau privé",
    title: "Edge : le lien entre l'usine et le cœur central est coupé (ce qui continue, ce qui s'arrête, et le retour du lien)",
    description: "Un engin de chantier arrache la fibre entre l'usine et le centre de données de l'opérateur. Le trafic de l'usine, qui sort sur l'UPF du site, continue ; celui qui passe par le cœur s'arrête. Mais l'AMF et le SMF sont au cœur : ils perdent le gNodeB et l'UPF du site, et c'est au retour du lien que tout se joue. Variante : AMF et SMF installés sur le site (cœur local d'un réseau privé). Valeurs mesurées dans le TP réel M17.",
    nodes: ["UE", "GNB", "UPF_E", "APP_E", "AMF", "SMF", "UPF_C", "APP_C", "WAN"],
    steps: [
      gtpu("UE", "APP_E", "Boucle de commande de l'usine (DNN usine, UPF du site)", { iface: "NR-Uu ↔ N3 ↔ N6 local", path: ["UE", "GNB", "UPF_E", "APP_E"],
        desc: "Dans le TP réel, l'automate a deux sessions : « usine » ancrée sur l'UPF du site, « internet » ancrée au cœur central.",
        params: { "Session usine": { "Ancre": "UPF du site " + UPF_E, "aller-retour médian": "3,7 ms" }, "Session internet": { "Ancre": "UPF central " + UPF_C, "aller-retour médian": "23,5 ms" } } }),
      self("WAN", "Lien site ↔ cœur coupé (t = 0)", "Plus rien ne passe entre l'usine et le cœur central, dans les deux sens.",
        { id: "co-coupure", params: { "Lien": { "État": "coupé (deployer-edge.sh coupure)", "Durée de l'essai": "2 min" } } }),
      gtpu("UE", "APP_E", "Boucle de l'usine : elle continue", { iface: "NR-Uu ↔ N3 ↔ N6 local", path: ["UE", "GNB", "UPF_E", "APP_E"],
        desc: "Le gNodeB, l'UPF du site et l'application sont dans l'usine : le plan usager local ne dépend pas du lien.",
        params: { "Mesure (TP réel)": { "consignes perdues pendant les 2 min": "0", "aller-retour médian": "3,6 ms" } } }),
      gtpu("UE", "APP_C", "Trafic vers le cœur : il s'arrête", { iface: "N3 ↔ N9", path: ["UE", "GNB", "UPF_E", "WAN"],
        desc: "Tout ce qui doit traverser le lien est perdu.", params: { "Mesure (TP réel)": { "consignes perdues": "100 % pendant la coupure" } } }),
      pfcp("SMF", "UPF_E", "PFCP HEARTBEAT REQUEST (sans réponse)", { id: "co-pfcp",
        desc: "Le SMF interroge régulièrement chaque UPF. Sans réponse après plusieurs essais, il le déclare perdu (association PFCP rompue).",
        params: { PFCP: { "Recovery Time Stamp": "inchangé", "Réponse": "aucune" }, "Mesure (TP réel)": { "SMF : « PFCP de-associated »": "≈ 13 s après la coupure", "UPF du site": "garde ses sessions et continue d'acheminer" } },
        variants: CENTRAL_SEUL }),
      ngap("GNB", "AMF", "SCTP HEARTBEAT (sans réponse) — association N2 perdue", { id: "co-n2",
        desc: "L'association SCTP qui porte N2 n'a plus de réponse : l'AMF finit par radier le gNodeB et les contextes de ses UE.",
        params: { "Mesure (TP réel)": { "AMF : « gNB-N2 connection refused », gNB retiré": "≈ 47 s après la coupure", "Contextes UE côté AMF": "libérés" } },
        variants: CENTRAL_SEUL }),
      self("UE", "Pendant la coupure : l'usine fonctionne, mais sans plan de contrôle", "Le plan usager local tient, mais aucun nouvel automate ne peut s'enregistrer, aucune session ne peut s'ouvrir ni se modifier, aucune mobilité n'est possible : tout cela passe par l'AMF et le SMF, restés au cœur.",
        { params: { "Possible": "trafic des sessions déjà ouvertes vers l'application du site", "Impossible": "enregistrement, nouvelle session, handover, renouvellement de session après une panne locale" },
          variants: LOCAL({ msg: "Pendant la coupure : l'usine fonctionne entièrement", desc: "AMF, SMF (et la base des abonnés de l'usine) sont sur le site : enregistrements, sessions et mobilité continuent. Seul l'accès aux services du cœur central est perdu.", params: { "Possible": "tout ce qui reste dans l'usine, y compris de nouveaux automates", "Impossible": "joindre l'Internet ou les applications du cœur central" } }) }),
      self("WAN", "Lien rétabli (t = 2 min)", "La fibre est réparée.", { id: "co-retour", params: { "Lien": { "État": "rétabli (deployer-edge.sh retablir)" } } }),
      pfcp("UPF_E", "SMF", "PFCP ASSOCIATION SETUP REQUEST / RESPONSE", { id: "co-assoc",
        desc: "L'UPF du site se réassocie au SMF. Les sessions qu'il a gardées doivent être resynchronisées.",
        params: { PFCP: { "Node ID": UPF_E, "Recovery Time Stamp": "inchangé (l'UPF n'a pas redémarré)" }, "Mesure (TP réel)": { "réassociation": "quelques secondes après le retour du lien" } },
        variants: CENTRAL_SEUL }),
      ngap("GNB", "AMF", "NG SETUP REQUEST / RESPONSE", { id: "co-ngsetup",
        desc: "Le gNodeB rétablit N2 et refait son NG Setup. L'AMF ne connaît plus ses UE : ils doivent revenir.",
        params: { NGAP: { "Global RAN Node ID": "gNB 0x19b", "Supported TA List": "TAC 1" }, "Mesure (TP réel, UERANSIM)": { "gNodeB simulé": "s'arrête net à la reconnexion (SctpError) : il faut le relancer", "UE": "« Radio link failure », puis nouvel enregistrement" } },
        variants: CENTRAL_SEUL }),
      st("UE", "AMF", "REGISTRATION REQUEST, puis PDU SESSION ESTABLISHMENT (usine, internet)", { id: "co-reenr", iface: "NR-Uu / N2", proto: "NAS-5GMM", stack: "RRC / NGAP / NAS 5GMM-5GSM", path: ["UE", "GNB", "AMF"],
        desc: "Retour du lien = moment dangereux : tous les automates se réenregistrent en même temps, et leurs sessions repartent — parfois avec de nouvelles adresses IP.",
        params: { "Conséquence": { "Boucle de commande de l'usine": "interrompue pendant le réenregistrement (alors qu'elle avait tenu toute la coupure)", "Adresse IP de session": "peut changer : l'automate doit se reconnecter" } },
        variants: CENTRAL_SEUL }),
      self("SMF", "Cœur local : rien à rattraper", "Le gNodeB et l'UPF n'ont jamais perdu leur AMF et leur SMF : seul le trafic vers le cœur central reprend.",
        { params: { "Retour du lien": "trafic internet rétabli, aucune procédure de signalisation" }, variants: LOCAL_SEUL }),
    ],
  });
})();
