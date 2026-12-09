/* =====================================================================
 * workflows_national.js — Deux opérateurs mobiles d'un même pays
 * Interconnexion nationale : appel avec portabilité, SMS (routeur et
 * pare-feu SMS), VoLTE et VoNR entre deux cœurs IMS (II-NNI).
 * Topologies en trois zones : opérateur A, interconnexion, opérateur B.
 * Références : TS 23.066 (portabilité, MNP-SRF), 29.002 (MAP), 23.040 (SMS),
 *              TS 23.840 / GSMA IR.70 (SMS Home Routing), TS 29.165 (II-NNI),
 *              TS 23.228 (IMS, IBCF / TrGW), RFC 6116 / RFC 4694 (ENUM, npdi / rn),
 *              GSMA IR.92 / NG.114 (VoLTE / VoNR)
 * ===================================================================== */
(function () {
  "use strict";
  const SIM = (window.SIM = window.SIM || { topologies: {}, workflows: [], tps: [], nodeInfo: {}, ifaceInfo: {} });
  const st = (from, to, msg, o = {}) => Object.assign({ from, to, msg }, o);
  const self = (node, msg, desc, o = {}) => Object.assign({ from: node, to: node, msg, proto: "INTERNAL", iface: "Traitement interne", desc }, o);
  const ID = SIM.ID || {};

  /* ---------------- Les deux opérateurs ---------------- */
  const A_NUM = ID.MSISDN || "999 70 11 22 33";          // abonné de l'opérateur A (appelant)
  const PORTE = "999 70 44 55 66";                        // numéro de la plage de A, porté chez B
  const B_NUM = "999 75 12 34 56";                        // abonné de l'opérateur B
  const RN_B = "1075";                                     // numéro de routage (préfixe) de l'opérateur B
  const MSRN_B = "999 75 90 00 08";
  const IMSI_B = "001020987654321";
  const DOM_A = "ims.mnc001.mcc001.3gppnetwork.org", DOM_B = "ims.mnc002.mcc001.3gppnetwork.org";
  const MSC_A_GT = ID.MSC_GT || "999 70 00 01 01", SMSC_A_GT = "999 70 00 01 00";
  const HLR_B_GT = "999 75 00 02 01", MSC_B_GT = "999 75 00 01 01", SMSR_B_GT = "999 75 00 09 01";
  const tel = (n) => "tel:+" + n.replace(/ /g, "");

  const ZONES = (a, t, w) => [
    { x0: 0, x1: a, label: "Opérateur A · 001-01 · +999 70" },
    { x0: a, x1: t, label: "Interconnexion", cls: "transit" },
    { x0: t, x1: w, label: "Opérateur B · 001-02 · +999 75" },
  ];

  /* =================================================================
   * TOPOLOGIES
   * ================================================================= */
  SIM.topologies["2G-ICX"] = {
    label: "Interconnexion nationale GSM : portabilité, SS7, SMS",
    w: 1360, h: 480, zones: ZONES(560, 720, 1360),
    nodes: {
      MS_A:   { label: "MS (A)",          sub: "Abonné de A",            x: 50,   y: 220, info: "MS" },
      BTS_A:  { label: "BTS",             sub: "Opérateur A",            x: 165,  y: 220, info: "BTS" },
      BSC_A:  { label: "BSC",             sub: "Opérateur A",            x: 285,  y: 220, info: "BSC" },
      MSC_A:  { label: "MSC/VLR A",       sub: "Opérateur A",            x: 440,  y: 150, info: "MSC" },
      NPDB:   { label: "Base portabilité", sub: "MNP-SRF (A)",           x: 440,  y: 30,  info: "NPDB" },
      SMSC_A: { label: "SMSC A",          sub: "Centre de messages",     x: 440,  y: 330, info: "SMSC" },
      POI:    { label: "Point d'interco.", sub: "ISUP / SIP-I",          x: 640,  y: 150, info: "POI" },
      STPN:   { label: "STP national",    sub: "Interconnexion SS7",     x: 640,  y: 330, info: "STPN" },
      GMSC_B: { label: "GMSC B",          sub: "Passerelle d'entrée",    x: 800,  y: 150, info: "GMSC" },
      HLR_B:  { label: "HLR B",           sub: "Opérateur B",            x: 950,  y: 40,  info: "HLR" },
      SMSFW:  { label: "Routeur SMS B",   sub: "Pare-feu SMS / SS7",     x: 800,  y: 330, info: "SMSFW" },
      MSC_B:  { label: "MSC/VLR B",       sub: "Opérateur B",            x: 950,  y: 220, info: "MSC" },
      BSC_B:  { label: "BSC",             sub: "Opérateur B",            x: 1080, y: 220, info: "BSC" },
      BTS_B:  { label: "BTS",             sub: "Opérateur B",            x: 1190, y: 220, info: "BTS" },
      MS_B:   { label: "MS (B)",          sub: "Abonné de B",            x: 1300, y: 220, info: "MS" },
    },
    links: [
      { a: "MS_A", b: "BTS_A", iface: "Um" },
      { a: "BTS_A", b: "BSC_A", iface: "Abis" },
      { a: "BSC_A", b: "MSC_A", iface: "A" },
      { a: "MSC_A", b: "NPDB", iface: "Portabilité (MAP)" },
      { a: "MSC_A", b: "SMSC_A", iface: "E (MAP)" },
      { a: "MSC_A", b: "POI", iface: "Interconnexion voix (ISUP / SIP-I)", etiquette: "ISUP / SIP-I" },
      { a: "POI", b: "GMSC_B", iface: "Interconnexion voix (ISUP / SIP-I)", etiquette: "ISUP / SIP-I" },
      { a: "SMSC_A", b: "STPN", iface: "Interconnexion SS7 (MAP)", etiquette: "MAP (SS7)" },
      { a: "STPN", b: "SMSFW", iface: "Interconnexion SS7 (MAP)", etiquette: "MAP (SS7)" },
      { a: "GMSC_B", b: "HLR_B", iface: "C (MAP)" },
      { a: "GMSC_B", b: "MSC_B", iface: "ISUP" },
      { a: "HLR_B", b: "MSC_B", iface: "D (MAP)" },
      { a: "SMSFW", b: "HLR_B", iface: "C (MAP)" },
      { a: "SMSFW", b: "MSC_B", iface: "E (MAP)" },
      { a: "MSC_B", b: "BSC_B", iface: "A" },
      { a: "BSC_B", b: "BTS_B", iface: "Abis" },
      { a: "BTS_B", b: "MS_B", iface: "Um" },
    ],
  };

  // 4G et 5G : même disposition, deux cœurs IMS reliés par leurs IBCF
  const IMS_COMMUN = {
    PCSCF_A: { label: "P-CSCF A",        sub: "IMS A",                  x: 430,  y: 310, info: "PCSCF" },
    SCSCF_A: { label: "S-CSCF / TAS A",  sub: "IMS A (BGCF)",           x: 430,  y: 170, info: "SCSCF" },
    ENUM:    { label: "ENUM / DNS",      sub: "Portabilité (A)",        x: 430,  y: 40,  info: "ENUM" },
    IBCF_A:  { label: "IBCF / TrGW A",   sub: "Bordure IMS A",          x: 560,  y: 300, info: "IBCF" },
    ICX:     { label: "Interconnexion IP", sub: "II-NNI (SIP / RTP)",   x: 780,  y: 300, info: "ICX" },
    IBCF_B:  { label: "IBCF / TrGW B",   sub: "Bordure IMS B",          x: 1000, y: 300, info: "IBCF" },
    ICSCF_B: { label: "I-CSCF B",        sub: "IMS B",                  x: 1000, y: 170, info: "ICSCF" },
    SCSCF_B: { label: "S-CSCF / TAS B",  sub: "IMS B",                  x: 1130, y: 170, info: "SCSCF" },
    PCSCF_B: { label: "P-CSCF B",        sub: "IMS B",                  x: 1130, y: 310, info: "PCSCF" },
    UE_A:    { label: "UE (A)",          sub: "Abonné de A",            x: 50,   y: 300, info: "UE" },
    UE_B:    { label: "UE (B)",          sub: "Abonné de B",            x: 1510, y: 300, info: "UE" },
  };
  const LIENS_IMS = [
    { a: "PCSCF_A", b: "SCSCF_A", iface: "Mw" },
    { a: "SCSCF_A", b: "ENUM", iface: "ENUM (DNS)" },
    { a: "SCSCF_A", b: "IBCF_A", iface: "Mx (SIP)" },
    { a: "IBCF_A", b: "ICX", iface: "II-NNI (SIP / RTP)", etiquette: "II-NNI" },
    { a: "ICX", b: "IBCF_B", iface: "II-NNI (SIP / RTP)", etiquette: "II-NNI" },
    { a: "IBCF_B", b: "ICSCF_B", iface: "Mx (SIP)" },
    { a: "ICSCF_B", b: "SCSCF_B", iface: "Mw" },
    { a: "SCSCF_B", b: "PCSCF_B", iface: "Mw" },
  ];

  SIM.topologies["4G-ICX"] = {
    label: "Interconnexion nationale VoLTE : deux cœurs IMS (II-NNI)",
    w: 1560, h: 520, zones: ZONES(620, 940, 1560),
    nodes: Object.assign({}, IMS_COMMUN, {
      ENB_A:  { label: "eNodeB",          sub: "Opérateur A",            x: 160,  y: 300, info: "ENB" },
      MME_A:  { label: "MME A",           sub: "Opérateur A",            x: 290,  y: 170, info: "MME" },
      PGW_A:  { label: "S-GW / P-GW A",   sub: "APN ims",                x: 160,  y: 450, info: "PGW" },
      PCRF_A: { label: "PCRF A",          sub: "Opérateur A",            x: 430,  y: 450, info: "PCRF" },
      HSS_B:  { label: "HSS B",           sub: "Opérateur B",            x: 1130, y: 40,  info: "HSS" },
      PCRF_B: { label: "PCRF B",          sub: "Opérateur B",            x: 1130, y: 450, info: "PCRF" },
      MME_B:  { label: "MME B",           sub: "Opérateur B",            x: 1270, y: 170, info: "MME" },
      PGW_B:  { label: "S-GW / P-GW B",   sub: "APN ims",                x: 1400, y: 450, info: "PGW" },
      ENB_B:  { label: "eNodeB",          sub: "Opérateur B",            x: 1400, y: 300, info: "ENB" },
    }),
    links: LIENS_IMS.concat([
      { a: "UE_A", b: "ENB_A", iface: "LTE-Uu" },
      { a: "ENB_A", b: "MME_A", iface: "S1-MME" },
      { a: "ENB_A", b: "PGW_A", iface: "S1-U / S5" },
      { a: "MME_A", b: "PGW_A", iface: "S11" },
      { a: "PGW_A", b: "PCRF_A", iface: "Gx" },
      { a: "PCRF_A", b: "PCSCF_A", iface: "Rx" },
      { a: "PGW_A", b: "PCSCF_A", iface: "SGi (APN ims)" },
      { a: "PGW_A", b: "IBCF_A", iface: "Mb (RTP)" },
      { a: "ICSCF_B", b: "HSS_B", iface: "Cx" },
      { a: "SCSCF_B", b: "HSS_B", iface: "Cx" },
      { a: "PCSCF_B", b: "PCRF_B", iface: "Rx" },
      { a: "PCRF_B", b: "PGW_B", iface: "Gx" },
      { a: "PCSCF_B", b: "PGW_B", iface: "SGi (APN ims)" },
      { a: "IBCF_B", b: "PGW_B", iface: "Mb (RTP)" },
      { a: "MME_B", b: "PGW_B", iface: "S11" },
      { a: "MME_B", b: "ENB_B", iface: "S1-MME" },
      { a: "PGW_B", b: "ENB_B", iface: "S1-U / S5" },
      { a: "ENB_B", b: "UE_B", iface: "LTE-Uu" },
    ]),
  };

  SIM.topologies["5G-ICX"] = {
    label: "Interconnexion nationale VoNR : deux cœurs 5G et IMS (II-NNI)",
    w: 1560, h: 520, zones: ZONES(620, 940, 1560),
    nodes: Object.assign({}, IMS_COMMUN, {
      GNB_A:  { label: "gNodeB",          sub: "Opérateur A",            x: 160,  y: 300, info: "GNB" },
      AMF_A:  { label: "AMF A",           sub: "Opérateur A",            x: 290,  y: 170, info: "AMF" },
      SMF_A:  { label: "SMF A",           sub: "Opérateur A",            x: 290,  y: 450, info: "SMF" },
      UPF_A:  { label: "UPF A",           sub: "DNN ims",                x: 160,  y: 450, info: "UPF" },
      PCF_A:  { label: "PCF A",           sub: "Opérateur A",            x: 430,  y: 450, info: "PCF" },
      UDM_B:  { label: "HSS / UDM B",     sub: "Opérateur B",            x: 1130, y: 40,  info: "UDM" },
      PCF_B:  { label: "PCF B",           sub: "Opérateur B",            x: 1130, y: 450, info: "PCF" },
      AMF_B:  { label: "AMF B",           sub: "Opérateur B",            x: 1270, y: 170, info: "AMF" },
      SMF_B:  { label: "SMF B",           sub: "Opérateur B",            x: 1270, y: 450, info: "SMF" },
      UPF_B:  { label: "UPF B",           sub: "DNN ims",                x: 1400, y: 450, info: "UPF" },
      GNB_B:  { label: "gNodeB",          sub: "Opérateur B",            x: 1400, y: 300, info: "GNB" },
    }),
    links: LIENS_IMS.concat([
      { a: "UE_A", b: "GNB_A", iface: "NR-Uu" },
      { a: "GNB_A", b: "AMF_A", iface: "N2 (NGAP)" },
      { a: "GNB_A", b: "UPF_A", iface: "N3" },
      { a: "AMF_A", b: "SMF_A", iface: "N11 (Nsmf)" },
      { a: "SMF_A", b: "UPF_A", iface: "N4 (PFCP)" },
      { a: "SMF_A", b: "PCF_A", iface: "N7 (Npcf)" },
      { a: "PCF_A", b: "PCSCF_A", iface: "N5 (Npcf)" },
      { a: "UPF_A", b: "PCSCF_A", iface: "N6 (DNN ims)" },
      { a: "UPF_A", b: "IBCF_A", iface: "Mb (RTP)" },
      { a: "ICSCF_B", b: "UDM_B", iface: "Cx (HSS)" },
      { a: "SCSCF_B", b: "UDM_B", iface: "Cx (HSS)" },
      { a: "PCSCF_B", b: "PCF_B", iface: "N5 (Npcf)" },
      { a: "PCF_B", b: "SMF_B", iface: "N7 (Npcf)" },
      { a: "SMF_B", b: "AMF_B", iface: "N11 (Nsmf)" },
      { a: "SMF_B", b: "UPF_B", iface: "N4 (PFCP)" },
      { a: "AMF_B", b: "GNB_B", iface: "N2 (NGAP)" },
      { a: "UPF_B", b: "GNB_B", iface: "N3" },
      { a: "UPF_B", b: "PCSCF_B", iface: "N6 (DNN ims)" },
      { a: "IBCF_B", b: "UPF_B", iface: "Mb (RTP)" },
      { a: "GNB_B", b: "UE_B", iface: "NR-Uu" },
    ]),
  };

  /* ---------------- Fiches ---------------- */
  Object.assign(SIM.nodeInfo, {
    NPDB: { title: "Base de portabilité (MNP-SRF / NPDB)", text: "Copie locale de la base nationale des numéros portés. Interrogée avant d'acheminer un appel (All Call Query), elle indique si le numéro a changé d'opérateur et donne le numéro de routage (préfixe) de l'opérateur qui le sert aujourd'hui.", specs: "TS 23.066, ITU-T Q.769.1" },
    POI: { title: "Point d'interconnexion (POI)", text: "Faisceaux entre les commutateurs de deux opérateurs (ISUP sur TDM, ou SIP-I / BICC sur IP). Chaque appel qui le traverse donne lieu à un ticket d'interconnexion : l'opérateur de l'appelant paie à l'autre la terminaison d'appel.", specs: "ITU-T Q.764, Q.1912.5" },
    STPN: { title: "STP national (interconnexion SS7)", text: "Points de transfert sémaphore qui relient les réseaux SS7 des opérateurs d'un même pays ; ils acheminent le MAP par Global Title et appliquent un premier filtrage.", specs: "ITU-T Q.704, Q.714" },
    SMSFW: { title: "Routeur SMS / pare-feu SMS et SS7", text: "Point d'entrée des SMS et du MAP venant des autres opérateurs (SMS Home Routing). Il répond lui-même aux SRI-for-SM sans révéler l'IMSI ni le MSC réel, contrôle chaque MT-ForwardSM (centre émetteur autorisé, cohérence des adresses, spam, fraude) et compte les SMS pour la facturation d'interconnexion.", specs: "TS 23.840, GSMA IR.70, FS.11" },
    ENUM: { title: "ENUM / DNS (portabilité)", text: "Annuaire DNS qui transforme un numéro E.164 en adresse SIP (enregistrement NAPTR). Interrogé par le S-CSCF / BGCF, il indique l'opérateur qui sert le numéro, en tenant compte de la portabilité (paramètres npdi et rn).", specs: "RFC 6116, RFC 4694, GSMA IR.67" },
    IBCF: { title: "IBCF / TrGW — bordure IMS", text: "Interconnection Border Control Function : point d'entrée et de sortie de la signalisation SIP entre opérateurs. Il masque la topologie interne (Via, Record-Route), filtre les en-têtes, contrôle les codecs et pilote la TrGW (Transition Gateway), par laquelle passe le média RTP.", specs: "TS 23.228, 29.165" },
    ICSCF: { title: "I-CSCF — Interrogating CSCF", text: "Point d'entrée des requêtes SIP destinées aux abonnés de l'opérateur : il demande au HSS (Diameter Cx, LIR) quel S-CSCF sert l'abonné appelé, puis lui transmet la requête.", specs: "TS 24.229, 29.228" },
    ICX: { title: "Interconnexion IP nationale (II-NNI)", text: "Liaison IP entre les bordures IMS des deux opérateurs, directe ou par un opérateur de transit : SIP pour la signalisation, RTP pour le média, avec la qualité de service convenue.", specs: "TS 29.165, GSMA IR.95" },
  });
  Object.assign(SIM.ifaceInfo, {
    "Portabilité (MAP)": "MSC ↔ base de portabilité : MAP Send Routing Information (MNP-SRF), ou INAP selon les pays.",
    "E (MAP)": "MSC ↔ centre de messages : MAP MO-ForwardSM et MT-ForwardSM.",
    "Interconnexion voix (ISUP / SIP-I)": "Faisceaux d'interconnexion entre deux opérateurs : ISUP, ou SIP-I / BICC en IP.",
    "Interconnexion SS7 (MAP)": "Signalisation SS7 entre opérateurs d'un même pays : MAP routé par Global Title (SMS, localisation).",
    "ENUM (DNS)": "S-CSCF / BGCF ↔ ENUM : requête DNS NAPTR sur le numéro E.164 (domaine e164.arpa ou ENUM d'opérateurs).",
    "Mx (SIP)": "CSCF / BGCF ↔ IBCF : SIP vers la bordure IMS.",
    "II-NNI (SIP / RTP)": "IBCF ↔ IBCF : SIP (et RTP entre les TrGW) entre deux opérateurs IMS.",
    "S1-U / S5": "eNodeB ↔ S-GW / P-GW : GTP-U du plan usager (S-GW et P-GW regroupés ici).",
  });

  /* =================================================================
   * 2G — APPEL D'UN ABONNÉ A VERS UN NUMÉRO PORTÉ CHEZ B
   * ================================================================= */
  const ICX_A_B = ["MSC_A", "POI", "GMSC_B"];
  SIM.workflows.push({
    id: "2g-icx-mnp", gen: "2G", topo: "2G-ICX", category: "Interconnexion nationale",
    title: "Appel d'un abonné A vers un abonné B — portabilité (All Call Query), point d'interconnexion",
    description: "L'abonné de A appelle un numéro de la plage de A… qui a été porté chez l'opérateur B. Le MSC de A interroge la base de portabilité avant d'acheminer : elle donne le numéro de routage de B. L'appel part par le point d'interconnexion vers le GMSC de B, qui interroge son HLR et obtient un MSRN, comme pour un appel venant du réseau fixe. A paiera à B la terminaison d'appel.",
    nodes: ["MS_A", "BTS_A", "BSC_A", "MSC_A", "NPDB", "POI", "GMSC_B", "HLR_B", "MSC_B", "BSC_B", "BTS_B", "MS_B"],
    steps: [
      st("MS_A", "MSC_A", "CM SERVICE REQUEST + authentification et chiffrement", { iface: "Um / A", proto: "MM", stack: "RR / BSSMAP / MM", desc: "L'abonné de A lance un appel ; authentification et chiffrement habituels.", params: { MM: { "CM service type": "Mobile originating call", "Mobile identity": "TMSI 0x4F2A19C3" } } }),
      st("MS_A", "MSC_A", "CC SETUP", { iface: "Um / A", proto: "CC", stack: "CC (TS 24.008)", desc: "Le numéro composé appartient à la plage de numéros attribuée à A.", params: { CC: { "Called party BCD number": "70 44 55 66 (national)", "Bearer capability": "speech" } } }),
      self("MSC_A", "MSC A : numéro à vérifier", "Dans un pays avec portabilité, un numéro de la plage de A peut appartenir à un client de B : le MSC interroge la base avant tout acheminement.", { params: { MSC: { "Plage d'origine du numéro": "opérateur A (70)", "Méthode": "All Call Query (ACQ)" } } }),
      st("MSC_A", "NPDB", "MAP SEND ROUTING INFORMATION (portabilité)", { id: "icx-np-req", iface: "Portabilité (MAP)", proto: "MAP", stack: "SCCP / TCAP / MAP (TS 23.066)", desc: "Requête à la base de portabilité (MNP-SRF).", params: { MAP: { "Operation": "sendRoutingInfo (22)", "msisdn": PORTE, "interrogationType": "basicCall", "Demande": "mnpRequestedInfo" } } }),
      st("NPDB", "MSC_A", "MAP SEND ROUTING INFORMATION ack (numéro porté)", { id: "icx-np-rsp", iface: "Portabilité (MAP)", proto: "MAP", stack: "SCCP / TCAP / MAP", desc: "Le numéro a quitté A : la base donne le numéro de routage de l'opérateur B.", params: { MAP: { "numberPortabilityStatus": "ownNumberPortedOut", "routeingNumber": RN_B + " (opérateur B)", "Date du portage": "14/10/2026" } } }),
      self("MSC_A", "MSC A : acheminement vers B", "Le numéro de routage 1075 désigne B : l'appel est dirigé vers le faisceau d'interconnexion avec B.", { params: { MSC: { "Route": "faisceau POI-B (SIP-I)", "Numéro appelé émis": RN_B + " 70 44 55 66", "Ticket": "appel sortant d'interconnexion vers B" } } }),
      st("MSC_A", "MS_A", "CC CALL PROCEEDING + BSSMAP ASSIGNMENT", { iface: "A / Um", proto: "BSSMAP", stack: "CC / BSSMAP / RR", desc: "Allocation du canal de trafic de l'appelant (avant la sonnerie).", params: { BSSMAP: { "Channel type": "TCH/F, AMR" } } }),
      st("MSC_A", "GMSC_B", "ISUP IAM (interconnexion)", { id: "icx-iam", iface: "Interconnexion voix (ISUP / SIP-I)", proto: "ISUP", stack: "ISUP (ou SIP-I) — interconnexion", path: ICX_A_B, desc: "L'appel entre chez B avec le numéro de routage devant le numéro composé.", params: { ISUP: { "Called Party Number": RN_B + " 70 44 55 66 (national)", "Calling Party Number": A_NUM, "Forward Call Indicators": "ISUP all the way, ported number queried" } } }),
      self("GMSC_B", "GMSC B : numéro de routage reconnu", "1075 est le préfixe de B : le GMSC le retire et traite l'appel comme un appel entrant vers son abonné.", { params: { GMSC: { "Numéro de routage": RN_B + " = opérateur B", "MSISDN": PORTE, "Ticket": "appel entrant d'interconnexion (terminaison facturée à A)" } } }),
      st("GMSC_B", "HLR_B", "MAP SEND ROUTING INFORMATION", { iface: "C (MAP)", proto: "MAP", stack: "TCAP / MAP", desc: "Le HLR de B connaît ce numéro depuis son portage.", params: { MAP: { "msisdn": PORTE, "gmsc-Address": "999 75 00 03 01" } } }),
      st("HLR_B", "MSC_B", "MAP PROVIDE ROAMING NUMBER / ack", { iface: "D (MAP)", proto: "MAP", stack: "TCAP / MAP", desc: "Le VLR de B attribue un MSRN.", params: { MAP: { "IMSI": IMSI_B, "roamingNumber": MSRN_B } } }),
      st("HLR_B", "GMSC_B", "MAP SEND ROUTING INFORMATION ack", { iface: "C (MAP)", proto: "MAP", stack: "TCAP / MAP", desc: "Numéro de routage vers le MSC de B.", params: { MAP: { "roamingNumber": MSRN_B } } }),
      st("GMSC_B", "MSC_B", "ISUP IAM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "Acheminement interne à B.", params: { ISUP: { "Called Party Number": MSRN_B } } }),
      st("MSC_B", "MS_B", "PAGING, SETUP, CALL CONFIRMED, ASSIGNMENT", { iface: "A / Um", proto: "CC", stack: "BSSMAP / RR / CC", desc: "Le client de B est paginé, l'appel lui est présenté et son canal de trafic est alloué avant la sonnerie.", params: { CC: { "Calling party BCD number": A_NUM } } }),
      st("MS_B", "MSC_B", "CC ALERTING", { iface: "Um / A", proto: "CC", stack: "CC", desc: "Le téléphone de B sonne.", params: { CC: { "Message": "Alerting" } } }),
      st("MSC_B", "MSC_A", "ISUP ACM", { iface: "ISUP / interconnexion", proto: "ISUP", stack: "ISUP", path: ["MSC_B", "GMSC_B", "POI", "MSC_A"], desc: "Retour vers A à travers l'interconnexion.", params: { ISUP: { "Backward Call Indicators": "subscriber free" } } }),
      st("MSC_A", "MS_A", "CC ALERTING", { iface: "A / Um", proto: "CC", stack: "CC", desc: "L'appelant entend la sonnerie.", params: { CC: { "Message": "Alerting" } } }),
      st("MS_B", "MSC_A", "CC CONNECT → ISUP ANM", { iface: "Um / A / ISUP / interconnexion", proto: "ISUP", stack: "CC ↔ ISUP", path: ["MS_B", "BTS_B", "BSC_B", "MSC_B", "GMSC_B", "POI", "MSC_A"], desc: "Le client de B décroche : la taxation commence, chez A pour l'appelant et à l'interconnexion entre A et B.", params: { ISUP: { "Message": "Answer" } } }),
      st("MSC_A", "MS_A", "CC CONNECT / CONNECT ACKNOWLEDGE", { iface: "A / Um", proto: "CC", stack: "CC", desc: "Communication établie.", params: { CC: { "Message": "Connect" } } }),
      st("MS_A", "MS_B", "Voix — à travers l'interconnexion", { iface: "Um ↔ A ↔ interconnexion ↔ A ↔ Um", proto: "VOICE", stack: "AMR ↔ G.711 ↔ AMR", path: ["MS_A", "BTS_A", "BSC_A", "MSC_A", "POI", "GMSC_B", "MSC_B", "BSC_B", "BTS_B", "MS_B"], desc: "À la fin de l'appel, chaque opérateur produit un ticket d'interconnexion : les deux comptes sont rapprochés chaque mois.", params: { Facturation: { "A → B": "terminaison d'appel mobile (par minute)", "Client de A": "tarif d'un appel vers un mobile national" } } }),
    ],
  });

  /* =================================================================
   * 2G — SMS D'UN ABONNÉ A VERS UN ABONNÉ B (routeur et pare-feu SMS)
   * ================================================================= */
  const SS7_A_B = ["SMSC_A", "STPN", "SMSFW"];
  SIM.workflows.push({
    id: "2g-icx-sms", gen: "2G", topo: "2G-ICX", category: "Interconnexion nationale",
    title: "SMS d'un abonné A vers un abonné B — SRI-for-SM, routeur et pare-feu SMS (SMS Home Routing)",
    description: "L'abonné de A envoie un SMS à un client de B. Le centre de messages de A interroge le réseau de B : la requête arrive au routeur SMS de B, qui répond à la place du HLR sans révéler l'IMSI ni le MSC réel. Le SMS est ensuite livré au routeur, qui le contrôle (pare-feu) avant de le remettre au MSC de B.",
    nodes: ["MS_A", "BTS_A", "BSC_A", "MSC_A", "SMSC_A", "STPN", "SMSFW", "HLR_B", "MSC_B", "BSC_B", "BTS_B", "MS_B"],
    steps: [
      st("MS_A", "MSC_A", "CP-DATA [RP-DATA (SMS-SUBMIT)]", { iface: "Um / A", proto: "SM", stack: "CP-RP (TS 24.011) / TPDU (TS 23.040)", desc: "L'abonné de A envoie un SMS à un client de B.", params: { RP: { "RP-Destination Address": "+" + SMSC_A_GT.replace(/ /g, "") + " (SMSC de A)" }, TPDU: { "TP-MTI": "SMS-SUBMIT", "TP-DA": "+" + B_NUM.replace(/ /g, ""), "TP-UD": "« On se retrouve à 18 h ? »" } } }),
      st("MSC_A", "SMSC_A", "MAP MO-FORWARD-SHORT-MESSAGE / ack", { iface: "E (MAP)", proto: "MAP", stack: "TCAP / MAP", desc: "Le SMS est confié au centre de messages de A.", params: { MAP: { "sm-RP-OA": "msisdn " + A_NUM, "Résultat": "accepté" } } }),
      st("MSC_A", "MS_A", "CP-DATA [RP-ACK]", { iface: "A / Um", proto: "SM", stack: "CP-RP", desc: "« Message envoyé » (pris en charge par le centre de A).", params: { RP: { "RP-Message Type": "RP-ACK" } } }),
      st("SMSC_A", "SMSFW", "MAP SEND ROUTING INFO FOR SM", { id: "icx-sri-sm", iface: "Interconnexion SS7 (MAP)", proto: "MAP", stack: "SCCP (GT de l'abonné B) / TCAP / MAP", path: SS7_A_B, desc: "La requête vise le numéro de l'abonné de B ; le réseau de B la dirige vers son routeur SMS.", params: { SCCP: { "Called Party Address": "GT " + B_NUM + " (MSISDN)", "Calling Party Address": "GT " + SMSC_A_GT + " (SMSC de A)" }, MAP: { "msisdn": B_NUM, "sm-RP-PRI": "true", "serviceCentreAddress": SMSC_A_GT } } }),
      st("SMSFW", "HLR_B", "MAP SEND ROUTING INFO FOR SM / ack", { iface: "C (MAP)", proto: "MAP", stack: "TCAP / MAP", desc: "Le routeur interroge le vrai HLR, à l'intérieur du réseau de B.", params: { MAP: { "IMSI": IMSI_B, "networkNode-Number": MSC_B_GT } } }),
      st("SMSFW", "SMSC_A", "MAP SEND ROUTING INFO FOR SM ack", { iface: "Interconnexion SS7 (MAP)", proto: "MAP", stack: "TCAP / MAP", path: SS7_A_B.slice().reverse(), desc: "Le routeur répond à la place du HLR : il donne un identifiant de corrélation et sa propre adresse, pas l'IMSI ni le MSC réel.", params: { MAP: { "IMSI": "001029900001234 (identifiant de corrélation, pas l'IMSI réel)", "networkNode-Number": SMSR_B_GT + " (routeur SMS de B)" } } }),
      st("SMSC_A", "SMSFW", "MAP MT-FORWARD-SHORT-MESSAGE", { iface: "Interconnexion SS7 (MAP)", proto: "MAP", stack: "SCCP / TCAP / MAP", path: SS7_A_B, desc: "Le SMS est envoyé au routeur de B.", params: { SCCP: { "Called Party Address": "GT " + SMSR_B_GT, "Calling Party Address": "GT " + SMSC_A_GT }, MAP: { "sm-RP-DA": "IMSI 001029900001234 (corrélation)", "sm-RP-OA": "serviceCentreAddressOA " + SMSC_A_GT, "sm-RP-UI": "TPDU SMS-DELIVER" } } }),
      self("SMSFW", "Pare-feu SMS : contrôles", "Le message est accepté s'il vient d'un centre de messages autorisé, avec des adresses cohérentes, et s'il ne ressemble pas à du spam.", { id: "icx-fw", params: { "Pare-feu": { "Centre émetteur": SMSC_A_GT + " (liste des partenaires d'interconnexion : oui)", "SCCP Calling GT = sm-RP-OA": "oui", "Identifiant de corrélation": "valide (émis il y a 2 s)", "Filtre de contenu": "conforme", "Compteur de facturation": "+1 SMS entrant de A" } } }),
      st("SMSFW", "MSC_B", "MAP MT-FORWARD-SHORT-MESSAGE", { iface: "E (MAP)", proto: "MAP", stack: "TCAP / MAP", desc: "Le routeur remet le SMS au MSC de B avec le vrai IMSI.", params: { MAP: { "sm-RP-DA": "IMSI " + IMSI_B, "sm-RP-OA": "serviceCentreAddressOA " + SMSC_A_GT } } }),
      st("MSC_B", "MS_B", "PAGING + CP-DATA [RP-DATA (SMS-DELIVER)]", { iface: "A / Um", proto: "SM", stack: "BSSMAP / CP-RP", desc: "Le client de B reçoit le SMS.", params: { TPDU: { "TP-MTI": "SMS-DELIVER", "TP-OA": A_NUM, "TP-UD": "« On se retrouve à 18 h ? »" } } }),
      st("MS_B", "MSC_B", "CP-DATA [RP-ACK] / CP-ACK", { iface: "Um / A", proto: "SM", stack: "CP-RP", desc: "Accusé de réception du téléphone.", params: { RP: { "RP-Message Type": "RP-ACK" } } }),
      st("MSC_B", "SMSC_A", "MAP MT-FORWARD-SHORT-MESSAGE ack", { iface: "E (MAP) / interconnexion SS7", proto: "MAP", stack: "TCAP / MAP", path: ["MSC_B", "SMSFW", "STPN", "SMSC_A"], desc: "La confirmation remonte au centre de A par le routeur : le SMS est livré.", params: { MAP: { "Résultat": "succès" } } }),
    ],
  });

  /* =================================================================
   * 4G / 5G — APPEL IMS D'UN ABONNÉ A VERS UN ABONNÉ B (II-NNI)
   * ================================================================= */
  // acc : { gen, ran, gw (P-GW ou UPF), qosA, qosB (étapes de QoS de chaque côté), hss, sipStack, media }
  function appelIMS(acc) {
    const accesA = ["UE_A", acc.ranA, acc.gwA, "PCSCF_A"], accesB = ["PCSCF_B", acc.gwB, acc.ranB, "UE_B"];
    const A_B = accesA.concat(["SCSCF_A", "IBCF_A", "ICX", "IBCF_B", "ICSCF_B", "SCSCF_B"]).concat(accesB);
    const B_A = A_B.slice().reverse().filter((n) => n !== "ICSCF_B");   // les réponses suivent le Record-Route (pas d'I-CSCF)
    const B_A_route = B_A;
    return [
      st("UE_A", "PCSCF_A", "SIP INVITE", { id: "icx-ims-invite", iface: acc.gm, proto: "SIP", stack: acc.gmStack, path: accesA, desc: "L'abonné de A appelle un client de B ; offre SDP avec préconditions.", params: { SIP: { "Request-URI": tel(B_NUM), "P-Preferred-Identity": "<" + tel(A_NUM) + ">", "Supported": "precondition, 100rel" }, SDP: { "m=": "audio 31000 RTP/AVP 116 (AMR-WB)", "a=": "curr:qos local none, des:qos mandatory local sendrecv" } } }),
      st("PCSCF_A", "SCSCF_A", "SIP INVITE", { iface: "Mw", proto: "SIP", stack: "SIP", desc: "Services de l'appelant appliqués (TAS, non détaillé).", params: { SIP: { "P-Asserted-Identity": "<" + tel(A_NUM) + ">" } } }),
      st("SCSCF_A", "ENUM", "DNS NAPTR (ENUM)", { iface: "ENUM (DNS)", proto: "DNS", stack: "UDP 53 / DNS", desc: "Le numéro n'est pas un abonné de A : le S-CSCF (fonction BGCF) demande à ENUM quel opérateur le sert.", params: { DNS: { "Question": "6.5.4.3.2.1.5.7.9.9.9.e164enum.net NAPTR" } } }),
      st("ENUM", "SCSCF_A", "DNS NAPTR (réponse)", { id: "icx-enum", iface: "ENUM (DNS)", proto: "DNS", stack: "UDP 53 / DNS", desc: "Le numéro est servi par B : ENUM renvoie une adresse SIP dans le domaine IMS de B, avec l'indication de portabilité.", params: { DNS: { "NAPTR": "E2U+sip → sip:+99975123456@" + DOM_B + ";user=phone", "Portabilité": "npdi ; rn=" + RN_B } } }),
      self("SCSCF_A", "BGCF A : sortie vers B", "Domaine d'un autre opérateur joignable en IP : la requête part par l'IBCF (pas de passage par le réseau commuté).", { params: { BGCF: { "Domaine": DOM_B, "Sortie": "IBCF A → II-NNI B", "Repli": "MGCF (SIP-I) si l'interconnexion IP est indisponible" } } }),
      st("SCSCF_A", "IBCF_A", "SIP INVITE", { iface: "Mx (SIP)", proto: "SIP", stack: "SIP", desc: "Vers la bordure IMS de A.", params: { SIP: { "Request-URI": "sip:+99975123456@" + DOM_B + ";user=phone" } } }),
      self("IBCF_A", "IBCF A : bordure", "Masquage de la topologie, filtrage des en-têtes, réservation d'un port média sur la TrGW (le RTP passera par elle).", { params: { IBCF: { "Via / Record-Route": "réécrits (topologie masquée)", "SDP": "c= réécrit vers la TrGW 198.51.100.10", "Codecs autorisés (accord)": "AMR-WB, AMR, EVS", "Ticket": "appel sortant d'interconnexion IP vers B" } } }),
      st("IBCF_A", "IBCF_B", "SIP INVITE (II-NNI)", { id: "icx-ii-nni", iface: "II-NNI (SIP / RTP)", proto: "SIP", stack: "SIP / TLS ou IPsec — II-NNI (TS 29.165)", path: ["IBCF_A", "ICX", "IBCF_B"], desc: "Passage d'un opérateur à l'autre.", params: { SIP: { "Request-URI": "sip:+99975123456@" + DOM_B + ";user=phone", "P-Asserted-Identity": "<" + tel(A_NUM) + ">", "Via": "SIP/2.0/TLS ibcf.ims.mnc001.mcc001… (seul)" }, SDP: { "c=": "IN IP4 198.51.100.10 (TrGW A)", "m=": "audio 40010 RTP/AVP 116" } } }),
      st("IBCF_B", "ICSCF_B", "SIP INVITE", { iface: "Mx (SIP)", proto: "SIP", stack: "SIP", desc: "L'IBCF de B contrôle la requête (partenaire, identité) puis la confie à l'I-CSCF ; sa TrGW remplace aussi l'adresse média.", params: { SDP: { "c=": "IN IP4 203.0.113.70 (TrGW B)" } } }),
      st("ICSCF_B", acc.hss, "DIAMETER LIR / LIA (Cx)", { iface: acc.cx, proto: "DIAMETER", stack: "Diameter Cx (TS 29.229)", desc: "Quel S-CSCF sert l'abonné appelé ?", params: { Diameter: { "Command-Code": "285 (LIR / LIA)", "Public-Identity": tel(B_NUM), "Server-Name": "sip:scscf1." + DOM_B } } }),
      st("ICSCF_B", "SCSCF_B", "SIP INVITE", { iface: "Mw", proto: "SIP", stack: "SIP", desc: "Services de l'appelé appliqués (renvois, non détaillé).", params: { SIP: { "Request-URI": tel(B_NUM) } } }),
      st("SCSCF_B", "UE_B", "SIP INVITE", { iface: "Mw / " + acc.gm, proto: "SIP", stack: acc.gmStack, path: ["SCSCF_B"].concat(accesB), desc: "Vers le contact enregistré du client de B (paging s'il est en veille, non détaillé).", params: { SIP: { "Request-URI": "sip:+99975123456@[2001:db8:75::9]:5064" } } }),
      st("UE_B", "UE_A", "SIP 183 Session Progress (SDP)", { iface: "Gm / Mw / Mx / II-NNI", proto: "SIP", stack: "SIP", path: B_A_route, desc: "Réponse média du terminal de B, qui remonte par les mêmes nœuds.", params: { SDP: { "m=": "audio 32000 RTP/AVP 116", "a=": "curr:qos local none, des:qos mandatory local sendrecv" } } }),
      acc.qosB,
      acc.qosA,
      st("UE_A", "UE_B", "SIP UPDATE / 200 OK (préconditions remplies)", { iface: "Gm / Mw / Mx / II-NNI", proto: "SIP", stack: "SIP", path: A_B.filter((n) => n !== "ICSCF_B"), desc: "Les deux côtés ont leur ressource voix : la sonnerie peut commencer.", params: { SDP: { "a=": "curr:qos local sendrecv" } } }),
      st("UE_B", "UE_A", "SIP 180 Ringing", { iface: "Gm / Mw / Mx / II-NNI", proto: "SIP", stack: "SIP", path: B_A_route, desc: "Le téléphone de B sonne.", params: { SIP: { "Status-Line": "SIP/2.0 180 Ringing" } } }),
      st("UE_B", "UE_A", "SIP 200 OK (INVITE) / ACK", { iface: "Gm / Mw / Mx / II-NNI", proto: "SIP", stack: "SIP", path: B_A_route, desc: "Le client de B décroche : les tickets d'interconnexion démarrent dans les deux IBCF.", params: { SIP: { "Status-Line": "SIP/2.0 200 OK" } } }),
      st("UE_A", "UE_B", acc.media, { iface: "RTP de bout en bout en IP", proto: "VOICE", stack: "RTP AMR-WB (sans transcodage)", path: ["UE_A", acc.ranA, acc.gwA, "IBCF_A", "ICX", "IBCF_B", acc.gwB, acc.ranB, "UE_B"], desc: "Le média reste en IP d'un terminal à l'autre, par les deux TrGW : pas de passage par le réseau commuté, ni de transcodage (qualité HD de bout en bout).", params: { Média: { "Codec": "AMR-WB 23,85 kbit/s", "Chemin": "UE A → TrGW A → TrGW B → UE B" } } }),
    ];
  }

  SIM.workflows.push({
    id: "4g-icx-volte", gen: "4G", topo: "4G-ICX", category: "Interconnexion nationale",
    title: "Appel VoLTE d'un abonné A vers un abonné B — ENUM, IBCF / TrGW, II-NNI, LIR",
    description: "Appel VoLTE entre deux opérateurs du même pays. Le S-CSCF de A interroge ENUM pour savoir qui sert le numéro (portabilité comprise), puis passe par sa bordure IMS (IBCF) vers celle de B. L'I-CSCF de B trouve le S-CSCF de l'appelé auprès du HSS. Chaque opérateur établit le bearer voix QCI 1 de son abonné ; le média reste en IP de bout en bout.",
    nodes: ["UE_A", "ENB_A", "PGW_A", "PCRF_A", "PCSCF_A", "SCSCF_A", "ENUM", "IBCF_A", "ICX", "IBCF_B", "ICSCF_B", "HSS_B", "SCSCF_B", "PCSCF_B", "PCRF_B", "PGW_B", "ENB_B", "UE_B"],
    steps: appelIMS({
      ranA: "ENB_A", gwA: "PGW_A", ranB: "ENB_B", gwB: "PGW_B", hss: "HSS_B", cx: "Cx",
      gm: "Gm (SIP)", gmStack: "SIP / IPsec — bearer IMS QCI 5",
      media: "Voix RTP — bearers QCI 1 de chaque côté",
      qosB: st("PCSCF_B", "UE_B", "Rx AAR → Gx RAR → bearer dédié QCI 1 (côté B)", { iface: "Rx / Gx / S5 / S1", proto: "DIAMETER", stack: "Diameter Rx, Gx — GTPv2 Create Bearer — S1AP E-RAB Setup", path: ["PCSCF_B", "PCRF_B", "PGW_B", "ENB_B", "UE_B"], desc: "Le P-CSCF de B demande la QoS de la voix : bearer dédié QCI 1 pour le client de B.", params: { Diameter: { "Media-Component-Description": "audio AMR-WB 41 kbit/s" }, GTPv2: { "Bearer QoS": "QCI 1, GBR 41 kbit/s" } } }),
      qosA: st("PCSCF_A", "UE_A", "Rx AAR → Gx RAR → bearer dédié QCI 1 (côté A)", { iface: "Rx / Gx / S5 / S1", proto: "DIAMETER", stack: "Diameter Rx, Gx — GTPv2 Create Bearer — S1AP E-RAB Setup", path: ["PCSCF_A", "PCRF_A", "PGW_A", "ENB_A", "UE_A"], desc: "Même chose chez A, à la réception du 183 : chaque opérateur gère la QoS de son abonné.", params: { Diameter: { "Media-Component-Description": "audio AMR-WB 41 kbit/s" }, GTPv2: { "Bearer QoS": "QCI 1, GBR 41 kbit/s" } } }),
    }),
  });

  SIM.workflows.push({
    id: "5g-icx-vonr", gen: "5G", topo: "5G-ICX", category: "Interconnexion nationale",
    title: "Appel VoNR d'un abonné A vers un abonné B — ENUM, IBCF / TrGW, II-NNI, QoS Flow 5QI 1",
    description: "Même appel entre deux opérateurs, en 5G. L'interconnexion IMS est identique (ENUM, IBCF, II-NNI, I-CSCF) ; ce qui change est l'accès : chaque P-CSCF demande la QoS au PCF par N5 (Npcf_PolicyAuthorization), et le SMF crée un QoS Flow 5QI 1 (PFCP vers l'UPF, N1N2 vers l'AMF et le gNodeB).",
    nodes: ["UE_A", "GNB_A", "UPF_A", "PCF_A", "PCSCF_A", "SCSCF_A", "ENUM", "IBCF_A", "ICX", "IBCF_B", "ICSCF_B", "UDM_B", "SCSCF_B", "PCSCF_B", "PCF_B", "SMF_B", "UPF_B", "GNB_B", "UE_B"],
    steps: appelIMS({
      ranA: "GNB_A", gwA: "UPF_A", ranB: "GNB_B", gwB: "UPF_B", hss: "UDM_B", cx: "Cx (HSS)",
      gm: "Gm (SIP) sur PDU Session ims", gmStack: "SIP / IPsec — QoS Flow 5QI 5",
      media: "Voix RTP — QoS Flows 5QI 1 de chaque côté",
      qosB: st("PCSCF_B", "UE_B", "N5 → N7 → QoS Flow 5QI 1 (côté B)", { iface: "N5 / N7 / N4 / N11 / N2", proto: "HTTP2", stack: "Npcf_PolicyAuthorization — Npcf_SMPolicyControl_UpdateNotify — PFCP — N1N2MessageTransfer — NGAP", path: ["PCSCF_B", "PCF_B", "SMF_B", "AMF_B", "GNB_B", "UE_B"], desc: "Le P-CSCF de B (fonction AF) demande la QoS au PCF ; le SMF crée le QoS Flow 5QI 1 (règles dans l'UPF, ressources radio par l'AMF et le gNodeB).", params: { "Npcf_PolicyAuthorization_Create": { "medComponents": "audio AMR-WB 41 kbit/s" }, "QoS Flow": { "QFI": "2", "5QI": "1 (voix, GBR 41 kbit/s)" } } }),
      qosA: st("PCSCF_A", "UE_A", "N5 → N7 → QoS Flow 5QI 1 (côté A)", { iface: "N5 / N7 / N4 / N11 / N2", proto: "HTTP2", stack: "Npcf_PolicyAuthorization — Npcf_SMPolicyControl_UpdateNotify — PFCP — N1N2MessageTransfer — NGAP", path: ["PCSCF_A", "PCF_A", "SMF_A", "AMF_A", "GNB_A", "UE_A"], desc: "Même chose chez A : chaque opérateur crée le QoS Flow voix de son abonné.", params: { "Npcf_PolicyAuthorization_Create": { "medComponents": "audio AMR-WB 41 kbit/s" }, "QoS Flow": { "QFI": "2", "5QI": "1 (voix, GBR 41 kbit/s)" } } }),
    }),
  });
})();

/* =====================================================================
 * Itinérance nationale : l'abonné de A utilise le réseau de B dans les
 * zones où A n'a pas de couverture. La voix est ramenée chez A
 * (Home Routing) : CAMEL en 2G, S8HR et IMS de A en 4G.
 * Références : TS 23.122 (sélection du réseau), 23.008 / 29.002 (Regional
 *              Subscription, zone codes), 24.008 (cause #13), 23.078 / 29.078
 *              (CAMEL), 23.401 / GSMA IR.65 (S8HR), GSMA IR.92
 * Disposition : opérateur B (réseau d'accueil) à gauche, opérateur A
 * (réseau nominal) à droite, comme pour l'itinérance internationale.
 * ===================================================================== */
(function () {
  "use strict";
  const SIM = window.SIM;
  const st = (from, to, msg, o = {}) => Object.assign({ from, to, msg }, o);
  const self = (node, msg, desc, o = {}) => Object.assign({ from: node, to: node, msg, proto: "INTERNAL", iface: "Traitement interne", desc }, o);
  const ID = SIM.ID || {};
  const IMSI = ID.IMSI || "001010123456789", MSISDN = ID.MSISDN || "999 70 11 22 33";
  const MGT = "999 70 " + IMSI.slice(5);                    // E.214 : CC + NDC du HLR + MSIN
  const HLR_A_GT = "999 70 00 02 01", SCF_A_GT = "999 70 00 07 01", MSC_A_GT = "999 70 00 03 01";
  const MSC_B_GT = "999 75 00 01 01", VLR_B_GT = "999 75 00 01 02";
  const MSRN_B = "999 75 90 00 51", RN_A = "1071", FIXE = "25 30 00 00";
  const sccp = (called, calling) => ({ "Called Party Address": called, "Calling Party Address": "GT " + calling });
  const mapN = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ iface: "Interconnexion SS7 (MAP / CAP)", proto: "MAP", stack: "MTP3 / SCCP (GT) / TCAP / MAP (TS 29.002)" }, o));
  const capN = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ iface: "Interconnexion SS7 (MAP / CAP)", proto: "CAP", stack: "MTP3 / SCCP (GT) / TCAP / CAP phase 2 (TS 29.078)" }, o));
  const B_HLR = ["MSC_B", "STPN", "HLR_A"], HLR_B = B_HLR.slice().reverse();
  const B_SCF = ["MSC_B", "STPN", "SCF_A"], SCF_B = B_SCF.slice().reverse();

  const ZONES_NAT = (b, t, w) => [
    { x0: 0, x1: b, label: "Opérateur B · 001-02 · réseau d'accueil" },
    { x0: b, x1: t, label: "Interconnexion", cls: "transit" },
    { x0: t, x1: w, label: "Opérateur A · 001-01 · réseau nominal" },
  ];

  /* ---------------- Variante : zone où se trouve l'abonné ---------------- */
  SIM.variantes = Object.assign(SIM.variantes || {}, {
    "Zone (itinérance nationale)": { libelle: "Zone de l'abonné", options: ["Zone sans couverture de A", "Zone couverte par A"], defaut: "Zone sans couverture de A" },
  });
  const COUVERTE = (o) => ({ "Zone couverte par A": o });

  /* =================================================================
   * TOPOLOGIES
   * ================================================================= */
  SIM.topologies["2G-NAT"] = {
    label: "Itinérance nationale GSM : réseau d'accueil B, réseau nominal A",
    w: 1240, h: 480, zones: ZONES_NAT(560, 720, 1240),
    nodes: {
      MS:     { label: "MS (abonné A)",    sub: "SIM 001-01",             x: 50,   y: 250, info: "MS" },
      BTS:    { label: "BTS",              sub: "Opérateur B",            x: 165,  y: 250, info: "BTS" },
      BSC:    { label: "BSC",              sub: "Opérateur B",            x: 285,  y: 250, info: "BSC" },
      MSC_B:  { label: "MSC/VLR B",        sub: "gsmSSF · réseau d'accueil", x: 440, y: 160, info: "MSC" },
      STPN:   { label: "STP national",     sub: "Interconnexion SS7",     x: 640,  y: 60,  info: "STPN" },
      POI:    { label: "Point d'interco.", sub: "ISUP / SIP-I",           x: 640,  y: 300, info: "POI" },
      HLR_A:  { label: "HLR A",            sub: "Réseau nominal",         x: 830,  y: 60,  info: "HLR" },
      SCF_A:  { label: "gsmSCF A",         sub: "Home Routing (CAMEL)",   x: 1010, y: 170,  info: "GSMSCF" },
      MSC_A:  { label: "MSC / GMSC A",     sub: "Réseau nominal",         x: 830,  y: 300, info: "GMSC" },
      PSTN:   { label: "Réseau fixe",      sub: "Correspondant +999 25",  x: 1130, y: 300, info: "PSTN" },
    },
    links: [
      { a: "MS", b: "BTS", iface: "Um" },
      { a: "BTS", b: "BSC", iface: "Abis" },
      { a: "BSC", b: "MSC_B", iface: "A" },
      { a: "MSC_B", b: "STPN", iface: "Interconnexion SS7 (MAP / CAP)", etiquette: "MAP / CAP" },
      { a: "STPN", b: "HLR_A", iface: "Interconnexion SS7 (MAP / CAP)", etiquette: "MAP (D)" },
      { a: "STPN", b: "SCF_A", iface: "Interconnexion SS7 (MAP / CAP)", etiquette: "CAP" },
      { a: "MSC_B", b: "POI", iface: "Interconnexion voix (ISUP / SIP-I)", etiquette: "ISUP / SIP-I" },
      { a: "POI", b: "MSC_A", iface: "Interconnexion voix (ISUP / SIP-I)", etiquette: "ISUP / SIP-I" },
      { a: "MSC_A", b: "HLR_A", iface: "C (MAP)" },
      { a: "MSC_A", b: "PSTN", iface: "ISUP" },
    ],
  };

  SIM.topologies["4G-NAT"] = {
    label: "Itinérance nationale LTE : S8 Home Routing, IMS du réseau nominal",
    w: 1260, h: 500, zones: ZONES_NAT(560, 720, 1260),
    nodes: {
      UE:      { label: "UE (abonné A)",   sub: "SIM 001-01",             x: 50,   y: 290, info: "UE" },
      ENB:     { label: "eNodeB",          sub: "Opérateur B",            x: 170,  y: 290, info: "ENB" },
      MME_B:   { label: "MME B",           sub: "Réseau d'accueil",       x: 300,  y: 150, info: "MME" },
      SGW_B:   { label: "S-GW B",          sub: "Réseau d'accueil",       x: 430,  y: 290, info: "SGW" },
      ICX:     { label: "Interconnexion IP", sub: "S6a / S8 (nationale)", x: 640,  y: 220, info: "ICX" },
      HSS_A:   { label: "HSS A",           sub: "Réseau nominal",         x: 820,  y: 60,  info: "HSS" },
      PGW_A:   { label: "P-GW A",          sub: "APN ims (ancre)",        x: 820,  y: 290, info: "PGW" },
      PCRF_A:  { label: "PCRF A",          sub: "Réseau nominal",         x: 820,  y: 430, info: "PCRF" },
      PCSCF_A: { label: "P-CSCF A",        sub: "IMS nominal",            x: 970,  y: 290, info: "PCSCF" },
      SCSCF_A: { label: "S-CSCF / TAS A",  sub: "IMS nominal",            x: 970,  y: 150, info: "SCSCF" },
      MGCF_A:  { label: "MGCF / IM-MGW A", sub: "Sortie vers le fixe",    x: 1110, y: 220, info: "MGCF" },
      PSTN:    { label: "Réseau fixe",     sub: "Correspondant +999 25",  x: 1110, y: 400, info: "PSTN" },
    },
    links: [
      { a: "UE", b: "ENB", iface: "LTE-Uu" },
      { a: "ENB", b: "MME_B", iface: "S1-MME" },
      { a: "ENB", b: "SGW_B", iface: "S1-U" },
      { a: "MME_B", b: "SGW_B", iface: "S11" },
      { a: "MME_B", b: "ICX", iface: "S6a", etiquette: "S6a" },
      { a: "ICX", b: "HSS_A", iface: "S6a", etiquette: "S6a" },
      { a: "SGW_B", b: "ICX", iface: "S8 (GTP, nationale)", etiquette: "S8" },
      { a: "ICX", b: "PGW_A", iface: "S8 (GTP, nationale)", etiquette: "S8" },
      { a: "PGW_A", b: "PCRF_A", iface: "Gx" },
      { a: "PCRF_A", b: "PCSCF_A", iface: "Rx" },
      { a: "PGW_A", b: "PCSCF_A", iface: "SGi (APN ims)" },
      { a: "PCSCF_A", b: "SCSCF_A", iface: "Mw" },
      { a: "SCSCF_A", b: "HSS_A", iface: "Cx" },
      { a: "SCSCF_A", b: "MGCF_A", iface: "Mg (SIP)" },
      { a: "PGW_A", b: "MGCF_A", iface: "Mb (RTP)" },
      { a: "MGCF_A", b: "PSTN", iface: "ISUP" },
    ],
  };

  Object.assign(SIM.ifaceInfo, {
    "Interconnexion SS7 (MAP / CAP)": "SS7 entre les deux opérateurs : MAP (enregistrement, appels entrants) et CAP (CAMEL, Home Routing des appels), routés par Global Title.",
    "S8 (GTP, nationale)": "S-GW du réseau d'accueil ↔ P-GW du réseau nominal : GTPv2-C et GTP-U sur l'interconnexion IP nationale.",
  });

  /* =================================================================
   * 2G — ENREGISTREMENT EN ITINÉRANCE NATIONALE (Regional Subscription)
   * ================================================================= */
  SIM.workflows.push({
    id: "2g-nat-lu", gen: "2G", topo: "2G-NAT", category: "Itinérance nationale",
    title: "Enregistrement en itinérance nationale — sélection du réseau, codes de zone (Regional Subscription), cause #13",
    description: "Dans une zone où son opérateur A n'a pas de couverture, le mobile s'enregistre sur le réseau B. Le VLR de B joint le HLR de A par l'interconnexion SS7. Le HLR envoie avec le profil la liste des codes de zone où l'abonné a le droit d'utiliser B. Variante « Zone couverte par A » : la zone n'est pas autorisée, l'enregistrement est rejeté avec la cause #13 et le mobile revient sur A.",
    nodes: ["MS", "BTS", "BSC", "MSC_B", "STPN", "HLR_A"],
    steps: [
      self("MS", "MS : sélection du réseau", "Le réseau nominal 001-01 n'est pas captable ici. La SIM autorise l'itinérance nationale : le mobile choisit le réseau 001-02.", { params: { MS: { "Réseau nominal (001-01)": "aucune cellule captée", "Réseau choisi": "001-02 (opérateur B), même pays", "Recherche périodique du réseau nominal": "toutes les 6 min (EF_HPPLMN)" } },
        variants: COUVERTE({ desc: "Le mobile est en bordure de couverture de A : il capte mieux B, et la sélection automatique le place sur 001-02.", params: { MS: { "Réseau nominal (001-01)": "signal faible (bordure de cellule)", "Réseau choisi": "001-02 (opérateur B), même pays" } } }) }),
      st("MS", "MSC_B", "MM LOCATION UPDATING REQUEST", { iface: "Um / A", proto: "MM", stack: "RR / BSSMAP / MM (TS 24.008)", path: ["MS", "BTS", "BSC", "MSC_B"], desc: "Première inscription sur B : l'IMSI est envoyée.", params: { MM: { "Location updating type": "IMSI attach", "Mobile identity": "IMSI " + IMSI, "Old LAI": "001-01-0A12 (réseau A)" }, BSSMAP: { "Cell Identifier (LAI)": "001-02-0B21" } },
        variants: COUVERTE({ params: { MM: { "Location updating type": "IMSI attach", "Mobile identity": "IMSI " + IMSI, "Old LAI": "001-01-0A12 (réseau A)" }, BSSMAP: { "Cell Identifier (LAI)": "001-02-0B05" } } }) }),
      self("MSC_B", "VLR B : abonné d'un opérateur national partenaire", "MCC 001 et MNC 01 : un client de A, couvert par l'accord d'itinérance nationale. Le HLR est joint par un Global Title construit à partir de l'IMSI (E.214).", { params: { VLR: { "IMSI": IMSI + " (MCC 001, MNC 01)", "Accord d'itinérance nationale": "A ↔ B, actif", "GT du HLR (E.214)": MGT } } }),
      mapN("MSC_B", "HLR_A", "MAP SEND AUTHENTICATION INFO", { path: B_HLR, desc: "Demande de triplets au HLR de A.", params: { SCCP: sccp("GT " + MGT + ", NP E.214, SSN 6 (HLR)", VLR_B_GT), MAP: { "Operation": "sendAuthenticationInfo (56)", "IMSI": IMSI, "numberOfRequestedVectors": "5" } } }),
      mapN("HLR_A", "MSC_B", "MAP SEND AUTHENTICATION INFO ack", { path: HLR_B, desc: "Le HLR (AuC) de A fournit les triplets.", params: { SCCP: sccp("GT " + VLR_B_GT, HLR_A_GT), MAP: { "AuthenticationSetList": "5 triplets (RAND, SRES, Kc)" } } }),
      st("MSC_B", "MS", "AUTHENTICATION REQUEST / RESPONSE + CIPHER MODE", { iface: "A / Um", proto: "MM", stack: "MM / BSSMAP", path: ["MSC_B", "BSC", "BTS", "MS"], desc: "Authentification avec les triplets de A, puis chiffrement de la liaison radio de B.", params: { MM: { "RAND": "0x5D0E…", "SRES (reçu = attendu)": "0x9A31C4E2" }, BSSMAP: { "Encryption": "A5/1" } } }),
      mapN("MSC_B", "HLR_A", "MAP UPDATE LOCATION", { path: B_HLR, desc: "Le VLR de B déclare l'abonné chez lui.", params: { SCCP: sccp("GT " + MGT + ", NP E.214, SSN 6 (HLR)", VLR_B_GT), MAP: { "IMSI": IMSI, "msc-Number": MSC_B_GT, "vlr-Number": VLR_B_GT, "vlr-Capability": "supportedCamelPhases 1, 2" } } }),
      self("HLR_A", "HLR A : accord d'itinérance nationale", "Le réseau 001-02 est autorisé, mais seulement dans les zones où A n'a pas de couverture : le HLR les désigne par des codes de zone (Regional Subscription).", { params: { HLR: { "Réseau 001-02": "itinérance nationale autorisée", "Codes de zone autorisés chez B": "0x0021, 0x0022, 0x0023 (zones sans couverture de A)", "Voix": "Home Routing (O-CSI, gsmSCF de A)" } } }),
      mapN("HLR_A", "MSC_B", "MAP INSERT SUBSCRIBER DATA", { path: HLR_B, desc: "Profil de l'abonné, avec les codes de zone et l'O-CSI qui ramènera ses appels chez A.", params: { SCCP: sccp("GT " + VLR_B_GT, HLR_A_GT), MAP: { "msisdn": MSISDN, "teleserviceList": "téléphonie, SMS MO / MT", "zoneCodeList": "0x0021, 0x0022, 0x0023", "o-CSI": "gsmSCF " + SCF_A_GT + ", serviceKey 20 (Home Routing), DP Collected_Info, defaultCallHandling continueCall" } } }),
      self("MSC_B", "VLR B : contrôle de la zone", "Le VLR compare la zone de localisation où se trouve le mobile aux codes de zone reçus.", { id: "nat-zone", params: { VLR: { "LAI": "001-02-0B21", "Code de zone de cette LA": "0x0021", "Résultat": "zone autorisée" } },
        variants: COUVERTE({ desc: "Le VLR compare la zone de localisation où se trouve le mobile aux codes de zone reçus : celle-ci est couverte par A, elle n'est pas dans la liste.", params: { VLR: { "LAI": "001-02-0B05", "Code de zone de cette LA": "0x0005", "Résultat": "zone non autorisée pour cet abonné" } } }) }),
      mapN("MSC_B", "HLR_A", "MAP INSERT SUBSCRIBER DATA ack", { path: B_HLR, desc: "Le VLR accepte le profil.", params: { MAP: { "regionalSubscriptionResponse": "absent (codes de zone acceptés)" } } }),
      mapN("HLR_A", "MSC_B", "MAP UPDATE LOCATION ack", { path: HLR_B, desc: "Fin de l'enregistrement chez le HLR de A : l'abonné est joignable par le VLR de B.", params: { MAP: { "hlr-Number": HLR_A_GT } } }),
      st("MSC_B", "MS", "MM LOCATION UPDATING ACCEPT", { iface: "A / Um", proto: "MM", stack: "MM", path: ["MSC_B", "BSC", "BTS", "MS"], desc: "Le mobile est en service sur B ; un TMSI de B lui est attribué.", params: { MM: { "LAI": "001-02-0B21", "Mobile identity": "TMSI 0x2B7700C4" } },
        variants: COUVERTE({ msg: "MM LOCATION UPDATING REJECT", desc: "L'enregistrement est refusé dans cette zone.", params: { MM: { "Reject cause": "#13 Roaming not allowed in this location area" } } }) }),
      st("MS", "MSC_B", "MM TMSI REALLOCATION COMPLETE", { iface: "Um / A", proto: "MM", stack: "MM", path: ["MS", "BTS", "BSC", "MSC_B"], desc: "Le mobile confirme son TMSI.", params: { MM: { "Message": "TMSI Reallocation Complete" } }, variants: COUVERTE({ omit: true }) }),
      self("MS", "MS : en service sur B", "Le téléphone affiche le nom de B (ou de A, selon la SIM) et cherche régulièrement à revenir sur A.", { params: { MS: { "Réseau": "001-02, itinérance nationale", "Retour sur A": "dès qu'une cellule 001-01 est captée (recherche périodique)" } },
        variants: COUVERTE({ msg: "MS : zone interdite, retour sur A", desc: "Le mobile retient cette zone comme interdite pour l'itinérance et se réenregistre sur le réseau A, qu'il capte encore.", params: { MS: { "Forbidden LAs for roaming": "001-02-0B05 ajoutée (jusqu'à l'extinction)", "Réseau suivant": "001-01 (A) : Location Update sur A" } } }) }),
    ],
  });

  /* =================================================================
   * 2G — APPEL SORTANT EN HOME ROUTING (CAMEL)
   * ================================================================= */
  SIM.workflows.push({
    id: "2g-nat-moc", gen: "2G", topo: "2G-NAT", category: "Itinérance nationale",
    title: "Appel sortant en itinérance nationale — Home Routing par CAMEL (InitialDP, Connect vers le réseau de A)",
    description: "L'abonné de A, enregistré sur B, appelle un numéro fixe. Le MSC de B n'achemine pas l'appel lui-même : l'O-CSI le fait interroger le gsmSCF de A, qui lui renvoie un numéro préfixé vers le réseau de A (CAP Connect). L'appel est ainsi ramené chez A, qui garde la taxation de son client, ses services (numéros courts, VPN) et l'interception légale, puis l'achemine vers le correspondant.",
    nodes: ["MS", "BTS", "BSC", "MSC_B", "STPN", "SCF_A", "POI", "MSC_A", "PSTN"],
    steps: [
      st("MS", "MSC_B", "CM SERVICE REQUEST + authentification et chiffrement", { iface: "Um / A", proto: "MM", stack: "RR / BSSMAP / MM", path: ["MS", "BTS", "BSC", "MSC_B"], desc: "Début d'appel sur le réseau de B.", params: { MM: { "CM service type": "Mobile originating call", "Mobile identity": "TMSI 0x2B7700C4" } } }),
      st("MS", "MSC_B", "CC SETUP", { iface: "Um / A", proto: "CC", stack: "CC (TS 24.008)", path: ["MS", "BTS", "BSC", "MSC_B"], desc: "Le client compose un numéro fixe national.", params: { CC: { "Called party BCD number": FIXE + " (national)", "Bearer capability": "speech" } } }),
      self("MSC_B", "VLR B : O-CSI (Home Routing)", "Le profil reçu du HLR de A contient un O-CSI : avant tout acheminement, le MSC de B (gsmSSF) suspend l'appel et interroge le gsmSCF de A.", { params: { VLR: { "O-CSI": "gsmSCF " + SCF_A_GT + ", serviceKey 20, DP Collected_Info", "defaultCallHandling": "continueCall (acheminement par B si A ne répond pas)" } } }),
      capN("MSC_B", "SCF_A", "CAP INITIAL DP", { id: "nat-idp", path: B_SCF, desc: "Le gsmSSF de B donne au gsmSCF de A le numéro composé et la position de l'abonné.", params: { SCCP: sccp("GT " + SCF_A_GT + ", SSN 146 (gsmSCF)", MSC_B_GT), CAP: { "Operation": "initialDP (0)", "serviceKey": "20", "callingPartyNumber": "+" + MSISDN.replace(/ /g, ""), "calledPartyBCDNumber": FIXE, "eventTypeBCSM": "collectedInfo", "IMSI": IMSI, "locationInformation": "VLR " + VLR_B_GT + ", CGI 001-02-0B21-7710", "mscAddress": MSC_B_GT } } }),
      self("SCF_A", "gsmSCF A : service Home Routing", "Le service de A analyse le numéro comme si l'abonné était chez lui (numéros courts, VPN d'entreprise) et décide de ramener l'appel dans le réseau de A.", { params: { gsmSCF: { "Numéro composé": FIXE + " (fixe national)", "Traduction": "aucune (numéro complet)", "Décision": "acheminer par le réseau de A", "Numéro de routage vers A": RN_A + " + numéro composé" } } }),
      capN("SCF_A", "MSC_B", "CAP REQUEST REPORT BCSM EVENT + CONNECT", { id: "nat-connect", path: SCF_B, desc: "Dans le même message TCAP : surveiller la réponse et la fin de l'appel, puis le diriger vers le réseau de A.", params: { SCCP: sccp("GT " + MSC_B_GT, SCF_A_GT), CAP: { "RequestReportBCSMEvent": "oAnswer, oDisconnect", "Connect": "destinationRoutingAddress " + RN_A + " " + FIXE + ", originalCalledPartyID " + FIXE } } }),
      st("MSC_B", "MS", "CC CALL PROCEEDING + BSSMAP ASSIGNMENT", { iface: "A / Um", proto: "BSSMAP", stack: "CC / BSSMAP / RR", path: ["MSC_B", "BSC", "BTS", "MS"], desc: "Allocation du canal de trafic de l'appelant (avant la sonnerie).", params: { BSSMAP: { "Channel type": "TCH/F, AMR" } } }),
      self("MSC_B", "MSC B : acheminement vers A", "Le préfixe 1071 désigne le réseau de A : l'appel part sur le faisceau d'interconnexion avec A. B ne taxe pas le client ; il facture à A l'usage de son réseau (tarif d'itinérance nationale).", { params: { MSC: { "Route": "faisceau POI-A", "Ticket": "appel en itinérance nationale, facturé à A" } } }),
      st("MSC_B", "MSC_A", "ISUP IAM (interconnexion)", { iface: "Interconnexion voix (ISUP / SIP-I)", proto: "ISUP", stack: "ISUP (ou SIP-I) — interconnexion", path: ["MSC_B", "POI", "MSC_A"], desc: "L'appel arrive chez A avec son préfixe de routage.", params: { ISUP: { "Called Party Number": RN_A + " " + FIXE, "Calling Party Number": MSISDN, "Original Called Number": FIXE } } }),
      self("MSC_A", "MSC A : appel de son abonné ramené chez lui", "A retire le préfixe et traite l'appel comme celui d'un de ses clients : taxation, interception légale si elle est demandée, puis acheminement.", { params: { MSC: { "Préfixe": RN_A + " retiré", "Ticket client": "appel national (tarif de l'abonné, payé à A)", "Route": "réseau fixe" } } }),
      st("MSC_A", "PSTN", "ISUP IAM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "Vers le correspondant.", params: { ISUP: { "Called Party Number": FIXE, "Calling Party Number": MSISDN } } }),
      st("PSTN", "MSC_B", "ISUP ACM", { iface: "ISUP / interconnexion", proto: "ISUP", stack: "ISUP", path: ["PSTN", "MSC_A", "POI", "MSC_B"], desc: "Le poste du correspondant sonne.", params: { ISUP: { "Backward Call Indicators": "subscriber free" } } }),
      st("MSC_B", "MS", "CC ALERTING", { iface: "A / Um", proto: "CC", stack: "CC", path: ["MSC_B", "BSC", "BTS", "MS"], desc: "L'appelant entend la sonnerie.", params: { CC: { "Message": "Alerting" } } }),
      st("PSTN", "MSC_B", "ISUP ANM", { iface: "ISUP / interconnexion", proto: "ISUP", stack: "ISUP", path: ["PSTN", "MSC_A", "POI", "MSC_B"], desc: "Le correspondant décroche.", params: { ISUP: { "Message": "Answer" } } }),
      capN("MSC_B", "SCF_A", "CAP EVENT REPORT BCSM (oAnswer)", { path: B_SCF, desc: "Le gsmSCF de A est informé de la réponse.", params: { CAP: { "eventTypeBCSM": "oAnswer", "Mode": "notifyAndContinue" } } }),
      st("MSC_B", "MS", "CC CONNECT / CONNECT ACKNOWLEDGE", { iface: "A / Um", proto: "CC", stack: "CC", path: ["MSC_B", "BSC", "BTS", "MS"], desc: "Communication établie.", params: { CC: { "Message": "Connect" } } }),
      st("MS", "PSTN", "Voix — ramenée par le réseau de A", { iface: "Um ↔ A ↔ interconnexion ↔ ISUP", proto: "VOICE", stack: "AMR ↔ G.711", path: ["MS", "BTS", "BSC", "MSC_B", "POI", "MSC_A", "PSTN"], desc: "La voix passe par le réseau de A même si le correspondant est proche : c'est le prix du Home Routing (un passage de plus à l'interconnexion).", params: { Média: { "Chemin": "radio B → MSC B → POI → MSC A → fixe" } } }),
    ],
  });

  /* =================================================================
   * 2G — APPEL ENTRANT VERS UN ABONNÉ EN ITINÉRANCE NATIONALE
   * ================================================================= */
  SIM.workflows.push({
    id: "2g-nat-mtc", gen: "2G", topo: "2G-NAT", category: "Itinérance nationale",
    title: "Appel entrant vers un abonné en itinérance nationale — SRI, PRN au VLR de B, MSRN national",
    description: "Un correspondant du réseau fixe appelle l'abonné de A, enregistré sur B. Le GMSC de A interroge son HLR, qui obtient du VLR de B un numéro de routage (MSRN) national. L'appel part par le point d'interconnexion vers B. Contrairement à l'itinérance internationale, il n'y a pas de « trombone » à l'étranger : le détour se limite à l'interconnexion nationale.",
    nodes: ["PSTN", "MSC_A", "HLR_A", "STPN", "POI", "MSC_B", "BSC", "BTS", "MS"],
    steps: [
      st("PSTN", "MSC_A", "ISUP IAM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "Le correspondant appelle le numéro de l'abonné de A.", params: { ISUP: { "Called Party Number": MSISDN, "Calling Party Number": "999 " + FIXE } } }),
      st("MSC_A", "HLR_A", "MAP SEND ROUTING INFORMATION", { iface: "C (MAP)", proto: "MAP", stack: "TCAP / MAP", desc: "Le GMSC de A demande où joindre son abonné.", params: { MAP: { "msisdn": MSISDN, "interrogationType": "basicCall", "gmsc-Address": MSC_A_GT } } }),
      self("HLR_A", "HLR A : abonné en itinérance nationale", "L'abonné est enregistré dans le VLR de B : le HLR lui demande un numéro de routage.", { params: { HLR: { "VLR": VLR_B_GT + " (opérateur B)", "État": "joignable (pas de renvoi actif)" } } }),
      mapN("HLR_A", "MSC_B", "MAP PROVIDE ROAMING NUMBER", { path: HLR_B, desc: "Demande d'un MSRN au VLR de B.", params: { SCCP: sccp("GT " + VLR_B_GT + ", SSN 7 (VLR)", HLR_A_GT), MAP: { "IMSI": IMSI, "msc-Number": MSC_B_GT, "gmsc-Address": MSC_A_GT, "callReferenceNumber": "0x3E11" } } }),
      mapN("MSC_B", "HLR_A", "MAP PROVIDE ROAMING NUMBER ack", { id: "nat-msrn", path: B_HLR, desc: "Le VLR de B attribue un numéro de routage de sa plage.", params: { MAP: { "roamingNumber": MSRN_B + " (plage de B)" } } }),
      st("HLR_A", "MSC_A", "MAP SEND ROUTING INFORMATION ack", { id: "nat-sri-ack", iface: "C (MAP)", proto: "MAP", stack: "TCAP / MAP", desc: "Le GMSC reçoit le MSRN.", params: { MAP: { "roamingNumber": MSRN_B } } }),
      st("MSC_A", "MSC_B", "ISUP IAM (interconnexion)", { id: "nat-iam", iface: "Interconnexion voix (ISUP / SIP-I)", proto: "ISUP", stack: "ISUP (ou SIP-I) — interconnexion", path: ["MSC_A", "POI", "MSC_B"], desc: "Le MSRN appartient à B : l'appel part par le point d'interconnexion.", params: { ISUP: { "Called Party Number": MSRN_B, "Calling Party Number": "999 " + FIXE } } }),
      st("MSC_B", "MS", "PAGING, SETUP, CALL CONFIRMED, ASSIGNMENT", { iface: "A / Um", proto: "CC", stack: "BSSMAP / RR / CC", path: ["MSC_B", "BSC", "BTS", "MS"], desc: "Le mobile est paginé sur le réseau de B ; l'appel lui est présenté et son canal de trafic est alloué avant la sonnerie.", params: { BSSMAP: { "Paging": "TMSI 0x2B7700C4, LAC 0B21" }, CC: { "Calling party BCD number": "999 " + FIXE } } }),
      st("MS", "MSC_B", "CC ALERTING", { iface: "Um / A", proto: "CC", stack: "CC", path: ["MS", "BTS", "BSC", "MSC_B"], desc: "Le téléphone sonne.", params: { CC: { "Message": "Alerting" } } }),
      st("MSC_B", "PSTN", "ISUP ACM", { iface: "Interconnexion / ISUP", proto: "ISUP", stack: "ISUP", path: ["MSC_B", "POI", "MSC_A", "PSTN"], desc: "Le correspondant entend la sonnerie.", params: { ISUP: { "Backward Call Indicators": "subscriber free" } } }),
      st("MS", "PSTN", "CC CONNECT → ISUP ANM", { iface: "Um / A / interconnexion / ISUP", proto: "ISUP", stack: "CC ↔ ISUP", path: ["MS", "BTS", "BSC", "MSC_B", "POI", "MSC_A", "PSTN"], desc: "L'abonné décroche.", params: { ISUP: { "Message": "Answer" } } }),
      st("PSTN", "MS", "Voix", { iface: "ISUP ↔ interconnexion ↔ A ↔ Um", proto: "VOICE", stack: "G.711 ↔ AMR", path: ["PSTN", "MSC_A", "POI", "MSC_B", "BSC", "BTS", "MS"], desc: "Tickets : A paie à B l'usage de son réseau pour cet appel reçu, selon l'accord d'itinérance nationale.", params: { Facturation: { "B → A": "appel reçu en itinérance nationale", "Client de A": "appel reçu gratuit (comme chez A)" } } }),
    ],
  });

  /* =================================================================
   * 4G — VoLTE EN ITINÉRANCE NATIONALE (S8 Home Routing)
   * ================================================================= */
  const ACCES = ["UE", "ENB", "SGW_B", "ICX", "PGW_A", "PCSCF_A"];
  const ACCES_R = ACCES.slice().reverse();
  SIM.workflows.push({
    id: "4g-nat-volte", gen: "4G", topo: "4G-NAT", category: "Itinérance nationale",
    title: "VoLTE en itinérance nationale — APN ims ancré chez A (S8HR), IMS du réseau nominal, bearer QCI 1 par S8",
    description: "L'abonné de A, attaché sur le LTE de B (S6a vers le HSS de A), ouvre la connexion APN ims. Elle est ancrée dans le P-GW de A (S8 Home Routing) : tout l'IMS de A traite la voix (enregistrement, services, taxation, interception légale). B ne fournit que la radio, le S-GW et le bearer voix QCI 1 qu'il crée à la demande de A.",
    nodes: ["UE", "ENB", "MME_B", "SGW_B", "ICX", "HSS_A", "PGW_A", "PCRF_A", "PCSCF_A", "SCSCF_A", "MGCF_A", "PSTN"],
    steps: [
      self("UE", "UE attaché sur le LTE de B", "L'attachement a eu lieu par le réseau de B : la MME de B a obtenu les vecteurs et le profil auprès du HSS de A (S6a, à travers l'interconnexion), et la connexion internet est ouverte.", { params: { "Contexte": { "Réseau": "001-02 (itinérance nationale)", "HSS": "hss.epc.mnc001.mcc001.3gppnetwork.org", "APN ims (profil)": "VPLMN-Dynamic-Address-Allowed = NOTALLOWED → ancrage chez A" } } }),
      st("UE", "MME_B", "PDN CONNECTIVITY REQUEST (APN ims)", { iface: "LTE-Uu / S1-MME", proto: "NAS-ESM", stack: "RRC / S1AP / NAS ESM", path: ["UE", "ENB", "MME_B"], desc: "Le téléphone demande la connexion IMS.", params: { "NAS-ESM": { "APN": "ims", "PDN type": "IPv4v6", "PCO": "P-CSCF address request" } } }),
      self("MME_B", "MME B : choix du P-GW de A", "Le profil interdit l'ancrage chez B pour ims : la MME cherche le P-GW dans le domaine de A (DNS).", { params: { MME: { "Requête DNS": "ims.apn.epc.mnc001.mcc001.3gppnetwork.org (NAPTR, S8)", "P-GW": "pgw-ims01 de A, joint par S8 (Home Routing)" } } }),
      st("MME_B", "SGW_B", "GTPv2 CREATE SESSION REQUEST", { iface: "S11", proto: "GTPC", stack: "GTPv2-C (S11)", desc: "Le S-GW de B relaiera la session vers A.", params: { GTPv2: { "Message Type": "32", "IMSI": IMSI, "APN": "ims", "Serving Network": "001-02", "PGW S5/S8 Address": "10.71.0.20 (P-GW de A)" } } }),
      st("SGW_B", "PGW_A", "GTPv2 CREATE SESSION REQUEST (S8)", { iface: "S8 (GTP, nationale)", proto: "GTPC", stack: "GTPv2-C (S8)", path: ["SGW_B", "ICX", "PGW_A"], desc: "La session traverse l'interconnexion vers le P-GW de A.", params: { GTPv2: { "Message Type": "32", "APN": "ims", "Bearer Contexts": "EBI 5, QCI 5", "Serving Network": "001-02" } } }),
      st("PGW_A", "PCRF_A", "DIAMETER CCR-I / CCA-I (Gx)", { iface: "Gx", proto: "DIAMETER", stack: "Diameter Gx", desc: "Politique de A pour la connexion IMS.", params: { Diameter: { "Called-Station-Id": "ims", "3GPP-SGSN-MCC-MNC": "00102 (itinérance nationale)", "QoS": "QCI 5, ARP 1" } } }),
      st("PGW_A", "MME_B", "GTPv2 CREATE SESSION RESPONSE", { iface: "S8 / S11", proto: "GTPC", stack: "GTPv2-C", path: ["PGW_A", "ICX", "SGW_B", "MME_B"], desc: "Adresse IP de A et adresse du P-CSCF de A.", params: { GTPv2: { "Cause": "16 – Request accepted", "PDN Address Allocation": "2001:db8:70:1::5a", "PCO": "P-CSCF 2001:db8:70::10 (réseau A)" } } }),
      st("MME_B", "UE", "ACTIVATE DEFAULT EPS BEARER CONTEXT REQUEST / ACCEPT", { iface: "S1-MME / LTE-Uu", proto: "NAS-ESM", stack: "S1AP E-RAB Setup / NAS ESM", path: ["MME_B", "ENB", "UE"], desc: "Bearer IMS QCI 5 établi jusqu'au P-GW de A.", params: { "NAS-ESM": { "EPS bearer identity": "6", "QCI": "5" } } }),
      st("UE", "SCSCF_A", "SIP REGISTER / 401 / REGISTER / 200 OK (IMS-AKA)", { iface: "Gm / Mw (par S8)", proto: "SIP", stack: "SIP / IPsec", path: ACCES.concat(["SCSCF_A"]), desc: "Enregistrement IMS auprès de A, exactement comme chez lui (le S-CSCF obtient les vecteurs et le profil du HSS par Cx).", params: { SIP: { "From": "<" + "sip:+" + MSISDN.replace(/ /g, "") + "@ims.mnc001.mcc001.3gppnetwork.org>", "P-Access-Network-Info": "3GPP-E-UTRAN-FDD; utran-cell-id-3gpp=00102…", "Résultat": "200 OK" } } }),
      st("UE", "PCSCF_A", "SIP INVITE", { id: "nat-volte-invite", iface: "Gm (par S8)", proto: "SIP", stack: "SIP / IPsec — bearer IMS QCI 5", path: ACCES, desc: "Appel vers un numéro fixe ; la signalisation passe par S8 jusqu'au P-CSCF de A.", params: { SIP: { "Request-URI": "tel:+99925300000", "P-Access-Network-Info": "réseau 001-02 (le P-CSCF sait que l'abonné est en itinérance nationale)" }, SDP: { "m=": "audio 31000 RTP/AVP 116 (AMR-WB)", "a=": "curr:qos local none, des:qos mandatory local sendrecv" } } }),
      st("PCSCF_A", "SCSCF_A", "SIP INVITE", { iface: "Mw", proto: "SIP", stack: "SIP", desc: "Services de A appliqués par le TAS (numéros courts, restrictions, taxation).", params: { SIP: { "P-Asserted-Identity": "<tel:+" + MSISDN.replace(/ /g, "") + ">" } } }),
      st("SCSCF_A", "MGCF_A", "SIP INVITE", { iface: "Mg (SIP)", proto: "SIP", stack: "SIP", desc: "Numéro du réseau fixe : le BGCF de A choisit sa passerelle MGCF.", params: { SIP: { "Request-URI": "tel:+99925300000" } } }),
      st("MGCF_A", "PSTN", "ISUP IAM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "Sortie vers le réseau fixe par A.", params: { ISUP: { "Called Party Number": FIXE, "Calling Party Number": MSISDN } } }),
      st("MGCF_A", "UE", "SIP 183 Session Progress (SDP)", { iface: "Mg / Mw / Gm (par S8)", proto: "SIP", stack: "SIP", path: ["MGCF_A", "SCSCF_A"].concat(ACCES_R), desc: "Réponse média de l'IM-MGW de A.", params: { SDP: { "m=": "audio 42000 RTP/AVP 116", "c=": "IN IP6 2001:db8:70::200 (IM-MGW A)" } } }),
      st("PCSCF_A", "UE", "Rx AAR → Gx RAR → bearer dédié QCI 1 par S8", { id: "nat-qci1", iface: "Rx / Gx / S8 / S11 / S1", proto: "DIAMETER", stack: "Diameter Rx, Gx — GTPv2 Create Bearer (S8, S11) — S1AP E-RAB Setup", path: ["PCSCF_A", "PCRF_A", "PGW_A", "ICX", "SGW_B", "MME_B", "ENB", "UE"], desc: "Le PCRF de A demande le bearer voix ; la demande traverse S8 et le réseau de B le crée jusqu'à la radio (garanti par l'accord d'itinérance nationale).", params: { Diameter: { "Media-Component-Description": "audio AMR-WB 41 kbit/s" }, GTPv2: { "Create Bearer Request": "EBI 7, QCI 1, GBR 41 / 41 kbit/s, ARP 2" } } }),
      st("UE", "PSTN", "SIP UPDATE / 200 OK → ISUP ACM, 180 Ringing", { iface: "Gm / Mw / Mg / ISUP", proto: "SIP", stack: "SIP ↔ ISUP", path: ACCES.concat(["SCSCF_A", "MGCF_A", "PSTN"]), desc: "Préconditions remplies : le poste du correspondant sonne et le téléphone reçoit 180 Ringing.", params: { SDP: { "a=": "curr:qos local sendrecv" }, SIP: { "Réponse": "180 Ringing" } } }),
      st("PSTN", "UE", "ISUP ANM → SIP 200 OK (INVITE) / ACK", { iface: "ISUP / Mg / Mw / Gm", proto: "SIP", stack: "ISUP ↔ SIP", path: ["PSTN", "MGCF_A", "SCSCF_A"].concat(ACCES_R), desc: "Le correspondant décroche : taxation du client par A, ticket d'usage du réseau de B.", params: { SIP: { "Status-Line": "SIP/2.0 200 OK" } } }),
      st("UE", "PSTN", "Voix RTP — par S8 jusqu'à l'IM-MGW de A", { iface: "LTE-Uu ↔ S1-U ↔ S8 ↔ Mb ↔ TDM", proto: "VOICE", stack: "RTP AMR-WB ↔ G.711", path: ["UE", "ENB", "SGW_B", "ICX", "PGW_A", "MGCF_A", "PSTN"], desc: "Le média traverse le S-GW de B puis l'interconnexion jusqu'au réseau de A (Home Routing), qui le remet au réseau fixe.", params: { Média: { "Bearer": "QCI 1 (EBI 7)", "Chemin": "radio B → S-GW B → S8 → P-GW A → IM-MGW A → fixe" } } }),
    ],
  });
})();
