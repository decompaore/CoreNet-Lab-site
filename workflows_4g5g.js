/* =====================================================================
 * workflows_4g5g.js — Topologies, fiches et workflows 4G (EPC/IMS) et 5G (5GC SBA)
 * Références : 3GPP TS 23.401, 24.301 (NAS EPS), 36.413 (S1AP), 36.331 (RRC),
 *              29.272 (S6a), 29.274 (GTPv2-C), 29.212 (Gx), 23.272 / 29.118 (CSFB / SGs),
 *              23.501 / 23.502 (5GS)
 * ===================================================================== */
(function () {
  "use strict";
  const SIM = (window.SIM = window.SIM || { topologies: {}, workflows: [], tps: [], nodeInfo: {}, ifaceInfo: {} });
  const st = (from, to, msg, o = {}) => Object.assign({ from, to, msg }, o);
  const self = (node, msg, desc, o = {}) => Object.assign({ from: node, to: node, msg, proto: "INTERNAL", iface: "Traitement interne", desc }, o);
  const ID = Object.assign({
    IMSI: "001010123456789", MSISDN: "999 70 11 22 33", B_NUM: "999 25 30 00 00", MSRN: "999 70 90 00 17",
    GUTI: "001-01 / MMEGI 0x8001 / MMEC 0x01 / M-TMSI 0xD4C3B2A1", STMSI: "MMEC 0x01 / M-TMSI 0xD4C3B2A1",
    TAI: "MCC 001 / MNC 01 / TAC 0x1A2B", ECGI: "001-01-0x01A2B301", LAI: "MCC 001 / MNC 01 / LAC 0x0100", TMSI: "0x4F2A19C3",
  }, SIM.ID || {});

  /* =================================================================
   * TOPOLOGIES
   * ================================================================= */
  SIM.topologies["4G"] = {
    label: "EPS / EPC + IMS + interfonctionnement CS",
    w: 1100, h: 480,
    nodes: {
      UE:    { label: "UE",        sub: "LTE / UMTS",          x: 50,   y: 230, info: "UE" },
      ENB:   { label: "eNodeB",    sub: "E-UTRAN",             x: 175,  y: 170, info: "ENB" },
      RNC:   { label: "UTRAN",     sub: "NodeB + RNC",         x: 175,  y: 360, info: "RNC" },
      MME:   { label: "MME",       sub: "Mobility Mgmt Entity", x: 350, y: 120, info: "MME" },
      SGW:   { label: "S-GW",      sub: "Serving Gateway",     x: 350,  y: 290, info: "SGW" },
      HSS:   { label: "HSS",       sub: "Home Subscriber Srv", x: 540,  y: 40,  info: "HSS" },
      PGW:   { label: "P-GW",      sub: "PDN Gateway",         x: 540,  y: 290, info: "PGW" },
      PCRF:  { label: "PCRF",      sub: "Policy & Charging",   x: 540,  y: 175, info: "PCRF" },
      PDN:   { label: "PDN",       sub: "Internet (SGi)",      x: 540,  y: 420, info: "PDN" },
      MSC:   { label: "MSC/VLR",   sub: "MSC Server (SGs, Sv)", x: 720, y: 120, info: "MSC" },
      HLR:   { label: "HLR",       sub: "HLR/AuC",             x: 880,  y: 40,  info: "HLR" },
      GMSC:  { label: "GMSC",      sub: "Gateway MSC",         x: 880,  y: 190, info: "GMSC" },
      PSTN:  { label: "PSTN",      sub: "Appelant / Appelé",   x: 1040, y: 190, info: "PSTN" },
      MME_OLD: { label: "Ancienne MME", sub: "MME précédente",  x: 175,  y: 50,  info: "MME_OLD" },
      MGCF:  { label: "MGCF / IM-MGW", sub: "Passerelle IMS ↔ CS", x: 880, y: 440, info: "MGCF" },
      EXT:   { label: "Réseau FTN", sub: "Destination renvoi",  x: 1040, y: 440, info: "EXT" },
      PCSCF: { label: "P-CSCF",    sub: "Proxy CSCF",          x: 720,  y: 330, info: "PCSCF" },
      SCSCF: { label: "I/S-CSCF",  sub: "Serving CSCF",        x: 880,  y: 330, info: "SCSCF" },
      TAS:   { label: "TAS / SCC AS", sub: "MMTel + continuité", x: 1040, y: 330, info: "TAS" },
    },
    links: [
      { a: "UE", b: "ENB", iface: "LTE-Uu" },
      { a: "UE", b: "RNC", iface: "Uu" },
      { a: "ENB", b: "MME", iface: "S1-MME" },
      { a: "ENB", b: "SGW", iface: "S1-U" },
      { a: "MME", b: "SGW", iface: "S11" },
      { a: "MME", b: "HSS", iface: "S6a" },
      { a: "SGW", b: "PGW", iface: "S5/S8" },
      { a: "PGW", b: "PCRF", iface: "Gx" },
      { a: "PGW", b: "PDN", iface: "SGi" },
      { a: "MME", b: "MSC", iface: "SGs / Sv" },
      { a: "RNC", b: "MSC", iface: "Iu-CS" },
      { a: "MSC", b: "HLR", iface: "D (MAP)" },
      { a: "GMSC", b: "HLR", iface: "C (MAP)" },
      { a: "MSC", b: "GMSC", iface: "ISUP" },
      { a: "GMSC", b: "PSTN", iface: "ISUP" },
      { a: "PGW", b: "PCSCF", iface: "SGi (APN ims)" },
      { a: "PCSCF", b: "PCRF", iface: "Rx" },
      { a: "PCSCF", b: "SCSCF", iface: "Mw" },
      { a: "SCSCF", b: "TAS", iface: "ISC" },
      { a: "SCSCF", b: "HSS", iface: "Cx" },
      { a: "MME_OLD", b: "MME", iface: "S10" },
      { a: "MME_OLD", b: "HSS", iface: "S6a" },
      { a: "SCSCF", b: "MGCF", iface: "Mg / Mj (SIP)" },
      { a: "PGW", b: "MGCF", iface: "Mb (RTP)" },
      { a: "MGCF", b: "PSTN", iface: "ISUP" },
      { a: "MGCF", b: "EXT", iface: "ISUP" },
      { a: "MSC", b: "SCSCF", iface: "I2 (SIP)" },
      { a: "MSC", b: "MGCF", iface: "Nb / Mb (média)" },
    ],
  };

  SIM.topologies["5G"] = {
    label: "5GC — Service-Based Architecture + IMS + interfonctionnement EPS (N26)",
    w: 1180, h: 520,
    nodes: {
      UE:    { label: "UE",          sub: "5G NR / LTE",            x: 50,   y: 270, info: "UE" },
      GNB:   { label: "gNodeB",      sub: "NG-RAN",                 x: 185,  y: 170, info: "GNB" },
      GNB_T: { label: "gNodeB cible", sub: "NG-RAN (voisin)",       x: 185,  y: 280, info: "GNB" },
      AMF_OLD: { label: "Ancienne AMF", sub: "AMF précédente",      x: 185,  y: 50,  info: "AMF_OLD" },
      SMSF:  { label: "SMSF",        sub: "SMS Function",           x: 1000, y: 120, info: "SMSF" },
      SMSC:  { label: "SMS-IWMSC / SC", sub: "Centre de messages",  x: 1130, y: 240, info: "SMSC" },
      ENB:   { label: "eNodeB",      sub: "E-UTRAN",                x: 185,  y: 390, info: "ENB" },
      AMF:   { label: "AMF",         sub: "Access & Mobility",      x: 370,  y: 150, info: "AMF" },
      MME:   { label: "MME",         sub: "EPC (N26)",              x: 370,  y: 310, info: "MME" },
      SGW:   { label: "S-GW",        sub: "Serving Gateway",        x: 370,  y: 450, info: "SGW" },
      AUSF:  { label: "AUSF",        sub: "Authentication Server",  x: 370,  y: 40,  info: "AUSF" },
      UDM:   { label: "UDM / HSS",   sub: "Unified Data Mgmt",      x: 580,  y: 40,  info: "UDM" },
      UDR:   { label: "UDR",         sub: "Data Repository",        x: 790,  y: 40,  info: "UDR" },
      NRF:   { label: "NRF",         sub: "NF Repository",          x: 1000, y: 40,  info: "NRF" },
      SMF:   { label: "SMF + PGW-C", sub: "Session Mgmt",           x: 580,  y: 190, info: "SMF" },
      PCF:   { label: "PCF",         sub: "Policy Control",         x: 790,  y: 190, info: "PCF" },
      UPF:   { label: "UPF + PGW-U", sub: "User Plane Function",    x: 580,  y: 360, info: "UPF" },
      DN:    { label: "DN",          sub: "Internet (N6)",          x: 580,  y: 480, info: "PDN" },
      PCSCF: { label: "P-CSCF",      sub: "Proxy CSCF",             x: 790,  y: 360, info: "PCSCF" },
      SCSCF: { label: "I/S-CSCF + TAS", sub: "Cœur IMS",            x: 1000, y: 360, info: "SCSCF" },
      MGCF:  { label: "MGCF / IM-MGW", sub: "Passerelle IMS ↔ CS",  x: 1000, y: 480, info: "MGCF" },
      PSTN:  { label: "PSTN",        sub: "Appelant / Appelé",      x: 1130, y: 420, info: "PSTN" },
    },
    links: [
      { a: "UE", b: "GNB", iface: "NR-Uu" },
      { a: "UE", b: "ENB", iface: "LTE-Uu" },
      { a: "GNB", b: "AMF", iface: "N2 (NGAP)" },
      { a: "GNB", b: "UPF", iface: "N3" },
      { a: "UE", b: "GNB_T", iface: "NR-Uu" },
      { a: "GNB", b: "GNB_T", iface: "Xn (XnAP)" },
      { a: "GNB_T", b: "AMF", iface: "N2 (NGAP)" },
      { a: "GNB_T", b: "UPF", iface: "N3" },
      { a: "AMF_OLD", b: "AMF", iface: "N14 (Namf)" },
      { a: "AMF_OLD", b: "UDM", iface: "N8 (Nudm)" },
      { a: "AMF_OLD", b: "PCF", iface: "N15 (Npcf)" },
      { a: "AMF_OLD", b: "SMF", iface: "N11 (Nsmf)" },
      { a: "AMF", b: "SMSF", iface: "N20 (Nsmsf)" },
      { a: "SMSF", b: "UDM", iface: "N21 (Nudm)" },
      { a: "SMSF", b: "SMSC", iface: "E (MAP) / SGd" },
      { a: "ENB", b: "MME", iface: "S1-MME" },
      { a: "ENB", b: "SGW", iface: "S1-U" },
      { a: "MME", b: "SGW", iface: "S11" },
      { a: "AMF", b: "MME", iface: "N26" },
      { a: "MME", b: "UDM", iface: "S6a" },
      { a: "SGW", b: "SMF", iface: "S5-C" },
      { a: "SGW", b: "UPF", iface: "S5-U" },
      { a: "AMF", b: "AUSF", iface: "N12 (Nausf)" },
      { a: "AMF", b: "UDM", iface: "N8 (Nudm)" },
      { a: "AUSF", b: "UDM", iface: "N13 (Nudm)" },
      { a: "UDM", b: "UDR", iface: "N35 (Nudr)" },
      { a: "AMF", b: "NRF", iface: "Nnrf" },
      { a: "AMF", b: "SMF", iface: "N11 (Nsmf)" },
      { a: "SMF", b: "UDM", iface: "N10 (Nudm)" },
      { a: "SMF", b: "UPF", iface: "N4 (PFCP)" },
      { a: "UPF", b: "DN", iface: "N6" },
      { a: "SMF", b: "PCF", iface: "N7 (Npcf)" },
      { a: "AMF", b: "PCF", iface: "N15 (Npcf)" },
      { a: "PCF", b: "UDR", iface: "N36 (Nudr)" },
      { a: "UPF", b: "PCSCF", iface: "N6 (DNN ims)" },
      { a: "PCF", b: "PCSCF", iface: "N5 (Npcf)" },
      { a: "PCSCF", b: "SCSCF", iface: "Mw" },
      { a: "SCSCF", b: "UDM", iface: "Cx (HSS)" },
      { a: "SCSCF", b: "MGCF", iface: "Mg (SIP)" },
      { a: "UPF", b: "MGCF", iface: "Mb (RTP)" },
      { a: "MGCF", b: "PSTN", iface: "ISUP" },
    ],
  };

  Object.assign(SIM.nodeInfo, {
    ENB: { title: "eNodeB — E-UTRAN", text: "Station de base LTE : RRC, ordonnancement, chiffrement/intégrité AS (clés dérivées de KeNB), interface S1-MME vers la MME et S1-U vers le S-GW. Pas de contrôleur séparé (fin du RNC).", specs: "TS 36.300, 36.331, 36.413" },
    MME: { title: "MME — Mobility Management Entity", text: "Plan de contrôle EPC : NAS EMM/ESM, authentification EPS-AKA (S6a), sélection S-GW/P-GW, gestion des TAI list, paging, interface SGs vers le MSC pour CSFB/SMS.", specs: "TS 23.401, 24.301, 29.118" },
    SGW: { title: "S-GW — Serving Gateway", text: "Ancre de mobilité intra-LTE du plan usager. Termine S1-U et S5/S8, bufferise les paquets en mode Idle (Downlink Data Notification).", specs: "TS 23.401, 29.274" },
    PGW: { title: "P-GW — PDN Gateway", text: "Passerelle vers les PDN (APN) : allocation IP, PCEF (application des règles PCC reçues via Gx), taxation, terminaison S5/S8 et SGi.", specs: "TS 29.274, 29.212" },
    HSS: { title: "HSS — Home Subscriber Server", text: "Évolution du HLR pour l'EPS et l'IMS : profils (APN, AMBR, QCI), vecteurs EPS-AKA (KASME), interfaces S6a (Diameter) et Cx (IMS).", specs: "TS 29.272, 29.228" },
    PCRF: { title: "PCRF — Policy & Charging Rules Function", text: "Décide les règles PCC (QoS, gating, taxation) et les pousse au P-GW via Gx. Reçoit les informations de session IMS via Rx (P-CSCF) pour créer le bearer dédié QCI 1 en VoLTE.", specs: "TS 23.203, 29.212, 29.214" },
    PCSCF: { title: "P-CSCF — Proxy CSCF", text: "Premier point de contact IMS du UE (SIP), IPsec, compression, interaction Rx avec le PCRF.", specs: "TS 24.229" },
    SCSCF: { title: "I/S-CSCF — Serving CSCF", text: "Registrar SIP et contrôle de session IMS ; déclenche les Application Servers selon les iFC téléchargés via Cx.", specs: "TS 24.229, 29.228" },
    MME_OLD: { title: "Ancienne MME", text: "MME qui servait le UE avant le changement de zone de suivi. Elle transfère le contexte MM (sécurité EPS) et les connexions PDN à la nouvelle MME sur S10 (Context Request / Response / Acknowledge), puis le HSS l'efface par un Cancel-Location-Request.", specs: "TS 23.401 §5.3.3, 29.274" },
    MGCF: { title: "MGCF / IM-MGW — passerelle IMS ↔ CS", text: "Le MGCF convertit la signalisation SIP (IMS) en ISUP (réseau commuté) et inversement (TS 29.163) ; il pilote l'IM-MGW (H.248 sur Mn) qui transcode les médias RTP (AMR-WB) en circuits G.711. Le BGCF, ici intégré au S-CSCF, choisit le MGCF de sortie.", specs: "TS 29.163, 29.332" },
    TAS: { title: "TAS / SCC AS — Application Servers IMS", text: "Application Server MMTel : services supplémentaires IMS (CDIV, CW, OIP/OIR…). La fonction SCC AS (Service Centralization and Continuity), souvent co-localisée, ancre les sessions VoLTE et réalise le transfert de session lors du SRVCC (INVITE vers le STN-SR).", specs: "TS 24.604 (CDIV), 22.173" },
    GNB: { title: "gNodeB — NG-RAN", text: "Station de base 5G NR ; N2 (NGAP) vers l'AMF et N3 (GTP-U) vers l'UPF.", specs: "TS 38.300, 38.413" },
    AMF: { title: "AMF — Access & Mobility Management Function", text: "Terminaison NAS 5GMM, enregistrement, mobilité, sécurité (SEAF), relais NAS-SM vers le SMF.", specs: "TS 23.501, 24.501" },
    SMF: { title: "SMF + PGW-C — Session Management Function", text: "Gère les PDU Sessions : sélection et contrôle de l'UPF via N4/PFCP, allocation IP, QoS Flows (5QI). Combiné au PGW-C, il ancre aussi les connexions PDN quand le UE passe en EPS (S5-C).", specs: "TS 23.502, 29.244" },
    UPF: { title: "UPF + PGW-U — User Plane Function", text: "Plan usager 5G : règles PDR (détection), FAR (acheminement), QER (QoS), URR (usage), ancre de PDU Session (N3/N6/N9). Combiné au PGW-U, il termine aussi le S5-U en EPS : l'adresse IP du UE est conservée lors d'un EPS Fallback.", specs: "TS 29.244" },
    AUSF: { title: "AUSF — Authentication Server Function", text: "Réalise 5G-AKA / EAP-AKA' pour le compte du réseau mère (Nausf).", specs: "TS 33.501" },
    UDM: { title: "UDM / HSS — Unified Data Management", text: "Profil abonné, génération des vecteurs (ARPF), déchiffrement du SUCI (SIDF), enregistrement de l'AMF et du SMF servants. Co-localisé avec le HSS pour l'interfonctionnement EPS (S6a) et l'IMS (Cx).", specs: "TS 29.503" },
    UDR: { title: "UDR — Unified Data Repository", text: "Base de données unifiée (souscription, politiques, données applicatives).", specs: "TS 29.504" },
    PCF: { title: "PCF — Policy Control Function", text: "Politiques d'accès/mobilité et de session (QoS, taxation).", specs: "TS 29.512, 29.507" },
    AMF_OLD: { title: "Ancienne AMF", text: "AMF qui servait le UE avant son arrivée dans une zone desservie par un autre ensemble d'AMF (AMF Set). Retrouvée par le GUAMI contenu dans le 5G-GUTI, elle transfère le contexte du UE (SUPI, sécurité NAS, sessions et SMF associés) à la nouvelle AMF sur N14, puis l'UDM l'informe qu'elle ne sert plus le UE.", specs: "TS 23.502 §4.2.2.2.2, TS 29.518" },
    SMSF: { title: "SMSF — SMS Function", text: "Fonction SMS du cœur 5G : SMS over NAS sans IMS. Activée par l'AMF à l'enregistrement (Nsmsf_SMService_Activate), elle s'enregistre à l'UDM, lit les données SMS de l'abonné et relaie les SMS (CP/RP, TPDU) entre l'AMF et le centre de messages (MAP sur E, ou Diameter SGd).", specs: "TS 23.502 §4.13.3, TS 29.540, TS 24.011" },
    SMSC: { title: "SMS-IWMSC / SMS-GMSC / SC", text: "Passerelle SMS (IWMSC pour les SMS sortants, GMSC pour les entrants) et centre de messages (SC) qui stocke et remet les SMS. Dialogue avec la SMSF par MAP (MO-/MT-ForwardSM) ou Diameter (SGd).", specs: "TS 23.040, TS 29.002" },
    NRF: { title: "NRF — NF Repository Function", text: "Annuaire SBA : enregistrement et découverte des NF (Nnrf_NFDiscovery).", specs: "TS 29.510" },
  });

  Object.assign(SIM.ifaceInfo, {
    "LTE-Uu": "Interface radio LTE (OFDMA/SC-FDMA) : RRC / PDCP / RLC / MAC.",
    "S1-MME": "eNodeB ↔ MME : S1AP sur SCTP (port 36412), transporte le NAS.",
    "S1-U": "eNodeB ↔ S-GW : GTP-U (plan usager).",
    "S11": "MME ↔ S-GW : GTPv2-C (Create Session, Modify Bearer…).",
    "S6a": "MME ↔ HSS : Diameter (AIR/AIA, ULR/ULA, CLR, IDR…).",
    "S5/S8": "S-GW ↔ P-GW : GTPv2-C + GTP-U (S8 en itinérance).",
    "Gx": "P-GW (PCEF) ↔ PCRF : Diameter CCR/CCA, RAR/RAA.",
    "SGi": "P-GW ↔ PDN : IP natif.",
    "SGs": "MME ↔ MSC/VLR : SGsAP sur SCTP (port 29118) — CSFB, SMS over SGs, paging CS.",
    "Iu-CS": "RNC ↔ MSC : RANAP.",
    "Rx": "P-CSCF ↔ PCRF : Diameter AAR/AAA (description média SDP → QoS).",
    "Mw": "CSCF ↔ CSCF : SIP.",
    "ISC": "S-CSCF ↔ AS : SIP (déclenchement iFC).",
    "Cx": "CSCF ↔ HSS : Diameter (MAR/SAR/UAR/LIR).",
    "Sv": "MME ↔ MSC Server : GTPv2-C (SRVCC PS to CS Request / Response / Complete, TS 29.280).",
    "I2 (SIP)": "MSC Server enrichi ↔ IMS : SIP (transfert de session SRVCC vers le SCC AS par l'INVITE au STN-SR).",
    "SGs / Sv": "MME ↔ MSC/VLR : SGsAP (CSFB, SMS) et GTPv2 Sv (SRVCC).",
    "S10": "MME ↔ MME : GTPv2-C (Context Request / Response / Acknowledge, Forward Relocation).",
    "Gm (SIP)": "UE ↔ P-CSCF : SIP protégé par IPsec, transporté sur le bearer par défaut de l'APN ims (QCI 5).",
    "Mg / Mj (SIP)": "S-CSCF / BGCF ↔ MGCF : SIP vers la passerelle de sortie CS.",
    "Mb (RTP)": "Plan média IMS : RTP/RTCP entre le UE (via le P-GW) et l'IM-MGW.",
    "SGi (APN ims)": "P-GW ↔ P-CSCF : réseau IP de l'APN ims (signalisation SIP du UE, bearer par défaut QCI 5). Le P-GW fournit au UE l'adresse du P-CSCF (PCO).",
    "Nb / Mb (média)": "MSC Server ↔ IM-MGW : média de la partie CS après SRVCC (Nb, RTP/IuUP) raccordé au plan média IMS (Mb). L'IM-MGW assure le transcodage AMR / AMR-WB si nécessaire.",
    "N2 (NGAP)": "gNB ↔ AMF : NGAP sur SCTP.",
    "N4 (PFCP)": "SMF ↔ UPF : PFCP (Session Establishment/Modification).",
    "N11 (Nsmf)": "AMF ↔ SMF : HTTP/2 Nsmf_PDUSession.",
    "N12 (Nausf)": "AMF ↔ AUSF : HTTP/2 Nausf_UEAuthentication.",
    "N8 (Nudm)": "AMF ↔ UDM : HTTP/2 Nudm_UECM / SDM.",
    "NR-Uu": "Interface radio 5G NR : RRC / SDAP / PDCP / RLC / MAC. SDAP associe chaque QoS Flow (QFI) à un DRB.",
    "N3": "gNodeB ↔ UPF : GTP-U avec l'en-tête d'extension PDU Session Container (QFI).",
    "N6": "UPF ↔ réseau de données : IP natif.",
    "N6 (DNN ims)": "UPF ↔ P-CSCF : trafic SIP de la PDU Session ims.",
    "N5 (Npcf)": "P-CSCF (AF) ↔ PCF : Npcf_PolicyAuthorization (équivalent SBA de Rx).",
    "N7 (Npcf)": "SMF ↔ PCF : Npcf_SMPolicyControl (règles PCC, QoS).",
    "N10 (Nudm)": "SMF ↔ UDM : Nudm_SDM (données de session) et Nudm_UECM (enregistrement du SMF).",
    "N13 (Nudm)": "AUSF ↔ UDM : Nudm_UEAuthentication (vecteurs 5G HE AV, déchiffrement du SUCI).",
    "N15 (Npcf)": "AMF ↔ PCF : Npcf_AMPolicyControl (politique d'accès et de mobilité).",
    "N26": "AMF ↔ MME : GTPv2-C (Forward Relocation, Context Transfer) pour la mobilité 5GS ↔ EPS sans réenregistrement.",
    "N35 (Nudr)": "UDM ↔ UDR : Nudr_DataRepository.",
    "N36 (Nudr)": "PCF ↔ UDR : données de politique.",
    "Xn (XnAP)": "gNodeB ↔ gNodeB : XnAP sur SCTP (Handover Request, SN Status Transfer, UE Context Release) et Xn-U (GTP-U) pour le transfert des données pendant un handover.",
    "N14 (Namf)": "AMF ↔ AMF : HTTP/2 Namf_Communication (UEContextTransfer, RegistrationStatusUpdate, CreateUEContext).",
    "N20 (Nsmsf)": "AMF ↔ SMSF : HTTP/2 Nsmsf_SMService (Activate, UplinkSMS) ; dans l'autre sens Namf_Communication_N1N2MessageTransfer.",
    "N21 (Nudm)": "SMSF ↔ UDM : Nudm_UECM (enregistrement de la SMSF) et Nudm_SDM (données SMS de l'abonné).",
    "E (MAP) / SGd": "SMSF ↔ SMS-IWMSC / GMSC : MAP (MO-ForwardSM, MT-ForwardSM) sur l'interface E, ou Diameter SGd.",
    "Xn-U (GTP-U)": "gNodeB ↔ gNodeB : GTP-U, transfert des données en transit pendant un handover Xn.",
    "Nnrf": "NF ↔ NRF : Nnrf_NFManagement (enregistrement) et Nnrf_NFDiscovery (découverte).",
    "S5-C": "S-GW ↔ SMF+PGW-C : GTPv2-C (interfonctionnement EPS).",
    "S5-U": "S-GW ↔ UPF+PGW-U : GTP-U (interfonctionnement EPS).",
    "Mg (SIP)": "S-CSCF / BGCF ↔ MGCF : SIP.",
    "Cx (HSS)": "CSCF ↔ HSS (co-localisé avec l'UDM) : Diameter Cx.",
  });

  /* =================================================================
   * 4G — EPS ATTACH (combiné EPS/IMSI pour CSFB)
   * ================================================================= */
  SIM.workflows.push({
    id: "4g-attach", gen: "4G", topo: "4G", category: "Mobilité & Data",
    title: "EPS Attach combiné + Default Bearer (S6a, S11, S5, Gx, SGs)",
    description: "Attachement EPS combiné (EPS/IMSI) : RRC, S1AP Initial UE Message, EPS-AKA via S6a (AIR/AIA), NAS Security Mode, Update Location (ULR/ULA), Create Session S11/S5 avec ouverture de session Gx, enregistrement CS via SGs (pré-requis CSFB), Initial Context Setup et activation du bearer par défaut (QCI 9).",
    nodes: ["UE", "ENB", "MME", "HSS", "SGW", "PGW", "PCRF", "MSC", "HLR"],
    steps: [
      st("UE", "ENB", "RRC CONNECTION REQUEST", { iface: "LTE-Uu (SRB0)", proto: "RRC", stack: "RRC (TS 36.331)", desc: "Après la procédure d'accès aléatoire (préambule PRACH / RAR), le UE demande une connexion RRC.", params: { RRC: { "UE-Identity": "randomValue 0x3F1A2B9C04", "Establishment Cause": "mo-Signalling" } } }),
      st("ENB", "UE", "RRC CONNECTION SETUP", { iface: "LTE-Uu", proto: "RRC", stack: "RRC", desc: "Configuration du SRB1.", params: { RRC: { "SRB-ToAddMod": "SRB1", "C-RNTI": "0x4601", "PhysicalConfigDedicated": "PUCCH/SRS/CQI" } } }),
      st("UE", "ENB", "RRC CONNECTION SETUP COMPLETE [Attach Request]", { iface: "LTE-Uu (SRB1)", proto: "RRC", stack: "RRC / NAS EMM", desc: "Le message NAS Attach Request (avec ESM PDN Connectivity Request) est porté dans dedicatedInfoNAS.",
        params: { RRC: { "selectedPLMN-Identity": "1 (001-01)", "dedicatedInfoNAS": "Attach Request" } } }),
      st("ENB", "MME", "S1AP INITIAL UE MESSAGE [Attach Request]", { id: "attach-req", iface: "S1-MME", proto: "S1AP", stack: "SCTP / S1AP (TS 36.413) / NAS (TS 24.301)", desc: "L'eNodeB sélectionne une MME et transfère le NAS avec la localisation (TAI, ECGI).",
        params: { S1AP: { "Procedure Code": "12 (initialUEMessage)", "eNB-UE-S1AP-ID": "17", "TAI": ID.TAI, "EUTRAN-CGI": ID.ECGI, "RRC-Establishment-Cause": "mo-Signalling" },
          "NAS-EMM": { "EPS Attach Type": "Combined EPS/IMSI attach (2)", "NAS Key Set Identifier": "7 (aucune clé)", "EPS Mobile Identity": "IMSI " + ID.IMSI, "UE Network Capability": "EEA0/1/2, EIA1/2, SRVCC, CSFB capable", "Voice Domain Preference": "CS voice preferred, IMS PS voice as secondary", "MS Network Capability": "présent", "Old LAI": ID.LAI, "Additional Update Type": "—" },
          "NAS-ESM": { "Message": "PDN Connectivity Request", "PTI": "1", "PDN Type": "IPv4", "Request Type": "Initial request", "ESM Information Transfer Flag": "Non" } } }),
      st("MME", "HSS", "DIAMETER AIR (Authentication-Information-Request)", { iface: "S6a", proto: "DIAMETER", stack: "SCTP / Diameter S6a (TS 29.272)", desc: "La MME demande des vecteurs EPS-AKA à l'HSS.",
        params: { Diameter: { "Command-Code": "318 (AIR), flags R", "Application-Id": "16777251 (S6a)", "Session-Id": "mme01.epc.mnc001.mcc001.3gppnetwork.org;1;0042", "Origin-Host": "mme01.epc.mnc001.mcc001.3gppnetwork.org", "Destination-Realm": "epc.mnc001.mcc001.3gppnetwork.org", "User-Name (IMSI)": ID.IMSI, "Visited-PLMN-Id": "00 F1 10", "Requested-EUTRAN-Authentication-Info": "Number-Of-Requested-Vectors 1, Immediate-Response-Preferred 1" } } }),
      st("HSS", "MME", "DIAMETER AIA (Authentication-Information-Answer)", { iface: "S6a", proto: "DIAMETER", stack: "Diameter S6a", desc: "Vecteur EPS : RAND, XRES, AUTN et KASME (dérivé de CK/IK et du SN-id).",
        params: { Diameter: { "Command-Code": "318 (AIA)", "Result-Code": "2001 DIAMETER_SUCCESS", "Authentication-Info": { "E-UTRAN-Vector.RAND": "0x5B2E...A9 (16 o.)", "XRES": "0x9F01C2D4E5A6B7C8", "AUTN": "0x7C11...80 (16 o.)", "KASME": "256 bits" } } } }),
      st("MME", "UE", "AUTHENTICATION REQUEST", { iface: "S1-MME / LTE-Uu", proto: "NAS-EMM", stack: "S1AP DL NAS Transport / RRC DLInformationTransfer / EMM", desc: "Challenge EPS-AKA.", params: { "NAS-EMM": { "NAS KSI": "0", "RAND": "0x5B2E...A9", "AUTN": "0x7C11...80" } } }),
      st("UE", "MME", "AUTHENTICATION RESPONSE", { iface: "LTE-Uu / S1-MME", proto: "NAS-EMM", stack: "EMM", desc: "La USIM vérifie AUTN (authentification du réseau, SN-id lié) et renvoie RES ; le ME dérive KASME.", params: { "NAS-EMM": { "RES": "0x9F01C2D4E5A6B7C8" } } }),
      st("MME", "UE", "SECURITY MODE COMMAND", { iface: "S1-MME / LTE-Uu", proto: "NAS-EMM", stack: "EMM (intégrité protégée, nouveau contexte)", desc: "Activation de la sécurité NAS : clés KNASenc / KNASint dérivées de KASME.",
        params: { "NAS-EMM": { "Selected NAS Security Algorithms": "EEA2 (AES) / EIA2 (AES-CMAC)", "NAS KSI": "0", "Replayed UE Security Capabilities": "EEA0/1/2, EIA1/2", "IMEISV Request": "Requested" } } }),
      st("UE", "MME", "SECURITY MODE COMPLETE", { iface: "LTE-Uu / S1-MME", proto: "NAS-EMM", stack: "EMM (chiffré + intégrité)", desc: "Contexte de sécurité NAS établi.", params: { "NAS-EMM": { "IMEISV": "35 209900 176148 23" } } }),
      st("MME", "HSS", "DIAMETER ULR (Update-Location-Request)", { iface: "S6a", proto: "DIAMETER", stack: "Diameter S6a", desc: "Enregistrement de la MME servante et demande du profil.",
        params: { Diameter: { "Command-Code": "316 (ULR)", "User-Name": ID.IMSI, "RAT-Type": "EUTRAN (1004)", "ULR-Flags": "S6a/S6d-Indicator, Initial-Attach-Indicator", "Visited-PLMN-Id": "00 F1 10", "Terminal-Information": "IMEI 352099001761481" } } }),
      st("HSS", "MME", "DIAMETER ULA (Update-Location-Answer)", { iface: "S6a", proto: "DIAMETER", stack: "Diameter S6a", desc: "Profil EPS de l'abonné.",
        params: { Diameter: { "Command-Code": "316 (ULA)", "Result-Code": "2001 DIAMETER_SUCCESS", "Subscription-Data": { "MSISDN": ID.MSISDN, "Network-Access-Mode": "PACKET_AND_CIRCUIT (0)", "AMBR": "UL 50 Mbit/s / DL 150 Mbit/s", "APN-Configuration-Profile": "Context-Identifier 1 (défaut) : APN « internet », PDN IPv4, QCI 9, ARP 8 ; Context 2 : APN « ims », QCI 5", "Subscribed-Periodic-RAU-TAU-Timer": "54 min" } } } }),
      self("MME", "MME : sélection S-GW / P-GW (DNS)", "La MME sélectionne le S-GW (TAI) et le P-GW (APN FQDN) par requêtes DNS NAPTR/SRV.", { params: { MME: { "S-GW": "tac-lb2b.tac-hb1a.tac.epc.mnc001.mcc001.3gppnetwork.org → sgw01 (10.50.0.1)", "P-GW": "internet.apn.epc.mnc001.mcc001.3gppnetwork.org → pgw01 (10.60.0.1)" } } }),
      st("MME", "SGW", "GTPv2 CREATE SESSION REQUEST", { iface: "S11", proto: "GTPC", stack: "UDP 2123 / GTPv2-C (TS 29.274)", desc: "Création de la session PDN et du bearer par défaut (EBI 5).",
        params: { GTPv2: { "Message Type": "32", "TEID (en-tête)": "0", "IMSI": ID.IMSI, "MSISDN": ID.MSISDN, "MEI": "352099001761481", "ULI": "TAI + ECGI", "Serving Network": "001-01", "RAT Type": "EUTRAN (6)", "Sender F-TEID (S11 MME)": "0x0000A001 @ 10.40.0.1", "PGW S5/S8 F-TEID": "@ 10.60.0.1", "APN": "internet", "Selection Mode": "MS or network provided APN, subscribed verified", "PDN Type": "IPv4", "PAA": "0.0.0.0", "APN-AMBR": "50 / 150 Mbit/s", "Bearer Context": "EBI 5, Bearer QoS QCI 9, ARP 8 (PCI=1, PVI=0)" } } }),
      st("SGW", "PGW", "GTPv2 CREATE SESSION REQUEST", { iface: "S5/S8", proto: "GTPC", stack: "GTPv2-C", desc: "Le S-GW relaie la demande vers le P-GW avec ses propres F-TEID S5.",
        params: { GTPv2: { "Message Type": "32", "Sender F-TEID (S5/S8 SGW-C)": "0x0000B101 @ 10.50.0.1", "Bearer Context": "EBI 5, S5/S8-U SGW F-TEID 0x0000B501 @ 10.50.0.2", "APN": "internet" } } }),
      st("PGW", "PCRF", "DIAMETER CCR-I (Credit-Control-Request Initial)", { iface: "Gx", proto: "DIAMETER", stack: "Diameter Gx (TS 29.212)", desc: "Ouverture de la session IP-CAN : le PCEF demande les règles PCC.",
        params: { Diameter: { "Command-Code": "272 (CCR)", "Application-Id": "16777238 (Gx)", "CC-Request-Type": "INITIAL_REQUEST (1)", "Subscription-Id": "IMSI " + ID.IMSI + " / MSISDN " + ID.MSISDN, "Framed-IP-Address": "10.45.88.7", "Called-Station-Id (APN)": "internet", "IP-CAN-Type": "3GPP-EPS", "Default-EPS-Bearer-QoS": "QCI 9, ARP 8" } } }),
      st("PCRF", "PGW", "DIAMETER CCA-I (Credit-Control-Answer)", { iface: "Gx", proto: "DIAMETER", stack: "Diameter Gx", desc: "Le PCRF autorise la session et retourne la QoS et les règles de taxation.",
        params: { Diameter: { "Result-Code": "2001 DIAMETER_SUCCESS", "Default-EPS-Bearer-QoS": "QCI 9, ARP 8", "QoS-Information": "APN-AMBR 50/150 Mbit/s", "Charging-Rule-Install": "Charging-Rule-Base-Name « default_internet »" } } }),
      st("PGW", "SGW", "GTPv2 CREATE SESSION RESPONSE", { iface: "S5/S8", proto: "GTPC", stack: "GTPv2-C", desc: "Le P-GW a alloué l'IP et créé le bearer.",
        params: { GTPv2: { "Message Type": "33", "Cause": "16 – Request accepted", "PAA": "IPv4 10.45.88.7", "Sender F-TEID (S5/S8 PGW-C)": "0x0000C101 @ 10.60.0.1", "Bearer Context": "EBI 5, Cause 16, S5/S8-U PGW F-TEID 0x0000C501 @ 10.60.0.2", "APN Restriction": "0", "Charging ID": "0x2E7710A3" } } }),
      st("SGW", "MME", "GTPv2 CREATE SESSION RESPONSE", { iface: "S11", proto: "GTPC", stack: "GTPv2-C", desc: "Le S-GW fournit son F-TEID S1-U (pour l'eNodeB).",
        params: { GTPv2: { "Message Type": "33", "Cause": "16 – Request accepted", "PAA": "10.45.88.7", "Sender F-TEID (S11 SGW)": "0x0000B001 @ 10.50.0.1", "Bearer Context": "EBI 5, S1-U SGW F-TEID 0x0000B601 @ 10.50.0.2" } } }),
      self("MME", "MME : TAI → LAI (sélection MSC)", "Pour un attach combiné, la MME dérive la LAI de la TAI courante (table TAI-LAI) et sélectionne le MSC/VLR servant cette LA.", { id: "tai-lai", params: { MME: { "TAI": ID.TAI, "LAI mappée": ID.LAI, "MSC/VLR": "msc01 (VLR " + (SIM.ID && SIM.ID.VLR_GT || "999 70 00 01 02") + ")" } } }),
      st("MME", "MSC", "SGsAP-LOCATION-UPDATE-REQUEST", { id: "sgs-lu", iface: "SGs", proto: "SGSAP", stack: "SCTP 29118 / SGsAP (TS 29.118)", desc: "La MME enregistre le UE dans le domaine CS via SGs.",
        params: { SGsAP: { "Message Type": "0x09", "IMSI": ID.IMSI, "MME Name": "mmec01.mmegi8001.mme.epc.mnc001.mcc001.3gppnetwork.org", "EPS Location Update Type": "IMSI attach (1)", "New Location Area Identifier": ID.LAI, "TAI": ID.TAI, "E-CGI": ID.ECGI } } }),
      st("MSC", "HLR", "MAP UPDATE LOCATION", { iface: "D (MAP)", proto: "MAP", stack: "TCAP / MAP", desc: "Le VLR s'enregistre auprès du HLR (domaine CS).", params: { MAP: { "Operation": "updateLocation (2)", "IMSI": ID.IMSI, "vlr-Number": "999 70 00 01 02" } } }),
      st("HLR", "MSC", "MAP INSERT SUBSCRIBER DATA", { iface: "D (MAP)", proto: "MAP", stack: "TCAP / MAP", desc: "Profil CS.", params: { MAP: { "MSISDN": ID.MSISDN, "teleserviceList": "TS11, TS21, TS22" } } }),
      st("MSC", "HLR", "MAP INSERT SUBSCRIBER DATA ack", { iface: "D (MAP)", proto: "MAP", stack: "TCAP / MAP", desc: "Accusé.", params: { MAP: { "Result": "OK" } } }),
      st("HLR", "MSC", "MAP UPDATE LOCATION ack", { iface: "D (MAP)", proto: "MAP", stack: "TCAP / MAP", desc: "Fin de la mise à jour CS.", params: { MAP: { "hlr-Number": "999 70 00 02 01" } } }),
      st("MSC", "MME", "SGsAP-LOCATION-UPDATE-ACCEPT", { iface: "SGs", proto: "SGSAP", stack: "SGsAP", desc: "Association SGs établie (état SGs-ASSOCIATED) ; un TMSI est alloué.", params: { SGsAP: { "Message Type": "0x0A", "IMSI": ID.IMSI, "Location Area Identifier": ID.LAI, "New TMSI": ID.TMSI } } }),
      st("MME", "ENB", "S1AP INITIAL CONTEXT SETUP REQUEST [Attach Accept]", { iface: "S1-MME", proto: "S1AP", stack: "S1AP / NAS", desc: "Création du contexte UE dans l'eNodeB et de l'E-RAB par défaut ; transporte Attach Accept + Activate Default EPS Bearer Context Request.",
        params: { S1AP: { "Procedure Code": "9 (InitialContextSetup)", "MME-UE-S1AP-ID": "2051", "UE-AMBR": "UL 50 / DL 150 Mbit/s", "E-RAB To Be Setup": "E-RAB ID 5, QCI 9, ARP 8, S-GW 10.50.0.2 TEID 0x0000B601", "UE Security Capabilities": "EEA1/2, EIA1/2", "Security Key (KeNB)": "256 bits" },
          "NAS-EMM": { "Message": "Attach Accept", "EPS Attach Result": "Combined EPS/IMSI attach", "T3412": "54 min", "TAI List": "TAC 0x1A2B, 0x1A2C", "GUTI": ID.GUTI, "LAI": ID.LAI, "MS Identity": "TMSI " + ID.TMSI, "EPS Network Feature Support": "IMS VoPS = 0 (voix via CSFB)" },
          "NAS-ESM": { "Message": "Activate Default EPS Bearer Context Request", "EBI": "5", "EPS QoS": "QCI 9", "APN": "internet", "PDN Address": "IPv4 10.45.88.7", "APN-AMBR": "50/150 Mbit/s" } } }),
      st("ENB", "UE", "RRC SECURITY MODE COMMAND", { iface: "LTE-Uu", proto: "RRC", stack: "RRC (intégrité protégée)", desc: "Activation de la sécurité AS : l'eNodeB dérive KRRCint, KRRCenc et KUPenc de la clé KeNB reçue de la MME dans l'Initial Context Setup.",
        params: { RRC: { "securityAlgorithmConfig": "cipheringAlgorithm eea2, integrityProtAlgorithm eia2", "Clé de base": "KeNB (dérivée de KASME et du compteur NAS montant)" } } }),
      st("UE", "ENB", "RRC SECURITY MODE COMPLETE", { iface: "LTE-Uu", proto: "RRC", stack: "RRC", desc: "Sécurité AS active : la suite est chiffrée.", params: { RRC: { "rrc-TransactionIdentifier": "0" } } }),
      st("ENB", "UE", "RRC CONNECTION RECONFIGURATION", { iface: "LTE-Uu", proto: "RRC", stack: "RRC (après AS Security Mode)", desc: "Établissement du DRB du bearer par défaut et livraison du NAS Attach Accept (précédé de l'AS Security Mode Command).", params: { RRC: { "DRB-ToAddMod": "DRB 1 ↔ EPS bearer 5, RLC AM", "dedicatedInfoNASList": "Attach Accept / Activate Default EPS Bearer Ctx Req", "measConfig": "A3, B1 (UTRA)" } } }),
      st("UE", "ENB", "RRC CONNECTION RECONFIGURATION COMPLETE", { iface: "LTE-Uu", proto: "RRC", stack: "RRC", desc: "DRB configuré.", params: { RRC: { "rrc-TransactionIdentifier": "1" } } }),
      st("ENB", "MME", "S1AP INITIAL CONTEXT SETUP RESPONSE", { iface: "S1-MME", proto: "S1AP", stack: "S1AP", desc: "L'eNodeB fournit son F-TEID S1-U descendant.", params: { S1AP: { "E-RAB Setup List": "E-RAB 5 : transportLayerAddress 10.70.1.33, GTP-TEID 0x00E5A001" } } }),
      st("UE", "MME", "ATTACH COMPLETE [Activate Default EPS Bearer Context Accept]", { iface: "LTE-Uu / S1-MME", proto: "NAS-EMM", stack: "RRC ULInformationTransfer / S1AP UL NAS Transport / EMM-ESM", desc: "Le UE confirme l'attachement et l'activation du bearer par défaut.", params: { "NAS-EMM": { "Message": "Attach Complete" }, "NAS-ESM": { "Message": "Activate Default EPS Bearer Context Accept", "EBI": "5" } } }),
      st("MME", "SGW", "GTPv2 MODIFY BEARER REQUEST", { iface: "S11", proto: "GTPC", stack: "GTPv2-C", desc: "La MME transmet le F-TEID de l'eNodeB au S-GW : le chemin descendant est complet.", params: { GTPv2: { "Message Type": "34", "Bearer Context": "EBI 5, S1-U eNB F-TEID 0x00E5A001 @ 10.70.1.33" } } }),
      st("SGW", "MME", "GTPv2 MODIFY BEARER RESPONSE", { iface: "S11", proto: "GTPC", stack: "GTPv2-C", desc: "Bearer par défaut opérationnel dans les deux sens.", params: { GTPv2: { "Message Type": "35", "Cause": "16 – Request accepted" } } }),
      st("UE", "PDN", "Trafic IP — Default Bearer QCI 9", { iface: "LTE-Uu ↔ S1-U ↔ S5 ↔ SGi", proto: "GTPU", stack: "PDCP — GTP-U UDP 2152", desc: "Le UE (10.45.88.7) dispose d'une connectivité permanente (always-on) et est joignable en CS via SGs.", params: { "GTP-U": { "S1-U UL TEID": "0x0000B601", "S1-U DL TEID": "0x00E5A001", "S5 UL TEID": "0x0000C501" }, Etat: { "EMM": "EMM-REGISTERED", "SGs": "SGs-ASSOCIATED", "ECM": "ECM-CONNECTED" } } }),
    ],
  });

  /* =================================================================
   * 4G — CSFB appel terminant (SGs paging, redirection RRC vers UTRAN)
   * ================================================================= */
  SIM.workflows.push({
    id: "4g-csfb-mt", gen: "4G", topo: "4G", category: "Service Voix — CSFB",
    title: "CSFB — Appel entrant avec repli LTE → UMTS (SGs)",
    description: "Circuit Switched Fallback terminant : le MSC pagine le UE via SGs, la MME le pagine en LTE ; le UE répond par Extended Service Request, l'eNodeB le redirige (RRC Release with redirection) vers l'UTRAN où il répond au paging CS et l'appel s'établit dans le domaine CS.",
    nodes: ["UE", "ENB", "MME", "SGW", "RNC", "MSC", "HLR", "GMSC", "PSTN"],
    steps: [
      self("UE", "Contexte : UE attaché combiné, en veille LTE", "Le UE a réalisé un attach combiné EPS/IMSI : l'association SGs est établie (SGs-ASSOCIATED), il est en ECM-IDLE sous LTE.",
        { id: "ctx", params: { "État initial": { "EPS Attach Result": "Combined EPS/IMSI attach", "SGs association (MME)": "SGs-ASSOCIATED", "ECM": "ECM-IDLE", "LAI mappée": ID.LAI } } }),
      st("PSTN", "GMSC", "ISUP IAM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "Appel entrant vers le MSISDN.", params: { ISUP: { "CIC": "502", "Called Party Number": ID.MSISDN, "Calling Party Number": ID.B_NUM } } }),
      st("GMSC", "HLR", "MAP SEND ROUTING INFORMATION", { iface: "C (MAP)", proto: "MAP", stack: "TCAP / MAP", desc: "Interrogation du HLR.", params: { MAP: { "Operation": "sendRoutingInfo (22)", "msisdn": ID.MSISDN } } }),
      st("HLR", "MSC", "MAP PROVIDE ROAMING NUMBER", { iface: "D (MAP)", proto: "MAP", stack: "TCAP / MAP", desc: "Le HLR contacte le VLR enregistré via SGs.", params: { MAP: { "Operation": "provideRoamingNumber (4)", "IMSI": ID.IMSI } } }),
      st("MSC", "HLR", "MAP PROVIDE ROAMING NUMBER ack", { iface: "D (MAP)", proto: "MAP", stack: "TCAP / MAP", desc: "MSRN alloué.", params: { MAP: { "roamingNumber": ID.MSRN } } }),
      st("HLR", "GMSC", "MAP SEND ROUTING INFORMATION ack", { iface: "C (MAP)", proto: "MAP", stack: "TCAP / MAP", desc: "MSRN vers GMSC.", params: { MAP: { "roamingNumber": ID.MSRN } } }),
      st("GMSC", "MSC", "ISUP IAM (MSRN)", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "Routage vers le MSC servant.", params: { ISUP: { "CIC": "63", "Called Party Number": ID.MSRN, "Calling Party Number": ID.B_NUM } } }),
      st("MSC", "MME", "SGsAP-PAGING-REQUEST", { id: "sgs-paging", iface: "SGs", proto: "SGSAP", stack: "SCTP / SGsAP (TS 29.118)", desc: "Le VLR sait que le UE est joignable via SGs : il demande à la MME de le paginer.",
        params: { SGsAP: { "Message Type": "0x01", "IMSI": ID.IMSI, "VLR Name": "msc01.vlr.mnc001.mcc001.3gppnetwork.org", "Service Indicator": "CS call indicator (1)", "TMSI": ID.TMSI, "CLI": ID.B_NUM, "LAI": ID.LAI } } }),
      st("MME", "ENB", "S1AP PAGING", { id: "s1-paging", iface: "S1-MME", proto: "S1AP", stack: "S1AP", desc: "La MME pagine le UE dans sa liste de TAI, avec le domaine CS.", params: { S1AP: { "Procedure Code": "10 (Paging)", "UE Identity Index": "IMSI mod 1024 = 789", "UE Paging Identity": "S-TMSI " + ID.STMSI, "CN Domain": "CS (1)", "TAI List": "TAC 0x1A2B, 0x1A2C" } } }),
      st("ENB", "UE", "RRC PAGING", { iface: "LTE-Uu (PCCH)", proto: "RRC", stack: "RRC", desc: "Paging LTE avec indication du domaine CS.", params: { RRC: { "PagingRecord": "ue-Identity s-TMSI, cn-Domain cs" } } }),
      st("UE", "MME", "EXTENDED SERVICE REQUEST", { iface: "LTE-Uu / S1-MME", proto: "NAS-EMM", stack: "RRC Setup Complete / S1AP Initial UE Message / EMM", desc: "Le UE accepte le repli CS pour l'appel entrant.",
        params: { "NAS-EMM": { "Service Type": "Mobile terminating CS fallback (1)", "NAS KSI": "0", "M-TMSI": "0xD4C3B2A1", "CSFB Response": "CS fallback accepted by the UE (1)" }, RRC: { "Establishment Cause": "mt-Access" } } }),
      st("MME", "MSC", "SGsAP-SERVICE-REQUEST", { iface: "SGs", proto: "SGSAP", stack: "SGsAP", desc: "La MME informe le MSC que le UE a répondu (le MSC arrête son timer de paging et peut notifier l'appelant).", params: { SGsAP: { "Message Type": "0x06", "IMSI": ID.IMSI, "Service Indicator": "CS call indicator", "UE EMM Mode": "EMM-IDLE" } } }),
      st("MME", "ENB", "S1AP INITIAL CONTEXT SETUP REQUEST (CSFB)", { iface: "S1-MME", proto: "S1AP", stack: "S1AP", desc: "La MME demande à l'eNodeB d'effectuer le repli CS.", params: { S1AP: { "CS Fallback Indicator": "CS Fallback Required", "Registered LAI": ID.LAI, "E-RAB To Be Setup": "E-RAB 5 (QCI 9)" } } }),
      st("ENB", "MME", "S1AP INITIAL CONTEXT SETUP RESPONSE", { iface: "S1-MME", proto: "S1AP", stack: "S1AP", desc: "Contexte créé.", params: { S1AP: { "E-RAB Setup List": "E-RAB 5" } } }),
      st("ENB", "UE", "RRC CONNECTION RELEASE (redirection UTRA)", { id: "redir", iface: "LTE-Uu", proto: "RRC", stack: "RRC", desc: "L'eNodeB libère le UE en l'orientant vers une porteuse UMTS (pas de PS HO ici).", params: { RRC: { "releaseCause": "other", "redirectedCarrierInfo": "utra-FDD : UARFCN 10737", "idleModeMobilityControlInfo": "—" } } }),
      st("ENB", "MME", "S1AP UE CONTEXT RELEASE REQUEST", { iface: "S1-MME", proto: "S1AP", stack: "S1AP", desc: "L'eNodeB demande la libération du contexte S1.", params: { S1AP: { "Cause": "radioNetwork : cs-fallback-triggered (25)" } } }),
      st("MME", "SGW", "GTPv2 RELEASE ACCESS BEARERS REQUEST", { iface: "S11", proto: "GTPC", stack: "GTPv2-C", desc: "Le S-GW supprime les F-TEID S1-U (le UE pourra reprendre ses données en UMTS si DTM, sinon via SUSPEND).", params: { GTPv2: { "Message Type": "170" } } }),
      st("SGW", "MME", "GTPv2 RELEASE ACCESS BEARERS RESPONSE", { iface: "S11", proto: "GTPC", stack: "GTPv2-C", desc: "Accès libérés.", params: { GTPv2: { "Message Type": "171", "Cause": "16 – Request accepted" } } }),
      st("MME", "ENB", "S1AP UE CONTEXT RELEASE COMMAND / COMPLETE", { iface: "S1-MME", proto: "S1AP", stack: "S1AP", desc: "Contexte S1 libéré (UE en ECM-IDLE côté EPC).", params: { S1AP: { "Cause": "cs-fallback-triggered" } } }),
      st("UE", "RNC", "RRC CONNECTION REQUEST (UTRAN)", { iface: "Uu", proto: "RRC", stack: "RRC (TS 25.331)", desc: "Le UE campe sur l'UTRAN et lit les SIB. La LA est identique à la LAI mappée : pas de Location Update nécessaire.", params: { RRC: { "Initial UE Identity": "TMSI " + ID.TMSI, "Establishment Cause": "terminatingConversationalCall", "CSFB indication": "true (R9)" } } }),
      st("RNC", "UE", "RRC CONNECTION SETUP", { iface: "Uu", proto: "RRC", stack: "RRC", desc: "SRB configurés.", params: { RRC: { "RRC State": "CELL_DCH" } } }),
      st("UE", "MSC", "PAGING RESPONSE", { iface: "Uu / Iu-CS", proto: "RR", stack: "RRC Initial Direct Transfer / RANAP Initial UE Message / RR", desc: "Réponse au paging CS dans le domaine UMTS. Le MSC associe la réponse à l'appel en attente.", params: { RR: { "Mobile Identity": "TMSI " + ID.TMSI, "Ciphering Key Sequence Number": "1" }, RANAP: { "CSFB Information": "csfb (R9)", "LAI": ID.LAI } } }),
      st("MSC", "UE", "SECURITY MODE (RANAP/RRC)", { iface: "Iu-CS / Uu", proto: "RANAP", stack: "RANAP / RRC", desc: "Activation de la sécurité UMTS (CK/IK).", params: { RANAP: { "Integrity": "UIA2", "Encryption": "UEA2" } } }),
      st("MSC", "UE", "SETUP", { iface: "Iu-CS / Uu", proto: "CC", stack: "CC", desc: "Présentation de l'appel.", params: { CC: { "Calling Party BCD Number": ID.B_NUM, "Signal": "Alerting on" } } }),
      st("UE", "MSC", "CALL CONFIRMED", { iface: "Uu / Iu-CS", proto: "CC", stack: "CC", desc: "Appel accepté.", params: { CC: { "Bearer Capability": "Speech, UMTS AMR 2" } } }),
      st("MSC", "RNC", "RANAP RAB ASSIGNMENT REQUEST / RESPONSE", { iface: "Iu-CS", proto: "RANAP", stack: "RANAP / RRC Radio Bearer Setup", desc: "RAB voix conversationnel établi (AMR 12.2).", params: { RANAP: { "RAB-ID": "1", "Traffic Class": "Conversational", "MBR/GBR": "12.2 kbit/s" } } }),
      st("UE", "MSC", "ALERTING", { iface: "Uu / Iu-CS", proto: "CC", stack: "CC", desc: "Le UE sonne.", params: { CC: { "Call State": "U7" } } }),
      st("MSC", "GMSC", "ISUP ACM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "Address Complete.", params: { ISUP: { "CIC": "63" } } }),
      st("GMSC", "PSTN", "ISUP ACM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "Retour d'appel.", params: { ISUP: { "CIC": "502" } } }),
      st("UE", "MSC", "CONNECT", { iface: "Uu / Iu-CS", proto: "CC", stack: "CC", desc: "Décroché.", params: { CC: { "Message": "Connect" } } }),
      st("MSC", "GMSC", "ISUP ANM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "Réponse.", params: { ISUP: { "CIC": "63" } } }),
      st("GMSC", "PSTN", "ISUP ANM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "Communication établie.", params: { ISUP: { "CIC": "502" } } }),
      st("MSC", "UE", "CONNECT ACKNOWLEDGE", { iface: "Iu-CS / Uu", proto: "CC", stack: "CC", desc: "Appel actif en UMTS. À la fin de l'appel, le UE revient en LTE (reselection / redirection) et réalise un TAU.", params: { CC: { "Call State": "Active" }, "Après l'appel": { "Retour LTE": "Fast Return (redirection) puis TAU combiné" } } }),
    ],
  });

  /* =================================================================
   * 4G — HELPERS IMS / VoLTE
   * ================================================================= */
  const IMS_DOM = "ims.mnc001.mcc001.3gppnetwork.org";
  const IMPU = "sip:+99970112233@" + IMS_DOM;
  const IMPI = "001010123456789@" + IMS_DOM;
  const UE_IMS_IP = "10.46.0.9";
  const FTN = "999 71 44 55 66";
  const CHEMIN_GM = ["UE", "ENB", "SGW", "PGW", "PCSCF"];
  const STACK_GM = "SIP / IPsec ESP / UDP / IP — bearer IMS QCI 5";
  // Message SIP sur Gm (UE ↔ P-CSCF), acheminé par le bearer par défaut de l'APN ims
  function gm(from, to, msg, o = {}) {
    return st(from, to, msg, Object.assign({ iface: "Gm (SIP)", proto: "SIP", stack: STACK_GM,
      path: from === "UE" ? CHEMIN_GM : CHEMIN_GM.slice().reverse() }, o));
  }
  // Message SIP de bout en bout (UE ↔ MGCF ou TAS), via P-CSCF et S-CSCF
  function sipBout(from, to, msg, o = {}) {
    const aller = ["UE", "ENB", "SGW", "PGW", "PCSCF", "SCSCF"].concat(to === "TAS" || from === "TAS" ? ["TAS"] : ["MGCF"]);
    return st(from, to, msg, Object.assign({ iface: "Gm / Mw / " + (aller.includes("TAS") ? "ISC" : "Mg"), proto: "SIP", stack: "SIP (relayé par le P-CSCF et le S-CSCF)",
      path: from === "UE" ? aller : aller.slice().reverse() }, o));
  }

  // Bearer dédié QCI 1 déclenché par le P-CSCF (Rx) dès que la réponse SDP est connue
  function volteQci1(ports) {
    const flux = "permit out 17 from " + ports.distant + " to " + UE_IMS_IP + " 49152 · permit out 17 from " + UE_IMS_IP + " 49152 to " + ports.distant;
    return [
      st("PCSCF", "PCRF", "DIAMETER AAR (Rx)", { id: "rx-aar", iface: "Rx", proto: "DIAMETER", stack: "Diameter Rx (TS 29.214)",
        desc: "L'offre et la réponse SDP sont connues : le P-CSCF décrit le flux média au PCRF pour obtenir les ressources.",
        params: { Diameter: { "Command-Code": "265 (AAR)", "Application-Id": "16777236 (Rx)", "AF-Application-Identifier": "IMS Services", "Framed-IP-Address": UE_IMS_IP,
          "Media-Component-Description": { "Media-Type": "AUDIO (0)", "Max-Requested-Bandwidth-UL / DL": "49 000 / 49 000 bit/s", "Codec-Data": "AMR-WB 12,65 kbit/s, ptime 20", "Flow-Description": flux, "Flow-Status": "ENABLED (2)" },
          "Specific-Action": "INDICATION_OF_LOSS_OF_BEARER, INDICATION_OF_RELEASE_OF_BEARER" } } }),
      st("PCRF", "PCSCF", "DIAMETER AAA (Rx)", { iface: "Rx", proto: "DIAMETER", stack: "Diameter Rx", desc: "Demande acceptée par le PCRF.", params: { Diameter: { "Command-Code": "265 (AAA)", "Result-Code": "2001 DIAMETER_SUCCESS" } } }),
      st("PCRF", "PGW", "DIAMETER RAR (Gx) — Charging-Rule-Install", { id: "gx-rar", iface: "Gx", proto: "DIAMETER", stack: "Diameter Gx (TS 29.212)",
        desc: "Le PCRF traduit la description média en règle PCC : bearer garanti QCI 1.",
        params: { Diameter: { "Command-Code": "258 (RAR)", "Charging-Rule-Install": { "Charging-Rule-Name": "volte-audio-1", "QoS-Class-Identifier": "1", "Guaranteed-Bitrate-UL / DL": "49 000 / 49 000 bit/s", "ARP": "Priority 2, pre-emption capability enabled, vulnerability disabled", "Flow-Information": flux } } } }),
      st("PGW", "PCRF", "DIAMETER RAA (Gx)", { iface: "Gx", proto: "DIAMETER", stack: "Diameter Gx", desc: "Règle installée dans le PCEF.", params: { Diameter: { "Result-Code": "2001 DIAMETER_SUCCESS" } } }),
      st("PGW", "SGW", "GTPv2 CREATE BEARER REQUEST", { iface: "S5/S8", proto: "GTPC", stack: "GTPv2-C (TS 29.274)", desc: "Le P-GW crée le bearer dédié rattaché à la connexion PDN ims.",
        params: { GTPv2: { "Message Type": "95", "Linked EPS Bearer ID": "6 (bearer par défaut ims, QCI 5)", "Bearer Context": { "EBI": "0 (à allouer par la MME)", "Bearer QoS": "QCI 1, GBR / MBR 49 kbit/s", "TFT": "2 filtres paquets (RTP montant et descendant)", "S5/S8-U PGW F-TEID": "0x0000C177 @ 10.60.0.2" } } } }),
      st("SGW", "MME", "GTPv2 CREATE BEARER REQUEST", { iface: "S11", proto: "GTPC", stack: "GTPv2-C", desc: "Relais vers la MME avec le F-TEID S1-U du S-GW.", params: { GTPv2: { "Message Type": "95", "Bearer Context": "QCI 1, S1-U SGW F-TEID 0x0000B577 @ 10.50.0.2" } } }),
      st("MME", "ENB", "S1AP E-RAB SETUP REQUEST [Activate Dedicated EPS Bearer Context Request]", { iface: "S1-MME", proto: "S1AP", stack: "S1AP / NAS ESM",
        desc: "La MME alloue l'EBI 7 et demande à l'eNodeB de créer l'E-RAB garanti.",
        params: { S1AP: { "Procedure Code": "5 (E-RABSetup)", "E-RAB ID": "7", "QCI": "1", "GBR UL / DL": "49 / 49 kbit/s", "Transport Layer Address": "10.50.0.2", "GTP-TEID": "0x0000B577" },
          "NAS-ESM": { "Message": "Activate Dedicated EPS Bearer Context Request", "EBI": "7", "Linked EBI": "6", "EPS QoS": "QCI 1, GBR 49 kbit/s", "TFT": "RTP " + UE_IMS_IP + ":49152 ↔ " + ports.distant } } }),
      st("ENB", "UE", "RRC CONNECTION RECONFIGURATION", { id: "rrc-qci1", iface: "LTE-Uu", proto: "RRC", stack: "RRC", desc: "DRB dédié à la voix : RLC non acquitté, compression d'en-têtes ROHC.",
        params: { RRC: { "drb-ToAddModList": "DRB 3 (EPS bearer 7), RLC UM, sn 10 bits", "pdcp-Config": "ROHC profils 0x0001 (RTP) et 0x0002 (UDP)", "logicalChannelConfig": "priorité 6, GBR", "dedicatedInfoNAS": "Activate Dedicated EPS Bearer Context Request" } } }),
      st("UE", "ENB", "RRC CONNECTION RECONFIGURATION COMPLETE", { id: "rrc-qci1-ok", iface: "LTE-Uu", proto: "RRC", stack: "RRC", desc: "DRB voix configuré.", params: { RRC: { "rrc-TransactionIdentifier": "2" } } }),
      st("ENB", "MME", "S1AP E-RAB SETUP RESPONSE", { id: "erab-qci1-rsp", iface: "S1-MME", proto: "S1AP", stack: "S1AP", desc: "L'eNodeB fournit son F-TEID S1-U pour l'E-RAB 7.", params: { S1AP: { "E-RAB Setup List": "E-RAB 7, 10.30.5.17 TEID 0x00A70007" } } }),
      st("UE", "MME", "ACTIVATE DEDICATED EPS BEARER CONTEXT ACCEPT", { iface: "LTE-Uu / S1-MME", proto: "NAS-ESM", stack: "RRC ULInformationTransfer / S1AP UL NAS Transport / ESM", desc: "Le UE confirme le bearer dédié.", params: { "NAS-ESM": { "EBI": "7" } } }),
      st("MME", "SGW", "GTPv2 CREATE BEARER RESPONSE", { iface: "S11", proto: "GTPC", stack: "GTPv2-C", desc: "EBI 7 et F-TEID de l'eNodeB transmis au S-GW.", params: { GTPv2: { "Message Type": "96", "Cause": "16 – Request accepted", "Bearer Context": "EBI 7, S1-U eNB F-TEID 0x00A70007 @ 10.30.5.17" } } }),
      st("SGW", "PGW", "GTPv2 CREATE BEARER RESPONSE", { iface: "S5/S8", proto: "GTPC", stack: "GTPv2-C", desc: "Bearer dédié QCI 1 actif de bout en bout.", params: { GTPv2: { "Message Type": "96", "Cause": "16 – Request accepted", "EBI": "7" } } }),
    ];
  }

  // Libération du bearer dédié QCI 1 (fin de session ou appel abandonné)
  function volteQci1Liberation() {
    return [
      st("PCSCF", "PCRF", "DIAMETER STR (Rx)", { iface: "Rx", proto: "DIAMETER", stack: "Diameter Rx", desc: "La session média est terminée : le P-CSCF clôt la session Rx.", params: { Diameter: { "Command-Code": "275 (STR)", "Termination-Cause": "DIAMETER_LOGOUT (1)" } } }),
      st("PCRF", "PCSCF", "DIAMETER STA (Rx)", { iface: "Rx", proto: "DIAMETER", stack: "Diameter Rx", desc: "Session Rx close.", params: { Diameter: { "Result-Code": "2001 DIAMETER_SUCCESS" } } }),
      st("PCRF", "PGW", "DIAMETER RAR (Gx) — Charging-Rule-Remove", { iface: "Gx", proto: "DIAMETER", stack: "Diameter Gx", desc: "Retrait de la règle PCC voix.", params: { Diameter: { "Command-Code": "258 (RAR)", "Charging-Rule-Remove": "volte-audio-1" } } }),
      st("PGW", "PCRF", "DIAMETER RAA (Gx)", { iface: "Gx", proto: "DIAMETER", stack: "Diameter Gx", desc: "Règle retirée.", params: { Diameter: { "Result-Code": "2001 DIAMETER_SUCCESS" } } }),
      st("PGW", "SGW", "GTPv2 DELETE BEARER REQUEST", { iface: "S5/S8", proto: "GTPC", stack: "GTPv2-C", desc: "Suppression du bearer dédié.", params: { GTPv2: { "Message Type": "99", "EPS Bearer ID": "7", "Cause": "Regular deactivation" } } }),
      st("SGW", "MME", "GTPv2 DELETE BEARER REQUEST", { iface: "S11", proto: "GTPC", stack: "GTPv2-C", desc: "Relais vers la MME.", params: { GTPv2: { "Message Type": "99", "EPS Bearer ID": "7" } } }),
      st("MME", "ENB", "S1AP E-RAB RELEASE COMMAND [Deactivate EPS Bearer Context Request]", { iface: "S1-MME", proto: "S1AP", stack: "S1AP / NAS ESM", desc: "Libération de l'E-RAB 7.", params: { S1AP: { "Procedure Code": "7 (E-RABRelease)", "E-RAB ID": "7" }, "NAS-ESM": { "Message": "Deactivate EPS Bearer Context Request", "ESM Cause": "#36 Regular deactivation" } } }),
      st("ENB", "UE", "RRC CONNECTION RECONFIGURATION (libération DRB 3)", { iface: "LTE-Uu", proto: "RRC", stack: "RRC", desc: "Suppression du DRB voix.", params: { RRC: { "drb-ToReleaseList": "DRB 3" } } }),
      st("UE", "ENB", "RRC CONNECTION RECONFIGURATION COMPLETE", { iface: "LTE-Uu", proto: "RRC", stack: "RRC", desc: "DRB libéré.", params: { RRC: { "rrc-TransactionIdentifier": "3" } } }),
      st("ENB", "MME", "S1AP E-RAB RELEASE RESPONSE", { iface: "S1-MME", proto: "S1AP", stack: "S1AP", desc: "E-RAB 7 libéré.", params: { S1AP: { "E-RAB Release List": "7" } } }),
      st("UE", "MME", "DEACTIVATE EPS BEARER CONTEXT ACCEPT", { iface: "LTE-Uu / S1-MME", proto: "NAS-ESM", stack: "ESM", desc: "Le UE confirme.", params: { "NAS-ESM": { "EBI": "7" } } }),
      st("MME", "SGW", "GTPv2 DELETE BEARER RESPONSE", { iface: "S11", proto: "GTPC", stack: "GTPv2-C", desc: "Confirmation au S-GW.", params: { GTPv2: { "Message Type": "100", "Cause": "16 – Request accepted" } } }),
      st("SGW", "PGW", "GTPv2 DELETE BEARER RESPONSE", { iface: "S5/S8", proto: "GTPC", stack: "GTPv2-C", desc: "Bearer dédié supprimé ; seul le bearer ims QCI 5 reste.", params: { GTPv2: { "Message Type": "100", "Cause": "16 – Request accepted" } } }),
    ];
  }

  /* =================================================================
   * 4G — TRACKING AREA UPDATE inter-MME combiné (TA/LA)
   * ================================================================= */
  SIM.workflows.push({
    id: "4g-tau", gen: "4G", topo: "4G", category: "Mobilité & Data",
    title: "Tracking Area Update inter-MME combiné (TA/LA) — S10, CLR, SGs",
    description: "En veille, le UE entre dans une TA absente de sa TAI list et servie par une autre MME. La nouvelle MME récupère le contexte (sécurité EPS, connexions PDN) auprès de l'ancienne sur S10, met à jour le S-GW (Modify Bearer), s'enregistre au HSS qui efface l'ancienne MME (CLR), puis met à jour la localisation CS via SGs (nouvelle LAI). Le UE reçoit un nouveau GUTI et un nouveau TMSI.",
    nodes: ["UE", "ENB", "MME", "MME_OLD", "SGW", "PGW", "HSS", "MSC"],
    steps: [
      self("UE", "Nouvelle TA : TAC 0x2C01 hors de la TAI list", "Le UE (ECM-IDLE) lit dans le SIB1 un TAC absent de sa TAI list (0x1A2B, 0x1A2C) : il déclenche un TAU combiné.",
        { params: { UE: { "GUTI": ID.GUTI + " (ancienne MME)", "TAI list": "0x1A2B, 0x1A2C", "TAC diffusé": "0x2C01", "Bearers": "EBI 5 (internet)" } } }),
      st("UE", "ENB", "RRC CONNECTION REQUEST", { iface: "LTE-Uu (SRB0)", proto: "RRC", stack: "RRC", desc: "Accès pour signalisation.", params: { RRC: { "ue-Identity": "s-TMSI (MMEC 0x01, M-TMSI 0xD4C3B2A1)", "establishmentCause": "mo-Signalling" } } }),
      st("ENB", "UE", "RRC CONNECTION SETUP", { iface: "LTE-Uu", proto: "RRC", stack: "RRC", desc: "SRB1 configuré.", params: { RRC: { "C-RNTI": "0x4A12" } } }),
      st("ENB", "MME", "S1AP INITIAL UE MESSAGE [Tracking Area Update Request]", { id: "tau-req", iface: "S1-MME", proto: "S1AP", stack: "S1AP / NAS EMM (intégrité protégée)",
        desc: "Le MMEGI/MMEC du GUTI n'appartient pas au pool de cet eNodeB : il choisit une nouvelle MME (MMEC 0x02).",
        params: { S1AP: { "Procedure Code": "12 (initialUEMessage)", "TAI": "001-01 / TAC 0x2C01", "RRC-Establishment-Cause": "mo-Signalling" },
          "NAS-EMM": { "EPS Update Type": "Combined TA/LA updating (1), active flag 0", "NAS KSI": "0", "Old GUTI": ID.GUTI, "Last Visited Registered TAI": ID.TAI, "Old LAI": ID.LAI, "EPS Bearer Context Status": "EBI 5 actif", "TMSI Status": "TMSI valide" } } }),
      self("MME", "MME : GUTI étranger → ancienne MME", "Le DNS résout mmec01.mmegi8001.mme.epc.mnc001.mcc001.3gppnetwork.org vers l'adresse S10 de l'ancienne MME.", { params: { MME: { "Ancienne MME": "10.40.0.1 (S10)" } } }),
      st("MME", "MME_OLD", "GTPv2 CONTEXT REQUEST", { iface: "S10", proto: "GTPC", stack: "UDP 2123 / GTPv2-C", desc: "Le message TAU complet est joint : l'ancienne MME en vérifie l'intégrité avec le contexte de sécurité qu'elle détient.",
        params: { GTPv2: { "Message Type": "130 (Context Request)", "GUTI": ID.GUTI, "Complete TAU Request Message": "NAS PDU (intégrité à vérifier)", "Sender F-TEID (S10)": "0x00001001 @ 10.40.0.2", "RAT Type": "EUTRAN" } } }),
      st("MME_OLD", "MME", "GTPv2 CONTEXT RESPONSE", { iface: "S10", proto: "GTPC", stack: "GTPv2-C", desc: "Intégrité vérifiée : l'ancienne MME transfère l'identité, le contexte de sécurité et les connexions PDN.",
        params: { GTPv2: { "Message Type": "131 (Context Response)", "Cause": "16 – Request accepted", "IMSI": ID.IMSI,
          "MM Context (EPS Security Context and Quadruplets)": { "KASME": "0x7E…(32 o.)", "NAS Algorithms": "EEA2 / EIA2", "NAS COUNT UL / DL": "0x2A / 0x19", "Vecteurs restants": "1" },
          "PDN Connection": { "APN": "internet", "PAA": "10.45.88.7", "PGW S5/S8-C F-TEID": "0x0000C101 @ 10.60.0.1", "SGW S11 F-TEID": "0x0000B001 @ 10.50.0.1", "Bearer": "EBI 5, QCI 9" } } } }),
      st("MME", "MME_OLD", "GTPv2 CONTEXT ACKNOWLEDGE", { iface: "S10", proto: "GTPC", stack: "GTPv2-C", desc: "Pas de changement de S-GW : l'ancienne MME marque le contexte comme transféré.", params: { GTPv2: { "Message Type": "132 (Context Acknowledge)", "Cause": "16 – Request accepted", "Indication": "SGW Change Indication = 0" } } }),
      st("MME", "SGW", "GTPv2 MODIFY BEARER REQUEST", { iface: "S11", proto: "GTPC", stack: "GTPv2-C", desc: "Le S-GW est informé du changement de MME (nouveau F-TEID S11) et de la nouvelle localisation.",
        params: { GTPv2: { "Message Type": "34", "Sender F-TEID (S11 MME)": "0x00000A21 @ 10.40.0.2", "ULI": "TAI 0x2C01 + ECGI", "Bearer Context": "EBI 5 (sans F-TEID eNodeB : UE en veille)" } } }),
      st("SGW", "MME", "GTPv2 MODIFY BEARER RESPONSE", { iface: "S11", proto: "GTPC", stack: "GTPv2-C", desc: "Session rattachée à la nouvelle MME (le S-GW signale la nouvelle ULI au P-GW si celui-ci l'a demandé).", params: { GTPv2: { "Message Type": "35", "Cause": "16 – Request accepted" } } }),
      st("MME", "HSS", "DIAMETER ULR (Update-Location-Request)", { iface: "S6a", proto: "DIAMETER", stack: "Diameter S6a", desc: "La nouvelle MME s'enregistre au HSS.",
        params: { Diameter: { "Command-Code": "316 (ULR)", "User-Name": ID.IMSI, "Origin-Host": "mme02.epc.mnc001.mcc001.3gppnetwork.org", "ULR-Flags": "S6a/S6d-Indicator (pas d'Initial-Attach)", "RAT-Type": "EUTRAN (1004)" } } }),
      st("HSS", "MME_OLD", "DIAMETER CLR (Cancel-Location-Request)", { iface: "S6a", proto: "DIAMETER", stack: "Diameter S6a", desc: "Le HSS efface l'enregistrement de l'ancienne MME.",
        params: { Diameter: { "Command-Code": "317 (CLR)", "User-Name": ID.IMSI, "Cancellation-Type": "MME_UPDATE_PROCEDURE (0)" } } }),
      st("MME_OLD", "HSS", "DIAMETER CLA (Cancel-Location-Answer)", { iface: "S6a", proto: "DIAMETER", stack: "Diameter S6a", desc: "Contexte supprimé dans l'ancienne MME.", params: { Diameter: { "Result-Code": "2001 DIAMETER_SUCCESS" } } }),
      st("HSS", "MME", "DIAMETER ULA (Update-Location-Answer)", { iface: "S6a", proto: "DIAMETER", stack: "Diameter S6a", desc: "Profil EPS de l'abonné.", params: { Diameter: { "Result-Code": "2001 DIAMETER_SUCCESS", "Subscription-Data": "Network-Access-Mode PACKET_AND_CIRCUIT, APN internet / ims" } } }),
      self("MME", "MME : TAI 0x2C01 → LAI 0x0200", "Table TAI-LAI : la nouvelle TA correspond à une autre LA du même MSC/VLR.", { params: { MME: { "Nouvelle LAI": "001-01 / LAC 0x0200", "MSC/VLR": "msc01 (inchangé)" } } }),
      st("MME", "MSC", "SGsAP-LOCATION-UPDATE-REQUEST", { iface: "SGs", proto: "SGSAP", stack: "SGsAP (TS 29.118)", desc: "Mise à jour de la localisation CS ; l'association SGs passe à la nouvelle MME.",
        params: { SGsAP: { "Message Type": "0x09", "IMSI": ID.IMSI, "MME Name": "mmec02.mmegi8001.mme.epc.mnc001.mcc001.3gppnetwork.org", "EPS Location Update Type": "Normal location update (2)", "New LAI": "001-01 / LAC 0x0200", "Old LAI": ID.LAI, "TAI": "TAC 0x2C01" } } }),
      st("MSC", "MME", "SGsAP-LOCATION-UPDATE-ACCEPT", { iface: "SGs", proto: "SGSAP", stack: "SGsAP", desc: "Même VLR : pas de MAP Update Location vers le HLR. Un nouveau TMSI est alloué.", params: { SGsAP: { "Message Type": "0x0A", "LAI": "001-01 / LAC 0x0200", "Mobile Identity": "TMSI 0x7B11C0D2" } } }),
      st("MME", "UE", "TRACKING AREA UPDATE ACCEPT", { iface: "S1-MME / LTE-Uu", proto: "NAS-EMM", stack: "S1AP DL NAS Transport / EMM", desc: "Nouveaux GUTI, TAI list, LAI et TMSI. Le contexte de sécurité transféré est réutilisé (pas de nouvelle authentification).",
        params: { "NAS-EMM": { "EPS Update Result": "Combined TA/LA updated (1)", "T3412": "54 min", "GUTI": "001-01 / MMEGI 0x8001 / MMEC 0x02 / M-TMSI 0x91AA07C3", "TAI List": "0x2C01, 0x2C02", "LAI": "001-01 / LAC 0x0200", "MS Identity": "TMSI 0x7B11C0D2", "EPS Bearer Context Status": "EBI 5" } } }),
      st("UE", "MME", "TRACKING AREA UPDATE COMPLETE", { iface: "LTE-Uu / S1-MME", proto: "NAS-EMM", stack: "EMM", desc: "Le UE confirme le nouveau GUTI et le nouveau TMSI.", params: { "NAS-EMM": { "Message": "TAU Complete" } } }),
      st("MME", "MSC", "SGsAP-TMSI-REALLOCATION-COMPLETE", { iface: "SGs", proto: "SGSAP", stack: "SGsAP", desc: "Le VLR valide le nouveau TMSI.", params: { SGsAP: { "Message Type": "0x0B", "IMSI": ID.IMSI } } }),
      st("MME", "ENB", "S1AP UE CONTEXT RELEASE COMMAND / COMPLETE", { iface: "S1-MME", proto: "S1AP", stack: "S1AP", desc: "Pas de données à émettre (active flag 0) : retour en ECM-IDLE.", params: { S1AP: { "Cause": "nas: normal-release" } } }),
    ],
  });

  /* =================================================================
   * 4G — CSFB appel sortant
   * ================================================================= */
  SIM.workflows.push({
    id: "4g-csfb-mo", gen: "4G", topo: "4G", category: "Service Voix — CSFB",
    title: "CSFB — Appel sortant avec repli LTE → UMTS",
    description: "Le UE en veille LTE compose un numéro : il envoie un Extended Service Request (MO CS fallback). L'eNodeB le redirige vers l'UTRAN, où le UE envoie un CM SERVICE REQUEST au MSC puis établit l'appel. Le RAB voix est alloué après l'ACM, avant l'ALERTING.",
    nodes: ["UE", "ENB", "MME", "SGW", "RNC", "MSC", "GMSC", "PSTN"],
    steps: [
      self("UE", "Contexte : attaché combiné, l'usager compose un numéro", "Le UE est en ECM-IDLE sous LTE, avec une association SGs active. L'usager compose le " + ID.B_NUM + ".", { params: { UE: { "EPS Attach": "Combined EPS/IMSI", "ECM": "ECM-IDLE", "LAI mappée": ID.LAI } } }),
      st("UE", "ENB", "RRC CONNECTION REQUEST", { iface: "LTE-Uu (SRB0)", proto: "RRC", stack: "RRC", desc: "Accès LTE pour envoyer l'Extended Service Request.", params: { RRC: { "ue-Identity": "s-TMSI", "establishmentCause": "mo-Data (Extended Service Request CSFB, TS 24.301 annexe D)" } } }),
      st("ENB", "UE", "RRC CONNECTION SETUP", { iface: "LTE-Uu", proto: "RRC", stack: "RRC", desc: "SRB1 configuré.", params: { RRC: { "C-RNTI": "0x4B07" } } }),
      st("UE", "MME", "EXTENDED SERVICE REQUEST", { id: "esr-mo", iface: "LTE-Uu / S1-MME", proto: "NAS-EMM", stack: "RRC Setup Complete / S1AP Initial UE Message / EMM",
        desc: "Le UE demande le repli vers le domaine CS pour un appel sortant.", params: { "NAS-EMM": { "Service Type": "Mobile originating CS fallback (0)", "NAS KSI": "0", "M-TMSI": "0xD4C3B2A1" } } }),
      st("MME", "ENB", "S1AP INITIAL CONTEXT SETUP REQUEST (CSFB)", { iface: "S1-MME", proto: "S1AP", stack: "S1AP", desc: "La MME demande à l'eNodeB d'exécuter le repli CS.",
        params: { S1AP: { "CS Fallback Indicator": "CS Fallback required", "Registered LAI": ID.LAI, "E-RAB To Be Setup": "E-RAB 5 (QCI 9)", "Security Key": "KeNB" } } }),
      st("ENB", "MME", "S1AP INITIAL CONTEXT SETUP RESPONSE", { iface: "S1-MME", proto: "S1AP", stack: "S1AP", desc: "Contexte créé.", params: { S1AP: { "E-RAB Setup List": "E-RAB 5" } } }),
      self("ENB", "eNodeB : choix de la méthode de repli", "Pas de PS Handover vers l'UTRAN configuré : redirection RRC vers une porteuse UMTS de la LA enregistrée.", { params: { eNodeB: { "Méthode": "RRC Release with Redirection", "Cible": "UTRA-FDD, UARFCN 10700" } } }),
      st("ENB", "UE", "RRC CONNECTION RELEASE (redirection UTRA)", { id: "redir-mo", iface: "LTE-Uu", proto: "RRC", stack: "RRC", desc: "Le UE est libéré et orienté vers l'UTRAN.", params: { RRC: { "releaseCause": "other", "redirectedCarrierInfo": "utra-FDD : 10700" } } }),
      st("ENB", "MME", "S1AP UE CONTEXT RELEASE REQUEST", { iface: "S1-MME", proto: "S1AP", stack: "S1AP", desc: "Libération du contexte S1.", params: { S1AP: { "Cause": "radioNetwork: cs-fallback-triggered" } } }),
      st("MME", "SGW", "GTPv2 RELEASE ACCESS BEARERS REQUEST", { iface: "S11", proto: "GTPC", stack: "GTPv2-C", desc: "Le S-GW supprime le F-TEID S1-U de l'eNodeB ; les bearers sont conservés (pas de suspension en UTRAN).", params: { GTPv2: { "Message Type": "170" } } }),
      st("SGW", "MME", "GTPv2 RELEASE ACCESS BEARERS RESPONSE", { iface: "S11", proto: "GTPC", stack: "GTPv2-C", desc: "Accès libérés.", params: { GTPv2: { "Message Type": "171", "Cause": "16 – Request accepted" } } }),
      st("MME", "ENB", "S1AP UE CONTEXT RELEASE COMMAND / COMPLETE", { iface: "S1-MME", proto: "S1AP", stack: "S1AP", desc: "Contexte S1 supprimé.", params: { S1AP: { "Cause": "radioNetwork: cs-fallback-triggered" } } }),
      st("UE", "RNC", "RRC CONNECTION REQUEST (UTRAN)", { iface: "Uu", proto: "RRC", stack: "RRC (TS 25.331)", desc: "Le UE campe sur l'UTRAN. La LA est celle de la LAI mappée : pas de Location Update préalable.",
        params: { RRC: { "Initial UE Identity": "TMSI " + ID.TMSI + " + LAI", "Establishment Cause": "Originating Conversational Call", "Pre-Redirection Info": "E-UTRA supporté" } } }),
      st("RNC", "UE", "RRC CONNECTION SETUP", { iface: "Uu", proto: "RRC", stack: "RRC", desc: "SRB en CELL_DCH.", params: { RRC: { "RRC State": "CELL_DCH" } } }),
      st("UE", "MSC", "CM SERVICE REQUEST", { iface: "Uu / Iu-CS", proto: "MM", stack: "RRC Initial Direct Transfer / RANAP Initial UE Message / MM",
        desc: "Demande de service CS ; le RNC signale au MSC que l'accès résulte d'un CSFB.",
        params: { MM: { "CM Service Type": "Mobile originating call establishment (1)", "Ciphering Key Sequence Number": "1", "Mobile Identity": "TMSI " + ID.TMSI }, RANAP: { "CSFB Information": "csfb" } } }),
      st("MSC", "UE", "SECURITY MODE (RANAP / RRC)", { iface: "Iu-CS / Uu", proto: "RANAP", stack: "RANAP / RRC", desc: "Activation de la sécurité UMTS avec les clés de la session CS.", params: { RANAP: { "Integrity": "UIA2", "Encryption": "UEA2" } } }),
      st("UE", "MSC", "SETUP", { iface: "Uu / Iu-CS", proto: "CC", stack: "CC", desc: "Numéro composé.", params: { CC: { "Transaction Identifier": "TI 0", "Called Party BCD Number": ID.B_NUM, "Bearer Capability": "Speech, UMTS AMR 2" } } }),
      st("MSC", "UE", "CALL PROCEEDING", { iface: "Iu-CS / Uu", proto: "CC", stack: "CC", desc: "Le MSC traite l'appel.", params: { CC: { "Call State": "U3" } } }),
      st("MSC", "GMSC", "ISUP IAM", { iface: "ISUP", proto: "ISUP", stack: "MTP3 / ISUP", desc: "Routage vers le réseau fixe via la passerelle.", params: { ISUP: { "CIC": "71", "Called Party Number": ID.B_NUM, "Calling Party Number": ID.MSISDN } } }),
      st("GMSC", "PSTN", "ISUP IAM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "Transit vers le PSTN.", params: { ISUP: { "CIC": "512" } } }),
      st("PSTN", "GMSC", "ISUP ACM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "L'abonné appelé est libre et sonne.", params: { ISUP: { "Backward Call Indicators": "Subscriber free" } } }),
      st("GMSC", "MSC", "ISUP ACM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "Address Complete.", params: { ISUP: { "CIC": "71" } } }),
      st("MSC", "RNC", "RANAP RAB ASSIGNMENT REQUEST / RESPONSE", { iface: "Iu-CS", proto: "RANAP", stack: "RANAP / RRC Radio Bearer Setup", desc: "Allocation du RAB voix après l'ACM, avant l'ALERTING : la tonalité de retour d'appel du réseau pourra être transmise.",
        params: { RANAP: { "RAB-ID": "1", "Traffic Class": "Conversational", "Codec": "AMR 12,2 / 7,95 / 5,9 / 4,75", "Résultat": "RAB établi" } } }),
      st("MSC", "UE", "ALERTING", { iface: "Iu-CS / Uu", proto: "CC", stack: "CC", desc: "L'appelant entend la tonalité de retour d'appel (in-band).", params: { CC: { "Progress Indicator": "#8 In-band information available" } } }),
      st("PSTN", "GMSC", "ISUP ANM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "L'appelé décroche.", params: { ISUP: { "CIC": "512" } } }),
      st("GMSC", "MSC", "ISUP ANM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "Réponse.", params: { ISUP: { "CIC": "71" } } }),
      st("MSC", "UE", "CONNECT", { iface: "Iu-CS / Uu", proto: "CC", stack: "CC", desc: "Communication établie.", params: { CC: { "Call State": "U10 Active" } } }),
      st("UE", "MSC", "CONNECT ACKNOWLEDGE", { iface: "Uu / Iu-CS", proto: "CC", stack: "CC", desc: "Appel actif en UMTS.", params: { CC: { "Message": "Connect Acknowledge" } } }),
      self("UE", "Après l'appel : retour en LTE", "À la libération, le RNC peut rediriger le UE vers l'E-UTRAN ; le UE fait alors un TAU (et un TAU combiné si la LA a changé).", { params: { UE: { "Retour LTE": "Redirection / resélection", "Procédure": "Tracking Area Update" } } }),
    ],
  });

  /* =================================================================
   * 4G — VoLTE : connexion PDN ims + enregistrement IMS (IMS-AKA)
   * ================================================================= */
  SIM.workflows.push({
    id: "4g-volte-reg", gen: "4G", topo: "4G", category: "Service Voix — VoLTE",
    title: "VoLTE — Connexion PDN ims et enregistrement IMS (REGISTER, IMS-AKA, IPsec)",
    description: "Le UE ouvre une connexion PDN vers l'APN ims (bearer par défaut QCI 5, adresse du P-CSCF fournie dans les PCO), puis s'enregistre : premier REGISTER, I-CSCF (UAR/UAA), S-CSCF (MAR/MAA), 401 Unauthorized avec le challenge AKA, établissement des SA IPsec, second REGISTER protégé, SAR/SAA (profil et iFC), 200 OK, enregistrement tiers vers le TAS et abonnement à l'événement reg.",
    nodes: ["UE", "ENB", "MME", "SGW", "PGW", "PCRF", "PCSCF", "SCSCF", "HSS", "TAS"],
    steps: [
      self("UE", "Contexte : attaché EPS (APN internet), capable VoLTE", "Le UE a reçu dans l'Attach Accept l'indication « IMS voice over PS session supported » : il ouvre une seconde connexion PDN vers l'APN ims.",
        { params: { "NAS-EMM": { "EPS Network Feature Support": "IMS VoPS = 1" }, UE: { "Bearer actif": "EBI 5 (internet, QCI 9)" } } }),
      st("UE", "MME", "PDN CONNECTIVITY REQUEST", { iface: "LTE-Uu / S1-MME", proto: "NAS-ESM", stack: "S1AP UL NAS Transport / ESM", desc: "Demande d'une connexion PDN vers l'APN ims.",
        params: { "NAS-ESM": { "PTI": "2", "Request Type": "Initial request", "PDN Type": "IPv4", "APN": "ims", "Protocol Configuration Options": "P-CSCF IPv4 Address Request, DNS Server Request" } } }),
      st("MME", "SGW", "GTPv2 CREATE SESSION REQUEST", { iface: "S11", proto: "GTPC", stack: "GTPv2-C", desc: "Création de la session PDN ims (EBI 6).", params: { GTPv2: { "Message Type": "32", "APN": "ims", "Bearer Context": "EBI 6, QCI 5, ARP 1", "PCO": "P-CSCF Address Request" } } }),
      st("SGW", "PGW", "GTPv2 CREATE SESSION REQUEST", { iface: "S5/S8", proto: "GTPC", stack: "GTPv2-C", desc: "Relais vers le P-GW de l'APN ims.", params: { GTPv2: { "Message Type": "32", "APN": "ims" } } }),
      st("PGW", "PCRF", "DIAMETER CCR-I (Gx)", { iface: "Gx", proto: "DIAMETER", stack: "Diameter Gx", desc: "Ouverture de la session IP-CAN ims.", params: { Diameter: { "CC-Request-Type": "INITIAL_REQUEST (1)", "Called-Station-Id": "ims", "Framed-IP-Address": UE_IMS_IP } } }),
      st("PCRF", "PGW", "DIAMETER CCA-I (Gx)", { iface: "Gx", proto: "DIAMETER", stack: "Diameter Gx", desc: "QoS du bearer par défaut ims : QCI 5 (signalisation IMS).", params: { Diameter: { "Result-Code": "2001 DIAMETER_SUCCESS", "Default-EPS-Bearer-QoS": "QCI 5, ARP 1", "APN-AMBR": "256 / 256 kbit/s" } } }),
      st("PGW", "SGW", "GTPv2 CREATE SESSION RESPONSE", { iface: "S5/S8", proto: "GTPC", stack: "GTPv2-C", desc: "Adresse IP et adresse du P-CSCF allouées.", params: { GTPv2: { "Message Type": "33", "Cause": "16 – Request accepted", "PAA": UE_IMS_IP, "PCO": "P-CSCF 10.70.0.10, DNS 10.70.0.53" } } }),
      st("SGW", "MME", "GTPv2 CREATE SESSION RESPONSE", { iface: "S11", proto: "GTPC", stack: "GTPv2-C", desc: "F-TEID S1-U du S-GW pour l'EBI 6.", params: { GTPv2: { "Message Type": "33", "Bearer Context": "EBI 6, S1-U 0x0000B506 @ 10.50.0.2" } } }),
      st("MME", "ENB", "S1AP E-RAB SETUP REQUEST [Activate Default EPS Bearer Context Request]", { iface: "S1-MME", proto: "S1AP", stack: "S1AP / NAS ESM", desc: "Création de l'E-RAB 6 (QCI 5).",
        params: { S1AP: { "E-RAB ID": "6", "QCI": "5", "ARP": "1" }, "NAS-ESM": { "Message": "Activate Default EPS Bearer Context Request", "EBI": "6", "APN": "ims", "PDN Address": UE_IMS_IP, "PCO": "P-CSCF 10.70.0.10" } } }),
      st("ENB", "UE", "RRC CONNECTION RECONFIGURATION", { iface: "LTE-Uu", proto: "RRC", stack: "RRC", desc: "DRB de signalisation IMS (RLC AM).", params: { RRC: { "drb-ToAddModList": "DRB 2 (EPS bearer 6), RLC AM" } } }),
      st("UE", "ENB", "RRC CONNECTION RECONFIGURATION COMPLETE", { iface: "LTE-Uu", proto: "RRC", stack: "RRC", desc: "DRB configuré.", params: { RRC: { "rrc-TransactionIdentifier": "1" } } }),
      st("ENB", "MME", "S1AP E-RAB SETUP RESPONSE", { iface: "S1-MME", proto: "S1AP", stack: "S1AP", desc: "F-TEID S1-U de l'eNodeB.", params: { S1AP: { "E-RAB Setup List": "E-RAB 6, 10.30.5.17 TEID 0x00A60006" } } }),
      st("UE", "MME", "ACTIVATE DEFAULT EPS BEARER CONTEXT ACCEPT", { iface: "LTE-Uu / S1-MME", proto: "NAS-ESM", stack: "ESM", desc: "Bearer ims accepté.", params: { "NAS-ESM": { "EBI": "6" } } }),
      st("MME", "SGW", "GTPv2 MODIFY BEARER REQUEST / RESPONSE", { iface: "S11", proto: "GTPC", stack: "GTPv2-C", desc: "Le chemin descendant du bearer ims est complet.", params: { GTPv2: { "Bearer Context": "EBI 6, S1-U eNB F-TEID 0x00A60006", "Cause": "16 – Request accepted" } } }),
      gm("UE", "PCSCF", "SIP REGISTER (1)", { id: "reg-1", desc: "Premier REGISTER, non protégé (port 5060) : le UE propose ses paramètres IPsec (Security-Client).",
        params: { SIP: { "Request-Line": "REGISTER sip:" + IMS_DOM + " SIP/2.0", "From / To": "<" + IMPU + ">", "Contact": "<sip:[" + UE_IMS_IP + "]:5060>;+sip.instance=\"<urn:gsma:imei:35209900-176148-0>\";+g.3gpp.icsi-ref=\"urn%3Aurn-7%3A3gpp-service.ims.icsi.mmtel\"",
          "Authorization": "Digest username=\"" + IMPI + "\", realm=\"" + IMS_DOM + "\", nonce=\"\", response=\"\"", "Security-Client": "ipsec-3gpp; alg=hmac-sha-1-96; ealg=null; spi-c=11111; spi-s=22222; port-c=5062; port-s=5064", "Require / Supported": "sec-agree / path, sec-agree", "Expires": "600000" } } }),
      st("PCSCF", "SCSCF", "SIP REGISTER (1)", { iface: "Mw", proto: "SIP", stack: "SIP", desc: "Le P-CSCF ajoute son Path et l'identifiant de taxation, puis transmet à l'I-CSCF (fonction intégrée au nœud I/S-CSCF).",
        params: { SIP: { "Path": "<sip:term@pcscf01." + IMS_DOM + ";lr>", "P-Visited-Network-ID": "\"" + IMS_DOM + "\"", "P-Charging-Vector": "icid-value=AX01F3" } } }),
      st("SCSCF", "HSS", "DIAMETER UAR (User-Authorization-Request)", { id: "uar-1", iface: "Cx", proto: "DIAMETER", stack: "Diameter Cx (TS 29.229)", desc: "L'I-CSCF demande quel S-CSCF doit servir l'abonné.",
        params: { Diameter: { "Command-Code": "300 (UAR)", "Application-Id": "16777216 (Cx)", "User-Name": IMPI, "Public-Identity": IMPU, "User-Authorization-Type": "REGISTRATION (0)" } } }),
      st("HSS", "SCSCF", "DIAMETER UAA (User-Authorization-Answer)", { id: "uaa-1", iface: "Cx", proto: "DIAMETER", stack: "Diameter Cx", desc: "Premier enregistrement : le HSS fournit les capacités requises pour choisir un S-CSCF.",
        params: { Diameter: { "Experimental-Result-Code": "2001 DIAMETER_FIRST_REGISTRATION", "Server-Capabilities": "Mandatory-Capability 1 (MMTel)", "Choix de l'I-CSCF": "scscf01." + IMS_DOM } } }),
      st("SCSCF", "HSS", "DIAMETER MAR (Multimedia-Auth-Request)", { iface: "Cx", proto: "DIAMETER", stack: "Diameter Cx", desc: "Le S-CSCF demande un vecteur d'authentification IMS-AKA.",
        params: { Diameter: { "Command-Code": "303 (MAR)", "User-Name": IMPI, "SIP-Number-Auth-Items": "1", "SIP-Authentication-Scheme": "Digest-AKAv1-MD5", "Server-Name": "sip:scscf01." + IMS_DOM } } }),
      st("HSS", "SCSCF", "DIAMETER MAA (Multimedia-Auth-Answer)", { iface: "Cx", proto: "DIAMETER", stack: "Diameter Cx", desc: "Vecteur AKA : RAND‖AUTN, XRES, CK, IK.",
        params: { Diameter: { "Result-Code": "2001 DIAMETER_SUCCESS", "SIP-Auth-Data-Item": { "SIP-Authenticate": "RAND‖AUTN (32 o.)", "SIP-Authorization": "XRES", "Confidentiality-Key": "CK (16 o.)", "Integrity-Key": "IK (16 o.)" } } } }),
      st("SCSCF", "PCSCF", "SIP 401 Unauthorized", { iface: "Mw", proto: "SIP", stack: "SIP", desc: "Challenge AKA ; CK et IK sont remis au P-CSCF pour établir les SA IPsec.",
        params: { SIP: { "Status-Line": "SIP/2.0 401 Unauthorized", "WWW-Authenticate": "Digest realm=\"" + IMS_DOM + "\", nonce=\"base64(RAND‖AUTN)\", algorithm=AKAv1-MD5, ck=\"…\", ik=\"…\"" } } }),
      self("PCSCF", "P-CSCF : retrait de CK/IK, création des SA IPsec", "Le P-CSCF conserve CK et IK, les retire du message et prépare deux paires de SA IPsec (mode transport).", { params: { "P-CSCF": { "SA": "UE port-c 5062 ↔ P-CSCF port-s 5066 ; UE port-s 5064 ↔ P-CSCF port-c 5068", "Intégrité": "HMAC-SHA-1-96 (clé dérivée d'IK)" } } }),
      gm("PCSCF", "UE", "SIP 401 Unauthorized", { desc: "Challenge transmis sans CK/IK, avec les paramètres IPsec du P-CSCF (Security-Server).",
        params: { SIP: { "WWW-Authenticate": "Digest realm=\"" + IMS_DOM + "\", nonce=\"base64(RAND‖AUTN)\", algorithm=AKAv1-MD5", "Security-Server": "ipsec-3gpp; alg=hmac-sha-1-96; ealg=null; spi-c=33333; spi-s=44444; port-c=5068; port-s=5066" } } }),
      self("UE", "ISIM : vérification d'AUTN, calcul de RES", "L'ISIM authentifie le réseau (MAC et SQN de l'AUTN), calcule RES, CK et IK ; le UE établit les SA IPsec symétriques.", { params: { ISIM: { "AUTN": "Valide", "RES": "Calculé", "SA IPsec": "Établies" } } }),
      gm("UE", "PCSCF", "SIP REGISTER (2) — protégé IPsec", { id: "reg-2", stack: "SIP / IPsec ESP (port protégé 5062 → 5066) / IP", desc: "Second REGISTER, protégé en intégrité : le digest est calculé avec RES.",
        params: { SIP: { "Authorization": "Digest username=\"" + IMPI + "\", nonce=\"…\", algorithm=AKAv1-MD5, response=\"6629fae4…\"", "Security-Verify": "ipsec-3gpp; spi-c=33333; spi-s=44444; port-c=5068; port-s=5066" } } }),
      st("PCSCF", "SCSCF", "SIP REGISTER (2)", { iface: "Mw", proto: "SIP", stack: "SIP", desc: "Le P-CSCF indique que le message a été reçu sur une SA IPsec valide.", params: { SIP: { "Authorization": "… integrity-protected=\"ipsec-3gpp\"" } } }),
      st("SCSCF", "HSS", "DIAMETER UAR / UAA", { iface: "Cx", proto: "DIAMETER", stack: "Diameter Cx", desc: "L'I-CSCF retrouve le S-CSCF déjà attribué.", params: { Diameter: { "Experimental-Result-Code": "2002 DIAMETER_SUBSEQUENT_REGISTRATION", "Server-Name": "sip:scscf01." + IMS_DOM } } }),
      self("SCSCF", "S-CSCF : RES = XRES ✔", "Le S-CSCF compare le digest reçu à celui calculé avec XRES : l'abonné est authentifié.", { params: { "S-CSCF": { "Authentification": "Réussie" } } }),
      st("SCSCF", "HSS", "DIAMETER SAR (Server-Assignment-Request)", { iface: "Cx", proto: "DIAMETER", stack: "Diameter Cx", desc: "Le S-CSCF s'enregistre au HSS et télécharge le profil.",
        params: { Diameter: { "Command-Code": "301 (SAR)", "Public-Identity": IMPU, "Server-Assignment-Type": "REGISTRATION (1)", "User-Data-Already-Available": "USER_DATA_NOT_AVAILABLE (0)" } } }),
      st("HSS", "SCSCF", "DIAMETER SAA (Server-Assignment-Answer)", { iface: "Cx", proto: "DIAMETER", stack: "Diameter Cx", desc: "Profil de service IMS avec les critères de filtrage initiaux (iFC).",
        params: { Diameter: { "Result-Code": "2001 DIAMETER_SUCCESS", "User-Data (IMS Subscription XML)": { "Identités publiques": IMPU + ", tel:+99970112233", "iFC 1": "REGISTER → sip:tas01." + IMS_DOM + " (enregistrement tiers)", "iFC 2": "INVITE, SessionCase 0 (originating) → TAS", "iFC 3": "INVITE, SessionCase 1 (terminating) → TAS" }, "Charging-Information": "CCF ccf01" } } }),
      st("SCSCF", "PCSCF", "SIP 200 OK (REGISTER)", { iface: "Mw", proto: "SIP", stack: "SIP", desc: "Enregistrement accepté.",
        params: { SIP: { "Status-Line": "SIP/2.0 200 OK", "Service-Route": "<sip:orig@scscf01." + IMS_DOM + ";lr>", "P-Associated-URI": "<" + IMPU + ">, <tel:+99970112233>", "Expires": "600000" } } }),
      gm("PCSCF", "UE", "SIP 200 OK (REGISTER)", { desc: "Le UE est enregistré : il utilisera la Service-Route pour ses appels sortants.", params: { SIP: { "Status-Line": "SIP/2.0 200 OK", "P-Associated-URI": "<" + IMPU + ">, <tel:+99970112233>" } } }),
      st("PCSCF", "PCRF", "DIAMETER AAR / AAA (Rx) — chemin de signalisation", { iface: "Rx", proto: "DIAMETER", stack: "Diameter Rx", desc: "Le P-CSCF s'abonne à l'état du bearer de signalisation IMS (perte du bearer → désenregistrement).",
        params: { Diameter: { "AF-Signalling-Protocol": "SIP (1)", "Specific-Action": "INDICATION_OF_LOSS_OF_BEARER", "Result-Code": "2001 DIAMETER_SUCCESS" } } }),
      st("SCSCF", "TAS", "SIP REGISTER (tiers)", { iface: "ISC", proto: "SIP", stack: "SIP", desc: "Déclenché par l'iFC 1 : le TAS apprend que l'abonné est joignable en IMS.", params: { SIP: { "From": "<sip:scscf01." + IMS_DOM + ">", "To": "<" + IMPU + ">", "Expires": "600000" } } }),
      st("TAS", "SCSCF", "SIP 200 OK", { iface: "ISC", proto: "SIP", stack: "SIP", desc: "Le TAS charge les données MMTel (renvois, CW, OIR…).", params: { SIP: { "Status-Line": "SIP/2.0 200 OK" } } }),
      gm("UE", "PCSCF", "SIP SUBSCRIBE (Event: reg)", { desc: "Le UE s'abonne à l'état de son enregistrement (le P-CSCF fait de même auprès du S-CSCF).", params: { SIP: { "Request-URI": IMPU, "Event": "reg", "Expires": "600000" } } }),
      st("PCSCF", "SCSCF", "SIP SUBSCRIBE (Event: reg)", { iface: "Mw", proto: "SIP", stack: "SIP", desc: "Relais selon la Service-Route.", params: { SIP: { "Event": "reg" } } }),
      st("SCSCF", "UE", "SIP 200 OK (SUBSCRIBE) puis NOTIFY (reginfo)", { iface: "Mw / Gm", proto: "SIP", stack: "SIP", path: ["SCSCF", "PCSCF", "PGW", "SGW", "ENB", "UE"],
        desc: "Le S-CSCF accepte l'abonnement et envoie l'état complet : toutes les identités publiques sont enregistrées.",
        params: { SIP: { "Event": "reg", "Content-Type": "application/reginfo+xml", "reginfo": "<registration aor=\"" + IMPU + "\" state=\"active\"> contact state=\"active\" event=\"registered\"" } } }),
    ],
  });

  /* =================================================================
   * 4G — VoLTE : appel sortant vers le réseau fixe (préconditions, QCI 1)
   * ================================================================= */
  SIM.workflows.push({
    id: "4g-volte-mo", gen: "4G", topo: "4G", category: "Service Voix — VoLTE",
    title: "VoLTE — Appel sortant (INVITE, 183, bearer dédié QCI 1, préconditions)",
    description: "Appel VoLTE vers un abonné fixe : INVITE avec SDP et préconditions, services originating au TAS, sortie CS par le MGCF (IAM avec test de continuité). À la réception de la réponse SDP (183), le P-CSCF déclenche par Rx/Gx le bearer dédié QCI 1. Une fois les ressources réservées (UPDATE), le MGCF envoie le COT : l'appelé n'est alerté (180 Ringing) qu'après l'allocation des ressources.",
    nodes: ["UE", "ENB", "MME", "SGW", "PGW", "PCRF", "PCSCF", "SCSCF", "TAS", "MGCF", "PSTN"],
    steps: [].concat(
      [
        self("UE", "Contexte : UE enregistré IMS, en connexion", "Bearers par défaut actifs : EBI 5 (internet, QCI 9) et EBI 6 (ims, QCI 5). L'usager compose le " + ID.B_NUM + ".", { params: { UE: { "IMS": "Enregistré (" + IMPU + ")", "ECM": "ECM-CONNECTED", "Bearers": "EBI 5 QCI 9, EBI 6 QCI 5" } } }),
        gm("UE", "PCSCF", "SIP INVITE", { id: "invite-mo", desc: "Offre SDP AMR-WB / AMR : aucune ressource n'est encore réservée (préconditions « curr:qos none »).",
          params: { SIP: { "Request-Line": "INVITE tel:+99925300000 SIP/2.0", "From": "<" + IMPU + ">", "P-Preferred-Service": "urn:urn-7:3gpp-service.ims.icsi.mmtel", "Supported": "100rel, precondition, timer", "Accept-Contact": "*;+g.3gpp.icsi-ref=\"urn%3Aurn-7%3A3gpp-service.ims.icsi.mmtel\"" },
            SDP: { "c=": "IN IP4 " + UE_IMS_IP, "m=": "audio 49152 RTP/AVP 116 118 100", "a=rtpmap": "116 AMR-WB/16000 · 118 AMR/8000 · 100 telephone-event/16000", "b=": "AS:49", "Préconditions": "a=curr:qos local none · a=curr:qos remote none · a=des:qos mandatory local sendrecv · a=des:qos optional remote sendrecv" } } }),
        gm("PCSCF", "UE", "SIP 100 Trying", { desc: "Le P-CSCF prend en charge la requête.", params: { SIP: { "Status-Line": "SIP/2.0 100 Trying" } } }),
        st("PCSCF", "SCSCF", "SIP INVITE", { iface: "Mw", proto: "SIP", stack: "SIP", desc: "Le P-CSCF affirme l'identité de l'appelant et suit la Service-Route.",
          params: { SIP: { "Route": "<sip:orig@scscf01." + IMS_DOM + ";lr>", "P-Asserted-Identity": "<" + IMPU + ">, <tel:+99970112233>", "P-Asserted-Service": "urn:urn-7:3gpp-service.ims.icsi.mmtel", "P-Charging-Vector": "icid-value=BX07A1" } } }),
        st("SCSCF", "TAS", "SIP INVITE (iFC originating)", { iface: "ISC", proto: "SIP", stack: "SIP", desc: "L'iFC 2 (INVITE, sessionCase originating) envoie la requête au TAS.", params: { SIP: { "Route": "<sip:tas01." + IMS_DOM + ";lr>, <sip:scscf01." + IMS_DOM + ";lr;orig>" } } }),
        st("TAS", "SCSCF", "SIP INVITE", { iface: "ISC", proto: "SIP", stack: "SIP", desc: "Services originating appliqués (OIP/OIR, restrictions d'appels sortants), la requête revient au S-CSCF.", params: { TAS: { "OIR": "Non souscrit (identité présentée)", "Barring": "Aucun" } } }),
        self("SCSCF", "S-CSCF / BGCF : tel URI sans correspondance ENUM → sortie CS", "Le numéro n'appartient à aucun abonné IMS : le BGCF choisit le MGCF de sortie vers le PSTN.", { params: { "S-CSCF": { "ENUM": "Pas de NAPTR (abonné non IMS)", "BGCF": "Sortie locale → mgcf01" } } }),
        st("SCSCF", "MGCF", "SIP INVITE", { iface: "Mg / Mj (SIP)", proto: "SIP", stack: "SIP", desc: "La requête atteint le MGCF.", params: { SIP: { "Request-Line": "INVITE tel:+99925300000 SIP/2.0" } } }),
        st("MGCF", "PSTN", "ISUP IAM (test de continuité demandé)", { id: "iam-volte", iface: "ISUP", proto: "ISUP", stack: "MTP3 / ISUP",
          desc: "Les préconditions ne sont pas encore remplies : le MGCF émet l'IAM en annonçant un COT à venir, ce qui retient la sonnerie chez l'appelé.",
          params: { ISUP: { "CIC": "830", "Called Party Number": ID.B_NUM, "Calling Party Number": ID.MSISDN + " (depuis P-Asserted-Identity)", "Nature of Connection Indicators": "Continuity check performed on previous circuit", "Transmission Medium Requirement": "3,1 kHz audio" }, "IM-MGW (H.248 Mn)": { "Contexte": "RTP AMR-WB ↔ TDM G.711 (transcodage)" } } }),
        st("MGCF", "SCSCF", "SIP 183 Session Progress", { iface: "Mg / Mj (SIP)", proto: "SIP", stack: "SIP", desc: "Réponse SDP du MGCF (port de l'IM-MGW). Le côté MGCF a déjà ses ressources ; il demande confirmation de celles du UE.",
          params: { SIP: { "Require": "100rel, precondition", "RSeq": "1" }, SDP: { "c=": "IN IP4 10.80.1.5", "m=": "audio 30000 RTP/AVP 116 100", "Préconditions": "a=curr:qos local sendrecv · a=curr:qos remote none · a=des:qos mandatory local sendrecv · a=des:qos mandatory remote sendrecv · a=conf:qos remote sendrecv" } } }),
        st("SCSCF", "PCSCF", "SIP 183 Session Progress", { iface: "Mw", proto: "SIP", stack: "SIP", desc: "Remonte par le TAS puis le S-CSCF jusqu'au P-CSCF, qui connaît maintenant l'offre et la réponse SDP.", params: { SIP: { "Status-Line": "SIP/2.0 183 Session Progress" } } }),
      ],
      volteQci1({ distant: "10.80.1.5 30000" }),
      [
        gm("PCSCF", "UE", "SIP 183 Session Progress", { desc: "Le UE reçoit la réponse SDP ; son bearer QCI 1 est déjà établi.", params: { SIP: { "RSeq": "1" }, SDP: { "m=": "audio 30000 RTP/AVP 116 100" } } }),
        sipBout("UE", "MGCF", "SIP PRACK", { desc: "Acquittement fiable du 183 (100rel).", params: { SIP: { "RAck": "1 1 INVITE" } } }),
        sipBout("MGCF", "UE", "SIP 200 OK (PRACK)", { desc: "PRACK acquitté.", params: { SIP: { "Status-Line": "SIP/2.0 200 OK" } } }),
        sipBout("UE", "MGCF", "SIP UPDATE (préconditions remplies)", { id: "update-qos", desc: "Le bearer QCI 1 est actif : le UE annonce que ses ressources locales sont réservées.", params: { SDP: { "Préconditions": "a=curr:qos local sendrecv · a=curr:qos remote sendrecv · a=des:qos mandatory local sendrecv" } } }),
        st("MGCF", "PSTN", "ISUP COT", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "Continuité confirmée : le central de l'appelé peut maintenant faire sonner le poste.", params: { ISUP: { "CIC": "830", "Continuity Indicators": "Continuity check successful" } } }),
        sipBout("MGCF", "UE", "SIP 200 OK (UPDATE)", { desc: "Préconditions satisfaites des deux côtés.", params: { SDP: { "Préconditions": "a=curr:qos local sendrecv · a=curr:qos remote sendrecv" } } }),
        st("PSTN", "MGCF", "ISUP ACM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "Le poste de l'appelé sonne.", params: { ISUP: { "CIC": "830", "Backward Call Indicators": "Subscriber free, in-band information" } } }),
        sipBout("MGCF", "UE", "SIP 180 Ringing", { id: "ringing-mo", desc: "Alerte après l'allocation des ressources. La tonalité de retour d'appel vient du réseau fixe (early media, P-Early-Media).", params: { SIP: { "Status-Line": "SIP/2.0 180 Ringing", "P-Early-Media": "sendonly" } } }),
        st("PSTN", "MGCF", "ISUP ANM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "L'appelé décroche.", params: { ISUP: { "CIC": "830" } } }),
        sipBout("MGCF", "UE", "SIP 200 OK (INVITE)", { desc: "Session établie ; le TAS et la passerelle déclenchent la taxation.", params: { SIP: { "Status-Line": "SIP/2.0 200 OK", "CSeq": "1 INVITE" } } }),
        sipBout("UE", "MGCF", "SIP ACK", { desc: "Fin de l'établissement.", params: { SIP: { "CSeq": "1 ACK" } } }),
        st("UE", "PSTN", "Voix RTP AMR-WB — bearer dédié QCI 1", { iface: "LTE-Uu ↔ S1-U ↔ S5 ↔ Mb (RTP) ↔ ISUP (TDM)", proto: "VOICE", stack: "RTP / UDP / IP (ROHC sur l'air) — G.711 côté PSTN",
          path: ["UE", "ENB", "SGW", "PGW", "MGCF", "PSTN"], desc: "Média sur le bearer garanti QCI 1 jusqu'à l'IM-MGW, transcodé en G.711 vers le réseau fixe.", params: { Média: { "Codec": "AMR-WB 12,65 kbit/s", "Bearer": "EBI 7, QCI 1, GBR 49 kbit/s", "IM-MGW": "AMR-WB ↔ G.711 A" } } }),
      ]
    ),
  });

  /* =================================================================
   * 4G — CDIV (renvois IMS exécutés par le TAS, TS 24.604)
   * ================================================================= */
  function cdivTete(regle) {
    return [self("TAS", "Profil MMTel : règle de renvoi", "Les règles CDIV (XCAP / simservs) sont stockées par le TAS.", { params: { TAS: regle } })].concat(imsMtTete());
  }
  // Début commun d'un appel terminant IMS depuis le réseau fixe : IAM → INVITE → LIR/LIA → TAS
  function imsMtTete() {
    return [
      st("PSTN", "MGCF", "ISUP IAM", { iface: "ISUP", proto: "ISUP", stack: "MTP3 / ISUP", desc: "Un abonné fixe appelle le MSISDN VoLTE ; la plage de numéros est routée vers le MGCF.", params: { ISUP: { "CIC": "412", "Called Party Number": ID.MSISDN, "Calling Party Number": ID.B_NUM } } }),
      st("MGCF", "SCSCF", "SIP INVITE", { iface: "Mg / Mj (SIP)", proto: "SIP", stack: "SIP", desc: "Le MGCF convertit l'IAM en INVITE vers l'I-CSCF.",
        params: { SIP: { "Request-Line": "INVITE tel:+99970112233 SIP/2.0", "P-Asserted-Identity": "<tel:+99925300000>", "Supported": "100rel, precondition" }, SDP: { "c=": "IN IP4 10.80.1.5", "m=": "audio 30010 RTP/AVP 116 8 100" } } }),
      st("SCSCF", "HSS", "DIAMETER LIR (Location-Info-Request)", { iface: "Cx", proto: "DIAMETER", stack: "Diameter Cx", desc: "L'I-CSCF cherche le S-CSCF de l'appelé.", params: { Diameter: { "Command-Code": "302 (LIR)", "Public-Identity": "tel:+99970112233" } } }),
      st("HSS", "SCSCF", "DIAMETER LIA (Location-Info-Answer)", { iface: "Cx", proto: "DIAMETER", stack: "Diameter Cx", desc: "S-CSCF de l'abonné.", params: { Diameter: { "Result-Code": "2001 DIAMETER_SUCCESS", "Server-Name": "sip:scscf01." + IMS_DOM } } }),
      st("SCSCF", "TAS", "SIP INVITE (iFC terminating)", { iface: "ISC", proto: "SIP", stack: "SIP", desc: "L'iFC 3 (INVITE, sessionCase terminating registered) envoie la requête au TAS.", params: { SIP: { "Request-URI": IMPU, "Route": "<sip:tas01." + IMS_DOM + ";lr>" } } }),
    ];
  }
  // Branche vers le FTN (TAS → S-CSCF → MGCF → réseau FTN) et réponse vers l'appelant
  function cdivBranche(cause, isup, evt, acmDejaEnvoye) {
    const hi = "<" + IMPU + ">;index=1, <tel:+99971445566;cause=" + cause + ">;index=1.1";
    return [
      st("TAS", "MGCF", "SIP 181 Call Is Being Forwarded", { iface: "ISC / Mg", proto: "SIP", stack: "SIP", path: ["TAS", "SCSCF", "MGCF"], desc: "L'appelant est informé du renvoi (notifyCaller = true).", params: { SIP: { "Status-Line": "SIP/2.0 181 Call Is Being Forwarded", "History-Info": hi } } }),
      acmDejaEnvoye
        ? st("MGCF", "PSTN", "ISUP CPG (appel renvoyé)", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "L'ACM est déjà parti : le 181 devient un CPG.", params: { ISUP: { "CIC": "412", "Event Information": evt, "Generic Notification": "Call is diverting" } } })
        : st("MGCF", "PSTN", "ISUP ACM (renvoi en cours)", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "Premier message arrière : le 181 devient un ACM avec indication de renvoi.", params: { ISUP: { "CIC": "412", "Backward Call Indicators": "No indication", "Generic Notification": "Call is diverting" } } }),
      st("TAS", "SCSCF", "SIP INVITE (vers le FTN)", { id: "invite-ftn", iface: "ISC", proto: "SIP", stack: "SIP", desc: "Le TAS (B2BUA) réécrit la cible et trace le renvoi dans History-Info (la cause RFC 4458 indique la condition).",
        params: { SIP: { "Request-Line": "INVITE tel:+99971445566 SIP/2.0", "History-Info": hi, "P-Asserted-Identity": "<tel:+99925300000>" } } }),
      st("SCSCF", "MGCF", "SIP INVITE (vers le FTN)", { iface: "Mg / Mj (SIP)", proto: "SIP", stack: "SIP", desc: "Le FTN est un numéro fixe : sortie par le MGCF (BGCF).", params: { SIP: { "Request-Line": "INVITE tel:+99971445566 SIP/2.0" } } }),
      st("MGCF", "EXT", "ISUP IAM (renvoyé)", { id: "iam-cdiv", iface: "ISUP", proto: "ISUP", stack: "MTP3 / ISUP", desc: "History-Info converti en informations de redirection ISUP.",
        params: { ISUP: { "CIC": "655", "Called Party Number": FTN, "Calling Party Number": ID.B_NUM, "Original Called Number": ID.MSISDN, "Redirecting Number": ID.MSISDN, "Redirection Information": { "Redirecting Indicator": "Call diverted (011)", "Redirecting Reason": isup, "Redirection Counter": "1" } } } }),
      st("EXT", "MGCF", "ISUP ACM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "Le poste de renvoi sonne.", params: { ISUP: { "CIC": "655" } } }),
      st("MGCF", "TAS", "SIP 180 Ringing", { iface: "Mg / ISC", proto: "SIP", stack: "SIP", path: ["MGCF", "SCSCF", "TAS"], desc: "Alerte sur la branche renvoyée.", params: { SIP: { "Status-Line": "SIP/2.0 180 Ringing" } } }),
      st("TAS", "MGCF", "SIP 180 Ringing (branche appelant)", { iface: "ISC / Mg", proto: "SIP", stack: "SIP", path: ["TAS", "SCSCF", "MGCF"], desc: "Relayé vers l'appelant.", params: { SIP: { "Status-Line": "SIP/2.0 180 Ringing" } } }),
      st("MGCF", "PSTN", "ISUP CPG (alerting)", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "L'appelant entend sonner le FTN.", params: { ISUP: { "CIC": "412", "Event Information": "Alerting (1)" } } }),
      st("EXT", "MGCF", "ISUP ANM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "Décroché au FTN.", params: { ISUP: { "CIC": "655" } } }),
      st("MGCF", "TAS", "SIP 200 OK (INVITE)", { iface: "Mg / ISC", proto: "SIP", stack: "SIP", path: ["MGCF", "SCSCF", "TAS"], desc: "Réponse sur la branche renvoyée.", params: { SIP: { "Status-Line": "SIP/2.0 200 OK" } } }),
      st("TAS", "MGCF", "SIP 200 OK (INVITE, branche appelant)", { iface: "ISC / Mg", proto: "SIP", stack: "SIP", path: ["TAS", "SCSCF", "MGCF"], desc: "Le TAS relie les deux branches (SDP de la branche renvoyée).", params: { SIP: { "Status-Line": "SIP/2.0 200 OK" } } }),
      st("MGCF", "PSTN", "ISUP ANM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "Communication établie entre l'appelant et le FTN.", params: { ISUP: { "CIC": "412" } } }),
      st("PSTN", "EXT", "Voix — appelant ↔ FTN via l'IM-MGW", { iface: "ISUP (TDM) ↔ IM-MGW ↔ ISUP (TDM)", proto: "VOICE", stack: "G.711", path: ["PSTN", "MGCF", "EXT"], desc: "Les deux branches CS sont reliées dans l'IM-MGW.", params: { Média: { "Branche appelant": "CIC 412", "Branche FTN": "CIC 655" } } }),
    ];
  }

  SIM.workflows.push({
    id: "4g-cdiv-cfu", gen: "4G", topo: "4G", category: "Services Supplémentaires IMS",
    title: "CDIV — Renvoi inconditionnel (CFU) exécuté par le TAS",
    description: "Appel d'un abonné fixe vers un abonné VoLTE dont le renvoi inconditionnel est actif : l'I-CSCF localise le S-CSCF (LIR/LIA), l'iFC terminating envoie l'INVITE au TAS, qui renvoie immédiatement l'appel vers le FTN (History-Info cause 302) sans solliciter le UE.",
    nodes: ["UE", "SCSCF", "HSS", "TAS", "MGCF", "PSTN", "EXT"],
    steps: [].concat(
      cdivTete({ "communication-diversion": "active", "Règle cfu": "<cp:conditions/> → forward-to tel:+99971445566", "notify-caller": "true" }),
      [self("TAS", "TAS : règle CFU satisfaite", "Aucune condition : renvoi immédiat, le UE n'est pas sollicité.", { id: "cdiv-cfu", params: { TAS: { "Condition": "Inconditionnelle", "Cause History-Info": "302", "Cible": "tel:+99971445566" } } })],
      cdivBranche("302", "Unconditional (0011)", "Call forwarded unconditional (6)", false)
    ),
  });

  SIM.workflows.push({
    id: "4g-cdiv-cfnr", gen: "4G", topo: "4G", category: "Services Supplémentaires IMS",
    title: "CDIV — Renvoi sur non-réponse (CFNR) : préconditions, QCI 1, CANCEL puis renvoi",
    description: "L'appel est présenté au UE VoLTE : réponse SDP (183), bearer dédié QCI 1, préconditions, 180 Ringing. Le TAS arme le timer de non-réponse ; à son expiration, il annule la branche vers le UE (CANCEL, 487), le bearer QCI 1 est libéré, puis l'appel est renvoyé vers le FTN (History-Info cause 408) et l'appelant est notifié par CPG.",
    nodes: ["UE", "ENB", "MME", "SGW", "PGW", "PCRF", "PCSCF", "SCSCF", "HSS", "TAS", "MGCF", "PSTN", "EXT"],
    steps: [].concat(
      cdivTete({ "communication-diversion": "active", "Règle cfnr": "<no-answer/> → forward-to tel:+99971445566", "NoReplyTimer": "20 s" }),
      [
        st("TAS", "SCSCF", "SIP INVITE (vers le UE)", { iface: "ISC", proto: "SIP", stack: "SIP", desc: "Aucune condition immédiate (UE enregistré, libre) : le TAS présente l'appel au UE.", params: { TAS: { "État": "Libre, enregistré", "Règle à surveiller": "cfnr" } } }),
        st("SCSCF", "PCSCF", "SIP INVITE", { iface: "Mw", proto: "SIP", stack: "SIP", desc: "Routage vers le contact enregistré, via le Path du P-CSCF.", params: { SIP: { "Request-URI": "sip:[" + UE_IMS_IP + "]:5064" } } }),
        gm("PCSCF", "UE", "SIP INVITE", { desc: "Offre SDP du MGCF avec préconditions (le UE est en ECM-CONNECTED ; sinon la MME l'aurait pagé).", params: { SDP: { "m=": "audio 30010 RTP/AVP 116 8 100", "Préconditions": "a=curr:qos local none · a=des:qos mandatory local sendrecv" } } }),
        gm("UE", "PCSCF", "SIP 183 Session Progress", { desc: "Réponse SDP du UE (AMR-WB).", params: { SIP: { "Require": "100rel, precondition", "RSeq": "1" }, SDP: { "c=": "IN IP4 " + UE_IMS_IP, "m=": "audio 49152 RTP/AVP 116 100" } } }),
      ],
      volteQci1({ distant: "10.80.1.5 30010" }),
      [
        st("PCSCF", "MGCF", "SIP 183 Session Progress", { iface: "Mw / Mg", proto: "SIP", stack: "SIP", path: ["PCSCF", "SCSCF", "TAS", "MGCF"], desc: "Relayé vers le MGCF via le S-CSCF et le TAS.", params: { SIP: { "RSeq": "1" } } }),
        sipBout("MGCF", "UE", "SIP PRACK / UPDATE (préconditions)", { desc: "Le MGCF acquitte le 183 puis annonce ses ressources ; le UE confirme les siennes (QCI 1 actif).", params: { SDP: { "Préconditions": "a=curr:qos local sendrecv · a=curr:qos remote sendrecv" } } }),
        sipBout("UE", "TAS", "SIP 180 Ringing", { id: "ringing-cfnr", desc: "Le UE sonne. Le TAS arme le timer de non-réponse.", params: { SIP: { "Status-Line": "SIP/2.0 180 Ringing" }, TAS: { "NoReplyTimer": "Démarré (20 s)" } } }),
        st("TAS", "MGCF", "SIP 180 Ringing", { iface: "ISC / Mg", proto: "SIP", stack: "SIP", path: ["TAS", "SCSCF", "MGCF"], desc: "Relayé vers l'appelant.", params: { SIP: { "Status-Line": "SIP/2.0 180 Ringing" } } }),
        st("MGCF", "PSTN", "ISUP ACM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "L'appelant entend sonner.", params: { ISUP: { "CIC": "412", "Backward Call Indicators": "Subscriber free" } } }),
        self("TAS", "Timer de non-réponse expiré (20 s) → CFNR", "Pas de 200 OK dans le délai : le TAS applique la règle cfnr.", { id: "cdiv-tnr", params: { TAS: { "Événement": "No answer", "Cause History-Info": "408", "Cible": "tel:+99971445566" } } }),
        sipBout("TAS", "UE", "SIP CANCEL", { desc: "Le TAS annule la branche vers le UE.", params: { SIP: { "Method": "CANCEL", "Reason": "SIP;cause=408;text=\"Call forwarded on no reply\"" } } }),
        sipBout("UE", "TAS", "SIP 200 OK (CANCEL) puis 487 Request Terminated", { desc: "Le UE arrête de sonner ; l'INVITE se termine en 487.", params: { SIP: { "Réponses": "200 OK (CANCEL), 487 Request Terminated (INVITE)" } } }),
        sipBout("TAS", "UE", "SIP ACK (487)", { desc: "Acquittement de la réponse finale.", params: { SIP: { "CSeq": "1 ACK" } } }),
      ],
      volteQci1Liberation(),
      cdivBranche("408", "No reply (0010)", "Call forwarded on no reply (5)", true)
    ),
  });

  /* =================================================================
   * 4G — VoLTE : appel entrant, UE en veille (Network Triggered Service Request)
   * ================================================================= */
  SIM.workflows.push({
    id: "4g-volte-mt", gen: "4G", topo: "4G", category: "Service Voix — VoLTE",
    title: "VoLTE — Appel entrant (UE en veille : DDN, paging, Service Request, QCI 1)",
    description: "Un abonné fixe appelle l'abonné VoLTE. L'INVITE descend jusqu'au S-GW, qui le met en mémoire tampon (UE en ECM-IDLE) et envoie un Downlink Data Notification à la MME : paging, Service Request, rétablissement des bearers, puis livraison de l'INVITE. Le UE répond 183, le P-CSCF déclenche le bearer QCI 1, les préconditions sont confirmées et le UE ne sonne (180) qu'après l'allocation des ressources.",
    nodes: ["UE", "ENB", "MME", "SGW", "PGW", "PCRF", "PCSCF", "SCSCF", "HSS", "TAS", "MGCF", "PSTN"],
    steps: [].concat(
      [self("UE", "Contexte : UE enregistré IMS, en veille", "Le UE est en ECM-IDLE : les bearers EBI 5 et 6 existent dans le cœur, mais sans F-TEID S1-U côté S-GW.", { params: { UE: { "IMS": "Enregistré", "ECM": "ECM-IDLE", "Bearers": "EBI 5 (QCI 9), EBI 6 (ims, QCI 5)" } } })],
      imsMtTete(),
      [
        st("TAS", "SCSCF", "SIP INVITE (vers le UE)", { iface: "ISC", proto: "SIP", stack: "SIP", desc: "Aucun service terminating ne bloque l'appel : le TAS le présente au UE.", params: { TAS: { "CDIV": "Aucune règle active", "CW": "Actif" } } }),
        st("SCSCF", "PCSCF", "SIP INVITE", { iface: "Mw", proto: "SIP", stack: "SIP", desc: "Routage vers le contact enregistré via le Path du P-CSCF.", params: { SIP: { "Request-URI": "sip:[" + UE_IMS_IP + "]:5064" } } }),
        st("PCSCF", "SGW", "SIP INVITE (mis en mémoire tampon)", { id: "invite-buffer", iface: "SGi / S5 (GTP-U, EBI 6)", proto: "SIP", stack: "SIP / IPsec / GTP-U", path: ["PCSCF", "PGW", "SGW"],
          desc: "Le paquet descend dans le tunnel du bearer ims jusqu'au S-GW, qui n'a pas de F-TEID S1-U : il le garde en mémoire tampon.", params: { "S-GW": { "Bearer": "EBI 6, ARP 1", "S1-U": "Absent (UE en veille)", "Action": "Mise en tampon + DDN" } } }),
        st("SGW", "MME", "GTPv2 DOWNLINK DATA NOTIFICATION", { iface: "S11", proto: "GTPC", stack: "GTPv2-C", desc: "Le S-GW demande à la MME de joindre le UE ; l'indication de politique de paging permet de prioriser la voix IMS.",
          params: { GTPv2: { "Message Type": "176", "EPS Bearer ID": "6", "ARP": "Priority 1", "Paging and Service Information": "Paging Policy Indication : signalisation IMS (DSCP 40)" } } }),
        st("MME", "SGW", "GTPv2 DOWNLINK DATA NOTIFICATION ACKNOWLEDGE", { iface: "S11", proto: "GTPC", stack: "GTPv2-C", desc: "Paging lancé.", params: { GTPv2: { "Message Type": "177", "Cause": "16 – Request accepted" } } }),
        st("MME", "ENB", "S1AP PAGING", { iface: "S1-MME", proto: "S1AP", stack: "S1AP", desc: "Paging du UE dans sa TAI list (domaine PS).", params: { S1AP: { "Procedure Code": "10 (Paging)", "UE Paging Identity": "S-TMSI " + ID.STMSI, "CN Domain": "ps", "TAI List": "0x1A2B, 0x1A2C", "Paging Priority": "Voix IMS" } } }),
        st("ENB", "UE", "RRC PAGING", { iface: "LTE-Uu (PCCH)", proto: "RRC", stack: "RRC", desc: "Le UE se reconnaît dans le paging.", params: { RRC: { "PagingRecord": "s-TMSI, cn-Domain ps" } } }),
        st("UE", "ENB", "RRC CONNECTION REQUEST", { iface: "LTE-Uu (SRB0)", proto: "RRC", stack: "RRC", desc: "Accès suite au paging.", params: { RRC: { "ue-Identity": "s-TMSI", "establishmentCause": "mt-Access" } } }),
        st("ENB", "UE", "RRC CONNECTION SETUP", { iface: "LTE-Uu", proto: "RRC", stack: "RRC", desc: "SRB1 configuré.", params: { RRC: { "C-RNTI": "0x4C21" } } }),
        st("UE", "MME", "SERVICE REQUEST", { iface: "LTE-Uu / S1-MME", proto: "NAS-EMM", stack: "RRC Setup Complete / S1AP Initial UE Message / EMM", desc: "Message NAS court, protégé en intégrité (KSI + numéro de séquence + MAC court).",
          params: { "NAS-EMM": { "Message": "Service Request", "KSI and sequence number": "KSI 0, SN 12", "Short MAC": "0x5A1C" } } }),
        st("MME", "ENB", "S1AP INITIAL CONTEXT SETUP REQUEST", { iface: "S1-MME", proto: "S1AP", stack: "S1AP", desc: "Rétablissement des E-RAB 5 et 6.", params: { S1AP: { "E-RAB To Be Setup": "E-RAB 5 (QCI 9), E-RAB 6 (QCI 5) — F-TEID S1-U du S-GW", "Security Key": "KeNB" } } }),
        st("ENB", "UE", "RRC SECURITY MODE + CONNECTION RECONFIGURATION", { iface: "LTE-Uu", proto: "RRC", stack: "RRC", desc: "Sécurité AS puis DRB 1 et 2.", params: { RRC: { "Sécurité": "eea2 / eia2", "drb-ToAddModList": "DRB 1 (EBI 5), DRB 2 (EBI 6)" } } }),
        st("ENB", "MME", "S1AP INITIAL CONTEXT SETUP RESPONSE", { iface: "S1-MME", proto: "S1AP", stack: "S1AP", desc: "F-TEID S1-U de l'eNodeB.", params: { S1AP: { "E-RAB Setup List": "5, 6 @ 10.30.5.17" } } }),
        st("MME", "SGW", "GTPv2 MODIFY BEARER REQUEST / RESPONSE", { iface: "S11", proto: "GTPC", stack: "GTPv2-C", desc: "Le S-GW reçoit les F-TEID de l'eNodeB et vide sa mémoire tampon.", params: { GTPv2: { "Bearer Contexts": "EBI 5 et 6, S1-U eNB F-TEID", "Cause": "16 – Request accepted" } } }),
        gm("PCSCF", "UE", "SIP INVITE", { desc: "L'INVITE mis en tampon est livré. Offre SDP du MGCF avec préconditions.", params: { SIP: { "Request-Line": "INVITE sip:[" + UE_IMS_IP + "]:5064 SIP/2.0", "P-Asserted-Identity": "<tel:+99925300000>" }, SDP: { "m=": "audio 30010 RTP/AVP 116 8 100", "Préconditions": "a=curr:qos local none · a=des:qos mandatory local sendrecv" } } }),
        gm("UE", "PCSCF", "SIP 183 Session Progress", { desc: "Réponse SDP du UE ; il ne sonne pas encore (préconditions non remplies).", params: { SIP: { "Require": "100rel, precondition", "RSeq": "1" }, SDP: { "c=": "IN IP4 " + UE_IMS_IP, "m=": "audio 49152 RTP/AVP 116 100" } } }),
      ],
      volteQci1({ distant: "10.80.1.5 30010" }),
      [
        st("PCSCF", "MGCF", "SIP 183 Session Progress", { iface: "Mw / Mg", proto: "SIP", stack: "SIP", path: ["PCSCF", "SCSCF", "TAS", "MGCF"], desc: "Relayé vers le MGCF via le S-CSCF et le TAS.", params: { SIP: { "RSeq": "1" } } }),
        sipBout("MGCF", "UE", "SIP PRACK / UPDATE (préconditions)", { desc: "Le MGCF acquitte le 183 puis annonce ses ressources ; le UE confirme les siennes (QCI 1 actif).", params: { SDP: { "Préconditions": "a=curr:qos local sendrecv · a=curr:qos remote sendrecv" } } }),
        sipBout("UE", "MGCF", "SIP 180 Ringing", { id: "ringing-mt", desc: "Ressources réservées des deux côtés : le UE sonne.", params: { SIP: { "Status-Line": "SIP/2.0 180 Ringing" } } }),
        st("MGCF", "PSTN", "ISUP ACM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "L'appelant entend sonner.", params: { ISUP: { "CIC": "412", "Backward Call Indicators": "Subscriber free" } } }),
        sipBout("UE", "MGCF", "SIP 200 OK (INVITE)", { desc: "L'abonné VoLTE décroche.", params: { SIP: { "Status-Line": "SIP/2.0 200 OK" } } }),
        st("MGCF", "PSTN", "ISUP ANM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "Communication établie.", params: { ISUP: { "CIC": "412" } } }),
        sipBout("MGCF", "UE", "SIP ACK", { desc: "Fin de l'établissement.", params: { SIP: { "CSeq": "1 ACK" } } }),
        st("PSTN", "UE", "Voix RTP AMR-WB — bearer dédié QCI 1", { iface: "ISUP (TDM) ↔ Mb (RTP) ↔ S5 ↔ S1-U ↔ LTE-Uu", proto: "VOICE", stack: "G.711 ↔ RTP AMR-WB", path: ["PSTN", "MGCF", "PGW", "SGW", "ENB", "UE"], desc: "Média transcodé par l'IM-MGW, transporté sur le bearer QCI 1.", params: { Média: { "Bearer": "EBI 7, QCI 1", "Codec": "AMR-WB ↔ G.711 A" } } }),
      ]
    ),
  });

  /* =================================================================
   * 4G — SRVCC (E-UTRAN → UTRAN, sans PS Handover) — TS 23.216
   * ================================================================= */
  SIM.workflows.push({
    id: "4g-srvcc", gen: "4G", topo: "4G", category: "Service Voix — VoLTE",
    title: "SRVCC — Continuité d'un appel VoLTE vers l'UTRAN (Sv, STN-SR)",
    description: "Pendant un appel VoLTE, le UE quitte la couverture LTE. L'eNodeB déclenche un handover SRVCC : la MME isole le bearer voix (QCI 1) et demande au MSC Server enrichi (Sv) de préparer un handover CS vers l'UTRAN. En parallèle, le MSC Server transfère la session IMS (INVITE vers le STN-SR) : le SCC AS met à jour la branche distante. Le UE bascule en UMTS sans coupure perceptible.",
    nodes: ["UE", "ENB", "RNC", "MME", "SGW", "PGW", "PCRF", "MSC", "PCSCF", "SCSCF", "TAS", "MGCF", "PSTN"],
    steps: [
      self("UE", "Contexte : appel VoLTE actif, bord de couverture LTE", "Appel avec un abonné fixe via le MGCF ; bearer voix EBI 7 (QCI 1). Le HSS a fourni à la MME le STN-SR et le C-MSISDN (profil SRVCC).",
        { params: { UE: { "Appel": "Actif (AMR-WB, EBI 7 QCI 1)", "Capacité": "SRVCC vers UTRAN" }, MME: { "STN-SR": "+999 70 999 001", "C-MSISDN": ID.MSISDN, "ICS Indicator": "Oui" } } }),
      st("UE", "ENB", "RRC MEASUREMENT REPORT (événement B2)", { iface: "LTE-Uu", proto: "RRC", stack: "RRC", desc: "La qualité LTE passe sous un seuil alors qu'une cellule UMTS est meilleure qu'un autre seuil.",
        params: { RRC: { "measId": "4 (B2 inter-RAT)", "Serving RSRP": "−121 dBm (< seuil 1)", "UTRA RSCP (PSC 211)": "−88 dBm (> seuil 2)" } } }),
      self("ENB", "eNodeB : décision SRVCC", "Un bearer QCI 1 est actif et la cible UTRAN n'offre pas la VoIP : handover SRVCC (CS seul).", { params: { eNodeB: { "Type": "LTE → UTRAN, SRVCC", "Cible": "RNC-ID 0x0101, cellule PSC 211" } } }),
      st("ENB", "MME", "S1AP HANDOVER REQUIRED", { id: "ho-required", iface: "S1-MME", proto: "S1AP", stack: "S1AP", desc: "Demande de handover avec l'indication SRVCC.",
        params: { S1AP: { "Procedure Code": "0 (HandoverPreparation)", "Handover Type": "LTEtoUTRAN", "SRVCC HO Indication": "CSonly", "Target ID": "RNC-ID 0x0101 (LAI 0x0100)", "Source to Target Transparent Container": "RRC Source RNC to Target RNC container" } } }),
      self("MME", "MME : séparation du bearer voix", "La MME identifie le bearer voix (QCI 1) à transférer en CS, sélectionne le MSC Server enrichi pour SRVCC et dérive les clés CS (CK' / IK') de KASME.", { params: { MME: { "Bearer voix": "EBI 7 (QCI 1)", "Autres bearers": "EBI 5, 6 (non transférés : pas de PS HO)", "MSC Server": "msc01 (Sv)" } } }),
      st("MME", "MSC", "GTPv2 SRVCC PS TO CS REQUEST", { iface: "SGs / Sv", proto: "GTPC", stack: "UDP 2123 / GTPv2-C Sv (TS 29.280)", desc: "Demande de préparation du handover CS.",
        params: { GTPv2: { "Message Type": "25", "IMSI": ID.IMSI, "MEI": "352099001761481", "C-MSISDN": ID.MSISDN, "STN-SR": "+999 70 999 001", "MM Context for UTRAN SRVCC": "CK', IK', KSI", "Target RNC ID": "0x0101", "Source to Target Transparent Container": "(de l'eNodeB)" } } }),
      st("MSC", "RNC", "RANAP RELOCATION REQUEST", { iface: "Iu-CS", proto: "RANAP", stack: "RANAP", desc: "Le MSC Server prépare les ressources CS dans le RNC cible.", params: { RANAP: { "Procedure Code": "2 (RelocationResourceAllocation)", "RAB To Be Setup": "RAB 1, conversational, AMR 12,2", "Integrity / Encryption": "UIA2 / UEA2 avec IK' / CK'" } } }),
      st("RNC", "MSC", "RANAP RELOCATION REQUEST ACKNOWLEDGE", { iface: "Iu-CS", proto: "RANAP", stack: "RANAP", desc: "Ressources réservées ; le RNC fournit la commande RRC à transmettre au UE.", params: { RANAP: { "Target to Source Transparent Container": "RRC Handover To UTRAN Command (RAB voix, U-RNTI)" } } }),
      st("MSC", "TAS", "SIP INVITE (STN-SR)", { id: "invite-stnsr", iface: "I2 (SIP)", proto: "SIP", stack: "SIP", path: ["MSC", "SCSCF", "TAS"], desc: "Transfert de session : l'INVITE vers le STN-SR est routé vers le SCC AS, qui ancre l'appel du C-MSISDN.",
        params: { SIP: { "Request-Line": "INVITE tel:+99970999001 SIP/2.0", "P-Asserted-Identity": "<tel:+99970112233> (C-MSISDN)" }, SDP: { "c=": "IN IP4 10.31.0.7 (MGW du MSC Server)", "m=": "audio 40100 RTP/AVP 97", "a=rtpmap": "97 AMR/8000" } } }),
      self("TAS", "SCC AS : corrélation et transfert", "Le STN-SR et le C-MSISDN identifient la session active ; le SCC AS remplace la branche d'accès LTE par la branche CS.", { params: { "SCC AS": { "Session ancrée": "Appel vers " + ID.B_NUM, "Nouvelle branche d'accès": "MSC Server (I2)" } } }),
      st("TAS", "MGCF", "SIP re-INVITE (nouvelle description média)", { iface: "ISC / Mg", proto: "SIP", stack: "SIP", path: ["TAS", "SCSCF", "MGCF"], desc: "La branche distante est mise à jour : le média vient désormais du MGW du MSC Server.", params: { SDP: { "c=": "IN IP4 10.31.0.7", "m=": "audio 40100 RTP/AVP 97" } } }),
      st("MGCF", "TAS", "SIP 200 OK (re-INVITE)", { iface: "Mg / ISC", proto: "SIP", stack: "SIP", path: ["MGCF", "SCSCF", "TAS"], desc: "L'IM-MGW redirige son flux RTP.", params: { SIP: { "Status-Line": "SIP/2.0 200 OK" } } }),
      st("TAS", "MSC", "SIP 200 OK (INVITE STN-SR)", { iface: "I2 (SIP)", proto: "SIP", stack: "SIP", path: ["TAS", "SCSCF", "MSC"], desc: "Transfert de session accepté.", params: { SIP: { "Status-Line": "SIP/2.0 200 OK" } } }),
      st("MSC", "MME", "GTPv2 SRVCC PS TO CS RESPONSE", { iface: "SGs / Sv", proto: "GTPC", stack: "GTPv2-C Sv", desc: "Préparation terminée.", params: { GTPv2: { "Message Type": "26", "Cause": "16 – Request accepted", "Target to Source Transparent Container": "(du RNC)" } } }),
      st("MME", "ENB", "S1AP HANDOVER COMMAND", { iface: "S1-MME", proto: "S1AP", stack: "S1AP", desc: "Ordre de handover vers l'UTRAN.", params: { S1AP: { "Handover Type": "LTEtoUTRAN", "Target to Source Transparent Container": "HandoverToUTRANCommand" } } }),
      st("ENB", "UE", "RRC MOBILITY FROM E-UTRA COMMAND", { id: "mobility-cmd", iface: "LTE-Uu", proto: "RRC", stack: "RRC", desc: "Le UE quitte le LTE pour la cellule UMTS cible.", params: { RRC: { "purpose": "handover", "targetRAT-Type": "utra", "nas-SecurityParamFromEUTRA": "Compteur NAS descendant (dérivation de CK'/IK')" } } }),
      st("UE", "RNC", "RRC HANDOVER TO UTRAN COMPLETE", { iface: "Uu", proto: "RRC", stack: "RRC (TS 25.331)", desc: "Le UE est sur l'UTRAN, RAB voix actif.", params: { RRC: { "Message": "Handover To UTRAN Complete", "RAB": "1 (voix AMR 12,2)" } } }),
      st("RNC", "MSC", "RANAP RELOCATION DETECT / COMPLETE", { iface: "Iu-CS", proto: "RANAP", stack: "RANAP", desc: "Le RNC signale l'arrivée du UE.", params: { RANAP: { "Procedure": "Relocation Detect puis Relocation Complete" } } }),
      st("MSC", "MME", "GTPv2 SRVCC PS TO CS COMPLETE NOTIFICATION", { iface: "SGs / Sv", proto: "GTPC", stack: "GTPv2-C Sv", desc: "Handover CS terminé.", params: { GTPv2: { "Message Type": "27", "IMSI": ID.IMSI } } }),
      st("MME", "MSC", "GTPv2 SRVCC PS TO CS COMPLETE ACKNOWLEDGE", { iface: "SGs / Sv", proto: "GTPC", stack: "GTPv2-C Sv", desc: "Accusé.", params: { GTPv2: { "Message Type": "28", "Cause": "16 – Request accepted" } } }),
      st("MME", "SGW", "GTPv2 DELETE BEARER COMMAND", { iface: "S11", proto: "GTPC", stack: "GTPv2-C", desc: "Le bearer voix n'a plus d'usage côté PS : la MME en demande la suppression.", params: { GTPv2: { "Message Type": "66", "Bearer Context": "EBI 7", "Cause": "Bearer handed over to CS (via SRVCC)" } } }),
      st("SGW", "PGW", "GTPv2 DELETE BEARER COMMAND", { iface: "S5/S8", proto: "GTPC", stack: "GTPv2-C", desc: "Relais vers le P-GW.", params: { GTPv2: { "Message Type": "66", "EBI": "7" } } }),
      st("PGW", "SGW", "GTPv2 DELETE BEARER REQUEST / RESPONSE (S5 et S11)", { iface: "S5/S8 / S11", proto: "GTPC", stack: "GTPv2-C", path: ["PGW", "SGW", "MME"], desc: "Le bearer EBI 7 est supprimé ; les bearers 5 et 6 sont conservés pour un retour en LTE.", params: { GTPv2: { "Message Type": "99 / 100", "EBI": "7" } } }),
      st("PGW", "PCRF", "DIAMETER CCR-U (Gx) — bearer libéré", { iface: "Gx", proto: "DIAMETER", stack: "Diameter Gx", desc: "Le PCEF signale que la règle voix n'est plus appliquée.", params: { Diameter: { "CC-Request-Type": "UPDATE_REQUEST (2)", "Charging-Rule-Report": "volte-audio-1, PCC-Rule-Status INACTIVE, Rule-Failure-Code PS_TO_CS_HANDOVER (13)" } } }),
      st("PCRF", "PCSCF", "DIAMETER RAR (Rx) — bearer libéré", { iface: "Rx", proto: "DIAMETER", stack: "Diameter Rx", desc: "Le P-CSCF apprend que le média n'est plus en LTE ; il ne libère pas la session puisque le SCC AS l'a transférée.", params: { Diameter: { "Specific-Action": "INDICATION_OF_RELEASE_OF_BEARER", "Cause": "PS to CS handover" } } }),
      st("TAS", "PCSCF", "SIP BYE (ancienne branche d'accès LTE)", { iface: "ISC / Mw", proto: "SIP", stack: "SIP", path: ["TAS", "SCSCF", "PCSCF"], desc: "Le SCC AS clôt la branche IMS d'origine ; le P-CSCF ne la relaie pas au UE (passé en CS).", params: { SIP: { "Reason": "SIP;cause=200;text=\"Call completed elsewhere (SRVCC)\"" } } }),
      st("UE", "PSTN", "Voix CS — UTRAN ↔ MGW ↔ IM-MGW ↔ PSTN", { iface: "Uu ↔ Iu-CS ↔ Nb / Mb ↔ ISUP", proto: "VOICE", stack: "AMR 12,2 (Iu-UP) ↔ RTP ↔ G.711", path: ["UE", "RNC", "MSC", "MGCF", "PSTN"], desc: "La conversation continue en CS ; le SCC AS reste dans la boucle de signalisation.", params: { Média: { "Accès": "UTRAN, RAB voix", "Interruption": "≈ 200 ms (cible 3GPP < 300 ms)" } } }),
    ],
  });

  /* =================================================================
   * 4G — CDIV : CFB (UDUB, 486) et CFNRc (UE non joignable)
   * ================================================================= */
  SIM.workflows.push({
    id: "4g-cdiv-cfb", gen: "4G", topo: "4G", category: "Services Supplémentaires IMS",
    title: "CDIV — Renvoi sur occupation (CFB) : 486 Busy Here (UDUB)",
    description: "L'appel est présenté au UE VoLTE, qui le refuse (486 Busy Here) : occupation déterminée par l'usager. Le TAS applique la règle cfb et renvoie l'appel vers le FTN (History-Info cause 486) ; l'appelant est notifié (181 → ACM).",
    nodes: ["UE", "ENB", "SGW", "PGW", "PCSCF", "SCSCF", "HSS", "TAS", "MGCF", "PSTN", "EXT"],
    steps: [].concat(
      cdivTete({ "communication-diversion": "active", "Règle cfb": "<busy/> → forward-to tel:+99971445566", "notify-caller": "true" }),
      [
        st("TAS", "SCSCF", "SIP INVITE (vers le UE)", { iface: "ISC", proto: "SIP", stack: "SIP", desc: "Le TAS présente l'appel au UE et surveille la réponse.", params: { TAS: { "Règle à surveiller": "cfb" } } }),
        st("SCSCF", "PCSCF", "SIP INVITE", { iface: "Mw", proto: "SIP", stack: "SIP", desc: "Routage vers le contact enregistré.", params: { SIP: { "Request-URI": "sip:[" + UE_IMS_IP + "]:5064" } } }),
        gm("PCSCF", "UE", "SIP INVITE", { desc: "L'usager est déjà en communication et refuse le nouvel appel.", params: { SDP: { "m=": "audio 30010 RTP/AVP 116 8 100" } } }),
        gm("UE", "PCSCF", "SIP 486 Busy Here", { id: "busy-486", desc: "Refus par l'usager (UDUB) : pas de 183, donc pas de bearer QCI 1.", params: { SIP: { "Status-Line": "SIP/2.0 486 Busy Here" } } }),
        st("PCSCF", "TAS", "SIP 486 Busy Here", { iface: "Mw / ISC", proto: "SIP", stack: "SIP", path: ["PCSCF", "SCSCF", "TAS"], desc: "La réponse finale remonte au TAS (chaque saut l'acquitte par un ACK).", params: { SIP: { "Status-Line": "SIP/2.0 486 Busy Here" } } }),
        self("TAS", "TAS : 486 → CFB", "La règle cfb est satisfaite : renvoi vers le FTN.", { id: "cdiv-cfb", params: { TAS: { "Événement": "User busy (UDUB)", "Cause History-Info": "486", "Cible": "tel:+99971445566" } } }),
      ],
      cdivBranche("486", "User busy (0001)", "Call forwarded on busy (4)", false)
    ),
  });

  SIM.workflows.push({
    id: "4g-cdiv-cfnrc", gen: "4G", topo: "4G", category: "Services Supplémentaires IMS",
    title: "CDIV — Renvoi sur non-joignable (CFNRc) : échec du paging",
    description: "Le UE est enregistré en IMS mais hors couverture. L'INVITE est mis en tampon au S-GW, la MME pagine sans réponse et signale l'échec ; le P-CSCF répond 408. Le TAS applique la règle cfnrc (History-Info cause 503) et renvoie l'appel vers le FTN.",
    nodes: ["UE", "ENB", "MME", "SGW", "PGW", "PCSCF", "SCSCF", "HSS", "TAS", "MGCF", "PSTN", "EXT"],
    steps: [].concat(
      cdivTete({ "communication-diversion": "active", "Règle cfnrc": "<not-reachable/> → forward-to tel:+99971445566", "notify-caller": "true" }),
      [
        st("TAS", "SCSCF", "SIP INVITE (vers le UE)", { iface: "ISC", proto: "SIP", stack: "SIP", desc: "UE enregistré : le TAS tente de le joindre.", params: { TAS: { "Règle à surveiller": "cfnrc" } } }),
        st("SCSCF", "PCSCF", "SIP INVITE", { iface: "Mw", proto: "SIP", stack: "SIP", desc: "Routage vers le contact enregistré.", params: { SIP: { "Request-URI": "sip:[" + UE_IMS_IP + "]:5064" } } }),
        st("PCSCF", "SGW", "SIP INVITE (mis en mémoire tampon)", { iface: "SGi / S5 (GTP-U, EBI 6)", proto: "SIP", stack: "SIP / GTP-U", path: ["PCSCF", "PGW", "SGW"], desc: "UE en ECM-IDLE : le S-GW garde le paquet.", params: { "S-GW": { "Action": "Mise en tampon + DDN" } } }),
        st("SGW", "MME", "GTPv2 DOWNLINK DATA NOTIFICATION", { iface: "S11", proto: "GTPC", stack: "GTPv2-C", desc: "Demande de paging.", params: { GTPv2: { "Message Type": "176", "EPS Bearer ID": "6" } } }),
        st("MME", "SGW", "GTPv2 DOWNLINK DATA NOTIFICATION ACKNOWLEDGE", { iface: "S11", proto: "GTPC", stack: "GTPv2-C", desc: "Paging lancé.", params: { GTPv2: { "Message Type": "177", "Cause": "16 – Request accepted" } } }),
        st("MME", "ENB", "S1AP PAGING", { iface: "S1-MME", proto: "S1AP", stack: "S1AP", desc: "Paging dans la TAI list.", params: { S1AP: { "UE Paging Identity": "S-TMSI " + ID.STMSI, "CN Domain": "ps" } } }),
        st("ENB", "UE", "RRC PAGING", { iface: "LTE-Uu (PCCH)", proto: "RRC", stack: "RRC", desc: "Le UE, hors couverture, ne reçoit pas le paging.", params: { RRC: { "PagingRecord": "s-TMSI", "Réponse": "Aucune" } } }),
        self("MME", "T3413 expiré (répétitions comprises)", "Aucun Service Request : le UE est injoignable.", { id: "no-paging-ims", params: { MME: { "T3413": "Expiré", "Répétitions": "2" } } }),
        st("MME", "SGW", "GTPv2 DOWNLINK DATA NOTIFICATION FAILURE INDICATION", { iface: "S11", proto: "GTPC", stack: "GTPv2-C", desc: "Le S-GW supprime les paquets en tampon.", params: { GTPv2: { "Message Type": "70", "Cause": "UE not responding (87)" } } }),
        self("PCSCF", "P-CSCF : pas de réponse du UE", "Aucune réponse provisoire du UE avant l'expiration du timer : le P-CSCF termine la transaction.", { params: { "P-CSCF": { "Timer": "Expiré", "Réponse générée": "408 Request Timeout" } } }),
        st("PCSCF", "TAS", "SIP 408 Request Timeout", { iface: "Mw / ISC", proto: "SIP", stack: "SIP", path: ["PCSCF", "SCSCF", "TAS"], desc: "La réponse finale remonte au TAS.", params: { SIP: { "Status-Line": "SIP/2.0 408 Request Timeout" } } }),
        self("TAS", "TAS : non joignable → CFNRc", "Réponse 408 sans réponse provisoire préalable : condition « not-reachable ».", { id: "cdiv-cfnrc", params: { TAS: { "Événement": "Not reachable", "Cause History-Info": "503", "Cible": "tel:+99971445566" } } }),
      ],
      cdivBranche("503", "Mobile subscriber not reachable (0110)", "Call forwarded unconditional (6)", false)
    ),
  });

  /* =================================================================
   * 5G — HELPERS (SBI HTTP/2, NAS 5G, IMS sur 5GC)
   * ================================================================= */
  const SUPI = "imsi-001010123456789";
  const SUCI = "suci-0-001-01-0000-1-1-<clé éphémère X25519>‖<MSIN chiffré>‖<MAC>";
  const GUTI5 = "001-01 / AMF Region 0x01 / Set 0x001 / Pointer 0 / 5G-TMSI 0xC0A80117";
  const SNN = "5G:mnc001.mcc001.3gppnetwork.org";
  const UE5_IMS_IP = "10.48.0.9";
  const sbi = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ proto: "HTTP2", stack: "HTTP/2 / TLS / TCP — SBI (JSON)" }, o));
  const nas5 = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ iface: from === "UE" ? "NR-Uu / N2" : "N2 / NR-Uu", proto: "NAS-5GMM",
    stack: from === "UE" ? "RRC ULInformationTransfer / NGAP Uplink NAS Transport / 5GMM (TS 24.501)" : "NGAP Downlink NAS Transport / RRC DLInformationTransfer / 5GMM (TS 24.501)" }, o));
  const CHEMIN_5G_GM = ["UE", "GNB", "UPF", "PCSCF"];
  const gm5 = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ iface: "Gm (SIP) sur PDU Session ims", proto: "SIP", stack: "SIP / IPsec / IP — QoS Flow 5QI 5",
    path: from === "UE" ? CHEMIN_5G_GM : CHEMIN_5G_GM.slice().reverse() }, o));
  const sip5 = (from, to, msg, o = {}) => {
    const aller = ["UE", "GNB", "UPF", "PCSCF", "SCSCF", "MGCF"];
    return st(from, to, msg, Object.assign({ iface: "Gm / Mw / Mg", proto: "SIP", stack: "SIP (relayé par le P-CSCF et le S-CSCF)", path: from === "UE" ? aller : aller.slice().reverse() }, o));
  };

  // Établissement d'un appel IMS sortant vers le RTC, jusqu'au 183 reçu par le P-CSCF
  function imsMoTete5g(acces) {
    return [
      gm5("UE", "PCSCF", "SIP INVITE", { id: "invite-5g", desc: "Offre SDP sans ressources réservées (préconditions).",
        params: { SIP: { "Request-Line": "INVITE tel:+99925300000 SIP/2.0", "P-Preferred-Service": "urn:urn-7:3gpp-service.ims.icsi.mmtel", "P-Access-Network-Info": acces, "Supported": "100rel, precondition" },
          SDP: { "c=": "IN IP4 " + UE5_IMS_IP, "m=": "audio 49152 RTP/AVP 116 118 100", "a=rtpmap": "116 AMR-WB/16000 · 118 AMR/8000", "Préconditions": "a=curr:qos local none · a=des:qos mandatory local sendrecv" } } }),
      gm5("PCSCF", "UE", "SIP 100 Trying", { desc: "Prise en charge par le P-CSCF.", params: { SIP: { "Status-Line": "SIP/2.0 100 Trying" } } }),
      st("PCSCF", "SCSCF", "SIP INVITE", { iface: "Mw", proto: "SIP", stack: "SIP", desc: "Le S-CSCF applique les services originating du TAS puis, faute de correspondance ENUM, sort vers le RTC (BGCF).", params: { SIP: { "P-Asserted-Identity": "<sip:+99970112233@ims.mnc001.mcc001.3gppnetwork.org>" } } }),
      st("SCSCF", "MGCF", "SIP INVITE", { iface: "Mg (SIP)", proto: "SIP", stack: "SIP", desc: "Sortie vers le réseau fixe.", params: { SIP: { "Request-Line": "INVITE tel:+99925300000 SIP/2.0" } } }),
      st("MGCF", "PSTN", "ISUP IAM (test de continuité demandé)", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "La sonnerie est retenue jusqu'au COT.", params: { ISUP: { "CIC": "840", "Called Party Number": ID.B_NUM, "Nature of Connection Indicators": "Continuity check performed on previous circuit" } } }),
      st("MGCF", "SCSCF", "SIP 183 Session Progress", { iface: "Mg (SIP)", proto: "SIP", stack: "SIP", desc: "Réponse SDP de l'IM-MGW.", params: { SDP: { "c=": "IN IP4 10.80.1.5", "m=": "audio 30020 RTP/AVP 116 100", "Préconditions": "a=curr:qos local sendrecv · a=curr:qos remote none · a=conf:qos remote sendrecv" } } }),
      st("SCSCF", "PCSCF", "SIP 183 Session Progress", { iface: "Mw", proto: "SIP", stack: "SIP", desc: "Le P-CSCF connaît l'offre et la réponse SDP : il demande les ressources au PCF.", params: { SIP: { "RSeq": "1" } } }),
      sbi("PCSCF", "PCF", "Npcf_PolicyAuthorization_Create", { id: "n5-create", iface: "N5 (Npcf)", desc: "Le P-CSCF (AF) décrit le flux média.",
        params: { HTTP2: { ":method": "POST", ":path": "/npcf-policyauthorization/v1/app-sessions" }, "AppSessionContextReqData": { "ueIpv4": UE5_IMS_IP, "afAppId": "IMS Services", "medComponents": { "medType": "AUDIO", "codecs": "AMR-WB", "marBwUl / marBwDl": "49 Kbps / 49 Kbps", "fDescs": "permit out 17 from 10.80.1.5 30020 to " + UE5_IMS_IP + " 49152 (et sens inverse)" }, "evSubsc": "QOS_NOTIF, FAILED_RESOURCES_ALLOCATION, ANI_REPORT" } } }),
      sbi("PCF", "PCSCF", "201 Created (app-session)", { iface: "N5 (Npcf)", desc: "Session applicative créée.", params: { HTTP2: { ":status": "201", "location": "…/app-sessions/as-77" } } }),
      sbi("PCF", "SMF", "Npcf_SMPolicyControl_UpdateNotify", { iface: "N7 (Npcf)", desc: "Le PCF pousse une règle PCC voix vers le SMF de la PDU Session ims.",
        params: { HTTP2: { ":method": "POST", ":path": "{notificationUri}/update" }, "SmPolicyDecision": { "pccRules": "voice-1 : flowInfos RTP, refQosData qd-voice", "qosDecs": { "5qi": "1", "gbrUl / gbrDl": "49 Kbps", "maxbrUl / maxbrDl": "49 Kbps", "arp": "priorityLevel 2, preemptCap MAY_PREEMPT" } } } }),
      sbi("SMF", "PCF", "204 No Content", { iface: "N7 (Npcf)", desc: "Règle acceptée par le SMF.", params: { HTTP2: { ":status": "204" } } }),
      st("SMF", "UPF", "PFCP SESSION MODIFICATION REQUEST", { iface: "N4 (PFCP)", proto: "PFCP", stack: "UDP 8805 / PFCP (TS 29.244)", desc: "Nouvelles règles dans l'UPF pour le flux voix (QFI 2).",
        params: { PFCP: { "Message Type": "52", "Create PDR (UL)": "PDI : interface access, F-TEID de la session, QFI 2, SDF RTP → FAR 1, QER 2", "Create PDR (DL)": "PDI : interface core, SDF 10.80.1.5:30020 → " + UE5_IMS_IP + " → FAR 2, QER 2", "Create QER": "QER 2 : QFI 2, GBR / MBR 49 kbit/s" } } }),
      st("UPF", "SMF", "PFCP SESSION MODIFICATION RESPONSE", { iface: "N4 (PFCP)", proto: "PFCP", stack: "PFCP", desc: "Règles installées.", params: { PFCP: { "Message Type": "53", "Cause": "1 – Request accepted" } } }),
      sbi("SMF", "AMF", "Namf_Communication_N1N2MessageTransfer", { iface: "N11", desc: "Le SMF envoie le message NAS au UE (N1) et la demande de ressources au gNodeB (N2).",
        params: { HTTP2: { ":method": "POST", ":path": "/namf-comm/v1/ue-contexts/" + SUPI + "/n1-n2-messages" }, "N1 (5GSM)": "PDU Session Modification Command : QoS rule QRI 2 (filtres RTP), QoS flow QFI 2 (5QI 1, GFBR 49 kbit/s)", "N2 (NGAP)": "PDU Session Resource Modify Request Transfer : QoS Flow Add QFI 2, 5QI 1, GFBR/MFBR 49 kbit/s, ARP 2" } }),
      sbi("AMF", "SMF", "200 OK", { iface: "N11", desc: "Transfert accepté par l'AMF.", params: { HTTP2: { ":status": "200", "cause": "N1_N2_TRANSFER_INITIATED" } } }),
      st("AMF", "GNB", "NGAP PDU SESSION RESOURCE MODIFY REQUEST", { id: "ngap-modify", iface: "N2 (NGAP)", proto: "NGAP", stack: "SCTP / NGAP (TS 38.413)", desc: "Le gNodeB doit ajouter le QoS Flow garanti QFI 2 à la PDU Session ims.",
        params: { NGAP: { "Procedure Code": "26 (PDUSessionResourceModify)", "PDU Session ID": "2 (ims)", "QoS Flow Add or Modify Request": "QFI 2, 5QI 1, GFBR 49 kbit/s", "NAS-PDU": "PDU Session Modification Command" } } }),
    ];
  }

  /* =================================================================
   * 5G — Initial Registration (SUCI, 5G-AKA, UDM/UDR, AM Policy)
   * ================================================================= */
  SIM.workflows.push({
    id: "5g-reg", gen: "5G", topo: "5G", category: "Mobilité & Sécurité",
    title: "5G Initial Registration — SUCI, 5G-AKA (AUSF/UDM), UECM, SDM, AM Policy",
    description: "Enregistrement initial sur le cœur 5G : le UE envoie son identité chiffrée (SUCI), l'AMF découvre l'AUSF par le NRF, l'UDM déchiffre le SUCI (SIDF) et produit le vecteur 5G-AKA. Le réseau de rattachement vérifie lui-même RES* (confirmation AUSF). Puis sécurité NAS, enregistrement de l'AMF à l'UDM (UECM), lecture du profil (SDM), politique d'accès (PCF) et Registration Accept avec un 5G-GUTI.",
    nodes: ["UE", "GNB", "AMF", "NRF", "AUSF", "UDM", "UDR", "PCF"],
    steps: [
      st("UE", "GNB", "RRC SETUP REQUEST", { iface: "NR-Uu (SRB0)", proto: "RRC", stack: "RRC (TS 38.331)", desc: "Après l'accès aléatoire, le UE demande une connexion RRC.", params: { RRC: { "ue-Identity": "randomValue (39 bits)", "establishmentCause": "mo-Signalling" } } }),
      st("GNB", "UE", "RRC SETUP", { iface: "NR-Uu", proto: "RRC", stack: "RRC", desc: "SRB1 configuré.", params: { RRC: { "radioBearerConfig": "SRB1", "masterCellGroup": "C-RNTI 0x51A3, BWP initial" } } }),
      st("UE", "GNB", "RRC SETUP COMPLETE [Registration Request]", { iface: "NR-Uu (SRB1)", proto: "RRC", stack: "RRC / NAS 5GMM", desc: "Le Registration Request voyage dans le conteneur NAS.", params: { RRC: { "selectedPLMN-Identity": "1 (001-01)", "registeredAMF": "Absent (premier enregistrement)", "dedicatedNAS-Message": "Registration Request" } } }),
      st("GNB", "AMF", "NGAP INITIAL UE MESSAGE [Registration Request]", { id: "reg-req-5g", iface: "N2 (NGAP)", proto: "NGAP", stack: "SCTP / NGAP (TS 38.413) / 5GMM (TS 24.501)", desc: "Le gNodeB choisit une AMF. Le SUPI n'apparaît jamais en clair : seul le SUCI est transmis.",
        params: { NGAP: { "Procedure Code": "15 (InitialUEMessage)", "RAN-UE-NGAP-ID": "1", "User Location Information": "NR-CGI 001-01-0x000A1B2C1, TAI 001-01-0x000101", "RRC-Establishment-Cause": "mo-Signalling" },
          "NAS-5GMM": { "5GS Registration Type": "Initial registration (1), FOR = 1", "ngKSI": "7 (aucune clé)", "5GS Mobile Identity": { "Type": "SUCI", "SUPI format": "IMSI", "Home network": "001-01", "Routing indicator": "0000", "Protection scheme": "Profil A — ECIES X25519 (1)", "Home network public key id": "1", "Scheme output": "clé éphémère ‖ MSIN chiffré ‖ MAC" }, "UE Security Capability": "5G-EA0/1/2, 5G-IA1/2, EEA0/1/2, EIA1/2", "Requested NSSAI": "SST 1 (eMBB)", "5GS Update Type": "N1 mode, S1 mode supporté" } } }),
      sbi("AMF", "NRF", "Nnrf_NFDiscovery (AUSF)", { iface: "Nnrf", desc: "L'AMF cherche une AUSF capable de servir ce routing indicator.", params: { HTTP2: { ":method": "GET", ":path": "/nnrf-disc/v1/nf-instances?target-nf-type=AUSF&requester-nf-type=AMF&routing-indicator=0000" } } }),
      sbi("NRF", "AMF", "200 OK (NF profiles)", { iface: "Nnrf", desc: "Profil de l'AUSF retourné.", params: { HTTP2: { ":status": "200" }, "SearchResult": { "nfInstances": "ausf01 — 10.100.0.21, nfStatus REGISTERED", "validityPeriod": "3600 s" } } }),
      sbi("AMF", "AUSF", "Nausf_UEAuthentication_Authenticate", { iface: "N12 (Nausf)", desc: "La SEAF (dans l'AMF) demande l'authentification pour son réseau de service.",
        params: { HTTP2: { ":method": "POST", ":path": "/nausf-auth/v1/ue-authentications" }, "AuthenticationInfo": { "supiOrSuci": SUCI, "servingNetworkName": SNN } } }),
      sbi("AUSF", "UDM", "Nudm_UEAuthentication_Get", { iface: "N13 (Nudm)", desc: "L'AUSF demande un vecteur à l'UDM.",
        params: { HTTP2: { ":method": "POST", ":path": "/nudm-ueau/v1/" + "suci-0-001-01-0000-1-1-…" + "/security-information/generate-auth-data" }, "AuthenticationInfoRequest": { "servingNetworkName": SNN, "ausfInstanceId": "ausf01" } } }),
      self("UDM", "UDM : SIDF déchiffre le SUCI → SUPI", "Avec sa clé privée de réseau (profil A), la fonction SIDF retrouve le SUPI.", { params: { SIDF: { "Entrée": "SUCI (profil A)", "Sortie": SUPI } } }),
      sbi("UDM", "UDR", "Nudr_DataRepository_Query (authentication-subscription)", { iface: "N35 (Nudr)", desc: "Lecture des données d'authentification.", params: { HTTP2: { ":method": "GET", ":path": "/nudr-dr/v2/subscription-data/" + SUPI + "/authentication-data/authentication-subscription" } } }),
      sbi("UDR", "UDM", "200 OK", { iface: "N35 (Nudr)", desc: "Méthode d'authentification et état du SQN.", params: { HTTP2: { ":status": "200" }, "AuthenticationSubscription": { "authenticationMethod": "5G_AKA", "algorithmId": "MILENAGE", "sequenceNumber.sqn": "0000000004A1" } } }),
      self("UDM", "UDM / ARPF : génération du 5G HE AV", "L'ARPF calcule RAND, AUTN, XRES* (lié au nom du réseau de service) et KAUSF.", { params: { ARPF: { "5G HE AV": "RAND, AUTN, XRES*, KAUSF", "XRES*": "KDF(CK‖IK, SNN, RAND, XRES)" } } }),
      sbi("UDM", "AUSF", "200 OK (5G HE AV)", { iface: "N13 (Nudm)", desc: "Vecteur et SUPI remis à l'AUSF.", params: { HTTP2: { ":status": "200" }, "AuthenticationInfoResult": { "authType": "5G_AKA", "authenticationVector": "rand, autn, xresStar, kausf", "supi": SUPI } } }),
      self("AUSF", "AUSF : HXRES* et KSEAF", "L'AUSF garde XRES* et ne transmet que son empreinte HXRES* : le réseau visité ne peut pas conclure seul.", { params: { AUSF: { "HXRES*": "SHA-256(RAND ‖ XRES*) (16 o. de poids faible)", "KSEAF": "KDF(KAUSF, SNN)", "Conservés": "XRES*, KSEAF" } } }),
      sbi("AUSF", "AMF", "201 Created (5G SE AV)", { iface: "N12 (Nausf)", desc: "Vecteur de réseau de service : RAND, AUTN, HXRES*.", params: { HTTP2: { ":status": "201", "location": "/nausf-auth/v1/ue-authentications/ctx-5a1" }, "UEAuthenticationCtx": { "authType": "5G_AKA", "5gAuthData": "rand, autn, hxresStar", "_links": "5g-aka-confirmation" } } }),
      nas5("AMF", "UE", "AUTHENTICATION REQUEST", { desc: "Challenge 5G-AKA.", params: { "NAS-5GMM": { "ngKSI": "0", "ABBA": "0x0000", "Authentication parameter RAND": "0x5B2E…", "Authentication parameter AUTN": "0x8F31…" } } }),
      nas5("UE", "AMF", "AUTHENTICATION RESPONSE", { id: "auth-resp-5g", desc: "La USIM vérifie AUTN (réseau authentique, SQN frais) ; le ME calcule RES* avec le nom du réseau de service.", params: { "NAS-5GMM": { "Authentication response parameter": "RES* (16 o.)" } } }),
      self("AMF", "SEAF : HRES* = HXRES* ✔", "Contrôle local par l'AMF avant la confirmation par le réseau de rattachement.", { params: { SEAF: { "HRES*": "SHA-256(RAND ‖ RES*)", "Résultat": "Égal à HXRES*" } } }),
      sbi("AMF", "AUSF", "Nausf_UEAuthentication (5g-aka-confirmation)", { iface: "N12 (Nausf)", desc: "RES* est transmis au réseau de rattachement.", params: { HTTP2: { ":method": "PUT", ":path": "/nausf-auth/v1/ue-authentications/ctx-5a1/5g-aka-confirmation" }, "ConfirmationData": { "resStar": "RES*" } } }),
      sbi("AUSF", "AMF", "200 OK (AUTHENTICATION_SUCCESS)", { iface: "N12 (Nausf)", desc: "RES* = XRES* : l'AUSF confirme, livre le SUPI et KSEAF.", params: { HTTP2: { ":status": "200" }, "ConfirmationDataResponse": { "authResult": "AUTHENTICATION_SUCCESS", "supi": SUPI, "kseaf": "KSEAF (32 o.)" } } }),
      nas5("AMF", "UE", "SECURITY MODE COMMAND", { desc: "KAMF dérivée de KSEAF ; activation du chiffrement et de l'intégrité NAS.", params: { "NAS-5GMM": { "Selected NAS security algorithms": "5G-EA2 (128-NEA2) / 5G-IA2 (128-NIA2)", "ngKSI": "0", "Replayed UE security capabilities": "5G-EA0/1/2, 5G-IA1/2", "IMEISV request": "Requested", "Additional 5G security information": "RINMR = 1 (renvoyer le Registration Request complet)" } } }),
      nas5("UE", "AMF", "SECURITY MODE COMPLETE", { desc: "Le UE renvoie, chiffré, le Registration Request complet et son PEI.", params: { "NAS-5GMM": { "IMEISV (PEI)": "3520990017614823", "NAS message container": "Registration Request complet (capacités, NSSAI, statut des PDU Sessions)" } } }),
      sbi("AMF", "UDM", "Nudm_UECM_Registration", { iface: "N8 (Nudm)", desc: "L'AMF s'enregistre comme AMF servante.", params: { HTTP2: { ":method": "PUT", ":path": "/nudm-uecm/v1/" + SUPI + "/registrations/amf-3gpp-access" }, "Amf3GppAccessRegistration": { "amfInstanceId": "amf01", "guami": "001-01 / Region 0x01 / Set 0x001 / Pointer 0", "ratType": "NR", "deregCallbackUri": "https://amf01/…/dereg-notify", "imsVoPs": "HOMOGENEOUS_SUPPORT" } } }),
      sbi("UDM", "AMF", "201 Created", { iface: "N8 (Nudm)", desc: "Enregistrement accepté.", params: { HTTP2: { ":status": "201" } } }),
      sbi("AMF", "UDM", "Nudm_SDM_Get (am-data, smf-select-data)", { iface: "N8 (Nudm)", desc: "Lecture des données d'accès et de mobilité.", params: { HTTP2: { ":method": "GET", ":path": "/nudm-sdm/v2/" + SUPI + "?dataset-names=AM,SMF_SEL,UEC_SMF" } } }),
      sbi("UDM", "UDR", "Nudr_DataRepository_Query (provisioned-data)", { iface: "N35 (Nudr)", desc: "L'UDM lit le profil dans l'UDR.", params: { HTTP2: { ":method": "GET", ":path": "/nudr-dr/v2/subscription-data/" + SUPI + "/001010/provisioned-data/am-data" } } }),
      sbi("UDR", "UDM", "200 OK", { iface: "N35 (Nudr)", desc: "Profil retourné.", params: { HTTP2: { ":status": "200" } } }),
      sbi("UDM", "AMF", "200 OK (données d'abonnement)", { iface: "N8 (Nudm)", desc: "Profil AM et sélection du SMF.", params: { HTTP2: { ":status": "200" }, "AccessAndMobilitySubscriptionData": { "gpsis": "msisdn-99970112233", "subscribedUeAmbr": "200 Mbps / 500 Mbps", "nssai": "défaut SST 1", "ratRestrictions": "aucune" }, "SmfSelectionSubscriptionData": "SST 1 : DNN internet, ims" } }),
      sbi("AMF", "UDM", "Nudm_SDM_Subscribe", { iface: "N8 (Nudm)", desc: "L'AMF s'abonne aux modifications du profil.", params: { HTTP2: { ":method": "POST", ":path": "/nudm-sdm/v2/" + SUPI + "/sdm-subscriptions", ":status (réponse)": "201 Created" } } }),
      sbi("AMF", "PCF", "Npcf_AMPolicyControl_Create", { iface: "N15 (Npcf)", desc: "Politique d'accès et de mobilité.", params: { HTTP2: { ":method": "POST", ":path": "/npcf-am-policy-control/v1/policies" }, "PolicyAssociationRequest": { "supi": SUPI, "ratType": "NR", "servingPlmn": "001-01" } } }),
      sbi("PCF", "AMF", "201 Created (politique AM)", { iface: "N15 (Npcf)", desc: "Restrictions de zone et priorité de sélection de fréquences.", params: { HTTP2: { ":status": "201" }, "PolicyAssociation": { "rfsp": "1", "servAreaRes": "aucune" } } }),
      st("AMF", "GNB", "NGAP INITIAL CONTEXT SETUP REQUEST [Registration Accept]", { iface: "N2 (NGAP)", proto: "NGAP", stack: "NGAP / 5GMM", desc: "Contexte UE créé dans le gNodeB (clé KgNB) et Registration Accept transporté.",
        params: { NGAP: { "Procedure Code": "14 (InitialContextSetup)", "GUAMI": "001-01 / 0x01 / 0x001 / 0", "Allowed NSSAI": "SST 1", "UE Security Capabilities": "NEA2 / NIA2", "Security Key": "KgNB (256 bits)" },
          "NAS-5GMM": { "Message": "Registration Accept", "5GS registration result": "3GPP access", "5G-GUTI": GUTI5, "TAI list": "001-01-0x000101, 0x000102", "Allowed NSSAI": "SST 1", "5GS network feature support": "IMS VoPS 3GPP = 1, EMC = 1, IWK N26 supporté", "T3512": "54 min" } } }),
      st("GNB", "UE", "RRC SECURITY MODE COMMAND / COMPLETE", { iface: "NR-Uu", proto: "RRC", stack: "RRC", desc: "Sécurité AS : clés RRC et UP dérivées de KgNB.", params: { RRC: { "securityAlgorithmConfig": "nea2 / nia2" } } }),
      st("GNB", "UE", "RRC RECONFIGURATION [Registration Accept]", { iface: "NR-Uu", proto: "RRC", stack: "RRC", desc: "Configuration radio complète et livraison du NAS.", params: { RRC: { "dedicatedNAS-MessageList": "Registration Accept", "measConfig": "mesures NR et LTE" } } }),
      st("UE", "GNB", "RRC RECONFIGURATION COMPLETE", { iface: "NR-Uu", proto: "RRC", stack: "RRC", desc: "Configuration appliquée.", params: { RRC: { "rrc-TransactionIdentifier": "1" } } }),
      st("GNB", "AMF", "NGAP INITIAL CONTEXT SETUP RESPONSE", { iface: "N2 (NGAP)", proto: "NGAP", stack: "NGAP", desc: "Contexte UE actif.", params: { NGAP: { "AMF-UE-NGAP-ID": "4097", "RAN-UE-NGAP-ID": "1" } } }),
      nas5("UE", "AMF", "REGISTRATION COMPLETE", { desc: "Le UE accuse réception du 5G-GUTI : il est en 5GMM-REGISTERED.", params: { "NAS-5GMM": { "Message": "Registration Complete" } } }),
    ],
  });

  /* =================================================================
   * 5G — PDU Session Establishment
   * ================================================================= */
  SIM.workflows.push({
    id: "5g-pdu", gen: "5G", topo: "5G", category: "Service Data",
    title: "PDU Session Establishment — Nsmf, N4/PFCP, QoS Flow 5QI 9",
    description: "Le UE demande une PDU Session vers le DNN internet. L'AMF sélectionne un SMF (NRF) ; le SMF lit les données de session (UDM), obtient la politique (PCF), installe les règles PDR/FAR/QER dans l'UPF (PFCP), puis fait établir les ressources par le gNodeB (N1N2MessageTransfer). La réponse du gNodeB fournit le tunnel descendant, que le SMF transmet à l'UPF.",
    nodes: ["UE", "GNB", "AMF", "NRF", "SMF", "UDM", "PCF", "UPF", "DN"],
    steps: [
      st("UE", "AMF", "UL NAS TRANSPORT [PDU SESSION ESTABLISHMENT REQUEST]", { id: "pdu-req", iface: "NR-Uu / N2", proto: "NAS-5GSM", stack: "RRC / NGAP Uplink NAS Transport / 5GMM (UL NAS Transport) / 5GSM",
        desc: "Le message 5GSM est encapsulé dans un message 5GMM ; l'AMF ne lit que l'enveloppe (DNN, S-NSSAI, ID de session).",
        params: { "NAS-5GMM": { "Message": "UL NAS Transport", "Payload container type": "N1 SM information", "PDU session ID": "1", "Request type": "Initial request", "S-NSSAI": "SST 1", "DNN": "internet" }, "NAS-5GSM": { "Message": "PDU Session Establishment Request", "PTI": "1", "PDU session type": "IPv4", "SSC mode": "1", "Integrity protection maximum data rate": "Full data rate" } } }),
      sbi("AMF", "NRF", "Nnrf_NFDiscovery (SMF)", { iface: "Nnrf", desc: "Recherche d'un SMF pour le DNN et la tranche.", params: { HTTP2: { ":method": "GET", ":path": "/nnrf-disc/v1/nf-instances?target-nf-type=SMF&requester-nf-type=AMF&dnn=internet&snssais=[{\"sst\":1}]" } } }),
      sbi("NRF", "AMF", "200 OK (smf01)", { iface: "Nnrf", desc: "SMF sélectionné.", params: { "SearchResult": { "nfInstances": "smf01 — 10.100.0.31" } } }),
      sbi("AMF", "SMF", "Nsmf_PDUSession_CreateSMContext", { iface: "N11 (Nsmf)", desc: "Création du contexte de session dans le SMF, avec le message N1 du UE.",
        params: { HTTP2: { ":method": "POST", ":path": "/nsmf-pdusession/v1/sm-contexts", "Content-Type": "multipart/related (JSON + N1 SM)" }, "SmContextCreateData": { "supi": SUPI, "pei": "imeisv-3520990017614823", "gpsi": "msisdn-99970112233", "pduSessionId": "1", "dnn": "internet", "sNssai": "SST 1", "servingNfId": "amf01", "anType": "3GPP_ACCESS", "ratType": "NR", "n1SmMsg": "PDU Session Establishment Request" } } }),
      sbi("SMF", "UDM", "Nudm_SDM_Get (sm-data)", { iface: "N10 (Nudm)", desc: "Données de session souscrites pour ce DNN.", params: { HTTP2: { ":method": "GET", ":path": "/nudm-sdm/v2/" + SUPI + "/sm-data?dnn=internet&single-nssai={\"sst\":1}" } } }),
      sbi("UDM", "SMF", "200 OK (sm-data)", { iface: "N10 (Nudm)", desc: "Profil de session.", params: { "SessionManagementSubscriptionData": { "dnnConfigurations.internet": { "pduSessionTypes": "IPV4 (défaut)", "sscModes": "SSC_MODE_1", "5gQosProfile": "5QI 9, ARP 8", "sessionAmbr": "100 Mbps / 200 Mbps" } } } }),
      sbi("SMF", "AMF", "201 Created (smContextRef)", { iface: "N11 (Nsmf)", desc: "Contexte créé ; la suite se fait de façon asynchrone.", params: { HTTP2: { ":status": "201", "location": "/nsmf-pdusession/v1/sm-contexts/smc-0001" } } }),
      sbi("SMF", "PCF", "Npcf_SMPolicyControl_Create", { iface: "N7 (Npcf)", desc: "Demande de la politique de session.", params: { HTTP2: { ":method": "POST", ":path": "/npcf-smpolicycontrol/v1/sm-policies" }, "SmPolicyContextData": { "supi": SUPI, "pduSessionId": "1", "dnn": "internet", "ipv4Address": "10.47.0.5", "subsSessAmbr": "100 / 200 Mbps", "subsDefQos": "5QI 9, ARP 8" } } }),
      sbi("PCF", "SMF", "201 Created (SmPolicyDecision)", { iface: "N7 (Npcf)", desc: "Règles de session autorisées.", params: { "SmPolicyDecision": { "sessRules": "authSessAmbr 100 / 200 Mbps, authDefQos 5QI 9 ARP 8", "pccRules": "default : flowInfos permit out ip from any to any, 5QI 9", "chgDecs": "online : non, offline : oui" } } }),
      self("SMF", "SMF : sélection de l'UPF, adresse IP", "UPF choisi selon le DNN et la localisation ; adresse IPv4 allouée dans le pool internet.", { id: "upf-select", params: { SMF: { "UPF": "upf01 (N4 10.110.0.1)", "Adresse UE": "10.47.0.5", "QoS Flow": "QFI 1 → 5QI 9 (non garanti)" } } }),
      st("SMF", "UPF", "PFCP SESSION ESTABLISHMENT REQUEST", { id: "pfcp-est-req", iface: "N4 (PFCP)", proto: "PFCP", stack: "UDP 8805 / PFCP (TS 29.244)", desc: "Création des règles de détection et d'acheminement. Le tunnel descendant est encore inconnu.",
        params: { PFCP: { "Message Type": "50", "CP F-SEID": "0x0000000000000A01 @ 10.100.0.31", "Create PDR 1 (UL)": "Source interface Access, F-TEID CHOOSE (allocation par l'UPF), QFI 1 → FAR 1", "Create PDR 2 (DL)": "Source interface Core, UE IP 10.47.0.5 → FAR 2", "Create FAR 1": "FORW → Core (N6)", "Create FAR 2": "BUFF (en attente du tunnel gNodeB)", "Create QER": "QFI 1, Session-AMBR 100 / 200 Mbit/s", "Create URR": "Volume, rapport toutes les 60 min" } } }),
      st("UPF", "SMF", "PFCP SESSION ESTABLISHMENT RESPONSE", { id: "pfcp-est-rsp", iface: "N4 (PFCP)", proto: "PFCP", stack: "PFCP", desc: "L'UPF fournit son F-TEID N3 montant.", params: { PFCP: { "Message Type": "51", "Cause": "1 – Request accepted", "UP F-SEID": "0x00000000000B0001", "Created PDR": "PDR 1 : F-TEID 0x0000E001 @ 10.110.0.2" } } }),
      sbi("SMF", "AMF", "Namf_Communication_N1N2MessageTransfer", { iface: "N11", desc: "N1 vers le UE (Accept) et N2 vers le gNodeB (ressources).",
        params: { HTTP2: { ":method": "POST", ":path": "/namf-comm/v1/ue-contexts/" + SUPI + "/n1-n2-messages" }, "N2 (PDU Session Resource Setup Request Transfer)": { "UL NG-U UP TNL Information": "10.110.0.2, TEID 0x0000E001", "PDU Session Type": "ipv4", "QoS Flow Setup Request": "QFI 1, 5QI 9, ARP 8", "PDU Session Aggregate Maximum Bit Rate": "100 / 200 Mbit/s" }, "N1 (PDU Session Establishment Accept)": "voir message NGAP suivant" } }),
      sbi("AMF", "SMF", "200 OK", { iface: "N11", desc: "Message pris en charge.", params: { "cause": "N1_N2_TRANSFER_INITIATED" } }),
      st("AMF", "GNB", "NGAP PDU SESSION RESOURCE SETUP REQUEST [PDU Session Establishment Accept]", { iface: "N2 (NGAP)", proto: "NGAP", stack: "NGAP / 5GSM", desc: "Le gNodeB doit établir les ressources radio du QoS Flow 1.",
        params: { NGAP: { "Procedure Code": "29 (PDUSessionResourceSetup)", "PDU Session ID": "1", "S-NSSAI": "SST 1", "Transfer": "UL tunnel UPF, QFI 1 (5QI 9)" },
          "NAS-5GSM": { "Message": "PDU Session Establishment Accept", "Selected PDU session type": "IPv4", "Authorized QoS rules": "QRI 1, règle par défaut, filtre « match-all » → QFI 1", "Session-AMBR": "100 / 200 Mbit/s", "PDU address": "IPv4 10.47.0.5", "DNN": "internet", "Authorized QoS flow descriptions": "QFI 1 : 5QI 9" } } }),
      st("GNB", "UE", "RRC RECONFIGURATION", { iface: "NR-Uu", proto: "RRC", stack: "RRC", desc: "Création du DRB et de la correspondance SDAP QFI → DRB.", params: { RRC: { "drb-ToAddModList": "DRB 1, PDCP 18 bits", "sdap-Config": "PDU session 1, defaultDRB = true, mappedQoS-FlowsToAdd QFI 1", "dedicatedNAS-MessageList": "PDU Session Establishment Accept" } } }),
      st("UE", "GNB", "RRC RECONFIGURATION COMPLETE", { iface: "NR-Uu", proto: "RRC", stack: "RRC", desc: "DRB prêt.", params: { RRC: { "rrc-TransactionIdentifier": "2" } } }),
      st("GNB", "AMF", "NGAP PDU SESSION RESOURCE SETUP RESPONSE", { iface: "N2 (NGAP)", proto: "NGAP", stack: "NGAP", desc: "Le gNodeB fournit son F-TEID N3 descendant.", params: { NGAP: { "PDU Session Resource Setup Response Transfer": { "DL NG-U UP TNL Information": "10.120.0.5, TEID 0x00B00001", "QoS Flow per TNL": "QFI 1 accepté" } } } }),
      sbi("AMF", "SMF", "Nsmf_PDUSession_UpdateSMContext", { iface: "N11 (Nsmf)", desc: "L'AMF transmet l'information N2 du gNodeB au SMF.", params: { HTTP2: { ":method": "POST", ":path": "/nsmf-pdusession/v1/sm-contexts/smc-0001/modify" }, "SmContextUpdateData": { "n2SmInfoType": "PDU_RES_SETUP_RSP", "n2SmInfo": "DL tunnel 10.120.0.5 / 0x00B00001" } } }),
      st("SMF", "UPF", "PFCP SESSION MODIFICATION REQUEST", { iface: "N4 (PFCP)", proto: "PFCP", stack: "PFCP", desc: "Le FAR descendant passe en acheminement vers le gNodeB.", params: { PFCP: { "Message Type": "52", "Update FAR 2": "Apply Action FORW, Outer Header Creation GTP-U/UDP/IPv4, TEID 0x00B00001 @ 10.120.0.5" } } }),
      st("UPF", "SMF", "PFCP SESSION MODIFICATION RESPONSE", { iface: "N4 (PFCP)", proto: "PFCP", stack: "PFCP", desc: "Tunnel N3 complet dans les deux sens.", params: { PFCP: { "Message Type": "53", "Cause": "1 – Request accepted" } } }),
      sbi("SMF", "AMF", "200 OK (UpdateSMContext)", { iface: "N11 (Nsmf)", desc: "Session active.", params: { HTTP2: { ":status": "200" }, "upCnxState": "ACTIVATED" } }),
      st("UE", "DN", "Trafic IP — QoS Flow QFI 1 (5QI 9)", { iface: "NR-Uu ↔ N3 (GTP-U) ↔ N6", proto: "GTPU", stack: "SDAP / PDCP — GTP-U UDP 2152 (PDU Session Container QFI 1)", path: ["UE", "GNB", "UPF", "DN"],
        desc: "Le UE (10.47.0.5) dispose de la connectivité ; l'UPF applique les PDR, FAR et QER installés.", params: { "GTP-U": { "UL": "TEID 0x0000E001 (UPF)", "DL": "TEID 0x00B00001 (gNodeB)", "Extension": "PDU Session Container, QFI 1" } } }),
    ],
  });

  /* =================================================================
   * 5G — VoNR : appel sortant (QoS Flow 5QI 1)
   * ================================================================= */
  SIM.workflows.push({
    id: "5g-vonr", gen: "5G", topo: "5G", category: "Service Voix (IMS)",
    title: "VoNR — Appel sortant sur 5G NR (N5, N7, PFCP, QoS Flow 5QI 1)",
    description: "Le UE, enregistré à l'IMS par sa PDU Session ims (5QI 5), appelle un abonné fixe. À la réception de la réponse SDP, le P-CSCF sollicite le PCF (N5) qui pousse une règle PCC au SMF (N7). Le SMF installe le flux voix dans l'UPF (PFCP) et fait ajouter par le gNodeB un QoS Flow garanti 5QI 1 (PDU Session Modification). L'appelé ne sonne qu'après la réservation des ressources (préconditions, COT).",
    nodes: ["UE", "GNB", "AMF", "SMF", "PCF", "UPF", "PCSCF", "SCSCF", "MGCF", "PSTN"],
    steps: [].concat(
      [self("UE", "Contexte : enregistré 5GS et IMS", "PDU Session 1 (internet, 5QI 9) et PDU Session 2 (ims, 5QI 5) actives ; enregistré à l'IMS. L'usager compose le " + ID.B_NUM + ".", { params: { UE: { "5GMM": "REGISTERED, CM-CONNECTED", "PDU Sessions": "1 internet (QFI 1), 2 ims (QFI 1, 5QI 5)", "IMS": "Enregistré" } } })],
      imsMoTete5g("3GPP-NR-FDD; utran-cell-id-3gpp=00101000101000A1B2C1"),
      [
        st("GNB", "UE", "RRC RECONFIGURATION", { iface: "NR-Uu", proto: "RRC", stack: "RRC", desc: "DRB voix : RLC non acquitté, ROHC, SDAP QFI 2 → DRB 3.", params: { RRC: { "drb-ToAddModList": "DRB 3, RLC UM, ROHC profils 0x0001 / 0x0002", "sdap-Config": "PDU session 2, mappedQoS-FlowsToAdd QFI 2", "dedicatedNAS-MessageList": "PDU Session Modification Command" } } }),
        st("UE", "GNB", "RRC RECONFIGURATION COMPLETE", { iface: "NR-Uu", proto: "RRC", stack: "RRC", desc: "DRB voix prêt.", params: { RRC: { "rrc-TransactionIdentifier": "3" } } }),
        st("GNB", "AMF", "NGAP PDU SESSION RESOURCE MODIFY RESPONSE", { iface: "N2 (NGAP)", proto: "NGAP", stack: "NGAP", desc: "QoS Flow 2 établi.", params: { NGAP: { "QoS Flow Add or Modify Response List": "QFI 2" } } }),
        sbi("AMF", "SMF", "Nsmf_PDUSession_UpdateSMContext (N2)", { iface: "N11 (Nsmf)", desc: "Résultat N2 remis au SMF.", params: { "n2SmInfoType": "PDU_RES_MOD_RSP" } }),
        st("UE", "SMF", "PDU SESSION MODIFICATION COMPLETE", { iface: "NR-Uu / N2 / N11", proto: "NAS-5GSM", stack: "UL NAS Transport (5GMM) / 5GSM, relayé par l'AMF (UpdateSMContext N1)", path: ["UE", "GNB", "AMF", "SMF"], desc: "Le UE confirme la nouvelle règle QoS.", params: { "NAS-5GSM": { "PDU session ID": "2", "PTI": "0" } } }),
        sbi("SMF", "PCF", "Npcf_SMPolicyControl_Update (ressources allouées)", { iface: "N7 (Npcf)", desc: "Le SMF signale que la règle voix est active ; le PCF en informe le P-CSCF.", params: { "ruleReports": "voice-1 : ACTIVE" } }),
        gm5("PCSCF", "UE", "SIP 183 Session Progress", { desc: "Le UE reçoit la réponse SDP ; son QoS Flow 5QI 1 est déjà établi.", params: { SDP: { "m=": "audio 30020 RTP/AVP 116 100" } } }),
        sip5("UE", "MGCF", "SIP PRACK / 200 OK", { desc: "Acquittement fiable du 183.", params: { SIP: { "RAck": "1 1 INVITE" } } }),
        sip5("UE", "MGCF", "SIP UPDATE (préconditions remplies)", { id: "update-5g", desc: "Ressources locales réservées (5QI 1).", params: { SDP: { "Préconditions": "a=curr:qos local sendrecv · a=curr:qos remote sendrecv" } } }),
        st("MGCF", "PSTN", "ISUP COT", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "Continuité confirmée : l'appelé peut sonner.", params: { ISUP: { "CIC": "840", "Continuity Indicators": "Continuity check successful" } } }),
        sip5("MGCF", "UE", "SIP 200 OK (UPDATE)", { desc: "Préconditions satisfaites des deux côtés.", params: { SIP: { "Status-Line": "SIP/2.0 200 OK" } } }),
        st("PSTN", "MGCF", "ISUP ACM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "Le poste de l'appelé sonne.", params: { ISUP: { "CIC": "840" } } }),
        sip5("MGCF", "UE", "SIP 180 Ringing", { desc: "Alerte après l'allocation des ressources.", params: { SIP: { "Status-Line": "SIP/2.0 180 Ringing", "P-Early-Media": "sendonly" } } }),
        st("PSTN", "MGCF", "ISUP ANM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "L'appelé décroche.", params: { ISUP: { "CIC": "840" } } }),
        sip5("MGCF", "UE", "SIP 200 OK (INVITE)", { desc: "Session établie.", params: { SIP: { "Status-Line": "SIP/2.0 200 OK" } } }),
        sip5("UE", "MGCF", "SIP ACK", { desc: "Fin de l'établissement.", params: { SIP: { "CSeq": "1 ACK" } } }),
        st("UE", "PSTN", "Voix RTP AMR-WB — QoS Flow 5QI 1", { iface: "NR-Uu ↔ N3 ↔ Mb ↔ ISUP", proto: "VOICE", stack: "RTP / UDP / IP (ROHC) — G.711 côté PSTN", path: ["UE", "GNB", "UPF", "MGCF", "PSTN"], desc: "Média sur le QoS Flow garanti QFI 2 (5QI 1) de la PDU Session ims.", params: { Média: { "QoS Flow": "QFI 2, 5QI 1, GFBR 49 kbit/s", "Codec": "AMR-WB ↔ G.711 A (IM-MGW)" } } }),
      ]
    ),
  });

  /* =================================================================
   * 5G — EPS Fallback pour la voix IMS (N26) — TS 23.502 §4.13.6.1
   * ================================================================= */
  SIM.workflows.push({
    id: "5g-epsfb", gen: "5G", topo: "5G", category: "Service Voix (IMS)",
    title: "EPS Fallback — l'appel IMS démarre en 5G et s'établit en LTE (N26)",
    description: "Le réseau NR ne porte pas la voix (pas de VoNR). Quand le SMF demande le QoS Flow 5QI 1, le gNodeB le refuse avec l'indication « EPS fallback » et déclenche un handover vers le LTE. L'AMF transfère les contextes à la MME par N26 (les PDU Sessions deviennent des connexions PDN : même SMF+PGW-C, même UPF+PGW-U, même adresse IP). Une fois le UE en LTE, le SMF+PGW-C crée le bearer dédié QCI 1 et l'appel se poursuit en VoLTE.",
    nodes: ["UE", "GNB", "ENB", "AMF", "MME", "SGW", "SMF", "PCF", "UPF", "PCSCF", "SCSCF", "MGCF", "PSTN"],
    steps: [].concat(
      [self("UE", "Contexte : NR sans VoNR, IMS enregistré par la 5GC", "Le réseau annonce IMS VoPS (la voix sera servie via l'EPS). Les PDU Sessions ont reçu des EBI (5 pour internet, 6 pour ims) pour l'interfonctionnement N26.",
        { params: { UE: { "PDU Sessions": "1 internet → EBI 5, 2 ims → EBI 6", "IMS": "Enregistré" }, gNodeB: { "VoNR": "Non supporté → EPS Fallback" } } })],
      imsMoTete5g("3GPP-NR-FDD; utran-cell-id-3gpp=00101000101000A1B2C1"),
      [
        self("GNB", "gNodeB : refus du 5QI 1 → EPS Fallback", "Le gNodeB ne porte pas la voix : il refuse le QoS Flow et prépare un handover vers l'E-UTRAN (mesures LTE disponibles).", { id: "epsfb-decision", params: { gNodeB: { "QoS Flow QFI 2": "Refusé", "Cible": "eNodeB 0x01A2B (LTE, TAC 0x1A2B)" } } }),
        st("GNB", "AMF", "NGAP PDU SESSION RESOURCE MODIFY RESPONSE (échec QFI 2)", { iface: "N2 (NGAP)", proto: "NGAP", stack: "NGAP", desc: "Le refus indique qu'un repli est en cours : le SMF conserve la règle et réessaiera après la mobilité.",
          params: { NGAP: { "QoS Flow Failed to Add or Modify List": "QFI 2", "Cause": "radioNetwork : ims-voice-eps-fallback-or-rat-fallback-triggered" } } }),
        sbi("AMF", "SMF", "Nsmf_PDUSession_UpdateSMContext (échec, repli en cours)", { iface: "N11 (Nsmf)", desc: "Le SMF garde la règle voix en attente.", params: { "n2SmInfoType": "PDU_RES_MOD_RSP", "Résultat": "QFI 2 non établi — EPS fallback" } }),
        st("GNB", "AMF", "NGAP HANDOVER REQUIRED", { iface: "N2 (NGAP)", proto: "NGAP", stack: "NGAP", desc: "Handover inter-système 5GS → EPS.",
          params: { NGAP: { "Procedure Code": "12 (HandoverPreparation)", "Handover Type": "fivegs-to-eps", "Target ID": "Global eNB ID 0x01A2B, TAI 0x1A2B", "Cause": "radioNetwork : ims-voice-eps-fallback-or-rat-fallback-triggered", "Source to Target Transparent Container": "conteneur E-UTRAN" } } }),
        sbi("AMF", "SMF", "Nsmf_PDUSession_Context (retrieve)", { iface: "N11 (Nsmf)", desc: "L'AMF récupère pour chaque PDU Session son équivalent EPS (connexion PDN).", params: { HTTP2: { ":method": "POST", ":path": "/nsmf-pdusession/v1/sm-contexts/smc-0002/retrieve" }, "SmContextRetrieveData": { "targetMmeCap": "non-IP supporté : non" } } }),
        sbi("SMF", "AMF", "200 OK (contexte EPS)", { iface: "N11 (Nsmf)", desc: "Contexte EPS fourni par le SMF+PGW-C.", params: { "SmContext (EPS)": { "APN": "ims", "Default bearer": "EBI 6, QCI 5", "PGW-C S5 F-TEID": "10.100.0.31 / 0x0000C206", "PAA": UE5_IMS_IP } } }),
        st("AMF", "MME", "GTPv2 FORWARD RELOCATION REQUEST", { id: "fwd-reloc", iface: "N26", proto: "GTPC", stack: "UDP 2123 / GTPv2-C (TS 29.274)", desc: "L'AMF transmet à la MME le contexte de mobilité (sécurité mappée) et les connexions PDN.",
          params: { GTPv2: { "Message Type": "133", "IMSI": ID.IMSI, "MM Context": "EPS security context mappé (K'ASME dérivé de KAMF)", "PDN Connections": "internet (EBI 5) et ims (EBI 6), PGW-C = SMF", "Target Identification": "eNB 0x01A2B, TAI 0x1A2B", "F-Container": "Source to Target Transparent Container" } } }),
        st("MME", "SGW", "GTPv2 CREATE SESSION REQUEST", { iface: "S11", proto: "GTPC", stack: "GTPv2-C", desc: "La MME choisit un S-GW ; les sessions restent ancrées au SMF+PGW-C.", params: { GTPv2: { "Message Type": "32", "Bearer Contexts": "EBI 5, EBI 6", "PGW S5/S8 F-TEID": "SMF+PGW-C 10.100.0.31" } } }),
        st("SGW", "MME", "GTPv2 CREATE SESSION RESPONSE", { iface: "S11", proto: "GTPC", stack: "GTPv2-C", desc: "F-TEID S1-U du S-GW.", params: { GTPv2: { "Message Type": "33", "Cause": "16 – Request accepted", "S1-U SGW F-TEID": "0x0000B605 / 0x0000B606 @ 10.50.0.2" } } }),
        st("MME", "ENB", "S1AP HANDOVER REQUEST", { iface: "S1-MME", proto: "S1AP", stack: "S1AP", desc: "Préparation des ressources dans l'eNodeB cible.", params: { S1AP: { "Handover Type": "IntraLTE (depuis 5GS)", "E-RABs To Be Setup": "E-RAB 5 (QCI 9), E-RAB 6 (QCI 5)", "Security Context": "KeNB (NCC 2)" } } }),
        st("ENB", "MME", "S1AP HANDOVER REQUEST ACKNOWLEDGE", { iface: "S1-MME", proto: "S1AP", stack: "S1AP", desc: "Ressources réservées ; commande RRC pour le UE.", params: { S1AP: { "E-RAB Admitted List": "5, 6", "Target to Source Transparent Container": "RRCConnectionReconfiguration (mobilityControlInfo)" } } }),
        st("MME", "AMF", "GTPv2 FORWARD RELOCATION RESPONSE", { iface: "N26", proto: "GTPC", stack: "GTPv2-C", desc: "Préparation terminée côté EPS.", params: { GTPv2: { "Message Type": "134", "Cause": "16 – Request accepted", "F-Container": "Target to Source Transparent Container" } } }),
        st("AMF", "GNB", "NGAP HANDOVER COMMAND", { iface: "N2 (NGAP)", proto: "NGAP", stack: "NGAP", desc: "Ordre de handover.", params: { NGAP: { "Handover Type": "fivegs-to-eps", "Target to Source Transparent Container": "commande RRC E-UTRA" } } }),
        st("GNB", "UE", "RRC MOBILITY FROM NR COMMAND", { iface: "NR-Uu", proto: "RRC", stack: "RRC (TS 38.331)", desc: "Le UE bascule vers la cellule LTE.", params: { RRC: { "targetRAT-Type": "eutra", "targetRAT-MessageContainer": "RRCConnectionReconfiguration (mobilityControlInfo, PCI 211)", "nas-SecurityParamFromNR": "Compteur NAS descendant" } } }),
        st("UE", "ENB", "RRC CONNECTION RECONFIGURATION COMPLETE", { iface: "LTE-Uu", proto: "RRC", stack: "RRC (TS 36.331)", desc: "Le UE est arrivé en LTE.", params: { RRC: { "Message": "Handover Complete" } } }),
        st("ENB", "MME", "S1AP HANDOVER NOTIFY", { iface: "S1-MME", proto: "S1AP", stack: "S1AP", desc: "Arrivée du UE confirmée.", params: { S1AP: { "TAI": "0x1A2B", "EUTRAN-CGI": ID.ECGI } } }),
        st("MME", "AMF", "GTPv2 FORWARD RELOCATION COMPLETE NOTIFICATION / ACK", { iface: "N26", proto: "GTPC", stack: "GTPv2-C", desc: "L'AMF libère le contexte NG du UE.", params: { GTPv2: { "Message Type": "135 / 136" } } }),
        st("MME", "SGW", "GTPv2 MODIFY BEARER REQUEST", { iface: "S11", proto: "GTPC", stack: "GTPv2-C", desc: "F-TEID de l'eNodeB pour les bearers 5 et 6.", params: { GTPv2: { "Message Type": "34", "Bearer Contexts": "EBI 5 et 6, S1-U eNB F-TEID", "RAT Type": "EUTRAN" } } }),
        st("SGW", "SMF", "GTPv2 MODIFY BEARER REQUEST (S5)", { iface: "S5-C", proto: "GTPC", stack: "GTPv2-C", desc: "Le SMF+PGW-C apprend que la session passe par un S-GW.", params: { GTPv2: { "Message Type": "34", "S5/S8-U SGW F-TEID": "0x0000B705 / 0x0000B706 @ 10.50.0.3", "RAT Type": "EUTRAN" } } }),
        st("SMF", "UPF", "PFCP SESSION MODIFICATION REQUEST", { iface: "N4 (PFCP)", proto: "PFCP", stack: "PFCP", desc: "Le chemin descendant bascule du tunnel N3 (gNodeB) vers le tunnel S5-U (S-GW) ; l'adresse IP ne change pas.", params: { PFCP: { "Update FAR (DL)": "Outer Header Creation GTP-U → S-GW 10.50.0.3 TEID 0x0000B706", "Interface": "S5/S8-U" } } }),
        st("UPF", "SMF", "PFCP SESSION MODIFICATION RESPONSE", { iface: "N4 (PFCP)", proto: "PFCP", stack: "PFCP", desc: "Basculé.", params: { PFCP: { "Cause": "1 – Request accepted" } } }),
        st("SMF", "SGW", "GTPv2 MODIFY BEARER RESPONSE (S5)", { iface: "S5-C", proto: "GTPC", stack: "GTPv2-C", desc: "Session confirmée en EPS.", params: { GTPv2: { "Message Type": "35", "Cause": "16 – Request accepted" } } }),
        st("SGW", "MME", "GTPv2 MODIFY BEARER RESPONSE", { iface: "S11", proto: "GTPC", stack: "GTPv2-C", desc: "Chemin complet en LTE.", params: { GTPv2: { "Message Type": "35" } } }),
        st("UE", "MME", "TRACKING AREA UPDATE REQUEST / ACCEPT / COMPLETE", { iface: "LTE-Uu / S1-MME", proto: "NAS-EMM", stack: "EMM", desc: "TAU après le changement de système : la MME attribue un GUTI EPS.", params: { "NAS-EMM": { "EPS Update Type": "TA updating", "Old GUTI": "GUTI mappé depuis le 5G-GUTI", "Nouveau GUTI": "001-01 / MMEGI 0x8001 / MMEC 0x01 / M-TMSI 0x6E21F0A4" } } }),
        self("SMF", "SMF+PGW-C : nouvelle tentative de la règle voix", "La règle PCC voix est toujours en attente : en EPS, elle se traduit par un bearer dédié QCI 1.", { params: { "SMF+PGW-C": { "Règle": "voice-1 (5QI 1 → QCI 1)", "Action": "Create Bearer" } } }),
        st("SMF", "SGW", "GTPv2 CREATE BEARER REQUEST", { iface: "S5-C", proto: "GTPC", stack: "GTPv2-C", desc: "Bearer dédié voix lié à la connexion ims.", params: { GTPv2: { "Message Type": "95", "Linked EBI": "6", "Bearer QoS": "QCI 1, GBR 49 kbit/s", "TFT": "RTP " + UE5_IMS_IP + ":49152 ↔ 10.80.1.5:30020" } } }),
        st("SGW", "MME", "GTPv2 CREATE BEARER REQUEST", { iface: "S11", proto: "GTPC", stack: "GTPv2-C", desc: "Relais vers la MME.", params: { GTPv2: { "Message Type": "95" } } }),
        st("MME", "ENB", "S1AP E-RAB SETUP REQUEST [Activate Dedicated EPS Bearer Context Request]", { iface: "S1-MME", proto: "S1AP", stack: "S1AP / ESM", desc: "E-RAB 7 garanti.", params: { S1AP: { "E-RAB ID": "7", "QCI": "1" }, "NAS-ESM": { "EBI": "7", "Linked EBI": "6" } } }),
        st("ENB", "UE", "RRC CONNECTION RECONFIGURATION", { iface: "LTE-Uu", proto: "RRC", stack: "RRC", desc: "DRB voix (RLC UM, ROHC).", params: { RRC: { "drb-ToAddModList": "DRB 3 (EBI 7), RLC UM" } } }),
        st("UE", "ENB", "RRC CONNECTION RECONFIGURATION COMPLETE", { iface: "LTE-Uu", proto: "RRC", stack: "RRC", desc: "DRB voix prêt.", params: { RRC: { "rrc-TransactionIdentifier": "4" } } }),
        st("ENB", "MME", "S1AP E-RAB SETUP RESPONSE + ACTIVATE DEDICATED EPS BEARER CONTEXT ACCEPT", { iface: "S1-MME", proto: "S1AP", stack: "S1AP / ESM", desc: "E-RAB 7 établi et accepté par le UE.", params: { S1AP: { "E-RAB Setup List": "7" } } }),
        st("MME", "SGW", "GTPv2 CREATE BEARER RESPONSE", { iface: "S11", proto: "GTPC", stack: "GTPv2-C", desc: "Bearer confirmé.", params: { GTPv2: { "Message Type": "96", "Cause": "16 – Request accepted" } } }),
        st("SGW", "SMF", "GTPv2 CREATE BEARER RESPONSE", { iface: "S5-C", proto: "GTPC", stack: "GTPv2-C", desc: "Bearer QCI 1 actif ; le SMF+PGW-C installe la règle dans l'UPF+PGW-U et informe le PCF (le P-CSCF est notifié via N5).", params: { GTPv2: { "Message Type": "96", "EBI": "7" } } }),
        st("PCSCF", "UE", "SIP 183 Session Progress", { iface: "Gm (SIP)", proto: "SIP", stack: "SIP / IPsec — bearer ims (EBI 6)", path: ["PCSCF", "UPF", "SGW", "ENB", "UE"], desc: "La signalisation IMS continue sans interruption : même adresse IP, désormais par le LTE.", params: { SDP: { "m=": "audio 30020 RTP/AVP 116 100" }, SIP: { "P-Access-Network-Info (requêtes suivantes)": "3GPP-E-UTRAN-FDD" } } }),
        st("UE", "MGCF", "SIP PRACK / UPDATE (préconditions remplies)", { iface: "Gm / Mw / Mg", proto: "SIP", stack: "SIP", path: ["UE", "ENB", "SGW", "UPF", "PCSCF", "SCSCF", "MGCF"], desc: "Ressources réservées en LTE (QCI 1).", params: { SDP: { "Préconditions": "a=curr:qos local sendrecv · a=curr:qos remote sendrecv" } } }),
        st("MGCF", "PSTN", "ISUP COT puis ACM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "Continuité confirmée, puis l'appelé sonne.", params: { ISUP: { "CIC": "840", "Continuity Indicators": "Continuity check successful" } } }),
        st("MGCF", "UE", "SIP 180 Ringing", { iface: "Mg / Mw / Gm", proto: "SIP", stack: "SIP", path: ["MGCF", "SCSCF", "PCSCF", "UPF", "SGW", "ENB", "UE"], desc: "Alerte après l'allocation des ressources.", params: { SIP: { "Status-Line": "SIP/2.0 180 Ringing" } } }),
        st("MGCF", "UE", "SIP 200 OK (INVITE) — après ISUP ANM", { iface: "Mg / Mw / Gm", proto: "SIP", stack: "SIP", path: ["MGCF", "SCSCF", "PCSCF", "UPF", "SGW", "ENB", "UE"], desc: "L'appelé décroche ; le UE envoie l'ACK.", params: { SIP: { "Status-Line": "SIP/2.0 200 OK" } } }),
        st("UE", "PSTN", "Voix RTP — bearer QCI 1 (VoLTE après EPS Fallback)", { iface: "LTE-Uu ↔ S1-U ↔ S5-U ↔ Mb ↔ ISUP", proto: "VOICE", stack: "RTP AMR-WB ↔ G.711", path: ["UE", "ENB", "SGW", "UPF", "MGCF", "PSTN"], desc: "Appel en VoLTE. À la fin de l'appel, le UE revient en 5G (redirection ou resélection, puis Mobility Registration Update).", params: { Média: { "Bearer": "EBI 7, QCI 1", "Retour 5G": "Après l'appel" } } }),
      ]
    ),
  });

  /* =================================================================
   * 5G — MOBILITÉ, SERVICE REQUEST, DÉSENREGISTREMENT, SMS OVER NAS
   * Références : TS 23.502 (§4.2.2.2.2, 4.2.2.3, 4.2.3.3, 4.9.1, 4.13.3),
   *              38.413 (NGAP), 38.423 (XnAP), 38.331 (RRC), 29.244 (PFCP),
   *              29.518 (Namf), 29.502 (Nsmf), 29.503 (Nudm), 29.540 (Nsmsf), 24.011 (SMS CP/RP)
   * ================================================================= */
  const rrc5 = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ iface: "NR-Uu", proto: "RRC", stack: "PDCP / RRC (TS 38.331)" }, o));
  const ngap = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ iface: "N2 (NGAP)", proto: "NGAP", stack: "SCTP / NGAP (TS 38.413)" }, o));
  const xnap = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ iface: "Xn (XnAP)", proto: "XNAP", stack: "SCTP / XnAP (TS 38.423)" }, o));
  const pfcp = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ iface: "N4 (PFCP)", proto: "PFCP", stack: "UDP 8805 / PFCP (TS 29.244)" }, o));
  const SMC_REF = "/nsmf-pdusession/v1/sm-contexts/smc-0001";
  const N3_UPF = "10.110.0.2, TEID 0x0000E001";
  const N3_GNB = "10.120.0.5, TEID 0x00B00001";
  const N3_GNB_T = "10.120.0.9, TEID 0x00C00001";
  const GUTI5_NEW = "001-01 / AMF Region 0x01 / Set 0x002 / Pointer 0 / 5G-TMSI 0x8B12C44E";
  const STMSI5 = "AMF Set 0x001 / Pointer 0 / 5G-TMSI 0xC0A80117";

  /* -----------------------------------------------------------------
   * 5G — Service Request déclenché par le réseau (données descendantes)
   * ----------------------------------------------------------------- */
  SIM.workflows.push({
    id: "5g-sr", gen: "5G", topo: "5G", category: "Service Data",
    title: "Service Request déclenché par le réseau — paging, réactivation N3 (UE en veille)",
    description: "Le UE est en veille (CM-IDLE) avec une PDU Session dont le tunnel N3 est désactivé. Un paquet arrive de l'Internet : l'UPF le met en mémoire et prévient le SMF (PFCP Session Report). Le SMF demande à l'AMF de joindre le UE, qui est paginé, répond par un Service Request ; le contexte radio et le tunnel N3 sont rétablis et les paquets mémorisés sont remis.",
    nodes: ["UE", "GNB", "AMF", "SMF", "UPF", "DN"],
    steps: [
      st("DN", "UPF", "Paquet IP descendant (vers 10.47.0.5)", { iface: "N6", proto: "GTPU", stack: "IP", path: ["DN", "UPF"], desc: "Un serveur envoie un paquet au UE. Le FAR descendant de la session est en mode BUFF (UE en veille) : l'UPF le garde en mémoire.", params: { UPF: { "PDR": "PDR 2 (DL) : UE IP 10.47.0.5", "FAR 2": "Apply Action BUFF + NOCP (notifier le CP)", "Paquet": "TCP 443 → 10.47.0.5" } } }),
      pfcp("UPF", "SMF", "PFCP SESSION REPORT REQUEST", { id: "sr-report", desc: "Downlink Data Report : l'UPF signale au SMF l'arrivée de données pour une session dont le tunnel est désactivé.", params: { PFCP: { "Message Type": "56", "SEID": "0x0000000000000A01", "Report Type": "DLDR (Downlink Data Report)", "Downlink Data Report": "PDR 2, QFI 1" } } }),
      pfcp("SMF", "UPF", "PFCP SESSION REPORT RESPONSE", { desc: "Le SMF accuse réception ; l'UPF continue de mémoriser les paquets.", params: { PFCP: { "Message Type": "57", "Cause": "1 – Request accepted" } } }),
      sbi("SMF", "AMF", "Namf_Communication_N1N2MessageTransfer", { id: "sr-n1n2", iface: "N11", desc: "Le SMF demande à l'AMF de réactiver la session : information N2 prête pour le gNodeB (tunnel montant de l'UPF, QoS Flow).", params: { HTTP2: { ":method": "POST", ":path": "/namf-comm/v1/ue-contexts/" + SUPI + "/n1-n2-messages" }, "N1N2MessageTransferReqData": { "pduSessionId": "1", "n2InfoContainer": "PDU Session Resource Setup Request Transfer (UL " + N3_UPF + ", QFI 1, 5QI 9)", "arp": "8" } } }),
      sbi("AMF", "SMF", "200 OK (ATTEMPTING_TO_REACH_UE)", { iface: "N11", desc: "Le UE est en veille : l'AMF va le paginer.", params: { HTTP2: { ":status": "200" }, "N1N2MessageTransferRspData": { "cause": "ATTEMPTING_TO_REACH_UE" } } }),
      ngap("AMF", "GNB", "NGAP PAGING", { id: "sr-paging", desc: "Paging envoyé à tous les gNodeB de la zone d'enregistrement (TAI list) du UE.", params: { NGAP: { "Procedure Code": "24 (Paging)", "UE Paging Identity": "5G-S-TMSI : " + STMSI5, "TAI List for Paging": "001-01-0x000101, 0x000102", "Paging Priority": "—" } } }),
      rrc5("GNB", "UE", "RRC PAGING", { desc: "Le gNodeB diffuse le paging sur le canal PCCH ; le UE reconnaît son 5G-S-TMSI.", params: { RRC: { "pagingRecordList": "ng-5G-S-TMSI 0x001 00 C0A80117", "accessType": "non3GPP absent (3GPP)" } } }),
      rrc5("UE", "GNB", "RRC SETUP REQUEST", { desc: "Le UE demande une connexion radio pour répondre au paging.", params: { RRC: { "ue-Identity": "ng-5G-S-TMSI-Part1", "establishmentCause": "mt-Access" } } }),
      rrc5("GNB", "UE", "RRC SETUP", { desc: "Établissement du SRB1.", params: { RRC: { "radioBearerConfig": "SRB1", "masterCellGroup": "configuration de la cellule" } } }),
      rrc5("UE", "GNB", "RRC SETUP COMPLETE [SERVICE REQUEST]", { id: "sr-service-req", desc: "Le Service Request (NAS) est porté par le RRC Setup Complete.", params: { RRC: { "ng-5G-S-TMSI-Part2": "fin de l'identité", "dedicatedNAS-Message": "Service Request" }, "NAS-5GMM": { "Message": "Service Request", "Service type": "Mobile terminated services", "ngKSI": "0", "5G-S-TMSI": STMSI5, "Uplink data status": "PDU session 1", "PDU session status": "PDU session 1 active" } } }),
      ngap("GNB", "AMF", "NGAP INITIAL UE MESSAGE [SERVICE REQUEST]", { desc: "Le gNodeB transmet le message NAS à l'AMF désignée par le 5G-S-TMSI.", params: { NGAP: { "Procedure Code": "15 (InitialUEMessage)", "RAN UE NGAP ID": "71", "User Location Information": "NR CGI 001-01-0x000A1B001, TAI 0x000101", "RRC Establishment Cause": "mt-Access", "5G-S-TMSI": STMSI5 } } }),
      self("AMF", "AMF : vérification de l'intégrité NAS", "Le Service Request est protégé avec le contexte de sécurité NAS en cours (pas de nouvelle authentification).", { params: { AMF: { "Contexte de sécurité": "ngKSI 0, KAMF en cours", "MAC NAS": "valide", "Sessions à réactiver": "PDU session 1" } } }),
      sbi("AMF", "SMF", "Nsmf_PDUSession_UpdateSMContext (ACTIVATING)", { iface: "N11 (Nsmf)", desc: "L'AMF demande au SMF d'activer le plan usager de la session.", params: { HTTP2: { ":method": "POST", ":path": SMC_REF + "/modify" }, "SmContextUpdateData": { "upCnxState": "ACTIVATING", "ueLocation": "NR CGI 0x000A1B001", "anType": "3GPP_ACCESS" } } }),
      sbi("SMF", "AMF", "200 OK (N2 SM information)", { iface: "N11 (Nsmf)", desc: "Le SMF renvoie l'information N2 : tunnel montant de l'UPF et QoS Flow à rétablir.", params: { HTTP2: { ":status": "200" }, "SmContextUpdatedData": { "upCnxState": "ACTIVATING", "n2SmInfoType": "PDU_RES_SETUP_REQ", "n2SmInfo": "UL " + N3_UPF + ", QFI 1 (5QI 9)" } } }),
      ngap("AMF", "GNB", "NGAP INITIAL CONTEXT SETUP REQUEST [SERVICE ACCEPT]", { desc: "Contexte du UE pour le gNodeB (clé de sécurité, capacités) et ressources de la PDU Session ; le Service Accept est joint.", params: { NGAP: { "Procedure Code": "14 (InitialContextSetup)", "AMF UE NGAP ID": "4096", "GUAMI": "001-01-01-001-00", "Security Key": "KgNB (256 bits)", "UE Security Capabilities": "NEA1/2, NIA1/2", "PDU Session Resource Setup List": "PDU session 1 : UL " + N3_UPF + ", QFI 1" }, "NAS-5GMM": { "Message": "Service Accept", "PDU session status": "1 active", "PDU session reactivation result": "1 : succès" } } }),
      rrc5("GNB", "UE", "RRC SECURITY MODE COMMAND", { desc: "Activation de la sécurité de la couche d'accès (clés dérivées de KgNB).", params: { RRC: { "securityAlgorithmConfig": "cipheringAlgorithm nea2, integrityProtAlgorithm nia2" } } }),
      rrc5("UE", "GNB", "RRC SECURITY MODE COMPLETE", { desc: "Sécurité AS active.", params: { RRC: { "rrc-TransactionIdentifier": "0" } } }),
      rrc5("GNB", "UE", "RRC RECONFIGURATION [SERVICE ACCEPT]", { desc: "Rétablissement du DRB de la session et remise du Service Accept.", params: { RRC: { "drb-ToAddModList": "DRB 1", "sdap-Config": "PDU session 1, QFI 1 → DRB 1", "dedicatedNAS-MessageList": "Service Accept" } } }),
      rrc5("UE", "GNB", "RRC RECONFIGURATION COMPLETE", { desc: "Le UE est en CM-CONNECTED, DRB prêt.", params: { RRC: { "rrc-TransactionIdentifier": "1" } } }),
      ngap("GNB", "AMF", "NGAP INITIAL CONTEXT SETUP RESPONSE", { desc: "Le gNodeB fournit son point de terminaison N3 descendant.", params: { NGAP: { "PDU Session Resource Setup Response List": "PDU session 1 : DL " + N3_GNB + ", QFI 1 accepté" } } }),
      sbi("AMF", "SMF", "Nsmf_PDUSession_UpdateSMContext (tunnel gNodeB)", { iface: "N11 (Nsmf)", desc: "L'AMF transmet au SMF le tunnel descendant du gNodeB.", params: { HTTP2: { ":method": "POST", ":path": SMC_REF + "/modify" }, "SmContextUpdateData": { "n2SmInfoType": "PDU_RES_SETUP_RSP", "n2SmInfo": "DL " + N3_GNB } } }),
      pfcp("SMF", "UPF", "PFCP SESSION MODIFICATION REQUEST", { id: "sr-pfcp", desc: "Le FAR descendant repasse en acheminement vers le gNodeB : l'UPF envoie les paquets mémorisés.", params: { PFCP: { "Message Type": "52", "Update FAR 2": "Apply Action FORW, Outer Header Creation GTP-U, TEID 0x00B00001 @ 10.120.0.5" } } }),
      pfcp("UPF", "SMF", "PFCP SESSION MODIFICATION RESPONSE", { desc: "Règles mises à jour.", params: { PFCP: { "Message Type": "53", "Cause": "1 – Request accepted" } } }),
      sbi("SMF", "AMF", "200 OK (ACTIVATED)", { iface: "N11 (Nsmf)", desc: "Le plan usager est actif.", params: { HTTP2: { ":status": "200" }, "upCnxState": "ACTIVATED" } }),
      st("UPF", "UE", "Paquets mémorisés puis trafic descendant", { iface: "N3 (GTP-U) ↔ NR-Uu", proto: "GTPU", stack: "GTP-U UDP 2152 (QFI 1) — SDAP / PDCP", path: ["UPF", "GNB", "UE"], desc: "Les paquets gardés par l'UPF sont remis au UE ; le trafic reprend dans les deux sens.", params: { "GTP-U": { "DL": "TEID 0x00B00001 (gNodeB)", "Extension": "PDU Session Container, QFI 1" } } }),
    ],
  });

  /* -----------------------------------------------------------------
   * 5G — Mobility Registration Update avec changement d'AMF
   * ----------------------------------------------------------------- */
  SIM.workflows.push({
    id: "5g-mru", gen: "5G", topo: "5G", category: "Mobilité & Sécurité",
    title: "Mobility Registration Update avec changement d'AMF — UEContextTransfer (N14), UECM",
    description: "Le UE en veille entre dans une zone de suivi hors de sa liste : il fait une mise à jour d'enregistrement. La zone est desservie par un autre ensemble d'AMF. La nouvelle AMF retrouve l'ancienne grâce au 5G-GUTI, récupère le contexte du UE (N14), s'enregistre à l'UDM (qui libère l'ancienne AMF), informe le SMF de la session en cours et attribue un nouveau 5G-GUTI.",
    nodes: ["UE", "GNB", "AMF", "AMF_OLD", "NRF", "UDM", "SMF", "PCF"],
    steps: [
      self("UE", "UE : nouvelle zone de suivi", "Le TAI de la cellule n'est pas dans la TAI list reçue : une mise à jour d'enregistrement est nécessaire.", { params: { UE: { "TAI de la cellule": "001-01-0x000201", "TAI list": "0x000101, 0x000102", "État": "5GMM-REGISTERED, CM-IDLE" } } }),
      rrc5("UE", "GNB", "RRC SETUP REQUEST / SETUP / SETUP COMPLETE [REGISTRATION REQUEST]", { desc: "Connexion radio, puis Registration Request porté par le RRC Setup Complete.", params: { RRC: { "establishmentCause": "mo-Signalling", "registeredAMF": "GUAMI 001-01-01-001-00 (ancien ensemble d'AMF)" },
        "NAS-5GMM": { "Message": "Registration Request", "5GS registration type": "Mobility registration updating (2)", "5GS mobile identity": "5G-GUTI " + GUTI5, "ngKSI": "0", "Last visited registered TAI": "0x000101", "Uplink data status": "aucune", "PDU session status": "PDU session 1 active" } } }),
      ngap("GNB", "AMF", "NGAP INITIAL UE MESSAGE [REGISTRATION REQUEST]", { desc: "L'ancienne AMF n'appartient pas à l'ensemble d'AMF qui dessert ce gNodeB : le gNodeB choisit une AMF de son propre ensemble.", params: { NGAP: { "Procedure Code": "15 (InitialUEMessage)", "RAN UE NGAP ID": "212", "User Location Information": "NR CGI 001-01-0x000B2C001, TAI 0x000201", "RRC Establishment Cause": "mo-Signalling", "AMF Set ID": "0x002 (nouvelle AMF : amf02)" } } }),
      sbi("AMF", "NRF", "Nnrf_NFDiscovery (AMF, GUAMI)", { iface: "Nnrf", desc: "La nouvelle AMF cherche l'adresse de l'ancienne à partir du GUAMI du 5G-GUTI.", params: { HTTP2: { ":method": "GET", ":path": "/nnrf-disc/v1/nf-instances?target-nf-type=AMF&requester-nf-type=AMF&guami={\"plmnId\":\"00101\",\"amfId\":\"010010\"}" } } }),
      sbi("NRF", "AMF", "200 OK (amf01)", { iface: "Nnrf", desc: "Ancienne AMF trouvée.", params: { "SearchResult": { "nfInstances": "amf01 — 10.100.0.11, GUAMI 001-01-01-001-00" } } }),
      sbi("AMF", "AMF_OLD", "Namf_Communication_UEContextTransfer", { id: "mru-transfer", iface: "N14 (Namf)", desc: "La nouvelle AMF demande le contexte du UE et joint le Registration Request, que l'ancienne AMF vérifie (intégrité NAS).", params: { HTTP2: { ":method": "POST", ":path": "/namf-comm/v1/ue-contexts/5g-guti-00101010010C0A80117/transfer" }, "UeContextTransferReqData": { "reason": "MOBI_REG", "accessType": "3GPP_ACCESS", "regRequest": "Registration Request (protégé)" } } }),
      sbi("AMF_OLD", "AMF", "200 OK (UeContext)", { iface: "N14 (Namf)", desc: "Contexte transféré : SUPI, contexte de sécurité NAS, sessions et SMF associés.", params: { HTTP2: { ":status": "200" }, "UeContextTransferRspData": { "ueContext.supi": SUPI, "mmContextList": "3GPP : ngKSI 0, KAMF transmise, algorithmes 5G-EA2 / 5G-IA2", "sessionContextList": "PDU session 1 : smf01, smContextRef smc-0001, DNN internet, SST 1", "pcfId": "pcf01 (association de politique d'accès)" } } }),
      self("AMF", "AMF : dérivation de la clé NAS", "La nouvelle AMF dérive une KAMF neuve à partir de la clé transmise (dérivation horizontale) et réutilise le contexte : pas de nouvelle authentification.", { params: { AMF: { "KAMF'": "KDF(KAMF, compteur NAS montant)", "Authentification": "non requise (contexte valide)" } } }),
      nas5("AMF", "UE", "SECURITY MODE COMMAND", { desc: "Activation de la nouvelle clé NAS.", params: { "NAS-5GMM": { "Selected NAS security algorithms": "5G-EA2 / 5G-IA2", "ngKSI": "0", "Additional 5G security information": "HDP = 1 (dérivation horizontale)" } } }),
      nas5("UE", "AMF", "SECURITY MODE COMPLETE", { desc: "Le UE a dérivé la même clé.", params: { "NAS-5GMM": { "Message": "Security Mode Complete" } } }),
      sbi("AMF", "AMF_OLD", "Namf_Communication_RegistrationStatusUpdate", { iface: "N14 (Namf)", desc: "La nouvelle AMF confirme qu'elle prend le UE en charge.", params: { HTTP2: { ":method": "POST", ":path": "/namf-comm/v1/ue-contexts/5g-guti-00101010010C0A80117/transfer-update" }, "UeRegStatusUpdateReqData": { "transferStatus": "TRANSFERRED" } } }),
      sbi("AMF_OLD", "AMF", "200 OK", { iface: "N14 (Namf)", desc: "L'ancienne AMF marque le contexte comme transféré.", params: { HTTP2: { ":status": "200" }, "regStatusTransferComplete": "true" } }),
      sbi("AMF", "UDM", "Nudm_UECM_Registration (amf-3gpp-access)", { iface: "N8 (Nudm)", desc: "La nouvelle AMF s'enregistre comme AMF servante du UE.", params: { HTTP2: { ":method": "PUT", ":path": "/nudm-uecm/v1/" + SUPI + "/registrations/amf-3gpp-access" }, "Amf3GppAccessRegistration": { "amfInstanceId": "amf02", "guami": "001-01-01-002-00", "ratType": "NR", "deregCallbackUri": "https://amf02.5gc/namf-callback/v1/dereg" } } }),
      sbi("UDM", "AMF_OLD", "Nudm_UECM_DeregistrationNotification", { id: "mru-dereg-notif", iface: "N8 (Nudm)", desc: "L'UDM prévient l'ancienne AMF qu'elle ne sert plus le UE.", params: { HTTP2: { ":method": "POST", ":path": "https://amf01.5gc/namf-callback/v1/dereg" }, "DeregistrationData": { "deregReason": "UE_REGISTRATION_AREA_CHANGE", "accessType": "3GPP_ACCESS" } } }),
      sbi("AMF_OLD", "UDM", "204 No Content", { iface: "N8 (Nudm)", desc: "L'ancienne AMF supprime le contexte du UE.", params: { HTTP2: { ":status": "204" } } }),
      sbi("AMF_OLD", "PCF", "Npcf_AMPolicyControl_Delete", { iface: "N15 (Npcf)", desc: "L'ancienne AMF met fin à son association de politique d'accès.", params: { HTTP2: { ":method": "DELETE", ":path": "/npcf-am-policy-control/v1/policies/am-pol-0007" } } }),
      sbi("PCF", "AMF_OLD", "204 No Content", { iface: "N15 (Npcf)", desc: "Association supprimée.", params: { HTTP2: { ":status": "204" } } }),
      sbi("UDM", "AMF", "201 Created", { iface: "N8 (Nudm)", desc: "Enregistrement de la nouvelle AMF confirmé.", params: { HTTP2: { ":status": "201" } } }),
      sbi("AMF", "UDM", "Nudm_SDM_Get (am-data) + Nudm_SDM_Subscribe", { iface: "N8 (Nudm)", desc: "Lecture du profil d'accès et de mobilité, abonnement à ses modifications.", params: { HTTP2: { ":method": "GET", ":path": "/nudm-sdm/v2/" + SUPI + "/am-data" }, "AccessAndMobilitySubscriptionData": { "gpsis": "msisdn-99970112233", "nssai": "SST 1 (défaut)", "subscribedUeAmbr": "200 / 400 Mbps", "ratRestrictions": "aucune" } } }),
      sbi("AMF", "SMF", "Nsmf_PDUSession_UpdateSMContext (nouvelle AMF)", { iface: "N11 (Nsmf)", desc: "La session 1 est conservée : le SMF est informé du changement d'AMF et de la nouvelle localisation.", params: { HTTP2: { ":method": "POST", ":path": SMC_REF + "/modify" }, "SmContextUpdateData": { "servingNfId": "amf02", "guami": "001-01-01-002-00", "ueLocation": "NR CGI 0x000B2C001, TAI 0x000201", "upCnxState": "absent (pas de données à envoyer)" } } }),
      sbi("SMF", "AMF", "200 OK", { iface: "N11 (Nsmf)", desc: "Contexte de session mis à jour.", params: { HTTP2: { ":status": "200" } } }),
      sbi("AMF", "PCF", "Npcf_AMPolicyControl_Create", { iface: "N15 (Npcf)", desc: "La nouvelle AMF crée son association de politique d'accès et de mobilité.", params: { HTTP2: { ":method": "POST", ":path": "/npcf-am-policy-control/v1/policies" }, "PolicyAssociationRequest": { "supi": SUPI, "notificationUri": "https://amf02.5gc/npcf-callback", "userLoc": "TAI 0x000201", "ratType": "NR" } } }),
      sbi("PCF", "AMF", "201 Created (PolicyAssociation)", { iface: "N15 (Npcf)", desc: "Politique d'accès : restrictions de zone, priorité de sélection.", params: { HTTP2: { ":status": "201", "location": "/npcf-am-policy-control/v1/policies/am-pol-0412" }, "PolicyAssociation": { "servAreaRes": "aucune", "rfsp": "1" } } }),
      nas5("AMF", "UE", "REGISTRATION ACCEPT", { id: "mru-accept", desc: "Nouvelle zone d'enregistrement et nouveau 5G-GUTI.", params: { "NAS-5GMM": { "5GS registration result": "3GPP access", "5G-GUTI": GUTI5_NEW, "TAI list": "001-01-0x000201, 0x000202", "Allowed NSSAI": "SST 1", "PDU session status": "PDU session 1 active", "T3512": "54 min" } } }),
      nas5("UE", "AMF", "REGISTRATION COMPLETE", { desc: "Le UE accuse réception du nouveau 5G-GUTI ; la connexion radio est ensuite libérée.", params: { "NAS-5GMM": { "Message": "Registration Complete" } } }),
    ],
  });

  /* -----------------------------------------------------------------
   * 5G — Handover Xn (sans changement d'UPF)
   * ----------------------------------------------------------------- */
  SIM.workflows.push({
    id: "5g-ho-xn", gen: "5G", topo: "5G", category: "Mobilité en connexion",
    title: "Handover Xn entre gNodeB — préparation Xn, Path Switch, bascule N3 (même AMF, même UPF)",
    description: "Le UE en communication passe d'un gNodeB à un gNodeB voisin reliés par Xn. Les deux gNodeB préparent et exécutent le handover entre eux, sans le cœur de réseau ; les données en transit sont transférées sur Xn-U. Ensuite seulement, le gNodeB cible demande à l'AMF de basculer le chemin (Path Switch) : le SMF fait pointer le tunnel descendant de l'UPF vers lui.",
    nodes: ["UE", "GNB", "GNB_T", "AMF", "SMF", "UPF", "DN"],
    steps: [
      st("UE", "DN", "Trafic en cours via le gNodeB source", { iface: "NR-Uu ↔ N3 ↔ N6", proto: "GTPU", stack: "SDAP / PDCP — GTP-U (QFI 1)", path: ["UE", "GNB", "UPF", "DN"], desc: "Le UE (CM-CONNECTED) échange des données ; le tunnel N3 descendant aboutit au gNodeB source.", params: { "GTP-U": { "DL": N3_GNB, "UL": N3_UPF } } }),
      rrc5("UE", "GNB", "RRC MEASUREMENT REPORT", { desc: "Le signal de la cellule voisine devient meilleur que celui de la cellule servante (événement A3).", params: { RRC: { "measId": "1 (A3, offset 3 dB)", "Cellule servante": "PCI 101, RSRP −108 dBm", "Cellule voisine": "PCI 214, RSRP −96 dBm" } } }),
      self("GNB", "gNodeB source : décision de handover", "Le voisin PCI 214 est joignable par Xn : handover Xn choisi (pas de passage par l'AMF pour la préparation).", { params: { gNodeB: { "Cible": "gNB 0x000B2C (PCI 214)", "Type": "Handover Xn intra-AMF", "Raison": "Handover desirable for radio reasons" } } }),
      xnap("GNB", "GNB_T", "XnAP HANDOVER REQUEST", { id: "xn-ho-req", desc: "Le gNodeB source transmet au gNodeB cible le contexte du UE : sécurité, session et QoS, tunnel montant de l'UPF.", params: { XnAP: { "Source NG-RAN node UE XnAP ID": "33", "Cause": "radioNetwork : handover-desirable-for-radio-reasons", "Target Cell Global ID": "NR CGI 001-01-0x000B2C001", "GUAMI": "001-01-01-001-00", "UE Security Information": "KgNB* (NCC 2)", "PDU Session Resources To Be Setup": "PDU session 1 : UL " + N3_UPF + ", QFI 1 (5QI 9)", "RRC Context": "configuration radio du UE" } } }),
      self("GNB_T", "gNodeB cible : contrôle d'admission", "Ressources radio disponibles : le QoS Flow est accepté, un DRB est réservé et un tunnel de transfert est ouvert.", { params: { gNodeB: { "QoS Flow QFI 1": "admis", "Tunnel de transfert DL (Xn-U)": "10.120.0.9, TEID 0x00C0F001" } } }),
      xnap("GNB_T", "GNB", "XnAP HANDOVER REQUEST ACKNOWLEDGE", { desc: "Le gNodeB cible accepte et fournit la configuration radio que le UE devra appliquer.", params: { XnAP: { "Target NG-RAN node UE XnAP ID": "58", "PDU Session Resources Admitted": "PDU session 1, QFI 1, DL forwarding 10.120.0.9 / 0x00C0F001", "Target NG-RAN node To Source NG-RAN node Transparent Container": "RRCReconfiguration (reconfigurationWithSync)" } } }),
      rrc5("GNB", "UE", "RRC RECONFIGURATION (reconfigurationWithSync)", { id: "xn-ho-cmd", desc: "Ordre de handover : le UE quitte la cellule source et se synchronise sur la cellule cible.", params: { RRC: { "reconfigurationWithSync": "PCI 214, newUE-Identity C-RNTI 0x4A21, t304 ms100", "rach-ConfigDedicated": "préambule dédié 52", "Sécurité": "KgNB* (NCC 2)" } } }),
      xnap("GNB", "GNB_T", "XnAP SN STATUS TRANSFER", { desc: "Numéros de séquence PDCP en cours : la cible poursuit sans perte ni doublon.", params: { XnAP: { "DRB 1": "UL PDCP SN 1204 (COUNT), DL PDCP SN 3311" } } }),
      st("GNB", "GNB_T", "Transfert des données en transit", { iface: "Xn-U (GTP-U)", proto: "GTPU", stack: "GTP-U UDP 2152", desc: "Les paquets descendants que le gNodeB source n'a pas pu remettre sont transférés au gNodeB cible, qui les garde jusqu'à l'arrivée du UE.", params: { "GTP-U": { "Tunnel": "TEID 0x00C0F001 @ 10.120.0.9" } } }),
      rrc5("UE", "GNB_T", "RACH + RRC RECONFIGURATION COMPLETE", { desc: "Accès aléatoire avec le préambule dédié, puis confirmation : le UE est servi par la cellule cible.", params: { RRC: { "Préambule": "52 (sans contention)", "C-RNTI": "0x4A21", "rrc-TransactionIdentifier": "2" } } }),
      ngap("GNB_T", "AMF", "NGAP PATH SWITCH REQUEST", { id: "xn-path-switch", desc: "Le gNodeB cible demande au cœur de réseau de lui envoyer désormais le trafic descendant.", params: { NGAP: { "Procedure Code": "25 (PathSwitchRequest)", "RAN UE NGAP ID": "58", "Source AMF UE NGAP ID": "4096", "User Location Information": "NR CGI 0x000B2C001, TAI 0x000101", "PDU Session Resource To Be Switched in DL List": "PDU session 1 : DL " + N3_GNB_T + ", QFI 1 accepté" } } }),
      sbi("AMF", "SMF", "Nsmf_PDUSession_UpdateSMContext (PATH_SWITCH_REQ)", { iface: "N11 (Nsmf)", desc: "L'AMF transmet au SMF le nouveau tunnel descendant.", params: { HTTP2: { ":method": "POST", ":path": SMC_REF + "/modify" }, "SmContextUpdateData": { "n2SmInfoType": "PATH_SWITCH_REQ", "n2SmInfo": "DL " + N3_GNB_T, "ueLocation": "NR CGI 0x000B2C001" } } }),
      pfcp("SMF", "UPF", "PFCP SESSION MODIFICATION REQUEST", { id: "xn-pfcp", desc: "Le FAR descendant pointe vers le gNodeB cible ; l'UPF envoie un « end marker » sur l'ancien chemin.", params: { PFCP: { "Message Type": "52", "Update FAR 2": "FORW, Outer Header Creation GTP-U, TEID 0x00C00001 @ 10.120.0.9", "Send End Marker Packets": "1 (ancien tunnel 0x00B00001)" } } }),
      st("UPF", "GNB", "GTP-U END MARKER", { id: "xn-end-marker", iface: "N3", proto: "GTPU", stack: "GTP-U (type 254)", desc: "Dernier paquet sur l'ancien chemin : le gNodeB source le relaie au gNodeB cible, qui sait alors que tous les paquets transférés sont arrivés.", params: { "GTP-U": { "Message Type": "254 (End Marker)", "TEID": "0x00B00001" } } }),
      pfcp("UPF", "SMF", "PFCP SESSION MODIFICATION RESPONSE", { id: "xn-pfcp-rsp", desc: "Chemin descendant basculé.", params: { PFCP: { "Message Type": "53", "Cause": "1 – Request accepted" } } }),
      sbi("SMF", "AMF", "200 OK (PATH_SWITCH_REQ_ACK)", { iface: "N11 (Nsmf)", desc: "Le SMF confirme ; le tunnel montant de l'UPF est inchangé.", params: { HTTP2: { ":status": "200" }, "n2SmInfoType": "PATH_SWITCH_REQ_ACK", "n2SmInfo": "UL " + N3_UPF } }),
      ngap("AMF", "GNB_T", "NGAP PATH SWITCH REQUEST ACKNOWLEDGE", { desc: "Bascule terminée côté cœur de réseau ; nouvelle clé pour un prochain handover.", params: { NGAP: { "PDU Session Resource Switched List": "PDU session 1", "Security Context": "NH, NCC 3" } } }),
      xnap("GNB_T", "GNB", "XnAP UE CONTEXT RELEASE", { desc: "Le gNodeB cible autorise le gNodeB source à libérer le contexte du UE.", params: { XnAP: { "Source NG-RAN node UE XnAP ID": "33", "Target NG-RAN node UE XnAP ID": "58" } } }),
      st("UE", "DN", "Trafic via le gNodeB cible", { iface: "NR-Uu ↔ N3 ↔ N6", proto: "GTPU", stack: "SDAP / PDCP — GTP-U (QFI 1)", path: ["UE", "GNB_T", "UPF", "DN"], desc: "Le trafic passe par le gNodeB cible ; l'adresse IP et la session du UE sont inchangées.", params: { "GTP-U": { "DL": N3_GNB_T, "UL": N3_UPF } } }),
    ],
  });

  /* -----------------------------------------------------------------
   * 5G — Handover N2 (via l'AMF, sans changement d'AMF ni d'UPF)
   * ----------------------------------------------------------------- */
  SIM.workflows.push({
    id: "5g-ho-n2", gen: "5G", topo: "5G", category: "Mobilité en connexion",
    title: "Handover N2 via l'AMF — Handover Required / Request / Command / Notify",
    description: "Même changement de cellule qu'en Xn, mais préparé à travers le cœur de réseau (pas de lien Xn utilisable, ou politique de l'opérateur). L'AMF relaie la préparation entre les deux gNodeB et le SMF fournit au gNodeB cible les informations de session ; après l'arrivée du UE, le chemin descendant est basculé et le contexte source libéré.",
    nodes: ["UE", "GNB", "GNB_T", "AMF", "SMF", "UPF", "DN"],
    steps: [
      st("UE", "DN", "Trafic en cours via le gNodeB source", { iface: "NR-Uu ↔ N3 ↔ N6", proto: "GTPU", stack: "SDAP / PDCP — GTP-U (QFI 1)", path: ["UE", "GNB", "UPF", "DN"], desc: "Le UE échange des données par le gNodeB source.", params: { "GTP-U": { "DL": N3_GNB, "UL": N3_UPF } } }),
      rrc5("UE", "GNB", "RRC MEASUREMENT REPORT", { desc: "La cellule voisine est meilleure (événement A3).", params: { RRC: { "Cellule servante": "PCI 101, RSRP −109 dBm", "Cellule voisine": "PCI 214, RSRP −97 dBm" } } }),
      self("GNB", "gNodeB source : handover N2", "Pas d'interface Xn utilisable vers ce voisin : la préparation passe par l'AMF.", { params: { gNodeB: { "Cible": "gNB 0x000B2C (PCI 214)", "Type": "Handover N2 (intra-AMF)", "Transfert direct des données": "non disponible (transfert indirect possible)" } } }),
      ngap("GNB", "AMF", "NGAP HANDOVER REQUIRED", { id: "n2-ho-required", desc: "Le gNodeB source demande à l'AMF de préparer le handover vers le gNodeB cible.", params: { NGAP: { "Handover Type": "intra5gs", "Cause": "radioNetwork : handover-desirable-for-radio-reasons", "Target ID": "Global gNB ID 0x000B2C, TAI 0x000101", "PDU Session Resource List HO Required": "PDU session 1 (direct forwarding path availability : non)", "Source to Target Transparent Container": "configuration radio et mesures du UE" } } }),
      sbi("AMF", "SMF", "Nsmf_PDUSession_UpdateSMContext (hoState PREPARING)", { iface: "N11 (Nsmf)", desc: "L'AMF demande au SMF les informations de session destinées au gNodeB cible.", params: { HTTP2: { ":method": "POST", ":path": SMC_REF + "/modify" }, "SmContextUpdateData": { "hoState": "PREPARING", "targetId": "gNB 0x000B2C", "n2SmInfoType": "HANDOVER_REQUIRED" } } }),
      sbi("SMF", "AMF", "200 OK (N2 SM information)", { iface: "N11 (Nsmf)", desc: "Tunnel montant de l'UPF et QoS Flow pour le gNodeB cible.", params: { HTTP2: { ":status": "200" }, "SmContextUpdatedData": { "hoState": "PREPARING", "n2SmInfoType": "PDU_RES_SETUP_REQ", "n2SmInfo": "UL " + N3_UPF + ", QFI 1 (5QI 9)" } } }),
      ngap("AMF", "GNB_T", "NGAP HANDOVER REQUEST", { desc: "L'AMF demande au gNodeB cible de réserver les ressources.", params: { NGAP: { "Handover Type": "intra5gs", "Cause": "radioNetwork : handover-desirable-for-radio-reasons", "UE Aggregate Maximum Bit Rate": "200 / 400 Mbit/s", "Security Context": "NH, NCC 2", "PDU Session Resource Setup List HO Request": "PDU session 1 : UL " + N3_UPF + ", QFI 1", "GUAMI": "001-01-01-001-00", "Source to Target Transparent Container": "transmis tel quel" } } }),
      ngap("GNB_T", "AMF", "NGAP HANDOVER REQUEST ACKNOWLEDGE", { id: "n2-ho-ack", desc: "Ressources réservées ; le gNodeB cible fournit son tunnel descendant et la configuration radio pour le UE.", params: { NGAP: { "PDU Session Resource Admitted List": "PDU session 1 : DL " + N3_GNB_T + ", QFI 1 accepté", "Target to Source Transparent Container": "RRCReconfiguration (reconfigurationWithSync, PCI 214)" } } }),
      sbi("AMF", "SMF", "Nsmf_PDUSession_UpdateSMContext (hoState PREPARED)", { iface: "N11 (Nsmf)", desc: "L'AMF transmet au SMF le tunnel du gNodeB cible.", params: { HTTP2: { ":method": "POST", ":path": SMC_REF + "/modify" }, "SmContextUpdateData": { "hoState": "PREPARED", "n2SmInfoType": "HANDOVER_REQ_ACK", "n2SmInfo": "DL " + N3_GNB_T } } }),
      sbi("SMF", "AMF", "200 OK (hoState PREPARED)", { iface: "N11 (Nsmf)", desc: "Préparation terminée côté session.", params: { HTTP2: { ":status": "200" }, "hoState": "PREPARED" } }),
      ngap("AMF", "GNB", "NGAP HANDOVER COMMAND", { desc: "L'AMF ordonne au gNodeB source d'exécuter le handover.", params: { NGAP: { "Handover Type": "intra5gs", "PDU Session Resource Handover List": "PDU session 1", "Target to Source Transparent Container": "RRCReconfiguration pour le UE" } } }),
      rrc5("GNB", "UE", "RRC RECONFIGURATION (reconfigurationWithSync)", { desc: "Ordre de handover transmis au UE.", params: { RRC: { "reconfigurationWithSync": "PCI 214, newUE-Identity C-RNTI 0x5B07, t304 ms100", "rach-ConfigDedicated": "préambule dédié 17" } } }),
      ngap("GNB", "AMF", "NGAP UPLINK RAN STATUS TRANSFER", { desc: "Numéros de séquence PDCP en cours, relayés par l'AMF.", params: { NGAP: { "DRB 1": "UL COUNT 1208, DL COUNT 3315" } } }),
      ngap("AMF", "GNB_T", "NGAP DOWNLINK RAN STATUS TRANSFER", { desc: "Le gNodeB cible reprend la numérotation PDCP.", params: { NGAP: { "DRB 1": "UL COUNT 1208, DL COUNT 3315" } } }),
      rrc5("UE", "GNB_T", "RACH + RRC RECONFIGURATION COMPLETE", { desc: "Le UE accède à la cellule cible et confirme.", params: { RRC: { "Préambule": "17 (sans contention)", "C-RNTI": "0x5B07" } } }),
      ngap("GNB_T", "AMF", "NGAP HANDOVER NOTIFY", { id: "n2-ho-notify", desc: "Le gNodeB cible signale que le UE est arrivé.", params: { NGAP: { "User Location Information": "NR CGI 0x000B2C001, TAI 0x000101" } } }),
      sbi("AMF", "SMF", "Nsmf_PDUSession_UpdateSMContext (hoState COMPLETED)", { iface: "N11 (Nsmf)", desc: "Le handover est exécuté : le SMF peut basculer le chemin descendant.", params: { HTTP2: { ":method": "POST", ":path": SMC_REF + "/modify" }, "SmContextUpdateData": { "hoState": "COMPLETED" } } }),
      pfcp("SMF", "UPF", "PFCP SESSION MODIFICATION REQUEST", { desc: "Le FAR descendant pointe vers le gNodeB cible ; « end marker » sur l'ancien chemin.", params: { PFCP: { "Message Type": "52", "Update FAR 2": "FORW, Outer Header Creation GTP-U, TEID 0x00C00001 @ 10.120.0.9", "Send End Marker Packets": "1" } } }),
      pfcp("UPF", "SMF", "PFCP SESSION MODIFICATION RESPONSE", { desc: "Chemin basculé.", params: { PFCP: { "Message Type": "53", "Cause": "1 – Request accepted" } } }),
      sbi("SMF", "AMF", "200 OK (COMPLETED)", { iface: "N11 (Nsmf)", desc: "Session à jour.", params: { HTTP2: { ":status": "200" }, "hoState": "COMPLETED" } }),
      ngap("AMF", "GNB", "NGAP UE CONTEXT RELEASE COMMAND", { desc: "L'AMF fait libérer le contexte du UE dans le gNodeB source.", params: { NGAP: { "Procedure Code": "41 (UEContextRelease)", "Cause": "radioNetwork : successful-handover" } } }),
      ngap("GNB", "AMF", "NGAP UE CONTEXT RELEASE COMPLETE", { desc: "Ressources du gNodeB source libérées.", params: { NGAP: { "AMF UE NGAP ID": "4096", "RAN UE NGAP ID": "71" } } }),
      st("UE", "DN", "Trafic via le gNodeB cible", { iface: "NR-Uu ↔ N3 ↔ N6", proto: "GTPU", stack: "SDAP / PDCP — GTP-U (QFI 1)", path: ["UE", "GNB_T", "UPF", "DN"], desc: "Session et adresse IP conservées. Comparez avec le handover Xn : ici, l'AMF et le SMF interviennent dès la préparation.", params: { "GTP-U": { "DL": N3_GNB_T, "UL": N3_UPF } } }),
    ],
  });

  /* -----------------------------------------------------------------
   * 5G — Désenregistrement à l'initiative du UE
   * ----------------------------------------------------------------- */
  SIM.workflows.push({
    id: "5g-dereg-ue", gen: "5G", topo: "5G", category: "Mobilité & Sécurité",
    title: "Désenregistrement à l'initiative du UE — libération des sessions, purge (TS 23.502 §4.2.2.3.2)",
    description: "L'usager active le mode avion : le UE se désenregistre. L'AMF fait libérer la PDU Session par le SMF (règles de l'UPF supprimées, politique et enregistrement du SMF effacés), termine son association de politique, accepte le désenregistrement et libère la connexion radio. Les données d'abonné gardées par l'AMF sont ensuite purgées.",
    nodes: ["UE", "GNB", "AMF", "SMF", "UPF", "PCF", "UDM"],
    steps: [
      nas5("UE", "AMF", "DEREGISTRATION REQUEST (UE originating)", { id: "dereg-req", desc: "Le UE annonce son départ (mode avion : pas d'extinction brutale, il attend la réponse).", params: { "NAS-5GMM": { "Message": "Deregistration Request (UE originating)", "De-registration type": "Switch off = 0 (normal), access type 3GPP", "ngKSI": "0", "5GS mobile identity": "5G-GUTI " + GUTI5 } } }),
      sbi("AMF", "SMF", "Nsmf_PDUSession_ReleaseSMContext", { iface: "N11 (Nsmf)", desc: "L'AMF demande la libération de la PDU Session 1.", params: { HTTP2: { ":method": "POST", ":path": SMC_REF + "/release" }, "SmContextReleaseData": { "cause": "REL_DUE_TO_UE_DEREGISTRATION (via l'AMF)", "ueLocation": "NR CGI 0x000A1B001" } } }),
      pfcp("SMF", "UPF", "PFCP SESSION DELETION REQUEST", { desc: "Suppression de toutes les règles de la session dans l'UPF.", params: { PFCP: { "Message Type": "54", "SEID": "0x00000000000B0001" } } }),
      pfcp("UPF", "SMF", "PFCP SESSION DELETION RESPONSE", { desc: "Session supprimée ; dernier relevé de volume pour la taxation.", params: { PFCP: { "Message Type": "55", "Cause": "1 – Request accepted", "Usage Report": "URR 1 : 182 Mo DL / 9 Mo UL" } } }),
      sbi("SMF", "PCF", "Npcf_SMPolicyControl_Delete", { iface: "N7 (Npcf)", desc: "Fin de l'association de politique de session.", params: { HTTP2: { ":method": "POST", ":path": "/npcf-smpolicycontrol/v1/sm-policies/smp-0001/delete" }, "SmPolicyDeleteData": { "accuUsageReports": "182 Mo DL / 9 Mo UL" } } }),
      sbi("PCF", "SMF", "204 No Content", { iface: "N7 (Npcf)", desc: "Politique de session supprimée.", params: { HTTP2: { ":status": "204" } } }),
      sbi("SMF", "UDM", "Nudm_UECM_Deregistration (smf-registrations/1)", { iface: "N10 (Nudm)", desc: "Le SMF n'est plus enregistré comme SMF servant de la session 1.", params: { HTTP2: { ":method": "DELETE", ":path": "/nudm-uecm/v1/" + SUPI + "/registrations/smf-registrations/1" } } }),
      sbi("UDM", "SMF", "204 No Content", { iface: "N10 (Nudm)", desc: "Enregistrement du SMF supprimé.", params: { HTTP2: { ":status": "204" } } }),
      sbi("SMF", "AMF", "204 No Content (ReleaseSMContext)", { iface: "N11 (Nsmf)", desc: "Contexte de session libéré.", params: { HTTP2: { ":status": "204" } } }),
      sbi("AMF", "PCF", "Npcf_AMPolicyControl_Delete", { iface: "N15 (Npcf)", desc: "L'AMF met fin à l'association de politique d'accès et de mobilité.", params: { HTTP2: { ":method": "DELETE", ":path": "/npcf-am-policy-control/v1/policies/am-pol-0007" } } }),
      sbi("PCF", "AMF", "204 No Content", { iface: "N15 (Npcf)", desc: "Association supprimée.", params: { HTTP2: { ":status": "204" } } }),
      nas5("AMF", "UE", "DEREGISTRATION ACCEPT (UE originating)", { desc: "Le UE passe en 5GMM-DEREGISTERED.", params: { "NAS-5GMM": { "Message": "Deregistration Accept (UE originating)" } } }),
      ngap("AMF", "GNB", "NGAP UE CONTEXT RELEASE COMMAND", { desc: "Libération de la connexion N2 du UE.", params: { NGAP: { "Procedure Code": "41 (UEContextRelease)", "Cause": "nas : deregister" } } }),
      rrc5("GNB", "UE", "RRC RELEASE", { desc: "Libération de la connexion radio.", params: { RRC: { "Cause": "other" } } }),
      ngap("GNB", "AMF", "NGAP UE CONTEXT RELEASE COMPLETE", { desc: "Contexte du UE supprimé dans le gNodeB.", params: { NGAP: { "AMF UE NGAP ID": "4096", "RAN UE NGAP ID": "71" } } }),
      sbi("AMF", "UDM", "Nudm_SDM_Unsubscribe + Nudm_UECM_Update (purgeFlag)", { iface: "N8 (Nudm)", desc: "Plus tard (temporisation locale), l'AMF purge les données d'abonné du UE et l'indique à l'UDM (TS 23.502 §4.5.3).", params: { HTTP2: { ":method": "PATCH", ":path": "/nudm-uecm/v1/" + SUPI + "/registrations/amf-3gpp-access" }, "Amf3GppAccessRegistrationModification": { "guami": "001-01-01-001-00", "purgeFlag": "true" } } }),
      sbi("UDM", "AMF", "204 No Content", { iface: "N8 (Nudm)", desc: "L'UDM sait que l'AMF n'a plus de données pour ce UE.", params: { HTTP2: { ":status": "204" } } }),
    ],
  });

  /* -----------------------------------------------------------------
   * 5G — Désenregistrement à l'initiative du réseau (abonnement retiré)
   * ----------------------------------------------------------------- */
  SIM.workflows.push({
    id: "5g-dereg-nw", gen: "5G", topo: "5G", category: "Mobilité & Sécurité",
    title: "Désenregistrement à l'initiative du réseau — abonnement retiré (UDM → AMF)",
    description: "L'opérateur résilie l'abonnement : l'UDM notifie l'AMF (abonnement retiré). L'AMF désenregistre le UE, qui est d'abord paginé s'il est en veille, puis fait libérer ses sessions. Le UE ne doit pas se réenregistrer.",
    nodes: ["UE", "GNB", "AMF", "UDM", "SMF", "UPF", "PCF"],
    steps: [
      self("UDM", "UDM : abonnement résilié", "Le système d'information de l'opérateur a supprimé l'abonnement du SUPI.", { params: { UDM: { "SUPI": SUPI, "Événement": "Abonnement retiré (provisioning)" } } }),
      sbi("UDM", "AMF", "Nudm_UECM_DeregistrationNotification", { id: "nw-dereg-notif", iface: "N8 (Nudm)", desc: "L'UDM prévient l'AMF servante que le UE doit être désenregistré.", params: { HTTP2: { ":method": "POST", ":path": "https://amf01.5gc/namf-callback/v1/dereg" }, "DeregistrationData": { "deregReason": "SUBSCRIPTION_WITHDRAWN", "accessType": "3GPP_ACCESS" } } }),
      sbi("AMF", "UDM", "204 No Content", { iface: "N8 (Nudm)", desc: "Notification prise en compte.", params: { HTTP2: { ":status": "204" } } }),
      ngap("AMF", "GNB", "NGAP PAGING", { desc: "Le UE est en veille : il faut d'abord le joindre.", params: { NGAP: { "Procedure Code": "24 (Paging)", "UE Paging Identity": "5G-S-TMSI : " + STMSI5 } } }),
      rrc5("UE", "GNB", "RRC SETUP + SERVICE REQUEST", { desc: "Le UE répond au paging et rétablit une connexion de signalisation.", params: { RRC: { "establishmentCause": "mt-Access" }, "NAS-5GMM": { "Message": "Service Request", "Service type": "Mobile terminated services" } } }),
      nas5("AMF", "UE", "DEREGISTRATION REQUEST (UE terminated)", { id: "nw-dereg-req", desc: "L'AMF désenregistre le UE et lui interdit de se réenregistrer.", params: { "NAS-5GMM": { "Message": "Deregistration Request (UE terminated)", "De-registration type": "Re-registration not required, access type 3GPP", "5GMM cause": "#7 5GS services not allowed" } } }),
      sbi("AMF", "SMF", "Nsmf_PDUSession_ReleaseSMContext", { iface: "N11 (Nsmf)", desc: "Libération de la PDU Session 1.", params: { HTTP2: { ":method": "POST", ":path": SMC_REF + "/release" } } }),
      pfcp("SMF", "UPF", "PFCP SESSION DELETION REQUEST / RESPONSE", { desc: "Règles de la session supprimées dans l'UPF (avec le dernier relevé de volume).", params: { PFCP: { "Message Type": "54 / 55", "Cause": "1 – Request accepted" } } }),
      sbi("SMF", "AMF", "204 No Content", { iface: "N11 (Nsmf)", desc: "Session libérée (le SMF supprime aussi sa politique et son enregistrement à l'UDM).", params: { HTTP2: { ":status": "204" } } }),
      nas5("UE", "AMF", "DEREGISTRATION ACCEPT (UE terminated)", { desc: "Le UE passe en 5GMM-DEREGISTERED et considère la carte invalide pour la 5G jusqu'à son redémarrage.", params: { "NAS-5GMM": { "Message": "Deregistration Accept (UE terminated)" } } }),
      sbi("AMF", "PCF", "Npcf_AMPolicyControl_Delete", { iface: "N15 (Npcf)", desc: "Fin de l'association de politique d'accès.", params: { HTTP2: { ":method": "DELETE", ":path": "/npcf-am-policy-control/v1/policies/am-pol-0007" } } }),
      sbi("PCF", "AMF", "204 No Content", { iface: "N15 (Npcf)", desc: "Association supprimée.", params: { HTTP2: { ":status": "204" } } }),
      ngap("AMF", "GNB", "NGAP UE CONTEXT RELEASE COMMAND / COMPLETE", { desc: "Libération des contextes N2 et radio.", params: { NGAP: { "Cause": "nas : deregister" } } }),
    ],
  });

  /* -----------------------------------------------------------------
   * 5G — SMS over NAS : activation à l'enregistrement, puis SMS sortant
   * ----------------------------------------------------------------- */
  const SMS_RP = { "RP-Message Type": "RP-DATA (MS → réseau)", "RP-Message Reference": "0x21", "RP-Destination Address": "+99970000100 (centre de messages)" };
  const SMS_TPDU = { "TP-MTI": "SMS-SUBMIT", "TP-MR": "0x0C", "TP-DA": "+99925300000", "TP-PID": "0x00", "TP-DCS": "GSM 7 bits", "TP-VP": "relatif, 24 h", "TP-UD": "« RDV 14h au labo »" };
  SIM.workflows.push({
    id: "5g-sms", gen: "5G", topo: "5G", category: "Messagerie (SMS)",
    title: "SMS over NAS — activation de la SMSF à l'enregistrement, puis SMS sortant (MO)",
    description: "En 5G sans IMS, le SMS passe par la signalisation NAS. À l'enregistrement, le UE demande le service SMS : l'AMF choisit une SMSF et l'active ; la SMSF s'enregistre à l'UDM et lit les droits SMS de l'abonné. Puis le UE envoie un SMS : il est encapsulé dans un UL NAS Transport, relayé par l'AMF à la SMSF, qui le remet au centre de messages par MAP (MO-ForwardSM). Les accusés CP et RP reviennent par le même chemin.",
    nodes: ["UE", "GNB", "AMF", "UDM", "NRF", "SMSF", "SMSC"],
    steps: [
      nas5("UE", "AMF", "REGISTRATION REQUEST (SMS demandé)", { id: "sms-reg", desc: "Mise à jour d'enregistrement en demandant le service SMS over NAS.", params: { "NAS-5GMM": { "5GS registration type": "Mobility registration updating (2)", "5GS mobile identity": "5G-GUTI " + GUTI5, "5GS update type": "SMS over NAS requested = 1" } } }),
      sbi("AMF", "UDM", "Nudm_SDM_Get (smsf-select-data)", { iface: "N8 (Nudm)", desc: "L'AMF vérifie que l'abonné a droit au SMS et lit les critères de sélection de la SMSF.", params: { HTTP2: { ":method": "GET", ":path": "/nudm-sdm/v2/" + SUPI + "/smsf-select-data" } } }),
      sbi("UDM", "AMF", "200 OK (SmsfSelectionData)", { iface: "N8 (Nudm)", desc: "SMS souscrit ; pas de SMSF imposée.", params: { "SmsfSelectionData": { "subscribedSmsfSupport": "true", "smsfInfo": "—" } } }),
      sbi("AMF", "NRF", "Nnrf_NFDiscovery (SMSF)", { iface: "Nnrf", desc: "Recherche d'une SMSF.", params: { HTTP2: { ":method": "GET", ":path": "/nnrf-disc/v1/nf-instances?target-nf-type=SMSF&requester-nf-type=AMF" } } }),
      sbi("NRF", "AMF", "200 OK (smsf01)", { iface: "Nnrf", desc: "SMSF sélectionnée.", params: { "SearchResult": { "nfInstances": "smsf01 — 10.100.0.61" } } }),
      sbi("AMF", "SMSF", "Nsmsf_SMService_Activate", { id: "sms-activate", iface: "N20 (Nsmsf)", desc: "L'AMF crée le contexte SMS du UE dans la SMSF.", params: { HTTP2: { ":method": "PUT", ":path": "/nsmsf-sms/v2/ue-contexts/" + SUPI }, "UeSmsContextData": { "supi": SUPI, "gpsi": "msisdn-99970112233", "amfId": "amf01", "accessType": "3GPP_ACCESS", "ueLocation": "NR CGI 0x000A1B001" } } }),
      sbi("SMSF", "UDM", "Nudm_UECM_Registration (smsf-3gpp-access)", { iface: "N21 (Nudm)", desc: "La SMSF s'enregistre comme SMSF servante : les SMS entrants lui seront routés.", params: { HTTP2: { ":method": "PUT", ":path": "/nudm-uecm/v1/" + SUPI + "/registrations/smsf-3gpp-access" }, "SmsfRegistration": { "smsfInstanceId": "smsf01", "plmnId": "001-01", "smsfMAPAddress": "+99970000061" } } }),
      sbi("UDM", "SMSF", "201 Created", { iface: "N21 (Nudm)", desc: "SMSF enregistrée.", params: { HTTP2: { ":status": "201" } } }),
      sbi("SMSF", "UDM", "Nudm_SDM_Get (sms-mng-data)", { iface: "N21 (Nudm)", desc: "Lecture des droits SMS de l'abonné.", params: { HTTP2: { ":method": "GET", ":path": "/nudm-sdm/v2/" + SUPI + "/sms-mng-data" } } }),
      sbi("UDM", "SMSF", "200 OK (SmsManagementSubscriptionData)", { iface: "N21 (Nudm)", desc: "SMS sortants et entrants autorisés.", params: { "SmsManagementSubscriptionData": { "moSmsSubscribed": "true", "mtSmsSubscribed": "true", "moSmsBarringAll": "false", "mtSmsBarringAll": "false" } } }),
      sbi("SMSF", "AMF", "201 Created (UeSmsContext)", { iface: "N20 (Nsmsf)", desc: "Service SMS actif pour ce UE.", params: { HTTP2: { ":status": "201", "location": "/nsmsf-sms/v2/ue-contexts/" + SUPI } } }),
      nas5("AMF", "UE", "REGISTRATION ACCEPT (SMS over NAS allowed)", { desc: "Le UE sait qu'il peut envoyer et recevoir des SMS par le NAS.", params: { "NAS-5GMM": { "5GS registration result": "3GPP access, SMS over NAS allowed = 1", "5G-GUTI": GUTI5, "TAI list": "001-01-0x000101, 0x000102" } } }),
      nas5("UE", "AMF", "REGISTRATION COMPLETE", { desc: "Enregistrement terminé.", params: { "NAS-5GMM": { "Message": "Registration Complete" } } }),
      nas5("UE", "AMF", "UL NAS TRANSPORT [CP-DATA (RP-DATA, SMS-SUBMIT)]", { id: "sms-mo", desc: "L'usager envoie un SMS : le message CP (TS 24.011) contient le RP-DATA, qui contient la TPDU SMS-SUBMIT (TS 23.040).", params: { "NAS-5GMM": { "Message": "UL NAS Transport", "Payload container type": "SMS (0x02)" }, "CP": { "Message type": "CP-DATA", "Transaction identifier": "0" }, "RP": SMS_RP, "TPDU": SMS_TPDU } }),
      sbi("AMF", "SMSF", "Nsmsf_SMService_UplinkSMS", { iface: "N20 (Nsmsf)", desc: "L'AMF transmet le contenu SMS à la SMSF sans l'interpréter.", params: { HTTP2: { ":method": "POST", ":path": "/nsmsf-sms/v2/ue-contexts/" + SUPI + "/sendsms", "Content-Type": "multipart/related (JSON + vnd.3gpp.sms)" }, "SmsRecordData": { "smsRecordId": "smsr-0091", "smsPayload": "CP-DATA (RP-DATA, SMS-SUBMIT)", "gpsi": "msisdn-99970112233" } } }),
      sbi("SMSF", "AMF", "200 OK (SmsRecordDeliveryData)", { iface: "N20 (Nsmsf)", desc: "Contenu reçu.", params: { HTTP2: { ":status": "200" }, "SmsRecordDeliveryData": { "smsRecordId": "smsr-0091", "deliveryStatus": "SMS_DELIVERY_SMSF_ACCEPTED" } } }),
      self("SMSF", "SMSF : contrôle et accusé CP", "Droits vérifiés (moSmsSubscribed) ; la SMSF accuse réception de la couche CP.", { id: "sms-smsf-ctrl", params: { SMSF: { "SMS sortant": "autorisé", "Centre de messages": "+99970000100" } } }),
      sbi("SMSF", "AMF", "Namf_Communication_N1N2MessageTransfer (CP-ACK)", { iface: "N20 (Nsmsf)", desc: "La SMSF renvoie l'accusé CP-ACK au UE via l'AMF.", params: { HTTP2: { ":method": "POST", ":path": "/namf-comm/v1/ue-contexts/" + SUPI + "/n1-n2-messages" }, "N1N2MessageTransferReqData": { "n1MessageClass": "SMS", "n1MessageContent": "CP-ACK" } } }),
      nas5("AMF", "UE", "DL NAS TRANSPORT [CP-ACK]", { desc: "Le UE sait que la SMSF a reçu le message.", params: { "NAS-5GMM": { "Message": "DL NAS Transport", "Payload container type": "SMS (0x02)" }, "CP": { "Message type": "CP-ACK" } } }),
      st("SMSF", "SMSC", "MAP MO-FORWARD-SHORT-MESSAGE", { id: "sms-mo-fsm", iface: "E (MAP) / SGd", proto: "MAP", stack: "SCCP / TCAP / MAP (TS 29.002)", desc: "La SMSF remet le SMS à la passerelle SMS-IWMSC, qui le transmet au centre de messages.", params: { MAP: { "Opération": "mo-forwardSM (46)", "sm-RP-DA": "serviceCentreAddressDA +99970000100", "sm-RP-OA": "msisdn +99970112233", "sm-RP-UI": "TPDU SMS-SUBMIT (TP-DA +99925300000)" } } }),
      st("SMSC", "SMSF", "MAP MO-FORWARD-SHORT-MESSAGE (résultat)", { id: "sms-mo-res", iface: "E (MAP) / SGd", proto: "MAP", stack: "TCAP / MAP", desc: "Le centre de messages a accepté le SMS et le remettra au destinataire.", params: { MAP: { "Résultat": "succès", "sm-RP-UI": "SMS-SUBMIT-REPORT (TP-FCS absent)" } } }),
      sbi("SMSF", "AMF", "Namf_Communication_N1N2MessageTransfer (CP-DATA [RP-ACK])", { iface: "N20 (Nsmsf)", desc: "Accusé de bout en bout (couche RP) vers le UE.", params: { HTTP2: { ":method": "POST", ":path": "/namf-comm/v1/ue-contexts/" + SUPI + "/n1-n2-messages" }, "N1N2MessageTransferReqData": { "n1MessageClass": "SMS", "n1MessageContent": "CP-DATA (RP-ACK, référence 0x21)" } } }),
      nas5("AMF", "UE", "DL NAS TRANSPORT [CP-DATA (RP-ACK)]", { desc: "Le téléphone affiche « Message envoyé ».", params: { "NAS-5GMM": { "Message": "DL NAS Transport", "Payload container type": "SMS (0x02)" }, "CP": { "Message type": "CP-DATA" }, "RP": { "RP-Message Type": "RP-ACK (réseau → MS)", "RP-Message Reference": "0x21" } } }),
      nas5("UE", "AMF", "UL NAS TRANSPORT [CP-ACK]", { desc: "Le UE accuse réception de la couche CP.", params: { "NAS-5GMM": { "Message": "UL NAS Transport", "Payload container type": "SMS (0x02)" }, "CP": { "Message type": "CP-ACK" } } }),
      sbi("AMF", "SMSF", "Nsmsf_SMService_UplinkSMS (CP-ACK)", { iface: "N20 (Nsmsf)", desc: "Fin de la transaction SMS.", params: { HTTP2: { ":method": "POST", ":path": "/nsmsf-sms/v2/ue-contexts/" + SUPI + "/sendsms" }, "SmsRecordData": { "smsPayload": "CP-ACK" } } }),
    ],
  });

})();
