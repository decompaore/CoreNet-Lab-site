/* =====================================================================
 * workflows_sor.js — Steering of Roaming (orientation de l'itinérance)
 * 4G : orientation par refus de l'Update Location (plateforme SoR du
 *      réseau nominal), avec ou sans partenaire préféré dans la zone.
 * 5G : orientation normalisée par l'UDM (liste de réseaux préférés,
 *      protégée par l'AUSF, accusé de réception de l'UE).
 * Références : TS 23.122 (sélection de réseau, annexe C : SoR en 5G),
 *              TS 24.301 §5.5.1.2.6 (compteur de tentatives d'Attach),
 *              TS 29.272 (S6a, annexe A : correspondance Diameter → EMM),
 *              TS 29.503 (Nudm_SDM, accusé SoR), TS 29.509 (Nausf_SoRProtection),
 *              TS 29.550 (Nsoraf), TS 33.501 §6.14 (protection du SoR),
 *              GSMA IR.73 (Steering of Roaming)
 * Pays visité : réseau A = 002-05 (non préféré), réseau B = 002-07
 * (partenaire préféré de l'opérateur nominal 001-01).
 * ===================================================================== */
(function () {
  "use strict";
  const SIM = (window.SIM = window.SIM || { topologies: {}, workflows: [], tps: [], nodeInfo: {}, ifaceInfo: {} });
  const st = (from, to, msg, o = {}) => Object.assign({ from, to, msg }, o);
  const self = (node, msg, desc, o = {}) => Object.assign({ from: node, to: node, msg, proto: "INTERNAL", iface: "Traitement interne", desc }, o);
  const ID = SIM.ID || {};
  const IMSI = ID.IMSI || "001010123456789";
  const SUPI = "imsi-" + IMSI;
  const REALM_H = "epc.mnc001.mcc001.3gppnetwork.org";
  const REALM_A = "epc.mnc005.mcc002.3gppnetwork.org", REALM_B = "epc.mnc007.mcc002.3gppnetwork.org";

  const ZONES = (v, t, w) => [
    { x0: 0, x1: v, label: "Pays visité · réseau A 002-05 · réseau B 002-07" },
    { x0: v, x1: t, label: "Transit", cls: "transit" },
    { x0: t, x1: w, label: "Réseau nominal · 001-01" },
  ];

  /* ---------------- Variantes ---------------- */
  SIM.variantes = Object.assign(SIM.variantes || {}, {
    "Partenaire préféré": { libelle: "Réseau préféré (B) dans la zone", options: ["Présent", "Absent"], defaut: "Présent" },
    "Réseau visité (SoR)": { libelle: "Réseau d'enregistrement", options: ["Non préféré", "Préféré"], defaut: "Non préféré" },
  });
  const PRESENT_SEUL = { "Absent": { omit: true } };
  const ABSENT_SEUL = { "Présent": { omit: true } };
  const ABSENT = (o) => ({ "Absent": o });
  const NONPREF_SEUL = { "Préféré": { omit: true } };
  const PREF = (o) => ({ "Préféré": o });

  /* =================================================================
   * TOPOLOGIES
   * ================================================================= */
  SIM.topologies["4G-SOR"] = {
    label: "Steering of Roaming 4G : deux réseaux visités, plateforme SoR du réseau nominal",
    w: 1380, h: 520, zones: ZONES(600, 780, 1380),
    nodes: {
      UE:     { label: "UE",            sub: "Abonné 001-01",           x: 50,   y: 260, info: "UE" },
      ENB_A:  { label: "eNodeB A",      sub: "Réseau A 002-05",         x: 170,  y: 140, info: "ENB" },
      VMME_A: { label: "MME A",         sub: "002-05 (non préféré)",    x: 340,  y: 120, info: "VMME" },
      DEA_A:  { label: "DEA A",         sub: "002-05",                  x: 520,  y: 150, info: "DEA" },
      ENB_B:  { label: "eNodeB B",      sub: "Réseau B 002-07",         x: 170,  y: 390, info: "ENB" },
      VMME_B: { label: "MME B",         sub: "002-07 (préféré)",        x: 340,  y: 410, info: "VMME" },
      DEA_B:  { label: "DEA B",         sub: "002-07",                  x: 520,  y: 380, info: "DEA" },
      IPX:    { label: "IPX",           sub: "Diameter",                x: 690,  y: 260, info: "IPX" },
      DEA_H:  { label: "DEA nominal",   sub: "Oriente les ULR",         x: 880,  y: 260, info: "DEA" },
      SOR:    { label: "Plateforme SoR", sub: "Orientation",            x: 1060, y: 420, info: "SOR" },
      HSS:    { label: "HSS",           sub: "Réseau nominal",          x: 1240, y: 260, info: "HSS" },
    },
    links: [
      { a: "UE", b: "ENB_A", iface: "LTE-Uu" }, { a: "UE", b: "ENB_B", iface: "LTE-Uu" },
      { a: "ENB_A", b: "VMME_A", iface: "S1-MME" }, { a: "ENB_B", b: "VMME_B", iface: "S1-MME" },
      { a: "VMME_A", b: "DEA_A", iface: "S6a" }, { a: "VMME_B", b: "DEA_B", iface: "S6a" },
      { a: "DEA_A", b: "IPX", iface: "Diameter (IPX)" }, { a: "DEA_B", b: "IPX", iface: "Diameter (IPX)" },
      { a: "IPX", b: "DEA_H", iface: "Diameter (IPX)" },
      { a: "DEA_H", b: "HSS", iface: "S6a" },
      { a: "DEA_H", b: "SOR", iface: "Diameter (plateforme SoR)" },
      { a: "SOR", b: "HSS", iface: "S6a" },
    ],
  };

  SIM.topologies["5G-SOR"] = {
    label: "Steering of Roaming 5G : liste de l'UDM protégée par l'AUSF (TS 23.122 annexe C)",
    w: 1380, h: 520, zones: ZONES(600, 780, 1380),
    nodes: {
      UE:      { label: "UE",          sub: "USIM 001-01",            x: 50,   y: 260, info: "UE" },
      GNB_A:   { label: "gNodeB A",    sub: "Réseau A 002-05",        x: 170,  y: 140, info: "GNB" },
      VAMF_A:  { label: "AMF A",       sub: "002-05",                 x: 340,  y: 120, info: "VAMF" },
      VSEPP_A: { label: "SEPP A",      sub: "002-05",                 x: 520,  y: 150, info: "SEPP" },
      GNB_B:   { label: "gNodeB B",    sub: "Réseau B 002-07",        x: 170,  y: 390, info: "GNB" },
      VAMF_B:  { label: "AMF B",       sub: "002-07",                 x: 340,  y: 410, info: "VAMF" },
      VSEPP_B: { label: "SEPP B",      sub: "002-07",                 x: 520,  y: 380, info: "SEPP" },
      IPX:     { label: "IPX",         sub: "N32",                    x: 690,  y: 260, info: "IPX" },
      HSEPP:   { label: "SEPP nominal", sub: "hSEPP",                 x: 870,  y: 260, info: "SEPP" },
      HAUSF:   { label: "AUSF",        sub: "KAUSF, protection SoR",  x: 1050, y: 110, info: "AUSF" },
      HUDM:    { label: "UDM",         sub: "Réseau nominal",         x: 1240, y: 260, info: "UDM" },
      SORAF:   { label: "SoR-AF",      sub: "Politique d'orientation", x: 1240, y: 430, info: "SORAF" },
    },
    links: [
      { a: "UE", b: "GNB_A", iface: "NR-Uu" }, { a: "UE", b: "GNB_B", iface: "NR-Uu" },
      { a: "GNB_A", b: "VAMF_A", iface: "N2 (NGAP)" }, { a: "GNB_B", b: "VAMF_B", iface: "N2 (NGAP)" },
      { a: "VAMF_A", b: "VSEPP_A", iface: "SBI → SEPP" }, { a: "VAMF_B", b: "VSEPP_B", iface: "SBI → SEPP" },
      { a: "VSEPP_A", b: "IPX", iface: "N32 (IPX)" }, { a: "VSEPP_B", b: "IPX", iface: "N32 (IPX)" },
      { a: "IPX", b: "HSEPP", iface: "N32 (IPX)" },
      { a: "HSEPP", b: "HAUSF", iface: "SBI → SEPP" }, { a: "HSEPP", b: "HUDM", iface: "SBI → SEPP" },
      { a: "HAUSF", b: "HUDM", iface: "N13 (Nudm)" },
      { a: "HUDM", b: "SORAF", iface: "Nsoraf (SBI)" },
    ],
  };

  Object.assign(SIM.nodeInfo, {
    SOR: { title: "Plateforme SoR (Steering of Roaming)", text: "Équipement du réseau nominal placé derrière le DEA (ou le STP en 2G / 3G). Il reçoit les Update Location des abonnés en itinérance et refuse temporairement ceux qui arrivent d'un réseau non préféré, pour pousser le terminal vers le partenaire préféré. Après un nombre de refus configuré, il laisse passer la demande pour ne pas priver le client de service.", specs: "GSMA IR.73" },
    SORAF: { title: "SoR-AF — Steering of Roaming Application Function", text: "Fonction du réseau nominal qui fournit à l'UDM, pour un abonné et un réseau visité donnés, la liste des réseaux et technologies d'accès préférés (politique commerciale de l'opérateur, accords, qualité).", specs: "TS 23.122 annexe C, TS 29.550" },
  });
  Object.assign(SIM.ifaceInfo, {
    "Diameter (plateforme SoR)": "DEA nominal ↔ plateforme SoR : les ULR d'itinérance sont orientés vers la plateforme, qui les refuse ou les transmet au HSS.",
    "Nsoraf (SBI)": "UDM ↔ SoR-AF : HTTP/2 Nsoraf_SoR_Get (liste des réseaux préférés pour l'abonné et le réseau visité).",
  });

  /* ---------------- Aides ---------------- */
  const CH = (x) => ["VMME_" + x, "DEA_" + x, "IPX", "DEA_H"];
  const dia = (from, to, msg, path, o = {}) => st(from, to, msg, Object.assign({ iface: "S6a (via DEA et IPX)", proto: "DIAMETER", stack: "SCTP / Diameter S6a (TS 29.272) — routage par Destination-Realm", path }, o));
  const emm = (x, sens, msg, o = {}) => st(sens === "up" ? "UE" : "VMME_" + x, sens === "up" ? "VMME_" + x : "UE", msg, Object.assign({ iface: "LTE-Uu / S1-MME", proto: "NAS-EMM", stack: "RRC / S1AP / NAS EMM (TS 24.301)",
    path: sens === "up" ? ["UE", "ENB_" + x, "VMME_" + x] : ["VMME_" + x, "ENB_" + x, "UE"] }, o));
  const sbi = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ proto: "HTTP2", stack: "HTTP/2 / TLS — SBI (JSON) ; N32-f entre SEPP" }, o));
  const via = (x, b) => ["VAMF_" + x, "VSEPP_" + x, "IPX", "HSEPP", b];
  const nas5 = (x, sens, msg, o = {}) => st(sens === "up" ? "UE" : "VAMF_" + x, sens === "up" ? "VAMF_" + x : "UE", msg, Object.assign({ iface: "NR-Uu / N2", proto: "NAS-5GMM", stack: "RRC / NGAP / 5GMM (TS 24.501)",
    path: sens === "up" ? ["UE", "GNB_" + x, "VAMF_" + x] : ["VAMF_" + x, "GNB_" + x, "UE"] }, o));

  /* =================================================================
   * 4G — Steering of Roaming par refus de l'Update Location
   * ================================================================= */
  SIM.workflows.push({
    id: "4g-sor", gen: "4G", topo: "4G-SOR", category: "Itinérance internationale",
    title: "Steering of Roaming 4G — refus de l'ULR par la plateforme SoR, bascule vers le partenaire préféré",
    description: "L'abonné arrive dans un pays où son opérateur a un partenaire préféré (réseau B), mais son terminal s'attache au réseau A. La plateforme SoR du réseau nominal refuse l'Update Location venu de A (DIAMETER_UNABLE_TO_COMPLY) : la MME rejette l'Attach avec la cause #17, le terminal réessaie, puis choisit un autre réseau après cinq échecs. Si B couvre la zone, le terminal s'y attache et la plateforme laisse passer. Si B est absent, la plateforme cesse de refuser après le seuil configuré, pour ne pas laisser le client sans service.",
    nodes: ["UE", "ENB_A", "VMME_A", "DEA_A", "ENB_B", "VMME_B", "DEA_B", "IPX", "DEA_H", "SOR", "HSS"],
    steps: [
      self("UE", "Contexte : arrivée dans le pays visité", "Le terminal est allumé à l'arrivée. Deux réseaux sont visibles : A (002-05), le plus fort, et B (002-07), partenaire préféré de l'opérateur nominal. La liste de réseaux préférés de la SIM n'est pas à jour : le terminal choisit A.",
        { id: "sor4-ctx", params: { UE: { "Réseaux visibles": "002-05 (RSRP −88 dBm), 002-07 (RSRP −97 dBm)", "Liste OPLMN de la SIM": "ne contient pas 002-07 (ancienne version)", "Choix": "002-05 (signal le plus fort)" } },
          variants: ABSENT({ desc: "Le terminal est allumé à l'arrivée. Seul le réseau A (002-05) couvre la zone : le partenaire préféré B n'a pas d'antenne ici.", params: { UE: { "Réseaux visibles": "002-05 (RSRP −88 dBm) seulement", "Choix": "002-05" } } }) }),
      emm("A", "up", "ATTACH REQUEST", { desc: "Premier Attach sur le réseau A.", params: { "NAS-EMM": { "EPS attach type": "EPS attach", "EPS mobile identity": "IMSI " + IMSI, "Last visited TAI": "001-01 (réseau nominal)" } } }),
      dia("VMME_A", "HSS", "DIAMETER AIR / AIA + authentification EPS-AKA", CH("A").concat("HSS"), { desc: "Les demandes de vecteurs ne sont pas orientées : le HSS les sert normalement, puis la MME authentifie le terminal (Authentication, Security Mode Command).",
        params: { Diameter: { "Command-Code": "318 (AIR / AIA)", "Origin-Realm": REALM_A, "Destination-Realm": REALM_H, "Result-Code": "2001 DIAMETER_SUCCESS" } } }),
      dia("VMME_A", "SOR", "DIAMETER ULR (Update-Location-Request)", CH("A").concat("SOR"), { id: "sor4-ulr", desc: "Le DEA nominal oriente les ULR des abonnés en itinérance vers la plateforme SoR.",
        params: { Diameter: { "Command-Code": "316 (ULR)", "Origin-Host": "mme01." + REALM_A, "Origin-Realm": REALM_A, "User-Name": IMSI, "Visited-PLMN-Id": "002-05", "RAT-Type": "EUTRAN" }, "DEA nominal": { "Règle": "ULR d'itinérance → plateforme SoR" } } }),
      self("SOR", "Plateforme SoR : réseau non préféré → refus", "002-05 n'est pas le partenaire préféré dans ce pays, et c'est la première tentative de cet abonné : la plateforme refuse, avec un code qui laissera le terminal réessayer.",
        { id: "sor4-decision", params: { SoR: { "Pays visité": "002", "Partenaire préféré": "002-07", "Réseau demandé": "002-05 (non préféré)", "Tentatives pour cet IMSI": "1 / seuil 5", "Décision": "refus temporaire" } } }),
      dia("SOR", "VMME_A", "DIAMETER ULA — DIAMETER_UNABLE_TO_COMPLY", ["SOR", "DEA_H", "IPX", "DEA_A", "VMME_A"], { id: "sor4-ula-rej", desc: "Code générique, choisi à dessein : la MME le traduira par une cause qui n'interdit pas le réseau. Un refus « roaming not allowed » (cause #11) inscrirait le réseau A dans la liste des réseaux interdits de la SIM, et il y resterait même après un redémarrage.",
        params: { Diameter: { "Result-Code": "5012 DIAMETER_UNABLE_TO_COMPLY", "Origin-Realm": REALM_H, "Remarque": "ni Experimental-Result 5004 (ROAMING_NOT_ALLOWED), ni Error-Diagnostic" } } }),
      emm("A", "down", "ATTACH REJECT — cause #17 Network failure", { id: "sor4-reject", desc: "La MME traduit l'échec Diameter en cause EMM (TS 29.272, annexe A). La cause #17 n'interdit pas le réseau : le terminal incrémente son compteur de tentatives et réessaie.",
        params: { "NAS-EMM": { "Message": "Attach Reject", "EMM cause": "#17 Network failure" }, UE: { "Compteur de tentatives": "1", "Nouvel essai": "après T3411 (10 s)" } } }),
      self("SOR", "Tentatives 2 à 5 refusées de la même façon", "Le terminal réessaie sur le réseau A ; à chaque ULR, la plateforme incrémente le compteur de l'abonné et refuse.",
        { dt: 40000, params: { SoR: { "Tentatives": "2, 3, 4, 5 → refus (5012)" }, UE: { "Compteur de tentatives": "5 → T3402 (12 min) et nouvelle sélection de réseau" } } }),
      self("UE", "UE : aucun autre réseau → attente de T3402", "La recherche ne trouve que le réseau A. Le terminal reste sans service jusqu'à l'expiration de T3402 (12 minutes par défaut), puis remet son compteur à zéro et réessaie sur A.",
        { id: "sor4-t3402", dt: 720000, params: { UE: { "Réseaux trouvés": "002-05 seulement", "T3402": "12 min (valeur par défaut)", "Compteur de tentatives": "remis à 0 à l'expiration" } }, variants: ABSENT_SEUL }),
      self("UE", "UE : cinq échecs → sélection d'un autre réseau", "Au cinquième échec, le terminal considère le réseau A comme indisponible pour l'instant et choisit le réseau suivant dans sa liste : B.",
        { id: "sor4-plmnsel", params: { UE: { "Réseau A": "écarté temporairement (pas d'interdiction permanente)", "Nouveau choix": "002-07" } }, variants: PRESENT_SEUL }),
      emm("B", "up", "ATTACH REQUEST (réseau B)", { desc: "Attach sur le partenaire préféré.", params: { "NAS-EMM": { "EPS attach type": "EPS attach", "EPS mobile identity": "IMSI " + IMSI } }, variants: PRESENT_SEUL }),
      dia("VMME_B", "SOR", "DIAMETER AIR / ULR (réseau B)", CH("B").concat("SOR"), { desc: "Authentification normale, puis l'ULR de la MME B arrive à la plateforme SoR.",
        params: { Diameter: { "Command-Code": "316 (ULR)", "Origin-Realm": REALM_B, "Visited-PLMN-Id": "002-07" } }, variants: PRESENT_SEUL }),
      self("SOR", "Plateforme SoR : partenaire préféré → transmission", "002-07 est le partenaire préféré : la plateforme transmet l'ULR au HSS et remet le compteur de l'abonné à zéro.",
        { id: "sor4-pass", params: { SoR: { "Réseau demandé": "002-07 (préféré)", "Décision": "transmettre au HSS", "Compteur de l'abonné": "remis à 0" } },
          variants: ABSENT({ msg: "Plateforme SoR : seuil atteint → transmission", desc: "L'abonné a été refusé cinq fois et revient toujours sur A : il n'y a pas d'alternative pour lui. La plateforme laisse passer, pour ne pas le priver de service (GSMA IR.73).",
            params: { SoR: { "Réseau demandé": "002-05 (non préféré)", "Tentatives": "6 > seuil 5", "Décision": "transmettre au HSS (pas de partenaire disponible)" } } }) }),
      st("SOR", "HSS", "DIAMETER ULR (transmis)", { iface: "S6a", proto: "DIAMETER", stack: "SCTP / Diameter S6a (TS 29.272)", desc: "Le HSS reçoit l'ULR, enregistre la MME et prépare le profil.",
        params: { Diameter: { "Command-Code": "316 (ULR)", "Origin-Realm": REALM_B, "Visited-PLMN-Id": "002-07" } },
        variants: ABSENT({ params: { Diameter: { "Command-Code": "316 (ULR)", "Origin-Realm": REALM_A, "Visited-PLMN-Id": "002-05" } } }) }),
      dia("HSS", "VMME_B", "DIAMETER ULA — DIAMETER_SUCCESS", ["HSS", "DEA_H", "IPX", "DEA_B", "VMME_B"], { desc: "Le profil de l'abonné est livré à la MME B.",
        params: { Diameter: { "Result-Code": "2001 DIAMETER_SUCCESS", "Subscription-Data": "APN internet et ims, AMBR, VPLMN-Dynamic-Address-Allowed" } },
        variants: ABSENT({ to: "VMME_A", path: ["HSS", "DEA_H", "IPX", "DEA_A", "VMME_A"], desc: "Le profil est livré à la MME A." }) }),
      emm("B", "down", "ATTACH ACCEPT (réseau B)", { id: "sor4-accept", desc: "L'abonné est servi par le partenaire préféré : les tarifs de gros et la qualité négociés s'appliquent.",
        params: { "NAS-EMM": { "Message": "Attach Accept", "TAI list": "002-07-0x2B01", "GUTI": "002-07 / MMEGI 0x9001 / MMEC 0x02 / M-TMSI 0x31A0C4E2" } },
        variants: ABSENT({ from: "VMME_A", path: ["VMME_A", "ENB_A", "UE"], msg: "ATTACH ACCEPT (réseau A)", desc: "L'abonné est servi par le réseau A, faute de partenaire dans la zone.",
          params: { "NAS-EMM": { "Message": "Attach Accept", "TAI list": "002-05-0x1A01", "GUTI": "002-05 / MMEGI 0x8001 / MMEC 0x01 / M-TMSI 0x5C11D0A7" } } }) }),
      self("SOR", "Bilan", "L'orientation a réussi, au prix d'environ une minute de recherche de réseau et de dix messages S6a supplémentaires : c'est la limite du SoR par refus, que la 5G remplace par une liste protégée envoyée au terminal.",
        { params: { "SoR par refus": { "Résultat": "abonné sur le partenaire préféré", "Coût pour le client": "délai d'enregistrement (5 refus, T3411)", "Risque": "un refus permanent (#11) priverait le client du réseau A même sans alternative" } },
          variants: ABSENT({ desc: "Sans partenaire dans la zone, l'orientation ne peut pas réussir : le seuil de refus évite de laisser le client sans service, mais il a attendu plus de douze minutes (cinq refus, puis T3402). Un seuil inférieur à cinq aurait évité cette attente.", params: { "SoR par refus": { "Résultat": "abonné sur le réseau A (pas d'alternative)", "Coût pour le client": "plus de 12 min sans service", "Réglage clé": "seuil de refus et connaissance de la couverture des partenaires" } } }) }),
    ],
  });

  /* =================================================================
   * 5G — Steering of Roaming par l'UDM (TS 23.122 annexe C)
   * ================================================================= */
  const LISTE = "1 : 002-07 (NR, E-UTRA) ; 2 : 002-05 (NR, E-UTRA)";
  const LISTE_A = "1 : 002-05 (NR, E-UTRA) ; 2 : 002-07 (NR, E-UTRA)";
  SIM.workflows.push({
    id: "5g-sor", gen: "5G", topo: "5G-SOR", category: "Itinérance internationale",
    title: "Steering of Roaming 5G — liste de réseaux préférés de l'UDM, protégée par l'AUSF, dans le Registration Accept",
    description: "L'abonné s'enregistre sur le réseau A. Pendant l'enregistrement, l'UDM nominal obtient de la SoR-AF la liste des réseaux préférés, la fait protéger par l'AUSF (SoR-MAC-IAUSF, calculé avec KAUSF), et l'AMF visitée la remet au terminal dans le Registration Accept. Le réseau visité peut la lire, mais pas la modifier sans être détecté. Le terminal vérifie la protection, met à jour sa liste et accuse réception. Si le réseau courant n'est pas le préféré, il passe sur le réseau B : aucun refus, aucune tentative perdue.",
    nodes: ["UE", "GNB_A", "VAMF_A", "VSEPP_A", "GNB_B", "VAMF_B", "VSEPP_B", "IPX", "HSEPP", "HAUSF", "HUDM", "SORAF"],
    steps: [
      self("UE", "Contexte : enregistrement sur le réseau A", "Le terminal arrive dans le pays visité et choisit le réseau A (002-05), le plus fort ; sa liste de réseaux préférés est ancienne. L'opérateur nominal préfère désormais le réseau B (002-07).",
        { id: "sor5-ctx", params: { UE: { "Réseaux visibles": "002-05, 002-07", "Liste de la USIM": "ancienne (sans 002-07)", "Choix": "002-05" }, "SoR-AF": { "Politique": "002-07 préféré dans le pays 002" } },
          variants: PREF({ desc: "Le terminal choisit le réseau A (002-05). L'opérateur nominal a revu ses accords : A est désormais son partenaire préféré dans ce pays.", params: { UE: { "Choix": "002-05" }, "SoR-AF": { "Politique": "002-05 préféré dans le pays 002" } } }) }),
      nas5("A", "up", "REGISTRATION REQUEST (initial, SUCI)", { desc: "Enregistrement initial sur le réseau A.", params: { "NAS-5GMM": { "5GS registration type": "initial registration", "5GS mobile identity": "SUCI 001-01, schéma de protection ECIES profil A", "Requested NSSAI": "SST 1" } } }),
      sbi("VAMF_A", "HAUSF", "Authentification 5G-AKA (AUSF nominale)", { iface: "SBI → SEPP / N32", path: via("A", "HAUSF"), desc: "Authentification contrôlée par le réseau nominal. À son issue, l'AUSF et le terminal partagent la clé KAUSF : elle servira à protéger la liste SoR.",
        params: { HTTP2: { ":method": "POST", ":path": "/nausf-auth/v1/ue-authentications" }, "AuthenticationInfo": { "servingNetworkName": "5G:mnc005.mcc002.3gppnetwork.org" }, "Résultat": { "authResult": "AUTHENTICATION_SUCCESS", "KAUSF": "conservée par l'AUSF (et calculée par l'UE)" } } }),
      nas5("A", "down", "SECURITY MODE COMMAND / COMPLETE", { desc: "Activation de la sécurité NAS.", params: { "NAS-5GMM": { "Algorithmes": "128-5G-EA2 / 128-5G-IA2" } } }),
      sbi("VAMF_A", "HUDM", "Nudm_UECM_Registration (amf-3gpp-access)", { iface: "SBI → SEPP / N32", path: via("A", "HUDM"), desc: "L'AMF A s'enregistre auprès de l'UDM nominal.",
        params: { HTTP2: { ":method": "PUT", ":path": "/nudm-uecm/v1/" + SUPI + "/registrations/amf-3gpp-access" }, "Amf3GppAccessRegistration": { "amfInstanceId": "amf-a01", "guami": "002-05-01-001-00", "ratType": "NR" } } }),
      sbi("VAMF_A", "HUDM", "Nudm_SDM_Get (am-data)", { id: "sor5-sdm", iface: "SBI → SEPP / N32", path: via("A", "HUDM"), desc: "L'AMF demande les données d'accès et de mobilité ; l'UDM y joindra l'information SoR.",
        params: { HTTP2: { ":method": "GET", ":path": "/nudm-sdm/v2/" + SUPI + "/am-data?plmn-id={\"mcc\":\"002\",\"mnc\":\"05\"}" } } }),
      sbi("HUDM", "SORAF", "Nsoraf_SoR_Get", { iface: "Nsoraf (SBI)", desc: "L'UDM demande la liste d'orientation pour cet abonné, présent sur 002-05.",
        params: { HTTP2: { ":method": "GET", ":path": "/nsoraf-sor/v1/" + SUPI + "/sor-information?plmn-id={\"mcc\":\"002\",\"mnc\":\"05\"}" } } }),
      sbi("SORAF", "HUDM", "200 OK (steeringInfo)", { id: "sor5-liste", iface: "Nsoraf (SBI)", desc: "Liste des réseaux préférés, par ordre de priorité, avec les technologies d'accès ; accusé de réception demandé.",
        params: { HTTP2: { ":status": "200" }, "SorInformation": { "steeringContainer": LISTE, "sorAckIndication": "true", "sorSendingTime": "2026-12-12T10:15:02Z" } },
        variants: PREF({ params: { HTTP2: { ":status": "200" }, "SorInformation": { "steeringContainer": LISTE_A, "sorAckIndication": "true", "sorSendingTime": "2026-12-12T10:15:02Z" } } }) }),
      sbi("HUDM", "HAUSF", "Nausf_SoRProtection_Protect", { iface: "N13 (Nudm)", desc: "L'AUSF protège la liste avec KAUSF : seul le terminal pourra vérifier qu'elle vient de son opérateur et n'a pas été modifiée.",
        params: { HTTP2: { ":method": "POST", ":path": "/nausf-sorprotection/v1/" + SUPI + "/ue-sor" }, "SorInfo": { "steeringContainer": "liste ci-dessus", "ackInd": "true" } } }),
      sbi("HAUSF", "HUDM", "200 OK (SoR-MAC-IAUSF, CounterSoR, SoR-XMAC-IUE)", { iface: "N13 (Nudm)", desc: "L'AUSF renvoie le code d'intégrité, le compteur anti-rejeu et le code attendu en retour du terminal (gardé par l'UDM).",
        params: { HTTP2: { ":status": "200" }, "SorSecurityInfo": { "sorMacIausf": "0x9C4E…", "counterSor": "0x0007", "sorXmacIue": "0x51B2… (gardé par l'UDM)" } } }),
      sbi("HUDM", "VAMF_A", "200 OK (am-data + sorInfo)", { path: ["HUDM", "HSEPP", "IPX", "VSEPP_A", "VAMF_A"], iface: "N32 / SBI", desc: "Les données d'accès et le conteneur SoR protégé partent vers l'AMF visitée, qui ne peut pas le modifier sans être détectée.",
        params: { HTTP2: { ":status": "200" }, "AccessAndMobilitySubscriptionData": { "nssai": "SST 1", "sorInfo": "steeringContainer, sorMacIausf, countersor, ackInd" } } }),
      nas5("A", "down", "REGISTRATION ACCEPT [SOR transparent container]", { id: "sor5-accept", desc: "Le conteneur SoR est transmis au terminal tel quel.",
        params: { "NAS-5GMM": { "5G-GUTI": "002-05 / 0x01 / 0x001 / 0 / 5G-TMSI 0x77A1C0D2", "SOR transparent container": { "SOR data type": "steering of roaming information", "List type": "PLMN ID and access technology list", "ACK": "requested", "Liste": LISTE, "SOR-MAC-IAUSF": "0x9C4E…", "CounterSOR": "0x0007" } } },
        variants: PREF({ params: { "NAS-5GMM": { "5G-GUTI": "002-05 / 0x01 / 0x001 / 0 / 5G-TMSI 0x77A1C0D2", "SOR transparent container": { "List type": "PLMN ID and access technology list", "ACK": "requested", "Liste": LISTE_A, "SOR-MAC-IAUSF": "0x9C4E…", "CounterSOR": "0x0007" } } } }) }),
      self("UE", "UE : vérification et mise à jour de la liste", "Le terminal recalcule le code avec sa propre KAUSF : il est identique, la liste vient bien de l'opérateur nominal. Il remplace la liste « Operator Controlled PLMN Selector » de la USIM.",
        { id: "sor5-verif", params: { UE: { "SOR-MAC-IAUSF": "vérifié", "CounterSOR": "plus récent que le précédent (pas de rejeu)", "Liste OPLMN": LISTE } },
          variants: PREF({ params: { UE: { "SOR-MAC-IAUSF": "vérifié", "Liste OPLMN": LISTE_A } } }) }),
      nas5("A", "up", "REGISTRATION COMPLETE [SOR transparent container : SoR-MAC-IUE]", { desc: "Le terminal accuse réception avec un code calculé à partir de KAUSF.",
        params: { "NAS-5GMM": { "SOR transparent container": { "SOR data type": "acknowledgement", "SOR-MAC-IUE": "0x51B2…" } } } }),
      sbi("VAMF_A", "HUDM", "Nudm_SDM_Info (accusé SoR)", { path: via("A", "HUDM"), iface: "SBI → SEPP / N32", desc: "L'UDM compare SoR-MAC-IUE au code attendu : le terminal a bien reçu la liste authentique.",
        params: { HTTP2: { ":method": "PUT", ":path": "/nudm-sdm/v2/" + SUPI + "/am-data/sor-ack" }, "AcknowledgeInfo": { "sorMacIue": "0x51B2…", "Résultat UDM": "égal à SoR-XMAC-IUE : accusé validé" } } }),
      self("UE", "UE : un réseau plus prioritaire est disponible", "Le réseau courant (002-05) est au rang 2 et le réseau 002-07 (rang 1) est visible : en sélection automatique, le terminal lance une sélection de réseau dès la fin de la connexion de signalisation.",
        { id: "sor5-resel", params: { UE: { "Réseau courant": "002-05, rang 2", "Réseau disponible de rang 1": "002-07", "Action": "sélection de réseau → 002-07" } }, variants: NONPREF_SEUL }),
      nas5("B", "up", "REGISTRATION REQUEST (réseau B)", { id: "sor5-regb", desc: "Le terminal est déjà enregistré et change de zone : c'est un enregistrement de mobilité, avec le 5G-GUTI attribué par le réseau A.", params: { "NAS-5GMM": { "5GS registration type": "mobility registration updating", "5GS mobile identity": "5G-GUTI 002-05 / 0x01 / 0x001 / 0 / 5G-TMSI 0x77A1C0D2" } }, variants: NONPREF_SEUL }),
      nas5("B", "down", "IDENTITY REQUEST / RESPONSE (SUCI)", { desc: "Les réseaux A et B sont concurrents : pas d'interface N14 entre leurs AMF. L'AMF B ne peut pas récupérer le contexte ; elle demande donc son identité au terminal.", params: { "NAS-5GMM": { "Identity type": "SUCI", "Mobile identity (réponse)": "SUCI 001-01, schéma de protection ECIES profil A" } }, variants: NONPREF_SEUL }),
      sbi("VAMF_B", "HUDM", "Authentification puis Nudm_UECM_Registration (AMF B)", { path: via("B", "HUDM"), iface: "SBI → SEPP / N32", desc: "Le réseau B authentifie le terminal (AUSF nominale) et s'enregistre auprès de l'UDM.",
        params: { HTTP2: { ":method": "PUT", ":path": "/nudm-uecm/v1/" + SUPI + "/registrations/amf-3gpp-access" }, "Amf3GppAccessRegistration": { "amfInstanceId": "amf-b01", "guami": "002-07-01-001-00" } }, variants: NONPREF_SEUL }),
      sbi("HUDM", "VAMF_A", "Nudm_UECM_DeregistrationNotification", { path: ["HUDM", "HSEPP", "IPX", "VSEPP_A", "VAMF_A"], iface: "N32 / SBI", desc: "L'UDM avertit l'AMF A que l'abonné est désormais servi ailleurs ; elle supprime son contexte.",
        params: { HTTP2: { ":method": "POST", ":path": "{deregCallbackUri}" }, "DeregistrationData": { "deregReason": "UE_REGISTRATION_AREA_CHANGE", "accessType": "3GPP_ACCESS" } }, variants: NONPREF_SEUL }),
      nas5("B", "down", "REGISTRATION ACCEPT (réseau B)", { id: "sor5-accept-b", desc: "L'abonné est servi par le partenaire préféré. La liste n'a pas changé : l'UDM peut ne pas renvoyer de conteneur SoR.",
        params: { "NAS-5GMM": { "5G-GUTI": "002-07 / 0x02 / 0x001 / 0 / 5G-TMSI 0x1F09E3B4", "Allowed NSSAI": "SST 1" } }, variants: NONPREF_SEUL }),
      self("UE", "Bilan", "Le terminal est passé sur le partenaire préféré sans aucun refus : la liste protégée a remplacé les cinq rejets du SoR 4G. Si la vérification du code avait échoué, le terminal aurait ignoré la liste (et, selon la configuration de la USIM, aurait cherché un autre réseau).",
        { params: { "SoR 5G": { "Refus": "aucun", "Délai": "une sélection de réseau", "Sécurité": "liste protégée par KAUSF, accusé de réception vérifié par l'UDM", "Réseau visité": "relaie sans pouvoir modifier" } },
          variants: PREF({ desc: "Le réseau courant est en tête de liste : le terminal y reste. La liste mise à jour servira aux prochains voyages et en cas de perte de couverture.", params: { "SoR 5G": { "Refus": "aucun", "Action": "aucune (réseau courant préféré)", "Liste de la USIM": "mise à jour" } } }) }),
    ],
  });
})();
