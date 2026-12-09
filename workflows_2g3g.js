/* =====================================================================
 * workflows_2g3g.js — Topologies, fiches et workflows 2G (GSM/GPRS) et 3G (UMTS R99/R4)
 * Références : 3GPP TS 24.008 (MM/CC/GMM/SM), 44.018 (RR), 48.008 (BSSMAP),
 *              29.002 (MAP), 25.413 (RANAP), 25.331 (RRC), 29.060 (GTPv1),
 *              29.232 (H.248 Mc), ITU-T Q.763 (ISUP), 24.082 (Call Forwarding)
 * Identités fictives : PLMN de test MCC 001 / MNC 01, indicatif fictif +999.
 * ===================================================================== */
(function () {
  "use strict";
  const SIM = (window.SIM = window.SIM || { topologies: {}, workflows: [], tps: [], nodeInfo: {}, ifaceInfo: {} });

  /* ---------- Helpers ---------- */
  const st = (from, to, msg, o = {}) => Object.assign({ from, to, msg }, o);
  const self = (node, msg, desc, o = {}) => Object.assign({ from: node, to: node, msg, proto: "INTERNAL", iface: "Traitement interne", desc }, o);

  const ID = {
    IMSI: "001010123456789",
    MSISDN: "999 70 11 22 33",
    TMSI_OLD: "0x1A2B3C4D",
    TMSI: "0x4F2A19C3",
    LAI: "MCC 001 / MNC 01 / LAC 0x0100",
    LAI_OLD: "MCC 001 / MNC 01 / LAC 0x0200",
    CGI: "001-01-0100-1201",
    IMEI: "35 209900 176148 1",
    IMEISV: "35 209900 176148 23",
    VLR_OLD_GT: "999 70 00 05 02",
    EIR_GT: "999 70 00 06 01",
    B_NUM: "999 25 30 00 00",
    FTN: "999 71 44 55 66",
    MSRN: "999 70 90 00 17",
    MSC_GT: "999 70 00 01 01",
    VLR_GT: "999 70 00 01 02",
    HLR_GT: "999 70 00 02 01",
    GMSC_GT: "999 70 00 03 01",
    SGSN_GT: "999 70 00 04 01",
  };
  SIM.ID = Object.assign(SIM.ID || {}, ID);

  /* =================================================================
   * TOPOLOGIES
   * ================================================================= */
  SIM.topologies["2G"] = {
    label: "GSM / GPRS",
    w: 1000, h: 470,
    nodes: {
      MS:   { label: "MS",       sub: "Mobile Station",       x: 60,  y: 220, info: "MS" },
      BTS:  { label: "BTS",      sub: "Base Transceiver St.", x: 190, y: 220, info: "BTS" },
      BSC:  { label: "BSC/PCU",  sub: "Base Station Ctrl",    x: 330, y: 220, info: "BSC" },
      MSC:  { label: "MSC/VLR",  sub: "Mobile Switching Ctr", x: 520, y: 140, info: "MSC" },
      VLR_OLD: { label: "Ancien VLR", sub: "MSC/VLR précédent", x: 520, y: 40, info: "VLR_OLD" },
      EIR:  { label: "EIR",      sub: "Equipment Identity Reg.", x: 330, y: 70, info: "EIR" },
      HLR:  { label: "HLR/AuC",  sub: "Home Location Reg.",   x: 700, y: 50,  info: "HLR" },
      GMSC: { label: "GMSC",     sub: "Gateway MSC",          x: 740, y: 190, info: "GMSC" },
      PSTN: { label: "PSTN",     sub: "Appelant / Appelé",    x: 920, y: 140, info: "PSTN" },
      EXT:  { label: "Réseau FTN", sub: "Destination renvoi", x: 920, y: 300, info: "EXT" },
      SGSN: { label: "SGSN",     sub: "Serving GPRS Node",    x: 520, y: 340, info: "SGSN" },
      GGSN: { label: "GGSN",     sub: "Gateway GPRS Node",    x: 740, y: 380, info: "GGSN" },
      PDN:  { label: "PDN",      sub: "Internet / Intranet",  x: 920, y: 380, info: "PDN" },
    },
    links: [
      { a: "MS", b: "BTS", iface: "Um" },
      { a: "BTS", b: "BSC", iface: "Abis" },
      { a: "BSC", b: "MSC", iface: "A" },
      { a: "MSC", b: "HLR", iface: "D (MAP)" },
      { a: "MSC", b: "EIR", iface: "F (MAP)" },
      { a: "MSC", b: "VLR_OLD", iface: "G (MAP)" },
      { a: "VLR_OLD", b: "HLR", iface: "D (MAP)" },
      { a: "GMSC", b: "HLR", iface: "C (MAP)" },
      { a: "MSC", b: "GMSC", iface: "ISUP" },
      { a: "GMSC", b: "PSTN", iface: "ISUP" },
      { a: "GMSC", b: "EXT", iface: "ISUP" },
      { a: "MSC", b: "EXT", iface: "ISUP" },
      { a: "BSC", b: "SGSN", iface: "Gb" },
      { a: "SGSN", b: "HLR", iface: "Gr (MAP)" },
      { a: "SGSN", b: "GGSN", iface: "Gn (GTP)" },
      { a: "GGSN", b: "PDN", iface: "Gi" },
    ],
  };

  SIM.topologies["3G"] = {
    label: "UMTS R99 / R4",
    w: 1000, h: 470,
    nodes: {
      UE:    { label: "UE",          sub: "User Equipment",     x: 50,  y: 230, info: "UE" },
      NODEB: { label: "NodeB",       sub: "Station de base",    x: 165, y: 230, info: "NODEB" },
      RNC:   { label: "RNC",         sub: "Radio Network Ctrl", x: 290, y: 230, info: "RNC" },
      MSCS:  { label: "MSC-S/VLR",   sub: "MSC Server (R4)",    x: 480, y: 110, info: "MSCS" },
      MGW:   { label: "MGW",         sub: "Media Gateway",      x: 480, y: 250, info: "MGW" },
      HLR:   { label: "HLR/AuC",     sub: "Home Location Reg.", x: 680, y: 40,  info: "HLR" },
      GMSC:  { label: "GMSC-S",      sub: "Gateway MSC Server", x: 700, y: 160, info: "GMSC" },
      PSTN:  { label: "PSTN",        sub: "Appelant / Appelé",  x: 910, y: 110, info: "PSTN" },
      EXT:   { label: "Réseau FTN",  sub: "Destination renvoi", x: 910, y: 240, info: "EXT" },
      SGSN:  { label: "SGSN",        sub: "Serving GPRS Node",  x: 480, y: 380, info: "SGSN" },
      GGSN:  { label: "GGSN",        sub: "Gateway GPRS Node",  x: 720, y: 380, info: "GGSN" },
      PDN:   { label: "PDN",         sub: "Internet",           x: 910, y: 380, info: "PDN" },
      SGSN_OLD: { label: "Ancien SGSN", sub: "SGSN précédent",  x: 110, y: 420, info: "SGSN_OLD" },
    },
    links: [
      { a: "UE", b: "NODEB", iface: "Uu" },
      { a: "NODEB", b: "RNC", iface: "Iub" },
      { a: "RNC", b: "MSCS", iface: "Iu-CS (CP)" },
      { a: "RNC", b: "MGW", iface: "Iu-CS (UP)" },
      { a: "MSCS", b: "MGW", iface: "Mc (H.248)" },
      { a: "MSCS", b: "HLR", iface: "D (MAP)" },
      { a: "GMSC", b: "HLR", iface: "C (MAP)" },
      { a: "MSCS", b: "GMSC", iface: "Nc (SIP-I / BICC)" },
      { a: "MSCS", b: "PSTN", iface: "ISUP/M3UA" },
      { a: "GMSC", b: "PSTN", iface: "ISUP" },
      { a: "MSCS", b: "EXT", iface: "ISUP" },
      { a: "MGW", b: "PSTN", iface: "TDM E1" },
      { a: "RNC", b: "SGSN", iface: "Iu-PS" },
      { a: "SGSN", b: "HLR", iface: "Gr (MAP)" },
      { a: "SGSN", b: "GGSN", iface: "Gn (GTPv1)" },
      { a: "GGSN", b: "PDN", iface: "Gi" },
      { a: "GMSC", b: "EXT", iface: "ISUP" },
      { a: "SGSN_OLD", b: "SGSN", iface: "Gn (ancien SGSN)" },
      { a: "SGSN_OLD", b: "HLR", iface: "Gr (MAP)" },
      { a: "RNC", b: "GGSN", iface: "Direct Tunnel (GTP-U)" },
    ],
  };

  /* =================================================================
   * FICHES TECHNIQUES — nœuds & interfaces
   * ================================================================= */
  Object.assign(SIM.nodeInfo, {
    MS: { title: "MS — Mobile Station", text: "Terminal GSM = ME (équipement) + SIM. La SIM contient l'IMSI, la clé secrète Ki et les algorithmes A3/A8. Calcule SRES = A3(Ki, RAND) et Kc = A8(Ki, RAND).", specs: "TS 24.008, 44.018, 51.011" },
    UE: { title: "UE — User Equipment", text: "Terminal 3G/4G/5G (ME + USIM). La USIM réalise l'authentification mutuelle AKA : vérifie AUTN (MAC, SQN) puis calcule RES, CK, IK (et KASME / KAUSF en 4G/5G).", specs: "TS 33.102, 33.401, 33.501" },
    BTS: { title: "BTS — Base Transceiver Station", text: "Émetteur-récepteur radio GSM. Gère la couche physique (TDMA, 8 TS/porteuse), le chiffrement A5 sur Um et le LAPDm. Pilotée par le BSC via Abis.", specs: "TS 48.058 (RSL)" },
    BSC: { title: "BSC / PCU — Base Station Controller", text: "Gère les ressources radio (allocation SDCCH/TCH, handover, contrôle de puissance). Le PCU (Packet Control Unit) traite le trafic GPRS vers le SGSN (Gb).", specs: "TS 48.008 (BSSMAP), 48.018 (BSSGP)" },
    MSC: { title: "MSC/VLR — Mobile Switching Center", text: "Commutateur CS : établissement des appels, mobilité (MM), SS. Le VLR stocke temporairement le profil des abonnés visiteurs (copie du HLR via Insert Subscriber Data) et les vecteurs d'authentification.", specs: "TS 23.002, 24.008, 29.002" },
    MSCS: { title: "MSC Server / VLR (R4)", text: "Architecture R4 : séparation plan de contrôle / plan usager. Le MSC Server traite la signalisation (RANAP, SIP-I / BICC / ISUP, MAP) et pilote les MGW via H.248 (interface Mc).", specs: "TS 23.205, 29.232" },
    MGW: { title: "MGW — Media Gateway", text: "Plan usager : commute et transcode les flux voix (AMR/Iu-UP ↔ G.711 TDM), gère les terminaisons et contextes H.248 sous contrôle du MSC Server.", specs: "TS 29.232, 25.415 (Iu-UP)" },
    HLR: { title: "HLR / AuC — Home Location Register", text: "Base de données maîtresse : profil abonné (MSISDN, services, SS, ODB, profil GPRS), localisation (adresse VLR/SGSN). L'AuC génère les triplets (2G) ou quintuplets (3G) à partir de Ki.", specs: "TS 29.002, 33.102" },
    EIR: { title: "EIR — Equipment Identity Register", text: "Base des identités d'équipements (IMEI) : liste blanche (autorisés), grise (surveillés), noire (volés / non conformes, refusés). Interrogée par le MSC/VLR via MAP CHECK IMEI sur l'interface F.", specs: "TS 22.016, 29.002" },
    VLR_OLD: { title: "Ancien MSC/VLR", text: "VLR où l'abonné était enregistré avant son changement de zone. Interrogé par le nouveau VLR (MAP SEND IDENTIFICATION, interface G) pour retrouver l'IMSI à partir du TMSI et récupérer les vecteurs restants ; son enregistrement est supprimé par le HLR (MAP CANCEL LOCATION).", specs: "TS 23.012, 29.002" },
    GMSC: { title: "GMSC — Gateway MSC", text: "Point d'entrée des appels terminants : interroge le HLR (MAP SendRoutingInfo) pour obtenir le MSRN ou les données de renvoi, puis route l'appel.", specs: "TS 23.018" },
    PSTN: { title: "PSTN — Réseau téléphonique commuté", text: "Réseau fixe externe interconnecté en signalisation ISUP (SS7).", specs: "ITU-T Q.761-Q.764" },
    EXT: { title: "Réseau du numéro de renvoi (FTN)", text: "Réseau tiers (fixe ou mobile) vers lequel l'appel est renvoyé (Forwarded-To Number).", specs: "TS 24.082" },
    SGSN: { title: "SGSN — Serving GPRS Support Node", text: "Gère la mobilité PS (GMM : attach, RAU), la session (SM : PDP context), le chiffrement GPRS (GEA) en 2G, et le relais du plan usager vers le GGSN.", specs: "TS 23.060, 24.008" },
    GGSN: { title: "GGSN — Gateway GPRS Support Node", text: "Passerelle vers les PDN (APN). Alloue l'adresse IP, applique la QoS / taxation (Charging ID) et termine les tunnels GTP.", specs: "TS 29.060, 29.061" },
    PDN: { title: "PDN — Packet Data Network", text: "Réseau de données externe (Internet, intranet) atteint via l'APN / DNN.", specs: "TS 29.061" },
    SGSN_OLD: { title: "Ancien SGSN", text: "SGSN qui servait l'abonné avant le changement de zone de routage. Il transfère les contextes MM et PDP au nouveau SGSN (SGSN Context Response) et son enregistrement est supprimé par le HLR (MAP CANCEL LOCATION).", specs: "TS 23.060, 29.060" },
    NODEB: { title: "NodeB", text: "Station de base WCDMA : couche physique, codes d'étalement, contrôle de puissance rapide. Pilotée par le RNC (NBAP sur Iub).", specs: "TS 25.433" },
    RNC: { title: "RNC — Radio Network Controller", text: "Contrôle les ressources radio UMTS (RRC, admission, handover soft), terminaison du chiffrement/intégrité 3G, interface Iu vers les cœurs CS et PS (RANAP).", specs: "TS 25.331, 25.413" },
  });

  Object.assign(SIM.ifaceInfo, {
    "Um": "Interface radio GSM (TDMA). Couches : physique / LAPDm / RR-MM-CC.",
    "Abis": "BTS ↔ BSC. LAPD + RSL (TS 48.058).",
    "A": "BSC ↔ MSC. SS7/SIGTRAN : MTP3-SCCP / BSSAP (BSSMAP + DTAP).",
    "D (MAP)": "VLR ↔ HLR. MAP sur TCAP/SCCP : Update Location, SAI, ISD, PRN.",
    "C (MAP)": "GMSC ↔ HLR. MAP SendRoutingInfo (interrogation).",
    "F (MAP)": "MSC/VLR ↔ EIR. MAP CHECK IMEI (statut de l'équipement).",
    "G (MAP)": "VLR ↔ VLR. MAP SEND IDENTIFICATION (IMSI et vecteurs restants à partir du TMSI).",
    "Gr (MAP)": "SGSN ↔ HLR. MAP Update GPRS Location, SAI, ISD (profil GPRS).",
    "Gb": "BSS (PCU) ↔ SGSN. NS / BSSGP / LLC / GMM-SM.",
    "Gn (GTP)": "SGSN ↔ GGSN. GTP-C (signalisation) + GTP-U (données) sur UDP/IP.",
    "Gn (GTPv1)": "SGSN ↔ GGSN. GTPv1-C port 2123, GTP-U port 2152.",
    "Gi": "GGSN ↔ PDN. IP natif.",
    "ISUP": "Signalisation d'appel SS7 (IAM, ACM, ANM, REL, RLC).",
    "ISUP/M3UA": "ISUP transporté sur SIGTRAN (M3UA/SCTP/IP).",
    "Uu": "Interface radio UMTS (WCDMA). RRC / RLC / MAC.",
    "Iub": "NodeB ↔ RNC. NBAP + FP.",
    "Iu-CS (CP)": "RNC ↔ MSC Server : RANAP (SCCP/M3UA).",
    "Iu-CS (UP)": "RNC ↔ MGW : plan usager voix, Iu-UP sur RTP/IP ou AAL2.",
    "Iu-PS": "RNC ↔ SGSN : RANAP + GTP-U.",
    "Mc (H.248)": "MSC Server ↔ MGW : contrôle de passerelle média H.248/Megaco.",
    "Nc (SIP-I / BICC)": "MSC Server ↔ GMSC Server : contrôle d'appel indépendant du support. SIP-I (ITU-T Q.1912.5, 3GPP TS 29.231 : SIP avec ISUP encapsulé, négociation du support par SDP) ou BICC CS2 (Q.1902, support négocié par APM/IPBCP).",
    "Gn (ancien SGSN)": "Ancien SGSN ↔ nouveau SGSN : GTPv1-C SGSN Context Request / Response / Acknowledge (transfert des contextes MM et PDP).",
    "Direct Tunnel (GTP-U)": "Tunnel GTP-U direct RNC ↔ GGSN (TS 23.919) : le SGSN reste dans le plan de contrôle mais sort du plan usager.",
    "TDM E1": "Support voix MIC G.711 64 kbit/s.",
  });

  /* =================================================================
   * BRIQUES RÉUTILISABLES — 2G
   * ================================================================= */
  function gsmAccess(cause, reqName, reqParams) {
    return [
      st("MS", "BSC", "CHANNEL REQUEST", { iface: "Um (RACH)", proto: "RR", stack: "RACH / RR (TS 44.018)",
        desc: "Accès aléatoire sur le RACH pour obtenir un canal dédié de signalisation (SDCCH).",
        params: { RR: { "Establishment Cause": cause, "Random Reference": "0x0B" } } }),
      st("BSC", "MS", "IMMEDIATE ASSIGNMENT", { iface: "Um (AGCH)", proto: "RR", stack: "AGCH / RR",
        desc: "Le BSC alloue un SDCCH et le notifie sur l'AGCH.",
        params: { RR: { "Channel Description": "SDCCH/8, TS 0, sous-canal 2, ARFCN 62", "Request Reference": "RA=0x0B, T1'=12", "Timing Advance": "3 (≈ 1,6 km)" } } }),
      st("MS", "BSC", reqName, { iface: "Um (SDCCH)", proto: "MM", stack: "LAPDm SABM / MM (TS 24.008)",
        desc: "Premier message NAS, transporté dans la trame SABM d'établissement LAPDm.",
        params: { MM: reqParams } }),
      st("BSC", "MSC", "COMPLETE LAYER 3 INFORMATION", { iface: "A", proto: "BSSMAP", stack: "SCCP CR / BSSAP-BSSMAP (TS 48.008)",
        desc: "Le BSC ouvre une connexion SCCP vers le MSC et encapsule le message NAS initial, avec l'identité de cellule.",
        params: { SCCP: { "Message Type": "CR (Connection Request)", "Source Local Ref": "0x00A1F3" }, BSSMAP: { "Cell Identifier": "CGI " + ID.CGI, "Layer 3 Information": reqName } } }),
    ];
  }

  function gsmAuth(withSai) {
    const out = [];
    if (withSai) {
      out.push(st("MSC", "HLR", "MAP SEND AUTHENTICATION INFO", { iface: "D (MAP)", proto: "MAP", stack: "SCCP / TCAP Begin / MAP v3 (TS 29.002)",
        desc: "Le VLR ne dispose pas de vecteurs pour cet IMSI : il les demande au HLR/AuC.",
        params: { SCCP: { "Called Party (GT)": "E.214 MGT dérivé de l'IMSI", "SSN": "6 (HLR)" }, TCAP: { "Type": "Begin", "OTID": "0x51A3" }, MAP: { "Operation": "sendAuthenticationInfo (opCode 56)", "IMSI": ID.IMSI, "numberOfRequestedVectors": "5" } },
        note: "Point pédagogique : le VLR stocke les 5 triplets reçus et en consomme un par procédure d'authentification." }));
      out.push(st("HLR", "MSC", "MAP SEND AUTHENTICATION INFO ack", { iface: "D (MAP)", proto: "MAP", stack: "TCAP End / MAP",
        desc: "L'AuC calcule pour chaque RAND : SRES = A3(Ki, RAND) et Kc = A8(Ki, RAND). Ki ne quitte jamais l'AuC.",
        params: { TCAP: { "Type": "End", "DTID": "0x51A3" }, MAP: { "authenticationSetList": "tripletList (5 vecteurs)", "Triplet[0].RAND": "7A 1F 3C 92 0B 44 D1 6E 8A 21 F0 5C 33 9E 47 B2", "Triplet[0].SRES": "9C 4E 21 7F", "Triplet[0].Kc": "3F A2 81 0C 5D 9B E4 17" } } }));
    }
    out.push(st("MSC", "MS", "AUTHENTICATION REQUEST", { iface: "A (DTAP) / Abis / Um", proto: "MM", stack: "BSSAP-DTAP / MM",
      desc: "Le réseau challenge la SIM avec le RAND du triplet.",
      params: { MM: { "Ciphering Key Sequence Number": "0", "RAND": "7A 1F 3C 92 0B 44 D1 6E 8A 21 F0 5C 33 9E 47 B2" } } }));
    out.push(st("MS", "MSC", "AUTHENTICATION RESPONSE", { iface: "Um / Abis / A (DTAP)", proto: "MM", stack: "BSSAP-DTAP / MM",
      desc: "La SIM calcule SRES = A3(Ki, RAND) et Kc = A8(Ki, RAND).",
      params: { MM: { "SRES": "9C 4E 21 7F" } } }));
    out.push(self("MSC", "VLR : SRES(MS) = SRES(AuC) ✔", "Le VLR compare la réponse du mobile au SRES attendu : l'abonné est authentifié (authentification unilatérale en GSM).",
      { params: { VLR: { "SRES attendu": "9C 4E 21 7F", "SRES reçu": "9C 4E 21 7F", "Résultat": "Authentification réussie" } } }));
    return out;
  }

  function gsmCipher() {
    return [
      st("MSC", "BSC", "CIPHER MODE COMMAND", { iface: "A", proto: "BSSMAP", stack: "BSSMAP",
        desc: "Le MSC transmet la clé Kc et la liste des algorithmes autorisés au BSC.",
        params: { BSSMAP: { "Encryption Information": "A5/1, A5/3 permis", "Kc": "3F A2 81 0C 5D 9B E4 17", "Cipher Response Mode": "IMEISV requis" } } }),
      st("BSC", "MS", "CIPHERING MODE COMMAND", { iface: "Um", proto: "RR", stack: "RR",
        desc: "Ordre de démarrage du chiffrement radio.",
        params: { RR: { "Cipher Mode Setting": "Start ciphering, algorithme A5/1", "Cipher Response": "IMEISV inclus" } } }),
      st("MS", "BSC", "CIPHERING MODE COMPLETE", { iface: "Um", proto: "RR", stack: "RR (chiffré)",
        desc: "Première trame chiffrée envoyée par le mobile.",
        params: { RR: { "Mobile Identity": "IMEISV 35 209900 176148 23" } } }),
      st("BSC", "MSC", "CIPHER MODE COMPLETE", { iface: "A", proto: "BSSMAP", stack: "BSSMAP",
        desc: "Le BSC confirme l'algorithme choisi.",
        params: { BSSMAP: { "Chosen Encryption Algorithm": "A5/1 (0x02)" } } }),
    ];
  }

  function gsmEir() {
    return [
      st("MSC", "EIR", "MAP CHECK IMEI", { id: "check-imei", iface: "F (MAP)", proto: "MAP", stack: "SCCP / TCAP Begin / MAP v3",
        desc: "Le VLR vérifie le statut du terminal à partir de l'IMEI (reçu dans l'IMEISV du CIPHERING MODE COMPLETE).",
        params: { SCCP: { "Called Party (GT)": ID.EIR_GT, "SSN": "9 (EIR)" }, MAP: { "Operation": "checkIMEI (opCode 43)", "IMEI": ID.IMEI, "requestedEquipmentInfo": "equipmentStatus" } },
        note: "Contrôle optionnel, déclenché selon la politique de l'opérateur (à chaque LU, à chaque appel, ou par échantillonnage)." }),
      st("EIR", "MSC", "MAP CHECK IMEI ack", { id: "check-imei-ack", iface: "F (MAP)", proto: "MAP", stack: "TCAP End / MAP",
        desc: "Terminal autorisé : la procédure continue. Un terminal en liste noire entraînerait un LOCATION UPDATING REJECT (cause #6 Illegal ME).",
        params: { MAP: { "equipmentStatus": "whiteListed (0)" } } }),
    ];
  }

  function gsmClear(cause) {
    return [
      st("MSC", "BSC", "CLEAR COMMAND", { iface: "A", proto: "BSSMAP", stack: "BSSMAP",
        desc: "Le MSC demande la libération des ressources radio.",
        params: { BSSMAP: { "Cause": cause || "Call control (0x09)" } } }),
      st("BSC", "MS", "CHANNEL RELEASE", { iface: "Um", proto: "RR", stack: "RR",
        desc: "Libération du canal dédié (SDCCH / TCH).",
        params: { RR: { "RR Cause": "Normal event (0x00)" } } }),
      st("BSC", "MSC", "CLEAR COMPLETE", { iface: "A", proto: "BSSMAP", stack: "BSSMAP / SCCP RLSD",
        desc: "Ressources libérées, la connexion SCCP est relâchée.",
        params: { BSSMAP: { "Message": "Clear Complete" }, SCCP: { "Message": "RLSD / RLC" } } }),
    ];
  }

  function gsmAssignment() {
    return [
      st("MSC", "BSC", "ASSIGNMENT REQUEST", { iface: "A", proto: "BSSMAP", stack: "BSSMAP",
        desc: "Le MSC demande l'allocation d'un canal de trafic et indique le circuit (CIC) côté A.",
        params: { BSSMAP: { "Channel Type": "Speech, TCH/F", "Permitted Speech Versions": "FR v1, EFR v2, AMR-FR v3", "Circuit Identity Code": "CIC 0x0021 (E1 1, TS 1)" } } }),
      st("BSC", "MS", "ASSIGNMENT COMMAND", { iface: "Um", proto: "RR", stack: "RR",
        desc: "Le mobile est basculé du SDCCH vers un TCH.",
        params: { RR: { "Channel Description": "TCH/F, TS 3, ARFCN 62", "Channel Mode": "Speech full rate v3 (AMR)", "Power Command": "PL 5" } } }),
      st("MS", "BSC", "ASSIGNMENT COMPLETE", { iface: "Um (FACCH)", proto: "RR", stack: "RR",
        desc: "Le mobile confirme sur le nouveau canal (FACCH).",
        params: { RR: { "RR Cause": "Normal event" } } }),
      st("BSC", "MSC", "ASSIGNMENT COMPLETE", { iface: "A", proto: "BSSMAP", stack: "BSSMAP",
        desc: "Canal de trafic établi ; le BSC remonte la version de codec retenue.",
        params: { BSSMAP: { "Chosen Channel": "Speech, TCH/F", "Speech Version (Chosen)": "AMR-FR (v3)" } } }),
    ];
  }

  /* =================================================================
   * WORKFLOWS 2G
   * ================================================================= */
  SIM.workflows.push({
    id: "2g-lu", gen: "2G", topo: "2G", category: "Mobilité & Sécurité",
    title: "Location Update — IMSI Attach + Authentification (Triplets)",
    description: "Mise à jour de localisation (type IMSI Attach) : accès radio, authentification GSM par triplets RAND/SRES/Kc via MAP-D, chiffrement A5, contrôle de l'IMEI auprès de l'EIR (MAP-F), Update Location / Insert Subscriber Data et allocation d'un TMSI.",
    nodes: ["MS", "BTS", "BSC", "MSC", "EIR", "HLR"],
    steps: [].concat(
      gsmAccess("Location updating (000)", "LOCATION UPDATING REQUEST", {
        "Location Updating Type": "IMSI attach (10)", "Ciphering Key Sequence Number": "7 (aucune clé disponible)",
        "LAI (ancien)": ID.LAI, "MS Classmark 1": "Rev. phase 2, A5/1 supporté", "Mobile Identity": "IMSI " + ID.IMSI }),
      [self("MSC", "VLR : IMSI inconnu → création d'enregistrement", "Le VLR ne connaît pas l'abonné : il crée un enregistrement et doit obtenir des vecteurs d'authentification.",
        { params: { VLR: { "IMSI": ID.IMSI, "Statut": "Nouvel enregistrement", "Vecteurs disponibles": "0" } } })],
      gsmAuth(true),
      gsmCipher(),
      gsmEir(),
      [
        st("MSC", "HLR", "MAP UPDATE LOCATION", { id: "ul", iface: "D (MAP)", proto: "MAP", stack: "TCAP Begin / MAP v3",
          desc: "Le VLR informe le HLR de la nouvelle localisation de l'abonné.",
          params: { MAP: { "Operation": "updateLocation (opCode 2)", "IMSI": ID.IMSI, "msc-Number": ID.MSC_GT, "vlr-Number": ID.VLR_GT, "LMSI": "0x00001F3A", "vlr-Capability": "CAMEL phases 1-2-3, SuperCharger non supporté" } },
          note: "Le HLR envoie en parallèle un MAP CANCEL LOCATION à l'ancien VLR (non représenté)." }),
        st("HLR", "MSC", "MAP INSERT SUBSCRIBER DATA", { iface: "D (MAP)", proto: "MAP", stack: "TCAP Continue / MAP",
          desc: "Le HLR télécharge le profil abonné dans le VLR.",
          params: { MAP: { "Operation": "insertSubscriberData (opCode 7)", "MSISDN": ID.MSISDN, "category": "Ordinary subscriber (0x0A)", "subscriberStatus": "serviceGranted",
            "teleserviceList": "TS11 Téléphonie, TS21/22 SMS MT/MO", "provisionedSS": { "CFU (0x21)": "Provisionné, non actif", "CFB (0x29)": "Actif → " + ID.FTN, "CFNRy (0x2A)": "Provisionné, non actif", "CW (0x41)": "Actif" }, "ODB": "Aucune barrière" } } }),
        st("MSC", "HLR", "MAP INSERT SUBSCRIBER DATA ack", { iface: "D (MAP)", proto: "MAP", stack: "TCAP Continue / MAP",
          desc: "Le VLR accuse réception du profil.",
          params: { MAP: { "Result": "OK", "ss-List supportée": "Toutes" } } }),
        st("HLR", "MSC", "MAP UPDATE LOCATION ack", { iface: "D (MAP)", proto: "MAP", stack: "TCAP End / MAP",
          desc: "Fin de la transaction MAP : la localisation est enregistrée au HLR.",
          params: { MAP: { "hlr-Number": ID.HLR_GT } } }),
        st("MSC", "MS", "LOCATION UPDATING ACCEPT", { iface: "A (DTAP) / Abis / Um", proto: "MM", stack: "DTAP / MM (chiffré)",
          desc: "La mise à jour est acceptée et un nouveau TMSI est alloué (confidentialité de l'identité).",
          params: { MM: { "LAI": ID.LAI, "Mobile Identity": "TMSI " + ID.TMSI, "Follow-on Proceed": "Non" } } }),
        st("MS", "MSC", "TMSI REALLOCATION COMPLETE", { iface: "Um / Abis / A (DTAP)", proto: "MM", stack: "DTAP / MM",
          desc: "Le mobile confirme le stockage du TMSI sur la SIM.", params: { MM: { "Message": "TMSI Reallocation Complete" } } }),
      ],
      gsmClear()
    ),
  });

  SIM.workflows.push({
    id: "2g-lu-intervlr", gen: "2G", topo: "2G", category: "Mobilité & Sécurité",
    title: "Location Update normal inter-VLR — Send Identification + Cancel Location",
    description: "Le mobile change de zone de localisation et arrive sous un nouveau MSC/VLR avec un TMSI alloué par l'ancien VLR. Le nouveau VLR retrouve l'IMSI et les triplets restants auprès de l'ancien VLR (MAP SEND IDENTIFICATION, interface G), authentifie, chiffre, contrôle l'IMEI (EIR), puis met à jour le HLR, qui supprime l'enregistrement de l'ancien VLR (MAP CANCEL LOCATION).",
    nodes: ["MS", "BTS", "BSC", "MSC", "VLR_OLD", "EIR", "HLR"],
    steps: [].concat(
      [self("MS", "Changement de zone : LAC 0x0200 → 0x0100", "En veille, le mobile lit sur le BCCH une LAI différente de celle mémorisée dans la SIM : il doit faire un Location Update normal.",
        { params: { SIM: { "LAI mémorisée": ID.LAI_OLD, "TMSI": ID.TMSI_OLD + " (alloué par l'ancien VLR)", "CKSN": "2" }, BCCH: { "LAI diffusée (SI3)": ID.LAI } } })],
      gsmAccess("Location updating (000)", "LOCATION UPDATING REQUEST", {
        "Location Updating Type": "Normal location updating (00)", "Ciphering Key Sequence Number": "2",
        "LAI (ancien)": ID.LAI_OLD, "MS Classmark 1": "Rev. phase 2, A5/1 supporté", "Mobile Identity": "TMSI " + ID.TMSI_OLD }),
      [
        self("MSC", "VLR : TMSI inconnu → recherche de l'ancien VLR", "Le TMSI n'a de sens que dans le VLR qui l'a alloué. Le nouveau VLR déduit l'adresse de l'ancien VLR de l'ancienne LAI (table LAI → VLR).",
          { params: { VLR: { "TMSI reçu": ID.TMSI_OLD, "Ancienne LAI": ID.LAI_OLD, "Ancien VLR": ID.VLR_OLD_GT } } }),
        st("MSC", "VLR_OLD", "MAP SEND IDENTIFICATION", { id: "send-id", iface: "G (MAP)", proto: "MAP", stack: "SCCP / TCAP Begin / MAP v3",
          desc: "Le nouveau VLR demande l'IMSI correspondant au TMSI, ainsi que les vecteurs d'authentification non utilisés.",
          params: { SCCP: { "Called Party (GT)": ID.VLR_OLD_GT, "SSN": "7 (VLR)" }, MAP: { "Operation": "sendIdentification (opCode 55)", "TMSI": ID.TMSI_OLD, "numberOfRequestedVectors": "5", "msc-Number": ID.MSC_GT } },
          note: "Si l'ancien VLR ne répond pas (ou ne connaît pas le TMSI), le nouveau VLR envoie un IDENTITY REQUEST (type IMSI) au mobile : l'IMSI passe alors en clair sur l'interface radio." }),
        st("VLR_OLD", "MSC", "MAP SEND IDENTIFICATION ack", { iface: "G (MAP)", proto: "MAP", stack: "TCAP End / MAP",
          desc: "L'ancien VLR retourne l'IMSI et les triplets restants : le nouveau VLR n'a pas besoin d'interroger l'AuC.",
          params: { MAP: { "IMSI": ID.IMSI, "authenticationSetList": "tripletList (2 vecteurs restants)", "Triplet[0].RAND": "7A 1F 3C 92 0B 44 D1 6E 8A 21 F0 5C 33 9E 47 B2" } } }),
      ],
      gsmAuth(false),
      gsmCipher(),
      gsmEir(),
      [
        st("MSC", "HLR", "MAP UPDATE LOCATION", { id: "ul", iface: "D (MAP)", proto: "MAP", stack: "TCAP Begin / MAP v3",
          desc: "Le nouveau VLR s'enregistre auprès du HLR.",
          params: { MAP: { "Operation": "updateLocation (opCode 2)", "IMSI": ID.IMSI, "msc-Number": ID.MSC_GT, "vlr-Number": ID.VLR_GT, "LMSI": "0x00001F3A" } } }),
        self("HLR", "HLR : VLR enregistré ≠ VLR demandeur", "Le HLR constate que l'abonné était enregistré dans un autre VLR : il doit annuler cet enregistrement.",
          { params: { HLR: { "VLR enregistré": ID.VLR_OLD_GT, "Nouveau VLR": ID.VLR_GT, "Action": "Cancel Location vers l'ancien VLR" } } }),
        st("HLR", "VLR_OLD", "MAP CANCEL LOCATION", { id: "cancel", iface: "D (MAP)", proto: "MAP", stack: "TCAP Begin / MAP v3",
          desc: "Le HLR demande à l'ancien VLR de supprimer l'enregistrement de l'abonné.",
          params: { MAP: { "Operation": "cancelLocation (opCode 3)", "IMSI": ID.IMSI, "cancellationType": "updateProcedure (0)" } } }),
        st("VLR_OLD", "HLR", "MAP CANCEL LOCATION ack", { iface: "D (MAP)", proto: "MAP", stack: "TCAP End / MAP",
          desc: "L'ancien VLR a effacé l'abonné et libéré l'ancien TMSI.",
          params: { MAP: { "Result": "OK" }, "Ancien VLR": { "Enregistrement": "Supprimé", ["TMSI " + ID.TMSI_OLD]: "Libéré" } } }),
        st("HLR", "MSC", "MAP INSERT SUBSCRIBER DATA", { iface: "D (MAP)", proto: "MAP", stack: "TCAP Continue / MAP",
          desc: "Le HLR télécharge le profil abonné dans le nouveau VLR.",
          params: { MAP: { "Operation": "insertSubscriberData (opCode 7)", "MSISDN": ID.MSISDN, "category": "Ordinary subscriber (0x0A)", "subscriberStatus": "serviceGranted",
            "teleserviceList": "TS11 Téléphonie, TS21/22 SMS MT/MO", "provisionedSS": { "CFB (0x29)": "Actif → " + ID.FTN, "CW (0x41)": "Actif" }, "ODB": "Aucune barrière" } } }),
        st("MSC", "HLR", "MAP INSERT SUBSCRIBER DATA ack", { iface: "D (MAP)", proto: "MAP", stack: "TCAP Continue / MAP",
          desc: "Le nouveau VLR accuse réception du profil.", params: { MAP: { "Result": "OK" } } }),
        st("HLR", "MSC", "MAP UPDATE LOCATION ack", { iface: "D (MAP)", proto: "MAP", stack: "TCAP End / MAP",
          desc: "La nouvelle localisation est enregistrée au HLR.", params: { MAP: { "hlr-Number": ID.HLR_GT } } }),
        st("MSC", "MS", "LOCATION UPDATING ACCEPT", { iface: "A (DTAP) / Abis / Um", proto: "MM", stack: "DTAP / MM (chiffré)",
          desc: "Le nouveau VLR alloue un TMSI de sa propre plage.",
          params: { MM: { "LAI": ID.LAI, "Mobile Identity": "TMSI " + ID.TMSI, "Follow-on Proceed": "Non" } } }),
        st("MS", "MSC", "TMSI REALLOCATION COMPLETE", { iface: "Um / Abis / A (DTAP)", proto: "MM", stack: "DTAP / MM",
          desc: "La SIM mémorise la nouvelle LAI et le nouveau TMSI.", params: { MM: { "Message": "TMSI Reallocation Complete" } } }),
      ],
      gsmClear()
    ),
  });

  /* ---------- 2G : MOC (allocation avant ALERTING) et variante OACSU ----------
   * Allocation standard : le TCH est alloué à réception de l'ACM, avant l'ALERTING,
   * pour que le mobile entende le retour d'appel du réseau distant (in-band).
   * OACSU (Off-Air Call Set-Up) : le TCH n'est alloué qu'au décroché (ANM) ;
   * pendant la sonnerie, le mobile génère lui-même la tonalité de retour d'appel.
   */
  function gsmMoc(oacsu) {
    const iam = [
      st("MSC", "GMSC", "ISUP IAM", { id: "iam", iface: "ISUP", proto: "ISUP", stack: "MTP3 / ISUP (Q.763)",
        desc: "Initial Address Message vers le transit (GMSC) qui route vers le PSTN. Aucun canal de trafic n'est encore alloué sur la radio.",
        params: { ISUP: { "CIC": "120", "Nature of Connection": "Pas de satellite, test de continuité non requis", "Forward Call Indicators": "National/International, ISUP all the way", "Calling Party's Category": "Ordinary subscriber (0x0A)", "Transmission Medium Requirement": "Speech", "Called Party Number": "NoA International – " + ID.B_NUM, "Calling Party Number": "NoA International – " + ID.MSISDN + " (présentation autorisée)" } } }),
      st("GMSC", "PSTN", "ISUP IAM", { iface: "ISUP", proto: "ISUP", stack: "MTP3 / ISUP",
        desc: "Le GMSC relaie l'IAM vers le réseau fixe (nouveau CIC).",
        params: { ISUP: { "CIC": "305", "Called Party Number": ID.B_NUM, "Calling Party Number": ID.MSISDN } } }),
      st("PSTN", "GMSC", "ISUP ACM", { iface: "ISUP", proto: "ISUP", stack: "ISUP",
        desc: "Address Complete : l'abonné appelé est libre et sonne.",
        params: { ISUP: { "CIC": "305", "Backward Call Indicators": "Subscriber free, charge, ordinary subscriber" } } }),
      st("GMSC", "MSC", "ISUP ACM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "ACM relayé vers le MSC.", params: { ISUP: { "CIC": "120", "Backward Call Indicators": "Subscriber free" } } }),
    ];
    const alerting = st("MSC", "MS", "ALERTING", { id: "alerting", iface: "A (DTAP) / Abis / Um", proto: "CC", stack: "DTAP / CC",
      desc: oacsu
        ? "Pas de TCH : le mobile génère lui-même la tonalité de retour d'appel (pas d'information in-band)."
        : "Le TCH est en place : le mobile entend la tonalité de retour d'appel envoyée par le réseau distant.",
      params: { CC: oacsu ? { "Progress Indicator": "Absent (tonalité locale au mobile)" } : { "Progress Indicator": "#8 In-band information available" } } });
    const anm = [
      st("PSTN", "GMSC", "ISUP ANM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "Answer Message : l'appelé décroche. Début de la taxation.", params: { ISUP: { "CIC": "305", "Backward Call Indicators": "Charge" } } }),
      st("GMSC", "MSC", "ISUP ANM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "ANM relayé.", params: { ISUP: { "CIC": "120" } } }),
    ];
    const fin = [
      st("MSC", "MS", "CONNECT", { iface: "A (DTAP) / Abis / Um", proto: "CC", stack: "DTAP / CC", desc: "Le réseau notifie le décroché distant.", params: { CC: { "Transaction Identifier": "TI 0" } } }),
      st("MS", "MSC", "CONNECT ACKNOWLEDGE", { iface: "Um / Abis / A (DTAP)", proto: "CC", stack: "DTAP / CC", desc: "Phase active de l'appel.", params: { CC: { "Call State": "U10 Active" } } }),
      st("MS", "PSTN", "Communication vocale établie", { iface: "TCH/F ↔ A (CIC 120) ↔ ISUP (CIC 305)", proto: "VOICE", stack: "Plan usager CS",
        desc: "Voix codée AMR-FR sur l'interface radio, transcodée en G.711 64 kbit/s (TRAU) vers le MSC puis le PSTN.",
        params: { "Plan usager": { "Radio": "AMR-FR 12,2 kbit/s", "A / ISUP": "G.711 A-law 64 kbit/s", "Transcodage": "TRAU (côté BSS)" } } }),
    ];
    const tch = gsmAssignment();
    tch[0].desc = oacsu
      ? "OACSU : le TCH n'est demandé qu'au décroché de l'appelé, ce qui économise les canaux pendant la sonnerie (et pour les appels non aboutis)."
      : "À réception de l'ACM (appelé libre), le MSC demande le canal de trafic avant d'envoyer l'ALERTING.";
    return [].concat(
      gsmAccess("Originating speech call (111)", "CM SERVICE REQUEST", {
        "CM Service Type": "Mobile originating call establishment (0001)", "Ciphering Key Sequence Number": "0", "MS Classmark 2": "A5/1, A5/3, SS screening ind. 1", "Mobile Identity": "TMSI " + ID.TMSI }),
      gsmAuth(false),
      gsmCipher(),
      [
        st("MS", "MSC", "SETUP", { id: "setup", iface: "Um / Abis / A (DTAP)", proto: "CC", stack: "DTAP / CC (TS 24.008)",
          desc: "Le mobile transmet le numéro composé et ses capacités porteuses.",
          params: { CC: { "Transaction Identifier": "TI 0", "Bearer Capability": "Speech, full rate v3/v2/v1", "Called Party BCD Number": { "Type of Number": "International (001)", "Numbering Plan": "ISDN/E.164", "Digits": ID.B_NUM } } } }),
        self("MSC", "VLR : Send Info For Outgoing Call", "Le MSC interroge son VLR (SIFOC) : vérification des barrières (ODB, BAOC), de la catégorie et du profil CAMEL.",
          { params: { VLR: { "ODB": "Aucune", "BAOC/BOIC": "Inactifs", "O-CSI": "Absent", "Résultat": "Complete Call" } } }),
        st("MSC", "MS", "CALL PROCEEDING", { iface: "A (DTAP) / Abis / Um", proto: "CC", stack: "DTAP / CC",
          desc: "L'appel est accepté par le réseau, l'établissement se poursuit.", params: { CC: { "Transaction Identifier": "TI 0" } } }),
      ],
      iam,
      oacsu ? [alerting].concat(anm, tch) : tch.concat([alerting], anm),
      fin
    );
  }

  SIM.workflows.push({
    id: "2g-moc", gen: "2G", topo: "2G", category: "Service Voix (CS)",
    title: "Appel sortant (MOC) GSM → PSTN",
    description: "Appel mobile originaire : CM Service Request, authentification/chiffrement, SETUP, vérification VLR (SIFOC), IAM vers le PSTN, allocation du TCH à réception de l'ACM (avant l'ALERTING), puis connexion.",
    nodes: ["MS", "BTS", "BSC", "MSC", "GMSC", "PSTN"],
    steps: gsmMoc(false),
  });

  SIM.workflows.push({
    id: "2g-moc-oacsu", gen: "2G", topo: "2G", category: "Service Voix (CS)",
    title: "Appel sortant (MOC) en OACSU — TCH alloué au décroché",
    description: "Off-Air Call Set-Up : l'appel est signalé sans canal de trafic ; le mobile génère localement la tonalité de retour d'appel et le TCH n'est alloué qu'à réception de l'ANM, juste avant le CONNECT.",
    nodes: ["MS", "BTS", "BSC", "MSC", "GMSC", "PSTN"],
    steps: gsmMoc(true),
  });

  SIM.workflows.push({
    id: "2g-mtc", gen: "2G", topo: "2G", category: "Service Voix (CS)",
    title: "Appel entrant (MTC) PSTN → GSM (SRI / PRN / MSRN)",
    description: "Appel mobile terminant : interrogation du HLR par le GMSC (SendRoutingInfo), obtention du MSRN auprès du VLR (ProvideRoamingNumber), routage, paging, Paging Response, allocation TCH et connexion.",
    nodes: ["MS", "BTS", "BSC", "MSC", "HLR", "GMSC", "PSTN"],
    steps: [].concat(
      [
        st("PSTN", "GMSC", "ISUP IAM", { iface: "ISUP", proto: "ISUP", stack: "MTP3 / ISUP",
          desc: "Un abonné fixe compose le MSISDN : l'appel arrive au GMSC du réseau mobile.",
          params: { ISUP: { "CIC": "411", "Called Party Number": "NoA International – " + ID.MSISDN, "Calling Party Number": ID.B_NUM } } }),
        st("GMSC", "HLR", "MAP SEND ROUTING INFORMATION", { id: "sri", iface: "C (MAP)", proto: "MAP", stack: "TCAP Begin / MAP v3",
          desc: "Le GMSC interroge le HLR pour savoir comment router l'appel vers le MSISDN.",
          params: { SCCP: { "Called Party (GT)": ID.MSISDN + " (MSISDN)" }, MAP: { "Operation": "sendRoutingInfo (opCode 22)", "msisdn": ID.MSISDN, "interrogationType": "basicCall", "gmsc-OrGsmSCF-Address": ID.GMSC_GT, "numberOfForwarding": "0" } } }),
        self("HLR", "HLR : analyse du profil", "Le HLR vérifie : abonné connu, pas de barrière (BAIC), pas de renvoi inconditionnel actif, VLR courant connu.",
          { params: { HLR: { "IMSI": ID.IMSI, "VLR courant": ID.VLR_GT, "CFU": "Inactif", "BAIC": "Inactif", "Décision": "Demander un MSRN au VLR" } } }),
        st("HLR", "MSC", "MAP PROVIDE ROAMING NUMBER", { iface: "D (MAP)", proto: "MAP", stack: "TCAP Begin / MAP",
          desc: "Le HLR demande au VLR un numéro de routage temporaire (MSRN).",
          params: { MAP: { "Operation": "provideRoamingNumber (opCode 4)", "IMSI": ID.IMSI, "msc-Number": ID.MSC_GT, "msisdn": ID.MSISDN, "gmsc-Address": ID.GMSC_GT, "Bearer/Teleservice": "TS11 Téléphonie" } } }),
        st("MSC", "HLR", "MAP PROVIDE ROAMING NUMBER ack", { iface: "D (MAP)", proto: "MAP", stack: "TCAP End / MAP",
          desc: "Le VLR alloue un MSRN dans sa plage et l'associe temporairement à l'IMSI.",
          params: { MAP: { "roamingNumber (MSRN)": ID.MSRN } } }),
        st("HLR", "GMSC", "MAP SEND ROUTING INFORMATION ack", { iface: "C (MAP)", proto: "MAP", stack: "TCAP End / MAP",
          desc: "Le HLR retourne le MSRN au GMSC.",
          params: { MAP: { "IMSI": ID.IMSI, "extendedRoutingInfo": "routingInfo → roamingNumber " + ID.MSRN } } }),
        st("GMSC", "MSC", "ISUP IAM", { iface: "ISUP", proto: "ISUP", stack: "MTP3 / ISUP",
          desc: "Le GMSC route l'appel vers le MSC visité en utilisant le MSRN comme numéro appelé.",
          params: { ISUP: { "CIC": "77", "Called Party Number": ID.MSRN + " (MSRN)", "Calling Party Number": ID.B_NUM } } }),
        self("MSC", "VLR : Send Info For Incoming Call", "Le VLR retrouve l'IMSI à partir du MSRN (libère le MSRN), vérifie l'état (attaché, LAI connue) et lance le paging.",
          { params: { VLR: { "MSRN → IMSI": ID.IMSI, "IMSI Detach flag": "Attaché", "LAI": ID.LAI, "Résultat": "Page MS" } } }),
        st("MSC", "BSC", "PAGING", { iface: "A", proto: "BSSMAP", stack: "SCCP UDT / BSSMAP",
          desc: "Le MSC demande au BSC de paginer le mobile dans la zone de localisation.",
          params: { BSSMAP: { "IMSI": ID.IMSI, "TMSI": ID.TMSI, "Cell Identifier List": "LAC 0x0100 (toutes cellules)", "Channel Needed": "TCH/F" } } }),
        st("BSC", "MS", "PAGING REQUEST TYPE 1", { iface: "Um (PCH)", proto: "RR", stack: "PCH / RR",
          desc: "Message de paging diffusé sur le PCH de toutes les cellules de la LA.", params: { RR: { "Mobile Identity 1": "TMSI " + ID.TMSI, "Channel Needed": "TCH/F" } } }),
      ],
      gsmAccess("Answer to paging (100)", "PAGING RESPONSE", { "Ciphering Key Sequence Number": "0", "MS Classmark 2": "A5/1, A5/3", "Mobile Identity": "TMSI " + ID.TMSI }),
      gsmAuth(false),
      gsmCipher(),
      [
        st("MSC", "MS", "SETUP", { iface: "A (DTAP) / Abis / Um", proto: "CC", stack: "DTAP / CC",
          desc: "Le réseau présente l'appel au mobile.", params: { CC: { "Transaction Identifier": "TI 8 (réseau)", "Signal": "Alerting on – pattern 1", "Calling Party BCD Number": ID.B_NUM + " (présentation autorisée)" } } }),
        st("MS", "MSC", "CALL CONFIRMED", { iface: "Um / Abis / A (DTAP)", proto: "CC", stack: "DTAP / CC",
          desc: "Le mobile accepte l'appel et indique ses capacités porteuses.", params: { CC: { "Bearer Capability": "Speech FR v3/v2/v1" } } }),
      ],
      gsmAssignment(),
      [
        st("MS", "MSC", "ALERTING", { iface: "Um / Abis / A (DTAP)", proto: "CC", stack: "DTAP / CC", desc: "Le mobile sonne.", params: { CC: { "Call State": "U7 Call Received" } } }),
        st("MSC", "GMSC", "ISUP ACM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "Address Complete vers le GMSC.", params: { ISUP: { "CIC": "77", "Backward Call Indicators": "Subscriber free" } } }),
        st("GMSC", "PSTN", "ISUP ACM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "L'appelant entend le retour d'appel.", params: { ISUP: { "CIC": "411" } } }),
        st("MS", "MSC", "CONNECT", { iface: "Um / Abis / A (DTAP)", proto: "CC", stack: "DTAP / CC", desc: "L'abonné mobile décroche.", params: { CC: { "Transaction Identifier": "TI 8" } } }),
        st("MSC", "GMSC", "ISUP ANM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "Answer Message.", params: { ISUP: { "CIC": "77" } } }),
        st("GMSC", "PSTN", "ISUP ANM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "Début de taxation côté appelant.", params: { ISUP: { "CIC": "411" } } }),
        st("MSC", "MS", "CONNECT ACKNOWLEDGE", { iface: "A (DTAP) / Abis / Um", proto: "CC", stack: "DTAP / CC", desc: "L'appel est actif.", params: { CC: { "Call State": "N10 Active" } } }),
        st("PSTN", "MS", "Communication vocale établie", { iface: "ISUP (CIC 411) ↔ ISUP (CIC 77) ↔ TCH/F", proto: "VOICE", stack: "Plan usager CS",
          desc: "Chemin voix bout en bout : PSTN → GMSC → MSC → BSC/TRAU → BTS → MS.", params: { "Plan usager": { "Codec radio": "AMR-FR", "Réseau": "G.711 A-law" } } }),
      ]
    ),
  });

  /* ---------- 2G : Renvoi d'appel CFU ---------- */
  SIM.workflows.push({
    id: "2g-cfu", gen: "2G", topo: "2G", category: "Services Supplémentaires",
    title: "Renvoi d'appel inconditionnel (CFU) — Enregistrement + appel renvoyé",
    description: "Phase 1 : l'abonné enregistre son renvoi (MMI **21*FTN#) via MAP RegisterSS. Phase 2 : un appel entrant est renvoyé ; le HLR répond au SendRoutingInfo avec les données de renvoi (FTN) et le GMSC route l'appel vers le FTN avec les informations de redirection ISUP.",
    nodes: ["MS", "BTS", "BSC", "MSC", "HLR", "GMSC", "PSTN", "EXT"],
    steps: [].concat(
      [self("MS", "Phase 1 — MMI **21*" + ID.FTN.replace(/ /g, "") + "#", "L'abonné compose le code MMI d'enregistrement du renvoi inconditionnel (CFU) vers le numéro FTN.",
        { params: { MMI: { "Code": "**21*+" + ID.FTN.replace(/ /g, "") + "#", "Service": "CFU (ss-Code 0x21)", "Opération": "Registration" } } })],
      gsmAccess("Other services (SS)", "CM SERVICE REQUEST", { "CM Service Type": "Supplementary service activation (1000)", "Ciphering Key Sequence Number": "0", "Mobile Identity": "TMSI " + ID.TMSI }),
      gsmCipher(),
      [
        st("MS", "MSC", "REGISTER (Facility: registerSS)", { id: "reg", iface: "Um / Abis / A (DTAP)", proto: "SS", stack: "DTAP / SS (TS 24.080)",
          desc: "Le mobile envoie l'opération registerSS dans l'IE Facility.",
          params: { SS: { "Component": "Invoke (InvokeID 1)", "Operation": "registerSS (opCode 10)", "ss-Code": "cfu (0x21)", "basicService": "TS11 Téléphonie", "forwardedToNumber": { "Type of Number": "International", "Digits": ID.FTN } } } }),
        st("MSC", "HLR", "MAP REGISTER SS", { id: "map-reg", iface: "D (MAP)", proto: "MAP", stack: "TCAP Begin / MAP",
          desc: "Le VLR relaie la demande d'enregistrement au HLR (les SS sont gérés par le HLR).",
          params: { MAP: { "Operation": "registerSS (opCode 10)", "IMSI": ID.IMSI, "ss-Code": "cfu (0x21)", "basicService": "TS11", "forwardedToNumber": "NoA International – " + ID.FTN } } }),
        self("HLR", "HLR : contrôles FTN & interactions", "Le HLR valide le FTN (format, numéros interdits, non-boucle vers le MSISDN), contrôle les interactions (BAOC/ODB), puis active CFU.",
          { params: { HLR: { "Format FTN": "E.164 international ✔", "Interaction BAOC": "Non", "ss-Status avant": "Provisionné (P)", "ss-Status après": "A+R+P (Actif, Enregistré, Provisionné)" } } }),
        st("HLR", "MSC", "MAP REGISTER SS ack", { iface: "D (MAP)", proto: "MAP", stack: "TCAP End / MAP",
          desc: "Le HLR confirme l'enregistrement.",
          params: { MAP: { "forwardingInfo.ss-Code": "cfu (0x21)", "ss-Status": "0x07 (A+R+P)", "forwardedToNumber": ID.FTN } } }),
        st("MSC", "MS", "RELEASE COMPLETE (Facility: returnResult)", { iface: "A (DTAP) / Abis / Um", proto: "SS", stack: "DTAP / SS",
          desc: "Le mobile affiche « Renvoi activé ».", params: { SS: { "Component": "ReturnResult (InvokeID 1)", "ss-Status": "Actif" } } }),
      ],
      gsmClear(),
      [
        self("PSTN", "Phase 2 — Appel entrant vers " + ID.MSISDN, "Un abonné fixe appelle l'abonné mobile ayant activé CFU.", { params: { Scénario: { "Appelant": ID.B_NUM, "Appelé": ID.MSISDN } } }),
        st("PSTN", "GMSC", "ISUP IAM", { iface: "ISUP", proto: "ISUP", stack: "ISUP",
          desc: "L'appel arrive au GMSC.", params: { ISUP: { "CIC": "412", "Called Party Number": ID.MSISDN, "Calling Party Number": ID.B_NUM } } }),
        st("GMSC", "HLR", "MAP SEND ROUTING INFORMATION", { id: "sri", iface: "C (MAP)", proto: "MAP", stack: "TCAP Begin / MAP v3",
          desc: "Interrogation du HLR.", params: { MAP: { "Operation": "sendRoutingInfo (opCode 22)", "msisdn": ID.MSISDN, "interrogationType": "basicCall", "gmsc-Address": ID.GMSC_GT, "numberOfForwarding": "0" } } }),
        self("HLR", "HLR : CFU actif → pas de PRN", "Le renvoi inconditionnel est actif : le HLR ne contacte pas le VLR (pas de MSRN), il renvoie directement les données de renvoi.",
          { params: { HLR: { "CFU": "A+R+P", "FTN": ID.FTN, "Décision": "Forwarding data dans la réponse SRI" } } }),
        st("HLR", "GMSC", "MAP SEND ROUTING INFORMATION ack", { id: "sri-ack", iface: "C (MAP)", proto: "MAP", stack: "TCAP End / MAP",
          desc: "Le HLR retourne le numéro de renvoi (FTN) au lieu d'un MSRN.",
          params: { MAP: { "IMSI": ID.IMSI, "extendedRoutingInfo": { "forwardingData": { "forwardedToNumber": "NoA International – " + ID.FTN, "forwardingOptions": "notificationToCallingParty: non, redirectingPresentation: oui, forwardingReason: unconditional (11)" } } } } }),
        self("GMSC", "GMSC : analyse du FTN", "Le GMSC analyse le FTN, incrémente le compteur de redirection et sélectionne la route sortante.",
          { params: { GMSC: { "FTN": ID.FTN, "Redirection counter": "1 (max 5)", "Route": "Faisceau vers réseau tiers" } } }),
        st("GMSC", "EXT", "ISUP IAM (renvoyé)", { id: "iam-fwd", iface: "ISUP", proto: "ISUP", stack: "ISUP",
          desc: "L'IAM vers le FTN transporte les informations de redirection.",
          params: { ISUP: { "CIC": "530", "Called Party Number": "NoA International – " + ID.FTN, "Calling Party Number": ID.B_NUM, "Redirecting Number": ID.MSISDN, "Original Called Number": ID.MSISDN, "Redirection Information": { "Redirecting Indicator": "Call diverted (011)", "Original Redirection Reason": "Unconditional", "Redirection Counter": "1", "Redirecting Reason": "Unconditional (0011)" } } } }),
        st("EXT", "GMSC", "ISUP ACM", { id: "acm-fwd", iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "Le poste de renvoi sonne.", params: { ISUP: { "CIC": "530", "Backward Call Indicators": "Subscriber free" } } }),
        st("GMSC", "PSTN", "ISUP ACM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "ACM relayé à l'appelant.", params: { ISUP: { "CIC": "412" } } }),
        st("EXT", "GMSC", "ISUP ANM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "Décroché au FTN.", params: { ISUP: { "CIC": "530" } } }),
        st("GMSC", "PSTN", "ISUP ANM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "Communication établie entre l'appelant et le FTN.", params: { ISUP: { "CIC": "412" } } }),
        st("PSTN", "EXT", "Communication renvoyée établie", { iface: "ISUP ↔ GMSC ↔ ISUP", proto: "VOICE", stack: "Plan usager CS", desc: "Le mobile n'a jamais été paginé : le renvoi CFU est traité au GMSC (interrogation HLR).", params: { Bilan: { "Paging du MS": "Aucun", "MSRN": "Non alloué", "Taxation du tronçon renvoyé": "À la charge de l'abonné renvoyant" } } }),
      ]
    ),
  });

  /* ---------- 2G : Renvois conditionnels (CFB, CFNRy, CFNRc) ----------
   * Codage de référence :
   *  - MAP forwardingOptions (TS 29.002) bits 3-4 : 00 ms not reachable, 01 ms busy, 10 no reply, 11 unconditional
   *  - ISUP Redirecting Reason (Q.763 § 3.45) : 1 user busy, 2 no reply, 3 unconditional, 6 mobile subscriber not reachable
   *  - ISUP Event Indicator (Q.763 § 3.21) : 4 call forwarded on busy, 5 on no reply, 6 unconditional
   *  - ss-Code (TS 29.002) : cfu 0x21, cfb 0x29, cfnry 0x2A, cfnrc 0x2B
   * Les renvois conditionnels sont exécutés par le MSC/VLR visité (données reçues par ISD),
   * sauf CFNRc lorsque le HLR sait déjà que le mobile est injoignable.
   */
  const CF = {
    cfb:   { ss: "cfb (0x29)",   map: "ms busy (01)",           isup: "User busy (0001)",                      evt: "Call forwarded on busy (4)",        lib: "occupé" },
    cfnry: { ss: "cfnry (0x2A)", map: "no reply (10)",          isup: "No reply (0010)",                       evt: "Call forwarded on no reply (5)",    lib: "non-réponse" },
    cfnrc: { ss: "cfnrc (0x2B)", map: "ms not reachable (00)",  isup: "Mobile subscriber not reachable (0110)", evt: "Call forwarded unconditional (6)", lib: "non-joignable" },
  };

  // Début commun d'un appel terminant : IAM → SRI → PRN → IAM (MSRN)
  function gsmMtcTete(hlrTxt) {
    return [
      st("PSTN", "GMSC", "ISUP IAM", { iface: "ISUP", proto: "ISUP", stack: "MTP3 / ISUP",
        desc: "Un abonné fixe appelle le MSISDN de l'abonné mobile.",
        params: { ISUP: { "CIC": "414", "Called Party Number": "NoA International – " + ID.MSISDN, "Calling Party Number": ID.B_NUM } } }),
      st("GMSC", "HLR", "MAP SEND ROUTING INFORMATION", { id: "sri", iface: "C (MAP)", proto: "MAP", stack: "TCAP Begin / MAP v3",
        desc: "Interrogation du HLR par le GMSC.",
        params: { MAP: { "Operation": "sendRoutingInfo (opCode 22)", "msisdn": ID.MSISDN, "interrogationType": "basicCall", "gmsc-Address": ID.GMSC_GT, "numberOfForwarding": "0" } } }),
      self("HLR", "HLR : analyse du profil", hlrTxt,
        { params: { HLR: { "CFU": "Inactif", "CFB / CFNRy / CFNRc": "A+R+P → " + ID.FTN + " (exécutés par le VLR)", "Décision": "Demander un MSRN au VLR" } } }),
      st("HLR", "MSC", "MAP PROVIDE ROAMING NUMBER", { id: "prn", iface: "D (MAP)", proto: "MAP", stack: "TCAP Begin / MAP",
        desc: "Le HLR demande un MSRN au VLR courant.",
        params: { MAP: { "Operation": "provideRoamingNumber (opCode 4)", "IMSI": ID.IMSI, "msc-Number": ID.MSC_GT, "msisdn": ID.MSISDN, "gmsc-Address": ID.GMSC_GT } } }),
      st("MSC", "HLR", "MAP PROVIDE ROAMING NUMBER ack", { id: "prn-ack", iface: "D (MAP)", proto: "MAP", stack: "TCAP End / MAP",
        desc: "Le VLR alloue un MSRN.", params: { MAP: { "roamingNumber (MSRN)": ID.MSRN } } }),
      st("HLR", "GMSC", "MAP SEND ROUTING INFORMATION ack", { id: "sri-ack", iface: "C (MAP)", proto: "MAP", stack: "TCAP End / MAP",
        desc: "Le HLR retourne le MSRN au GMSC.", params: { MAP: { "IMSI": ID.IMSI, "extendedRoutingInfo": "roamingNumber " + ID.MSRN } } }),
      st("GMSC", "MSC", "ISUP IAM", { id: "iam-msrn", iface: "ISUP", proto: "ISUP", stack: "MTP3 / ISUP",
        desc: "Routage de l'appel vers le MSC visité.",
        params: { ISUP: { "CIC": "79", "Called Party Number": ID.MSRN + " (MSRN)", "Calling Party Number": ID.B_NUM } } }),
    ];
  }

  // Paging, réponse, chiffrement, SETUP / CALL CONFIRMED, allocation du TCH
  function gsmMtcRadio() {
    return [].concat(
      [
        st("MSC", "BSC", "PAGING", { iface: "A", proto: "BSSMAP", stack: "SCCP UDT / BSSMAP",
          desc: "Paging du mobile dans sa zone de localisation.", params: { BSSMAP: { "IMSI": ID.IMSI, "TMSI": ID.TMSI, "Cell Identifier List": "LAC 0x0100", "Channel Needed": "TCH/F" } } }),
        st("BSC", "MS", "PAGING REQUEST TYPE 1", { iface: "Um (PCH)", proto: "RR", stack: "PCH / RR",
          desc: "Paging diffusé sur le PCH.", params: { RR: { "Mobile Identity 1": "TMSI " + ID.TMSI } } }),
      ],
      gsmAccess("Answer to paging (100)", "PAGING RESPONSE", { "Ciphering Key Sequence Number": "0", "Mobile Identity": "TMSI " + ID.TMSI }),
      gsmCipher(),
      [
        st("MSC", "MS", "SETUP", { iface: "A (DTAP) / Abis / Um", proto: "CC", stack: "DTAP / CC",
          desc: "Présentation de l'appel.", params: { CC: { "Signal": "Alerting on", "Calling Party BCD Number": ID.B_NUM } } }),
        st("MS", "MSC", "CALL CONFIRMED", { iface: "Um / Abis / A (DTAP)", proto: "CC", stack: "DTAP / CC",
          desc: "Le mobile accepte l'appel.", params: { CC: { "Bearer Capability": "Speech FR v3/v2/v1" } } }),
      ],
      gsmAssignment()
    );
  }

  // Branche renvoyée vers le FTN, depuis le MSC visité (ou le GMSC)
  function gsmBrancheRenvoi(origine, cf, cpg) {
    const out = [
      st(origine, "EXT", "ISUP IAM (renvoyé – " + cf.lib + ")", { id: "iam-fwd", iface: "ISUP", proto: "ISUP", stack: "MTP3 / ISUP",
        desc: "Nouvelle branche vers le FTN, avec les informations de redirection.",
        params: { ISUP: { "CIC": "655", "Called Party Number": "NoA International – " + ID.FTN, "Calling Party Number": ID.B_NUM, "Redirecting Number": ID.MSISDN, "Original Called Number": ID.MSISDN,
          "Redirection Information": { "Redirecting Indicator": "Call diverted (011)", "Original Redirection Reason": cf.isup, "Redirection Counter": "1", "Redirecting Reason": cf.isup } } } }),
      st("EXT", origine, "ISUP ACM", { id: "acm-fwd", iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "Le poste de renvoi sonne.", params: { ISUP: { "CIC": "655", "Backward Call Indicators": "Subscriber free" } } }),
    ];
    if (cpg) {
      out.push(st(origine, "GMSC", "ISUP CPG (appel renvoyé)", { iface: "ISUP", proto: "ISUP", stack: "ISUP",
        desc: "L'ACM a déjà été envoyé vers l'appelant : le renvoi lui est signalé par un Call Progress.",
        params: { ISUP: { "CIC": "79", "Event Information": cf.evt, "Call Diversion Information": "Notification : presentation allowed, Redirecting reason : " + cf.isup } } }));
      out.push(st("GMSC", "PSTN", "ISUP CPG", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "CPG relayé vers l'appelant.", params: { ISUP: { "CIC": "414", "Event Information": cf.evt } } }));
    } else {
      if (origine !== "GMSC") out.push(st(origine, "GMSC", "ISUP ACM", { iface: "ISUP", proto: "ISUP", stack: "ISUP",
        desc: "Premier message arrière vers l'appelant : il porte l'indication de renvoi.",
        params: { ISUP: { "CIC": "79", "Backward Call Indicators": "Subscriber free", "Call Diversion Information": "Notification : presentation allowed, Redirecting reason : " + cf.isup } } }));
      out.push(st("GMSC", "PSTN", "ISUP ACM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "L'appelant entend le retour d'appel du FTN.", params: { ISUP: { "CIC": "414" } } }));
    }
    out.push(st("EXT", origine, "ISUP ANM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "Décroché au FTN.", params: { ISUP: { "CIC": "655" } } }));
    if (origine !== "GMSC") out.push(st(origine, "GMSC", "ISUP ANM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "Réponse relayée.", params: { ISUP: { "CIC": "79" } } }));
    out.push(st("GMSC", "PSTN", "ISUP ANM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "Communication établie entre l'appelant et le FTN.", params: { ISUP: { "CIC": "414" } } }));
    return out;
  }

  const NOEUDS_CF = ["MS", "BTS", "BSC", "MSC", "HLR", "GMSC", "PSTN", "EXT"];

  SIM.workflows.push({
    id: "2g-cfb", gen: "2G", topo: "2G", category: "Services Supplémentaires",
    title: "Renvoi sur occupation (CFB) — NDUB au MSC visité",
    description: "L'abonné est déjà en communication et l'appel en attente n'est pas actif : le VLR détecte l'occupation sans paginer le mobile (NDUB, Network Determined User Busy). Le MSC visité exécute le renvoi CFB vers le FTN reçu dans l'ISD, avec Redirecting Reason « user busy ».",
    nodes: NOEUDS_CF,
    steps: [].concat(
      [self("MS", "Contexte : abonné déjà en communication", "Le mobile est en appel actif (état U10). L'appel en attente (CW) n'est pas activé.",
        { params: { MS: { "Appel en cours": "Oui (TI 0, U10 Active)", "CW (0x41)": "Non actif" }, VLR: { "CFB": "A+R+P → " + ID.FTN } } })],
      gsmMtcTete("CFU inactif : l'appel doit être routé vers le MSC visité. Les renvois conditionnels seront évalués par le VLR."),
      [self("MSC", "VLR : SIFIC → abonné occupé (NDUB) → CFB", "Send Info For Incoming Call : le VLR constate que le mobile est déjà en communication et que CW n'est pas actif. L'abonné est « Network Determined User Busy » : pas de paging, le CFB actif est appliqué.",
        { id: "ndub", params: { VLR: { "État du mobile": "Busy (appel en cours)", "CW": "Non actif → NDUB", "ss-Code": CF.cfb.ss, "FTN": ID.FTN, "Résultat SIFIC": "Forward (Redirecting reason : user busy)" } },
          note: "Variante UDUB (User Determined User Busy) : si CW est actif, le mobile reçoit l'appel en attente et le refuse (RELEASE COMPLETE, cause #17 User busy) ; le MSC applique alors le même CFB." })],
      gsmBrancheRenvoi("MSC", CF.cfb, false)
    ),
  });

  SIM.workflows.push({
    id: "2g-cfnry", gen: "2G", topo: "2G", category: "Services Supplémentaires",
    title: "Renvoi sur non-réponse (CFNRy) — timer au MSC visité",
    description: "L'appel est présenté au mobile qui sonne sans répondre. À l'expiration du timer de non-réponse (noReplyConditionTime reçu dans l'ISD), le MSC visité libère la branche radio et renvoie l'appel vers le FTN ; un CPG informe l'appelant.",
    nodes: NOEUDS_CF,
    steps: [].concat(
      gsmMtcTete("CFU inactif : l'appel est routé vers le MSC visité. CFNRy (A+R+P, 20 s) est connu du VLR."),
      [self("MSC", "VLR : SIFIC → paginer le mobile", "Le mobile est libre : le VLR demande le paging. Le MSC note qu'un CFNRy est actif (timer de 20 s).",
        { params: { VLR: { "État du mobile": "Idle, attaché", "CFNRy": "A+R+P → " + ID.FTN, "noReplyConditionTime": "20 s" } } })],
      gsmMtcRadio(),
      [
        st("MS", "MSC", "ALERTING", { iface: "Um / Abis / A (DTAP)", proto: "CC", stack: "DTAP / CC",
          desc: "Le mobile sonne : le MSC arme le timer de non-réponse.", params: { CC: { "Call State": "U7 Call Received" }, MSC: { "Timer No Reply": "Démarré (20 s)" } } }),
        st("MSC", "GMSC", "ISUP ACM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "Address Complete vers le GMSC.", params: { ISUP: { "CIC": "79", "Backward Call Indicators": "Subscriber free" } } }),
        st("GMSC", "PSTN", "ISUP ACM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "L'appelant entend sonner.", params: { ISUP: { "CIC": "414" } } }),
        self("MSC", "Timer No Reply expiré (20 s) → CFNRy", "Aucun CONNECT reçu dans le délai : le MSC déclenche le renvoi sur non-réponse.",
          { id: "tnr", params: { MSC: { "Événement": "No reply", "ss-Code": CF.cfnry.ss, "FTN": ID.FTN, "Redirection counter": "0 → 1" } } }),
        st("MSC", "MS", "DISCONNECT", { iface: "A (DTAP) / Abis / Um", proto: "CC", stack: "DTAP / CC", desc: "Le réseau libère l'appel présenté au mobile.", params: { CC: { "Cause": "#19 User alerting, no answer" } } }),
        st("MS", "MSC", "RELEASE", { iface: "Um / Abis / A (DTAP)", proto: "CC", stack: "DTAP / CC", desc: "Le mobile arrête de sonner.", params: { CC: { "Message": "Release" } } }),
        st("MSC", "MS", "RELEASE COMPLETE", { iface: "A (DTAP) / Abis / Um", proto: "CC", stack: "DTAP / CC", desc: "Fin de la transaction CC côté mobile.", params: { CC: { "Message": "Release Complete" } } }),
      ],
      gsmClear(),
      gsmBrancheRenvoi("MSC", CF.cfnry, true)
    ),
  });

  SIM.workflows.push({
    id: "2g-cfnrc", gen: "2G", topo: "2G", category: "Services Supplémentaires",
    title: "Renvoi sur non-joignable (CFNRc) — échec du paging au MSC visité",
    description: "Le mobile est attaché pour le VLR mais ne répond pas au paging (zone blanche, batterie retirée sans IMSI detach). À l'expiration du timer de paging, le MSC visité applique le CFNRc vers le FTN.",
    nodes: NOEUDS_CF,
    steps: [].concat(
      gsmMtcTete("CFU inactif : l'appel est routé vers le MSC visité. CFNRc est connu du VLR."),
      [
        self("MSC", "VLR : SIFIC → paginer le mobile", "Le VLR considère le mobile attaché (pas d'IMSI detach reçu) : il demande le paging.",
          { params: { VLR: { "IMSI Detach flag": "Attaché", "CFNRc": "A+R+P → " + ID.FTN } } }),
        st("MSC", "BSC", "PAGING", { iface: "A", proto: "BSSMAP", stack: "SCCP UDT / BSSMAP",
          desc: "Paging dans la zone de localisation.", params: { BSSMAP: { "IMSI": ID.IMSI, "TMSI": ID.TMSI, "Cell Identifier List": "LAC 0x0100" } } }),
        st("BSC", "MS", "PAGING REQUEST TYPE 1", { iface: "Um (PCH)", proto: "RR", stack: "PCH / RR",
          desc: "Le paging est diffusé, mais le mobile ne l'entend pas (hors couverture).", params: { RR: { "Mobile Identity 1": "TMSI " + ID.TMSI, "Réponse": "Aucune" } } }),
        self("MSC", "Timer de paging expiré (pas de réponse) → CFNRc", "Aucune PAGING RESPONSE (éventuelle répétition du paging comprise) : le mobile est « non joignable ». Le MSC applique le CFNRc.",
          { id: "no-paging", params: { MSC: { "Timer paging": "Expiré (répétition comprise)", "Événement": "Not reachable", "ss-Code": CF.cfnrc.ss, "FTN": ID.FTN } },
            note: "Sans CFNRc actif, le MSC libérerait l'appel avec la cause ISUP #20 Subscriber absent (annonce « abonné injoignable »)." }),
      ],
      gsmBrancheRenvoi("MSC", CF.cfnrc, false)
    ),
  });

  SIM.workflows.push({
    id: "2g-cfnrc-hlr", gen: "2G", topo: "2G", category: "Services Supplémentaires",
    title: "Renvoi sur non-joignable (CFNRc) — mobile détaché, traité au HLR",
    description: "Le mobile a fait un IMSI detach (mise hors tension) : le VLR répond au PRN par l'erreur Absent Subscriber. Le HLR applique alors lui-même le CFNRc et renvoie les données de renvoi dans la réponse au SendRoutingInfo ; le GMSC route directement vers le FTN.",
    nodes: ["MS", "MSC", "HLR", "GMSC", "PSTN", "EXT"],
    steps: [].concat(
      [self("MS", "Contexte : mobile éteint (IMSI DETACH)", "À la mise hors tension, le mobile a envoyé un IMSI DETACH INDICATION : le VLR a positionné l'indicateur « détaché ».",
        { params: { VLR: { "IMSI Detach flag": "Détaché", "CFNRc": "A+R+P → " + ID.FTN } } })],
      gsmMtcTete("CFU inactif : le HLR interroge le VLR pour obtenir un MSRN.").slice(0, 4),
      [
        st("MSC", "HLR", "MAP PROVIDE ROAMING NUMBER (error)", { id: "prn-err", iface: "D (MAP)", proto: "MAP", stack: "TCAP End / MAP ReturnError",
          desc: "Le VLR refuse d'allouer un MSRN : l'abonné est détaché.", params: { TCAP: { "Component": "ReturnError" }, MAP: { "Error": "absentSubscriber (27)", "absentSubscriberReason": "imsiDetach (0)" } } }),
        self("HLR", "HLR : abonné absent → CFNRc", "Le HLR applique le renvoi sur non-joignable au lieu de retourner une erreur au GMSC.",
          { params: { HLR: { "Réponse VLR": "Absent subscriber (IMSI detach)", "CFNRc": "A+R+P → " + ID.FTN, "Décision": "Forwarding data dans la réponse SRI" } } }),
        st("HLR", "GMSC", "MAP SEND ROUTING INFORMATION ack", { id: "sri-ack", iface: "C (MAP)", proto: "MAP", stack: "TCAP End / MAP",
          desc: "Le HLR retourne le FTN au GMSC.",
          params: { MAP: { "IMSI": ID.IMSI, "extendedRoutingInfo": { "forwardingData": { "forwardedToNumber": "NoA International – " + ID.FTN, "forwardingOptions": "notificationToCallingParty: non, redirectingPresentation: oui, forwardingReason: " + CF.cfnrc.map } } } } }),
      ],
      gsmBrancheRenvoi("GMSC", CF.cfnrc, false)
    ),
  });

  /* ---------- 2G : Gestion du renvoi par l'abonné (interrogation, désactivation, effacement) ----------
   * TS 24.080 : toute opération SS ouvre une transaction par REGISTER (IE Facility),
   * le réseau répond par RELEASE COMPLETE (Facility : returnResult).
   * opCodes MAP (TS 29.002) : registerSS 10, eraseSS 11, activateSS 12, deactivateSS 13, interrogateSS 14.
   */
  function gsmSsOperation(o) {
    return [].concat(
      [self("MS", o.titre, o.mmiTxt, { params: { MMI: { "Code composé": o.mmi, "Service": "CFU (ss-Code 0x21)", "Opération": o.op } } })],
      gsmAccess("Other services (SS)", "CM SERVICE REQUEST", { "CM Service Type": "Supplementary service activation (1000)", "Ciphering Key Sequence Number": "0", "Mobile Identity": "TMSI " + ID.TMSI }),
      [
        st("MS", "MSC", "REGISTER (Facility: " + o.op + ")", { id: o.id, iface: "Um / Abis / A (DTAP)", proto: "SS", stack: "DTAP / SS (TS 24.080)",
          desc: "Ouverture de la transaction SS ; l'opération est portée dans l'IE Facility (après le chiffrement, non représenté).",
          params: { SS: { "Component": "Invoke (InvokeID 1)", "Operation": o.op + " (opCode " + o.code + ")", "ss-Code": "cfu (0x21)", "basicService": "TS11 Téléphonie" } } }),
        st("MSC", "HLR", "MAP " + o.mapNom, { iface: "D (MAP)", proto: "MAP", stack: "TCAP Begin / MAP",
          desc: "Le VLR relaie l'opération au HLR, qui gère les données SS.",
          params: { MAP: { "Operation": o.op + " (opCode " + o.code + ")", "IMSI": ID.IMSI, "ss-Code": "cfu (0x21)", "basicService": "TS11" } } }),
        self("HLR", "HLR : " + o.hlrTitre, o.hlrTxt, { params: { HLR: o.hlrEtat } }),
        st("HLR", "MSC", "MAP " + o.mapNom + " ack", { iface: "D (MAP)", proto: "MAP", stack: "TCAP End / MAP",
          desc: "Résultat de l'opération.", params: { MAP: o.resultat } }),
        st("MSC", "MS", "RELEASE COMPLETE (Facility: returnResult)", { iface: "A (DTAP) / Abis / Um", proto: "SS", stack: "DTAP / SS",
          desc: o.affichage, params: { SS: Object.assign({ "Component": "ReturnResult (InvokeID 1)" }, o.resultat) } }),
      ],
      gsmClear()
    );
  }

  SIM.workflows.push({
    id: "2g-ss-ops", gen: "2G", topo: "2G", category: "Services Supplémentaires",
    title: "Gestion du renvoi par l'abonné — interrogation, désactivation, effacement",
    description: "Trois opérations successives sur le CFU depuis le mobile : interrogation (*#21#, interrogateSS), désactivation (#21#, deactivateSS : le FTN est conservé) et effacement (##21#, eraseSS : le FTN est supprimé). Chaque opération est une transaction SS REGISTER / RELEASE COMPLETE relayée au HLR par MAP.",
    nodes: ["MS", "BTS", "BSC", "MSC", "HLR"],
    steps: [].concat(
      gsmSsOperation({ id: "interrogate", titre: "1 — Interrogation : *#21#", mmi: "*#21#", op: "interrogateSS", code: 14, mapNom: "INTERROGATE SS",
        mmiTxt: "L'abonné vérifie l'état de son renvoi inconditionnel.",
        hlrTitre: "lecture de l'état CFU", hlrTxt: "Le HLR lit l'état du CFU pour le téléservice demandé, sans rien modifier.",
        hlrEtat: { "CFU": "A+R+P (actif)", "FTN": ID.FTN },
        resultat: { "forwardingFeatureList": "TS11 — ss-Status 0x07 (A+R+P), forwardedToNumber " + ID.FTN },
        affichage: "Le mobile affiche « Renvoi activé vers +" + ID.FTN.replace(/ /g, "") + " »." }),
      gsmSsOperation({ id: "deactivate", titre: "2 — Désactivation : #21#", mmi: "#21#", op: "deactivateSS", code: 13, mapNom: "DEACTIVATE SS",
        mmiTxt: "L'abonné désactive le renvoi sans effacer le numéro (il pourra le réactiver par *21#).",
        hlrTitre: "CFU désactivé, FTN conservé", hlrTxt: "Le HLR retire l'état « actif » mais garde le FTN enregistré.",
        hlrEtat: { "ss-Status avant": "A+R+P (0x07)", "ss-Status après": "R+P (0x06) — enregistré, non actif", "FTN": ID.FTN + " (conservé)" },
        resultat: { "ss-Status": "0x06 (R+P)" },
        affichage: "Le mobile affiche « Renvoi désactivé »." }),
      gsmSsOperation({ id: "erase", titre: "3 — Effacement : ##21#", mmi: "##21#", op: "eraseSS", code: 11, mapNom: "ERASE SS",
        mmiTxt: "L'abonné efface complètement le renvoi.",
        hlrTitre: "CFU effacé", hlrTxt: "Le HLR supprime le FTN : le service redevient seulement provisionné.",
        hlrEtat: { "ss-Status avant": "R+P (0x06)", "ss-Status après": "P (0x04) — provisionné seulement", "FTN": "Supprimé" },
        resultat: { "ss-Status": "0x04 (P)" },
        affichage: "Le mobile affiche « Renvoi effacé »." })
    ),
  });

  /* ---------- 2G : GPRS Attach + PDP ---------- */
  SIM.workflows.push({
    id: "2g-gprs-pdp", gen: "2G", topo: "2G", category: "Service Data (PS)",
    title: "GPRS Attach + Activation de Contexte PDP",
    description: "GPRS Attach (GMM) avec authentification et Update GPRS Location sur Gr, puis activation de contexte PDP (SM) : résolution DNS de l'APN, Create PDP Context sur Gn (GTPv1-C) et allocation de l'adresse IP par le GGSN.",
    nodes: ["MS", "BTS", "BSC", "SGSN", "HLR", "GGSN", "PDN"],
    steps: [
      st("MS", "SGSN", "ATTACH REQUEST", { iface: "Um / Gb (LLC)", proto: "GMM", stack: "RLC/MAC / LLC / GMM (TS 24.008)",
        desc: "Le mobile s'attache au domaine PS. Le message traverse le PCU (BSSGP UL-UNITDATA) jusqu'au SGSN.",
        params: { GMM: { "Attach Type": "GPRS attach (001)", "MS Network Capability": "GEA/1, GEA/2, GEA/3", "DRX Parameter": "Split PG cycle 9", "Mobile Identity": "IMSI " + ID.IMSI, "Old RAI": "001-01-0100-RAC 01" }, BSSGP: { "PDU": "UL-UNITDATA", "TLLI": "0x7B12A0F4 (local/aléatoire)", "Cell Identifier": ID.CGI } } }),
      st("SGSN", "HLR", "MAP SEND AUTHENTICATION INFO", { iface: "Gr (MAP)", proto: "MAP", stack: "TCAP Begin / MAP",
        desc: "Le SGSN demande des triplets au HLR/AuC.", params: { MAP: { "Operation": "sendAuthenticationInfo (56)", "IMSI": ID.IMSI, "requestingNodeType": "sgsn", "numberOfRequestedVectors": "5" } } }),
      st("HLR", "SGSN", "MAP SEND AUTHENTICATION INFO ack", { iface: "Gr (MAP)", proto: "MAP", stack: "TCAP End / MAP",
        desc: "Triplets RAND/SRES/Kc.", params: { MAP: { "Triplet[0].RAND": "11 2C 84 F0 9A 3B 6E 71 D5 08 C3 4A 92 BE 07 6D", "Triplet[0].SRES": "5D 21 A9 03", "Triplet[0].Kc": "A0 4F 19 77 C2 3E 58 D1" } } }),
      st("SGSN", "MS", "AUTHENTICATION AND CIPHERING REQUEST", { iface: "Gb / Um", proto: "GMM", stack: "LLC / GMM",
        desc: "En GPRS le chiffrement (GEA) est réalisé au niveau LLC par le SGSN, et non par la BTS.",
        params: { GMM: { "Ciphering Algorithm": "GEA/3", "RAND": "11 2C 84 F0 9A 3B 6E 71 D5 08 C3 4A 92 BE 07 6D", "CKSN": "0", "IMEISV Request": "Oui" } } }),
      st("MS", "SGSN", "AUTHENTICATION AND CIPHERING RESPONSE", { iface: "Um / Gb", proto: "GMM", stack: "LLC / GMM",
        desc: "SRES calculé par la SIM.", params: { GMM: { "SRES": "5D 21 A9 03", "IMEISV": "35 209900 176148 23" } } }),
      st("SGSN", "HLR", "MAP UPDATE GPRS LOCATION", { iface: "Gr (MAP)", proto: "MAP", stack: "TCAP Begin / MAP",
        desc: "Le SGSN s'enregistre auprès du HLR.", params: { MAP: { "Operation": "updateGprsLocation (opCode 23)", "IMSI": ID.IMSI, "sgsn-Number": ID.SGSN_GT, "sgsn-Address": "10.10.4.1" } } }),
      st("HLR", "SGSN", "MAP INSERT SUBSCRIBER DATA", { id: "isd-gprs", iface: "Gr (MAP)", proto: "MAP", stack: "TCAP Continue / MAP",
        desc: "Téléchargement du profil GPRS (contextes PDP souscrits).",
        params: { MAP: { "MSISDN": ID.MSISDN, "gprsSubscriptionData": { "pdp-ContextId 1": "APN « internet », PDP type IPv4, QoS-Subscribed : Interactive THP 3, MBR 384/2048 kbit/s", "pdp-ContextId 2": "APN « mms », IPv4" } } } }),
      st("SGSN", "HLR", "MAP INSERT SUBSCRIBER DATA ack", { iface: "Gr (MAP)", proto: "MAP", stack: "TCAP Continue / MAP", desc: "Profil stocké au SGSN.", params: { MAP: { "Result": "OK" } } }),
      st("HLR", "SGSN", "MAP UPDATE GPRS LOCATION ack", { iface: "Gr (MAP)", proto: "MAP", stack: "TCAP End / MAP", desc: "Enregistrement terminé.", params: { MAP: { "hlr-Number": ID.HLR_GT } } }),
      st("SGSN", "MS", "ATTACH ACCEPT", { iface: "Gb / Um", proto: "GMM", stack: "LLC / GMM (chiffré GEA/3)",
        desc: "Attachement accepté, allocation d'un P-TMSI.", params: { GMM: { "Attach Result": "GPRS only attached", "Periodic RA Update Timer": "54 min", "RAI": "001-01-0100-RAC 01", "Allocated P-TMSI": "0xC0FFEE21" } } }),
      st("MS", "SGSN", "ATTACH COMPLETE", { iface: "Um / Gb", proto: "GMM", stack: "LLC / GMM", desc: "Le mobile confirme la prise en compte du P-TMSI (TLLI local dérivé).", params: { GMM: { "Message": "Attach Complete" } } }),
      st("MS", "SGSN", "ACTIVATE PDP CONTEXT REQUEST", { id: "act-req", iface: "Um / Gb", proto: "SM", stack: "LLC SAPI 1 / SM (TS 24.008)",
        desc: "Le mobile demande l'ouverture d'une session de données vers l'APN.",
        params: { SM: { "NSAPI": "5", "LLC SAPI": "3", "Requested QoS": "Interactive, THP 3, MBR DL 2048 kbit/s", "Requested PDP Address": "IPv4 dynamique (0.0.0.0)", "Access Point Name": "internet", "PCO": "IPCP: DNS Server Request" } } }),
      self("SGSN", "SGSN : contrôle abonnement + DNS APN", "Le SGSN vérifie l'APN dans le profil souscrit puis résout l'APN FQDN via le DNS GPRS pour sélectionner le GGSN.",
        { id: "dns", params: { SGSN: { "APN souscrit": "internet ✔", "Requête DNS": "internet.mnc001.mcc001.gprs (A)", "Réponse DNS": "10.20.0.10 (GGSN-1)" } } }),
      st("SGSN", "GGSN", "GTP CREATE PDP CONTEXT REQUEST", { id: "cpc-req", iface: "Gn (GTP)", proto: "GTPC", stack: "UDP 2123 / GTPv1-C (TS 29.060)",
        desc: "Le SGSN demande au GGSN de créer le contexte et le tunnel GTP.",
        params: { GTPv1: { "Message Type": "16 (Create PDP Context Request)", "TEID (en-tête)": "0x00000000", "IMSI": ID.IMSI, "Recovery": "7", "Selection Mode": "MS or network provided APN, subscription verified", "TEID Data I": "0x0A010005", "TEID Control Plane": "0x0A01C005", "NSAPI": "5", "End User Address": "IETF IPv4, dynamique", "Access Point Name": "internet", "SGSN Address (C / U)": "10.10.4.1 / 10.10.4.2", "MSISDN": ID.MSISDN, "QoS Profile": "Interactive THP 3, MBR 2048/384", "RAT Type": "GERAN (2)" } } }),
      self("GGSN", "GGSN : allocation IP + contexte", "Le GGSN vérifie que l'APN est configuré, alloue une adresse dans le pool, génère un Charging ID et crée le contexte.",
        { params: { GGSN: { "APN « internet »": "Configuré ✔", "Pool": "10.45.0.0/16", "IP allouée": "10.45.12.34", "Charging ID": "0x5A3F0011" } } }),
      st("GGSN", "SGSN", "GTP CREATE PDP CONTEXT RESPONSE", { id: "cpc-rsp", iface: "Gn (GTP)", proto: "GTPC", stack: "UDP 2123 / GTPv1-C",
        desc: "Le GGSN accepte la création du contexte.",
        params: { GTPv1: { "Message Type": "17 (Create PDP Context Response)", "TEID (en-tête)": "0x0A01C005", "Cause": "128 – Request accepted", "TEID Data I": "0x1400A0B1", "TEID Control Plane": "0x1400C0B1", "Charging ID": "0x5A3F0011", "End User Address": "IPv4 10.45.12.34", "PCO": "DNS primaire 10.0.0.53", "GGSN Address (C / U)": "10.20.0.10 / 10.20.0.11", "QoS Profile négocié": "Interactive THP 3, MBR 2048/384" } } }),
      st("SGSN", "MS", "ACTIVATE PDP CONTEXT ACCEPT", { id: "act-acc", iface: "Gb / Um", proto: "SM", stack: "LLC / SM",
        desc: "Le mobile reçoit son adresse IP et la QoS négociée.",
        params: { SM: { "Negotiated LLC SAPI": "3", "Negotiated QoS": "Interactive THP 3, MBR 2048/384", "Radio Priority": "4", "PDP Address": "10.45.12.34", "PCO": "DNS 10.0.0.53" } } }),
      st("MS", "PDN", "Trafic IP (plan usager)", { iface: "LLC/SNDCP ↔ Gb ↔ GTP-U (Gn) ↔ Gi", proto: "GTPU", stack: "SNDCP / LLC / BSSGP — GTP-U UDP 2152",
        desc: "Les paquets IP du mobile sont encapsulés en SNDCP/LLC jusqu'au SGSN, puis dans GTP-U jusqu'au GGSN qui les livre sur Gi.",
        params: { "GTP-U": { "TEID SGSN→GGSN": "0x1400A0B1", "TEID GGSN→SGSN": "0x0A010005" }, IP: { "Source": "10.45.12.34", "Destination": "93.184.216.34:443" } } }),
    ],
  });

  /* =================================================================
   * BRIQUES RÉUTILISABLES — 3G
   * ================================================================= */
  function umtsRrc(cause, nas, cn, nasParams, nasProto) {
    const cnNode = cn || "MSCS";
    return [
      st("UE", "RNC", "RRC CONNECTION REQUEST", { iface: "Uu (RACH/CCCH)", proto: "RRC", stack: "RRC (TS 25.331)",
        desc: "Demande d'établissement d'une connexion RRC.", params: { RRC: { "Initial UE Identity": "TMSI-and-LAI " + ID.TMSI, "Establishment Cause": cause, "Protocol Error Indicator": "false" } } }),
      st("RNC", "UE", "RRC CONNECTION SETUP", { iface: "Uu (FACH)", proto: "RRC", stack: "RRC",
        desc: "Le RNC alloue un U-RNTI et une configuration de radio bearers de signalisation (SRB1-3).", params: { RRC: { "U-RNTI": "SRNC 12 / S-RNTI 0x0A13F", "RRC State Indicator": "CELL_DCH", "SRB": "SRB1-SRB3 (DCCH)" } } }),
      st("UE", "RNC", "RRC CONNECTION SETUP COMPLETE", { iface: "Uu (DCH)", proto: "RRC", stack: "RRC",
        desc: "Le UE transmet ses capacités radio et les valeurs START (initialisation du chiffrement).", params: { RRC: { "START CS / PS": "0x0003A / 0x0001F", "UE Radio Access Capability": "R7, HSDPA cat. 14, HSUPA cat. 6", "Integrity": "UIA1, UIA2", "Ciphering": "UEA0, UEA1, UEA2" } } }),
      st("UE", "RNC", "INITIAL DIRECT TRANSFER [" + nas + "]", { iface: "Uu", proto: "RRC", stack: "RRC / NAS",
        desc: "Le message NAS initial est encapsulé dans RRC.", params: { RRC: { "CN Domain Identity": cnNode === "SGSN" ? "PS domain" : "CS domain", "Intra Domain NAS Node Selector": "TMSI-based" }, [nasProto || "MM"]: nasParams } }),
      st("RNC", cnNode, "RANAP INITIAL UE MESSAGE [" + nas + "]", { iface: cnNode === "SGSN" ? "Iu-PS" : "Iu-CS (CP)", proto: "RANAP", stack: "SCCP CR / RANAP (TS 25.413)",
        desc: "Le RNC ouvre la connexion de signalisation Iu (SCCP) vers le cœur et relaie le message NAS.",
        params: { RANAP: { "Procedure Code": "19 (InitialUE-Message)", "CN-DomainIndicator": cnNode === "SGSN" ? "ps-domain" : "cs-domain", "LAI": ID.LAI, "SAI": "001-01-0100-SAC 0x2201", "IuSigConId": "0x00A3F1", "NAS-PDU": nas } } }),
    ];
  }

  function umtsAuth(cn) {
    const c = cn || "MSCS";
    const via = c === "SGSN" ? "Iu-PS / Uu" : "Iu-CS / Uu";
    return [
      st(c, "HLR", "MAP SEND AUTHENTICATION INFO", { iface: c === "SGSN" ? "Gr (MAP)" : "D (MAP)", proto: "MAP", stack: "TCAP Begin / MAP v3",
        desc: "Demande de quintuplets (vecteurs d'authentification UMTS) au HLR/AuC.", params: { MAP: { "Operation": "sendAuthenticationInfo (56)", "IMSI": ID.IMSI, "numberOfRequestedVectors": "5", "requestingNodeType": c === "SGSN" ? "sgsn" : "vlr" } } }),
      st("HLR", c, "MAP SEND AUTHENTICATION INFO ack", { id: "sai-ack", iface: c === "SGSN" ? "Gr (MAP)" : "D (MAP)", proto: "MAP", stack: "TCAP End / MAP",
        desc: "L'AuC génère les quintuplets : RAND, XRES = f2(K,RAND), CK = f3, IK = f4, AUTN = SQN⊕AK ‖ AMF ‖ MAC (f1).",
        params: { MAP: { "authenticationSetList": "quintupletList (5 vecteurs)", "Q[0].RAND": "3C 9A 51 E2 07 B4 6D 18 F2 C0 A9 44 7E 13 85 D6", "Q[0].XRES": "B1 7E 02 4C 9D 31 A8 66", "Q[0].CK": "16 octets", "Q[0].IK": "16 octets", "Q[0].AUTN": "SQN⊕AK 6 o. ‖ AMF 0x8000 ‖ MAC 8 o." } },
        note: "Différence clé 2G/3G : AUTN permet l'authentification du réseau par la USIM (authentification mutuelle), ce qui contre les fausses stations de base." }),
      st(c, "UE", "AUTHENTICATION REQUEST", { iface: via, proto: c === "SGSN" ? "GMM" : "MM", stack: "RANAP Direct Transfer / RRC DL Direct Transfer / NAS",
        desc: "Le réseau envoie RAND et AUTN.", params: { NAS: { "Ciphering Key Sequence Number / KSI": "1", "RAND": "3C 9A 51 E2 07 B4 6D 18 F2 C0 A9 44 7E 13 85 D6", "AUTN": "8E 0F 6A 21 D3 47 80 00 5B C2 91 0A 77 E4 3F 1D" } } }),
      self("UE", "USIM : vérification AUTN (MAC, SQN)", "La USIM calcule AK, récupère SQN, vérifie XMAC = MAC (le réseau est authentique) et que SQN est dans la fenêtre attendue, puis calcule RES, CK, IK.",
        { id: "usim-check", params: { USIM: { "XMAC = MAC": "✔ réseau authentifié", "SQN": "dans la plage ✔ (sinon AUTHENTICATION FAILURE – Synch failure)", "RES": "B1 7E 02 4C 9D 31 A8 66" } } }),
      st("UE", c, "AUTHENTICATION RESPONSE", { iface: c === "SGSN" ? "Uu / Iu-PS" : "Uu / Iu-CS", proto: c === "SGSN" ? "GMM" : "MM", stack: "NAS",
        desc: "Le UE renvoie RES.", params: { NAS: { "Authentication Response Parameter (RES)": "B1 7E 02 4C 9D 31 A8 66" } } }),
      self(c, (c === "SGSN" ? "SGSN" : "VLR") + " : RES = XRES ✔", "Le cœur compare RES et XRES : l'abonné est authentifié.", { params: { Contrôle: { "XRES": "B1 7E 02 4C 9D 31 A8 66", "RES": "B1 7E 02 4C 9D 31 A8 66" } } }),
    ];
  }

  function umtsSmc(cn) {
    const c = cn || "MSCS";
    const ifc = c === "SGSN" ? "Iu-PS" : "Iu-CS (CP)";
    return [
      st(c, "RNC", "RANAP SECURITY MODE COMMAND", { iface: ifc, proto: "RANAP", stack: "RANAP",
        desc: "Le cœur transmet CK et IK au RNC : en 3G le chiffrement/intégrité se termine au RNC.",
        params: { RANAP: { "Procedure Code": "6 (SecurityModeControl)", "Integrity Protection Information": "UIA2 / UIA1, IK (128 bits)", "Encryption Information": "UEA2 / UEA1, CK (128 bits)", "Key Status": "new" } } }),
      st("RNC", "UE", "RRC SECURITY MODE COMMAND", { iface: "Uu", proto: "RRC", stack: "RRC (intégrité protégée)",
        desc: "Activation de la protection d'intégrité (MAC-I) puis du chiffrement.",
        params: { RRC: { "Integrity Protection Mode": "Start, UIA2, FRESH 0x5C1E07A3", "Ciphering Mode": "Start/restart, UEA2", "CN Domain": c === "SGSN" ? "PS" : "CS" } } }),
      st("UE", "RNC", "RRC SECURITY MODE COMPLETE", { iface: "Uu", proto: "RRC", stack: "RRC (protégé)", desc: "Le UE confirme ; les messages suivants sont protégés.", params: { RRC: { "Uplink Integrity Protection Activation": "RRC SN 3" } } }),
      st("RNC", c, "RANAP SECURITY MODE COMPLETE", { iface: ifc, proto: "RANAP", stack: "RANAP", desc: "Le RNC indique les algorithmes choisis.", params: { RANAP: { "Chosen Integrity Protection Algorithm": "UIA2", "Chosen Encryption Algorithm": "UEA2" } } }),
    ];
  }

  function umtsIuRelease(cn) {
    const c = cn || "MSCS";
    const ifc = c === "SGSN" ? "Iu-PS" : "Iu-CS (CP)";
    return [
      st(c, "RNC", "RANAP IU RELEASE COMMAND", { iface: ifc, proto: "RANAP", stack: "RANAP", desc: "Libération de la connexion Iu.", params: { RANAP: { "Cause": "Normal release (83)" } } }),
      st("RNC", "UE", "RRC CONNECTION RELEASE", { iface: "Uu", proto: "RRC", stack: "RRC", desc: "Libération de la connexion RRC.", params: { RRC: { "Release Cause": "normalEvent" } } }),
      st("UE", "RNC", "RRC CONNECTION RELEASE COMPLETE", { iface: "Uu", proto: "RRC", stack: "RRC", desc: "Le UE repasse en mode Idle.", params: { RRC: { "Message": "Release Complete" } } }),
      st("RNC", c, "RANAP IU RELEASE COMPLETE", { iface: ifc, proto: "RANAP", stack: "RANAP / SCCP RLSD", desc: "Fin de la connexion de signalisation Iu.", params: { RANAP: { "Message": "Iu Release Complete" } } }),
    ];
  }

  // ctx : contexte H.248 existant (sinon le MGW en crée un)
  function umtsCsRab(ctx) {
    return [
      st("MSCS", "MGW", "H.248 ADD.req (terminaison Iu)", { iface: "Mc (H.248)", proto: "H248", stack: "SCTP / H.248 (TS 29.232)",
        desc: ctx ? "Le MSC Server ajoute au contexte existant la terminaison côté RAN (Iu-UP sur IP)." : "Le MSC Server demande au MGW de créer un contexte et une terminaison côté RAN (Iu-UP sur IP).",
        params: { "H.248": { "Transaction ID": "0x2A01", "Context": ctx || "$ (nouveau)", "Termination": "$ (Iu/RTP)", "Media": "Iu-UP support mode, AMR 12.2", "Stream Mode": "Inactive" } } }),
      st("MGW", "MSCS", "H.248 ADD.reply", { iface: "Mc (H.248)", proto: "H248", stack: "H.248",
        desc: "Le MGW retourne le contexte et l'adresse de transport à fournir au RNC.",
        params: { "H.248": { "Context": "4711", "Termination": "ip/iu/0017", "Local Descriptor": "IP 10.30.1.15, port UDP 50624", "Binding ID": "0x00001A2F" } } }),
      st("MSCS", "RNC", "RANAP RAB ASSIGNMENT REQUEST", { iface: "Iu-CS (CP)", proto: "RANAP", stack: "RANAP",
        desc: "Demande d'établissement du RAB voix vers l'adresse du MGW.",
        params: { RANAP: { "Procedure Code": "0 (RAB-Assignment)", "RAB-ID": "1", "RAB Parameters": { "Traffic Class": "Conversational", "Max Bit Rate": "12.2 kbit/s", "Guaranteed Bit Rate": "12.2 kbit/s", "SDU Format": "AMR 12.2 : RFCI 0/1/2 (81/103/60 bits)", "Transfer Delay": "80 ms" }, "User Plane Mode": "support mode for pre-defined SDU sizes", "Transport Layer Address": "10.30.1.15 (MGW)", "Iu Transport Association": "Binding ID 0x00001A2F" } } }),
      st("RNC", "UE", "RADIO BEARER SETUP", { iface: "Uu", proto: "RRC", stack: "RRC", desc: "Configuration des radio bearers voix (3 sous-flux AMR).", params: { RRC: { "RAB Info": "RAB-ID 1, CN domain CS", "RB": "RB5/RB6/RB7 (AMR classes A/B/C), RLC TM", "Transport Channel": "DCH 12.2 kbit/s" } } }),
      st("UE", "RNC", "RADIO BEARER SETUP COMPLETE", { iface: "Uu", proto: "RRC", stack: "RRC", desc: "Radio bearers configurés.", params: { RRC: { "COUNT-C activation time": "CFN 120" } } }),
      st("RNC", "MGW", "Iu-UP INITIALISATION", { iface: "Iu-CS (UP)", proto: "IUUP", stack: "Iu-UP / RTP / UDP / IP (TS 25.415)",
        desc: "Initialisation du protocole Iu-UP entre RNC et MGW : négociation des RFCI.", params: { "Iu-UP": { "PDU Type": "14 (Control)", "Procedure": "Initialisation", "RFCI": "0: 81+103+60 bits, 1: 39 bits (SID), 2: 0 (NO_DATA)" } } }),
      st("MGW", "RNC", "Iu-UP INITIALISATION ACK", { iface: "Iu-CS (UP)", proto: "IUUP", stack: "Iu-UP", desc: "Plan usager Iu prêt.", params: { "Iu-UP": { "Ack/Nack": "ACK" } } }),
      st("RNC", "MSCS", "RANAP RAB ASSIGNMENT RESPONSE", { iface: "Iu-CS (CP)", proto: "RANAP", stack: "RANAP", desc: "RAB établi.", params: { RANAP: { "RAB-SetupOrModifiedList": "RAB-ID 1 ✔" } } }),
    ];
  }

  /* =================================================================
   * INTERFACE Nc : SIP-I (par défaut) avec variante BICC
   * SIP-I (ITU-T Q.1912.5 / TS 29.231) : le message ISUP est encapsulé dans le corps SIP
   * (multipart : application/sdp + application/ISUP). IAM → INVITE, ACM → 180 Ringing,
   * ANM → 200 OK puis ACK, CPG → 181 (renvoi, avant réponse) ou INFO (après réponse).
   * BICC CS2 (Q.1902) : mêmes messages qu'ISUP, support Nb négocié par APM / IPBCP.
   * L'application choisit la variante (window.SIM.variantes.Nc).
   * ================================================================= */
  const NC_DOMAINE = "mnc001.mcc001.3gppnetwork.org";
  const sipUri = (num, hote) => "sip:+" + String(num).replace(/\D/g, "") + "@" + hote + "." + NC_DOMAINE + ";user=phone";
  SIM.variantes = Object.assign(SIM.variantes || {}, { Nc: { libelle: "Signalisation Nc", options: ["SIP-I", "BICC"], defaut: "SIP-I" } });

  // type : IAM, ACM, ANM, CPG ; o : { isup, desc, id, label, apres (CPG après réponse), appelant, appele }
  function nc(from, to, type, o = {}) {
    const isup = o.isup || {};
    const lab = o.label ? " " + o.label : "";
    const sipNom = { IAM: "SIP INVITE", ACM: "SIP 180 Ringing", ANM: "SIP 200 OK (INVITE)", CPG: o.apres ? "SIP INFO" : "SIP 181 Call Is Being Forwarded" }[type];
    const sip = {};
    if (type === "IAM") {
      Object.assign(sip, {
        "Request-URI": sipUri(o.appele || "", "mscs01"),
        "From": "<" + sipUri(o.appelant || ID.B_NUM, "gmsc01") + ">",
        "To": "<" + sipUri(o.appele || "", "mscs01") + ">",
        "Content-Type": "multipart/mixed (application/sdp + application/ISUP;version=itu-t92+)",
        "SDP (offre)": "c=IN IP4 10.30.2.20 · m=audio 40000 RTP/AVP 96 97 · a=rtpmap:96 AMR/8000 · a=rtpmap:97 PCMA/8000",
      });
    } else if (type === "ANM") {
      Object.assign(sip, { "Status-Line": "SIP/2.0 200 OK", "Content-Type": "multipart/mixed", "SDP (réponse)": "c=IN IP4 10.30.1.15 · m=audio 50624 RTP/AVP 96 · a=rtpmap:96 AMR/8000" });
    } else if (type === "ACM") {
      Object.assign(sip, { "Status-Line": "SIP/2.0 180 Ringing", "Content-Type": "application/ISUP;version=itu-t92+" });
    } else {
      Object.assign(sip, o.apres ? { "Method": "INFO (dans le dialogue établi)", "Content-Type": "application/ISUP;version=itu-t92+" } : { "Status-Line": "SIP/2.0 181 Call Is Being Forwarded", "Content-Type": "application/ISUP;version=itu-t92+" });
    }
    const params = { SIP: sip };
    params["ISUP encapsulé (" + type + ")"] = isup;
    const biccParams = Object.assign(type === "IAM" ? { "Call Instance Code": "0x00000A51" } : {}, isup,
      type === "IAM" ? { "APM": "BAT ASE : Action = Connect forward, Codec list AMR2 / G.711, BNC-ID 0x7A1 (IPBCP)" } : {});
    return st(from, to, sipNom + lab, {
      id: o.id, iface: "Nc (SIP-I)", proto: "SIP", stack: "SIP-I (Q.1912.5) / UDP-SCTP / IP",
      desc: o.desc, params, note: o.note,
      variants: { BICC: { msg: "BICC " + type + lab, iface: "Nc (BICC)", proto: "BICC", stack: "M3UA / BICC CS2 (Q.1902)", params: { BICC: biccParams } } },
    });
  }
  // ACK SIP après le 200 OK (n'existe pas en BICC)
  function ncAck(from, to) {
    return st(from, to, "SIP ACK", { iface: "Nc (SIP-I)", proto: "SIP", stack: "SIP-I",
      desc: "Le GMSC Server acquitte le 200 OK : le dialogue SIP est établi.", params: { SIP: { "Method": "ACK", "CSeq": "1 ACK" } },
      variants: { BICC: { omit: true } } });
  }

  /* =================================================================
   * WORKFLOWS 3G
   * ================================================================= */
  SIM.workflows.push({
    id: "3g-lu", gen: "3G", topo: "3G", category: "Mobilité & Sécurité",
    title: "Location Update UMTS — Authentification AKA (Quintuplets)",
    description: "Location Update sur Iu-CS : connexion RRC, RANAP Initial UE Message, authentification mutuelle AKA (RAND/AUTN/RES), Security Mode (UIA/UEA au RNC), Update Location / ISD sur MAP-D, TMSI et libération Iu. (Le domaine PS suit la même logique avec GMM Routing Area Update vers le SGSN.)",
    nodes: ["UE", "NODEB", "RNC", "MSCS", "HLR"],
    steps: [].concat(
      umtsRrc("registration", "LOCATION UPDATING REQUEST", "MSCS", { "Location Updating Type": "Normal location updating (00)", "Ciphering Key Sequence Number": "7 (aucune clé)", "LAI (ancien)": "001-01-LAC 0x0090", "Mobile Identity": "IMSI " + ID.IMSI, "MS Classmark 3": "UMTS FDD, GSM 900/1800" }),
      umtsAuth("MSCS"),
      umtsSmc("MSCS"),
      [
        st("MSCS", "HLR", "MAP UPDATE LOCATION", { iface: "D (MAP)", proto: "MAP", stack: "TCAP Begin / MAP v3", desc: "Enregistrement du nouveau VLR au HLR.", params: { MAP: { "Operation": "updateLocation (2)", "IMSI": ID.IMSI, "msc-Number": ID.MSC_GT, "vlr-Number": ID.VLR_GT } } }),
        st("HLR", "MSCS", "MAP INSERT SUBSCRIBER DATA", { iface: "D (MAP)", proto: "MAP", stack: "TCAP Continue / MAP", desc: "Profil CS téléchargé.", params: { MAP: { "MSISDN": ID.MSISDN, "teleserviceList": "TS11, TS21, TS22", "provisionedSS": { "CFNRy (0x2A)": "A+R+P → " + ID.FTN + ", noReplyConditionTime 20 s", "CW": "Actif", "CLIP": "Provisionné" } } } }),
        st("MSCS", "HLR", "MAP INSERT SUBSCRIBER DATA ack", { iface: "D (MAP)", proto: "MAP", stack: "TCAP Continue / MAP", desc: "Accusé de réception.", params: { MAP: { "Result": "OK" } } }),
        st("HLR", "MSCS", "MAP UPDATE LOCATION ack", { iface: "D (MAP)", proto: "MAP", stack: "TCAP End / MAP", desc: "Fin de la mise à jour.", params: { MAP: { "hlr-Number": ID.HLR_GT } } }),
        st("MSCS", "UE", "LOCATION UPDATING ACCEPT", { iface: "Iu-CS / Uu", proto: "MM", stack: "RANAP Direct Transfer / RRC / MM", desc: "Acceptation et nouveau TMSI.", params: { MM: { "LAI": ID.LAI, "Mobile Identity": "TMSI " + ID.TMSI } } }),
        st("UE", "MSCS", "TMSI REALLOCATION COMPLETE", { iface: "Uu / Iu-CS", proto: "MM", stack: "MM", desc: "TMSI stocké dans la USIM.", params: { MM: { "Message": "TMSI Reallocation Complete" } } }),
      ],
      umtsIuRelease("MSCS")
    ),
  });

  SIM.workflows.push({
    id: "3g-moc", gen: "3G", topo: "3G", category: "Service Voix (CS)",
    title: "Appel sortant (MOC) — Architecture R4 (MSC Server / MGW)",
    description: "Appel MOC avec séparation plan de contrôle / plan usager : le MSC Server traite la signalisation (RANAP, ISUP) et pilote le MGW en H.248 (interface Mc). À réception de l'ACM, le RAB voix est établi entre le RNC et le MGW (Iu-UP) avant l'ALERTING ; le MGW transcode AMR ↔ G.711 vers le PSTN.",
    nodes: ["UE", "NODEB", "RNC", "MSCS", "MGW", "PSTN"],
    steps: [].concat(
      umtsRrc("originatingConversationalCall", "CM SERVICE REQUEST", "MSCS", { "CM Service Type": "Mobile originating call establishment", "Ciphering Key Sequence Number": "1", "Mobile Identity": "TMSI " + ID.TMSI }),
      umtsSmc("MSCS"),
      [
        st("UE", "MSCS", "SETUP", { id: "setup", iface: "Uu / Iu-CS", proto: "CC", stack: "RRC UL Direct Transfer / RANAP Direct Transfer / CC", desc: "Numéro composé et capacités.", params: { CC: { "Bearer Capability": "Speech, UMTS AMR 2", "Called Party BCD Number": "International – " + ID.B_NUM, "Supported Codec List": "UMTS AMR2, UMTS AMR-WB" } } }),
        self("MSCS", "VLR : Send Info For Outgoing Call", "Contrôles d'autorisation (ODB, barrières, CAMEL O-CSI).", { params: { VLR: { "Résultat": "Complete Call" } } }),
        st("MSCS", "UE", "CALL PROCEEDING", { iface: "Iu-CS / Uu", proto: "CC", stack: "CC", desc: "Établissement en cours.", params: { CC: { "Transaction Identifier": "TI 0" } } }),
      ],
      [
        st("MSCS", "MGW", "H.248 ADD.req (terminaison TDM)", { iface: "Mc (H.248)", proto: "H248", stack: "SCTP / H.248 (TS 29.232)", desc: "Le MSC Server crée le contexte avec la terminaison TDM vers le PSTN (circuit de l'IAM).", params: { "H.248": { "Transaction ID": "0x2A00", "Context": "$ (nouveau)", "Termination": "tdm/e1-3/ts-17 (CIC 210)", "Media": "G.711 A-law", "Stream Mode": "Inactive" } } }),
        st("MGW", "MSCS", "H.248 ADD.reply", { iface: "Mc (H.248)", proto: "H248", stack: "H.248", desc: "Contexte 4711 créé avec la terminaison TDM.", params: { "H.248": { "Context": "4711", "Termination": "tdm/e1-3/ts-17" } } }),
        st("MSCS", "PSTN", "ISUP IAM", { iface: "ISUP/M3UA", proto: "ISUP", stack: "M3UA / ISUP", desc: "Initial Address Message vers le réseau fixe. Aucun RAB n'est encore établi.", params: { ISUP: { "CIC": "210", "Called Party Number": "International – " + ID.B_NUM, "Calling Party Number": ID.MSISDN, "Calling Party's Category": "Ordinary", "Transmission Medium Requirement": "Speech" } } }),
        st("PSTN", "MSCS", "ISUP ACM", { iface: "ISUP/M3UA", proto: "ISUP", stack: "ISUP", desc: "L'appelé est libre et sonne : le MSC Server déclenche l'établissement du RAB voix avant l'ALERTING.", params: { ISUP: { "CIC": "210", "Backward Call Indicators": "Subscriber free" } } }),
      ],
      umtsCsRab("4711"),
      [
        st("MSCS", "MGW", "H.248 MODIFY.req (backward through-connect)", { iface: "Mc (H.248)", proto: "H248", stack: "H.248", desc: "Ouverture du sens retour pour faire entendre la tonalité de retour d'appel au UE.", params: { "H.248": { "Context": "4711", "Termination": "tdm/e1-3/ts-17", "Stream Mode": "SendOnly → RAN" } } }),
        st("MSCS", "UE", "ALERTING", { iface: "Iu-CS / Uu", proto: "CC", stack: "CC", desc: "Retour d'appel.", params: { CC: { "Progress Indicator": "#8 In-band info" } } }),
        st("PSTN", "MSCS", "ISUP ANM", { iface: "ISUP/M3UA", proto: "ISUP", stack: "ISUP", desc: "Décroché distant.", params: { ISUP: { "CIC": "210" } } }),
        st("MSCS", "MGW", "H.248 MODIFY.req (both-way)", { iface: "Mc (H.248)", proto: "H248", stack: "H.248", desc: "Connexion bidirectionnelle dans le MGW.", params: { "H.248": { "Context": "4711", "Termination": "ip/iu/0017 + tdm/e1-3/ts-17", "Stream Mode": "SendReceive" } } }),
        st("MSCS", "UE", "CONNECT", { iface: "Iu-CS / Uu", proto: "CC", stack: "CC", desc: "Notification de réponse.", params: { CC: { "Transaction Identifier": "TI 0" } } }),
        st("UE", "MSCS", "CONNECT ACKNOWLEDGE", { iface: "Uu / Iu-CS", proto: "CC", stack: "CC", desc: "Appel actif.", params: { CC: { "Call State": "U10 Active" } } }),
        st("UE", "PSTN", "Communication vocale établie", { iface: "Uu ↔ Iu-UP (RTP) ↔ MGW ↔ TDM E1", proto: "VOICE", stack: "Plan usager R4", desc: "La voix ne passe jamais par le MSC Server : AMR sur Iu-UP jusqu'au MGW, transcodée en G.711 vers le PSTN.", params: { "Plan usager": { "RAN ↔ MGW": "AMR 12.2 / Iu-UP / RTP", "MGW ↔ PSTN": "G.711 A-law, E1 TS 17", "Contexte H.248": "4711" } } }),
      ]
    ),
  });

  SIM.workflows.push({
    id: "3g-mtc", gen: "3G", topo: "3G", category: "Service Voix (CS)",
    title: "Appel entrant (MTC) — R4 (GMSC Server, Nc en SIP-I ou BICC)",
    description: "Appel terminant en architecture R4 : SRI/PRN, établissement sur Nc entre GMSC Server et MSC Server (SIP INVITE avec ISUP encapsulé et SDP, ou IAM BICC avec APM selon la variante choisie), paging RANAP, Paging Response, établissement du RAB vers le MGW et connexion.",
    nodes: ["UE", "NODEB", "RNC", "MSCS", "MGW", "HLR", "GMSC", "PSTN"],
    steps: [].concat(
      [
        st("PSTN", "GMSC", "ISUP IAM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "Appel vers le MSISDN.", params: { ISUP: { "CIC": "88", "Called Party Number": ID.MSISDN, "Calling Party Number": ID.B_NUM } } }),
        st("GMSC", "HLR", "MAP SEND ROUTING INFORMATION", { id: "sri", iface: "C (MAP)", proto: "MAP", stack: "TCAP Begin / MAP", desc: "Interrogation HLR.", params: { MAP: { "Operation": "sendRoutingInfo (22)", "msisdn": ID.MSISDN, "interrogationType": "basicCall" } } }),
        st("HLR", "MSCS", "MAP PROVIDE ROAMING NUMBER", { iface: "D (MAP)", proto: "MAP", stack: "TCAP Begin / MAP", desc: "Demande de MSRN.", params: { MAP: { "Operation": "provideRoamingNumber (4)", "IMSI": ID.IMSI, "msisdn": ID.MSISDN } } }),
        st("MSCS", "HLR", "MAP PROVIDE ROAMING NUMBER ack", { iface: "D (MAP)", proto: "MAP", stack: "TCAP End / MAP", desc: "MSRN alloué.", params: { MAP: { "roamingNumber": ID.MSRN } } }),
        st("HLR", "GMSC", "MAP SEND ROUTING INFORMATION ack", { iface: "C (MAP)", proto: "MAP", stack: "TCAP End / MAP", desc: "MSRN transmis au GMSC Server.", params: { MAP: { "roamingNumber": ID.MSRN } } }),
        nc("GMSC", "MSCS", "IAM", { label: "(MSRN)", appele: ID.MSRN, desc: "Routage vers le MSC Server visité. En SIP-I, le support Nb est négocié par l'offre SDP ; en BICC, par APM (IPBCP).", isup: { "Called Party Number": ID.MSRN + " (MSRN)", "Calling Party Number": ID.B_NUM } }),
        self("MSCS", "VLR : Send Info For Incoming Call", "Résolution MSRN → IMSI et lancement du paging.", { params: { VLR: { "IMSI": ID.IMSI, "LA": "0x0100", "Résultat": "Page MS" } } }),
        st("MSCS", "RNC", "RANAP PAGING", { iface: "Iu-CS (CP)", proto: "RANAP", stack: "SCCP UDT / RANAP", desc: "Paging dans la LA.", params: { RANAP: { "Procedure Code": "14 (Paging)", "CN-DomainIndicator": "cs-domain", "Permanent NAS UE Identity": "IMSI " + ID.IMSI, "Temporary UE ID": "TMSI " + ID.TMSI, "Paging Cause": "terminating conversational call" } } }),
        st("RNC", "UE", "PAGING TYPE 1", { iface: "Uu (PCH)", proto: "RRC", stack: "RRC", desc: "Paging sur le PCH.", params: { RRC: { "Paging Record": "CN identity : TMSI " + ID.TMSI + ", CS domain", "Paging Cause": "Terminating Conversational Call" } } }),
      ],
      umtsRrc("terminatingConversationalCall", "PAGING RESPONSE", "MSCS", { "Ciphering Key Sequence Number": "1", "Mobile Identity": "TMSI " + ID.TMSI }, "RR"),
      umtsSmc("MSCS"),
      [
        st("MSCS", "UE", "SETUP", { iface: "Iu-CS / Uu", proto: "CC", stack: "CC", desc: "Présentation de l'appel.", params: { CC: { "Signal": "Alerting on", "Calling Party BCD Number": ID.B_NUM } } }),
        st("UE", "MSCS", "CALL CONFIRMED", { iface: "Uu / Iu-CS", proto: "CC", stack: "CC", desc: "Acceptation de l'appel.", params: { CC: { "Bearer Capability": "Speech, UMTS AMR 2" } } }),
      ],
      umtsCsRab(),
      [
        st("UE", "MSCS", "ALERTING", { iface: "Uu / Iu-CS", proto: "CC", stack: "CC", desc: "Le UE sonne.", params: { CC: { "Call State": "U7" } } }),
        nc("MSCS", "GMSC", "ACM", { desc: "Address Complete : le UE sonne.", isup: { "Backward Call Indicators": "Subscriber free" } }),
        st("GMSC", "PSTN", "ISUP ACM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "Retour d'appel pour l'appelant.", params: { ISUP: { "CIC": "88" } } }),
        st("UE", "MSCS", "CONNECT", { iface: "Uu / Iu-CS", proto: "CC", stack: "CC", desc: "Décroché.", params: { CC: { "Transaction Identifier": "TI 8" } } }),
        st("MSCS", "MGW", "H.248 MODIFY.req (both-way)", { iface: "Mc (H.248)", proto: "H248", stack: "H.248", desc: "Through-connect bidirectionnel.", params: { "H.248": { "Context": "4711", "Stream Mode": "SendReceive" } } }),
        nc("MSCS", "GMSC", "ANM", { desc: "Réponse de l'abonné mobile.", isup: { "Message": "Answer" } }),
        ncAck("GMSC", "MSCS"),
        st("GMSC", "PSTN", "ISUP ANM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "Début de taxation.", params: { ISUP: { "CIC": "88" } } }),
        st("MSCS", "UE", "CONNECT ACKNOWLEDGE", { iface: "Iu-CS / Uu", proto: "CC", stack: "CC", desc: "Appel actif.", params: { CC: { "Call State": "N10 Active" } } }),
      ]
    ),
  });

  /* ---------- 3G : série complète des renvois (CFU, CFB, CFNRy, CFNRc) — architecture R4 ----------
   * Même codage que la série 2G (constante CF). Le GMSC Server dialogue avec le MSC Server
   * sur Nc (SIP-I ou BICC selon la variante choisie), le réseau externe reste en ISUP.
   */
  function umtsMtcTete(hlrTxt, hlrEtat) {
    return [
      st("PSTN", "GMSC", "ISUP IAM", { iface: "ISUP", proto: "ISUP", stack: "MTP3 / ISUP",
        desc: "Un abonné fixe appelle le MSISDN de l'abonné UMTS.", params: { ISUP: { "CIC": "91", "Called Party Number": "NoA International – " + ID.MSISDN, "Calling Party Number": ID.B_NUM } } }),
      st("GMSC", "HLR", "MAP SEND ROUTING INFORMATION", { id: "sri", iface: "C (MAP)", proto: "MAP", stack: "TCAP Begin / MAP v3",
        desc: "Interrogation du HLR par le GMSC Server.", params: { MAP: { "Operation": "sendRoutingInfo (opCode 22)", "msisdn": ID.MSISDN, "interrogationType": "basicCall", "gmsc-Address": ID.GMSC_GT } } }),
      self("HLR", "HLR : analyse du profil", hlrTxt, { params: { HLR: hlrEtat || { "CFU": "Inactif", "CFB / CFNRy / CFNRc": "A+R+P → " + ID.FTN + " (exécutés par le VLR)", "Décision": "Demander un MSRN au VLR" } } }),
      st("HLR", "MSCS", "MAP PROVIDE ROAMING NUMBER", { iface: "D (MAP)", proto: "MAP", stack: "TCAP Begin / MAP",
        desc: "Demande de MSRN au VLR.", params: { MAP: { "Operation": "provideRoamingNumber (opCode 4)", "IMSI": ID.IMSI, "msisdn": ID.MSISDN } } }),
      st("MSCS", "HLR", "MAP PROVIDE ROAMING NUMBER ack", { iface: "D (MAP)", proto: "MAP", stack: "TCAP End / MAP", desc: "MSRN alloué.", params: { MAP: { "roamingNumber (MSRN)": ID.MSRN } } }),
      st("HLR", "GMSC", "MAP SEND ROUTING INFORMATION ack", { iface: "C (MAP)", proto: "MAP", stack: "TCAP End / MAP", desc: "MSRN transmis au GMSC Server.", params: { MAP: { "roamingNumber": ID.MSRN } } }),
      nc("GMSC", "MSCS", "IAM", { label: "(MSRN)", appele: ID.MSRN, desc: "Routage de l'appel vers le MSC Server visité.", isup: { "Called Party Number": ID.MSRN + " (MSRN)", "Calling Party Number": ID.B_NUM } }),
    ];
  }

  function umtsMtcRadio() {
    return [].concat(
      [
        st("MSCS", "RNC", "RANAP PAGING", { iface: "Iu-CS (CP)", proto: "RANAP", stack: "SCCP UDT / RANAP", desc: "Paging du UE dans sa zone de localisation.",
          params: { RANAP: { "Procedure Code": "14 (Paging)", "CN-DomainIndicator": "cs-domain", "Permanent NAS UE Identity": "IMSI " + ID.IMSI, "Temporary UE ID": "TMSI " + ID.TMSI, "Paging Cause": "terminating conversational call" } } }),
        st("RNC", "UE", "PAGING TYPE 1", { iface: "Uu (PCH)", proto: "RRC", stack: "RRC", desc: "Paging sur le PCH.", params: { RRC: { "Paging Record": "TMSI " + ID.TMSI + ", CS domain", "Paging Cause": "Terminating Conversational Call" } } }),
      ],
      umtsRrc("terminatingConversationalCall", "PAGING RESPONSE", "MSCS", { "Ciphering Key Sequence Number": "1", "Mobile Identity": "TMSI " + ID.TMSI }, "RR"),
      umtsSmc("MSCS"),
      [
        st("MSCS", "UE", "SETUP", { iface: "Iu-CS / Uu", proto: "CC", stack: "CC", desc: "Présentation de l'appel.", params: { CC: { "Transaction Identifier": "TI 8", "Signal": "Alerting on", "Calling Party BCD Number": ID.B_NUM } } }),
        st("UE", "MSCS", "CALL CONFIRMED", { iface: "Uu / Iu-CS", proto: "CC", stack: "CC", desc: "Le UE accepte l'appel.", params: { CC: { "Bearer Capability": "Speech, UMTS AMR 2" } } }),
      ],
      umtsCsRab()
    );
  }

  // origine : "MSCS" (renvoi au MSC Server visité) ou "GMSC" (renvoi au GMSC Server sur ordre du HLR)
  function umtsBrancheRenvoi(origine, cf, cpg) {
    const out = [];
    if (origine === "MSCS") {
      out.push(st("MSCS", "MGW", "H.248 ADD.req (terminaison TDM vers le FTN)", { iface: "Mc (H.248)", proto: "H248", stack: "H.248",
        desc: "Le MSC Server ajoute au contexte la terminaison vers le réseau du FTN, reliée au support venant du GMSC Server.",
        params: { "H.248": { "Context": "$ ou contexte existant", "Termination": "tdm/e1-4/ts-9 (CIC 655)", "Topology": "Nb (appelant) ↔ tdm FTN bothway" } } }));
      out.push(st("MGW", "MSCS", "H.248 ADD.reply", { iface: "Mc (H.248)", proto: "H248", stack: "H.248", desc: "Terminaison créée.", params: { "H.248": { "Context": "4712", "Termination": "tdm/e1-4/ts-9" } } }));
    }
    out.push(st(origine, "EXT", "ISUP IAM (renvoyé – " + cf.lib + ")", { id: "iam-fwd", iface: "ISUP", proto: "ISUP", stack: "MTP3 / ISUP",
      desc: "Nouvelle branche vers le FTN, avec les informations de redirection.",
      params: { ISUP: { "CIC": "655", "Called Party Number": "NoA International – " + ID.FTN, "Calling Party Number": ID.B_NUM, "Redirecting Number": ID.MSISDN, "Original Called Number": ID.MSISDN,
        "Redirection Information": { "Redirecting Indicator": "Call diverted (011)", "Original Redirection Reason": cf.isup, "Redirection Counter": "1", "Redirecting Reason": cf.isup } } } }));
    out.push(st("EXT", origine, "ISUP ACM", { id: "acm-fwd", iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "Le poste de renvoi sonne.", params: { ISUP: { "CIC": "655", "Backward Call Indicators": "Subscriber free" } } }));
    if (origine === "MSCS") {
      if (cpg) out.push(nc("MSCS", "GMSC", "CPG", { label: "(appel renvoyé)", desc: "L'ACM est déjà parti : le renvoi est signalé à l'appelant par un Call Progress (181 en SIP-I).",
        isup: { "Event Information": cf.evt, "Call Diversion Information": "Notification : presentation allowed, Redirecting reason : " + cf.isup } }));
      else out.push(nc("MSCS", "GMSC", "ACM", { desc: "Premier message arrière : il porte l'indication de renvoi.",
        isup: { "Backward Call Indicators": "Subscriber free", "Call Diversion Information": "Notification : presentation allowed, Redirecting reason : " + cf.isup } }));
    }
    out.push(cpg
      ? st("GMSC", "PSTN", "ISUP CPG", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "CPG vers l'appelant.", params: { ISUP: { "CIC": "91", "Event Information": cf.evt } } })
      : st("GMSC", "PSTN", "ISUP ACM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "L'appelant entend le retour d'appel du FTN.", params: { ISUP: { "CIC": "91" } } }));
    out.push(st("EXT", origine, "ISUP ANM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "Décroché au FTN.", params: { ISUP: { "CIC": "655" } } }));
    if (origine === "MSCS") { out.push(nc("MSCS", "GMSC", "ANM", { desc: "Réponse relayée vers le GMSC Server.", isup: { "Message": "Answer" } })); out.push(ncAck("GMSC", "MSCS")); }
    out.push(st("GMSC", "PSTN", "ISUP ANM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "Communication établie entre l'appelant et le FTN.", params: { ISUP: { "CIC": "91" } } }));
    return out;
  }

  const NOEUDS_CF3 = ["UE", "RNC", "MSCS", "MGW", "HLR", "GMSC", "PSTN", "EXT"];

  SIM.workflows.push({
    id: "3g-cfu", gen: "3G", topo: "3G", category: "Services Supplémentaires",
    title: "Renvoi inconditionnel (CFU) — exécuté au GMSC Server",
    description: "CFU actif : le HLR ne demande pas de MSRN et répond au SendRoutingInfo avec le FTN ; le GMSC Server route directement l'appel vers le FTN (le MSC Server visité et le UE ne sont pas sollicités). L'enregistrement du renvoi par l'abonné est détaillé dans le workflow 2G.",
    nodes: ["UE", "MSCS", "HLR", "GMSC", "PSTN", "EXT"],
    steps: [].concat(
      umtsMtcTete("CFU actif (A+R+P) : pas de PRN vers le VLR, les données de renvoi sont retournées directement.", { "CFU": "A+R+P → " + ID.FTN, "Décision": "Forwarding data dans la réponse SRI" }).slice(0, 3),
      [st("HLR", "GMSC", "MAP SEND ROUTING INFORMATION ack", { id: "sri-ack", iface: "C (MAP)", proto: "MAP", stack: "TCAP End / MAP",
        desc: "Le HLR retourne le FTN au lieu d'un MSRN.",
        params: { MAP: { "IMSI": ID.IMSI, "extendedRoutingInfo": { "forwardingData": { "forwardedToNumber": "NoA International – " + ID.FTN, "forwardingOptions": "notificationToCallingParty: non, redirectingPresentation: oui, forwardingReason: unconditional (11)" } } } } })],
      umtsBrancheRenvoi("GMSC", { lib: "inconditionnel", isup: "Unconditional (0011)", evt: "Call forwarded unconditional (6)" }, false)
    ),
  });

  SIM.workflows.push({
    id: "3g-cfb", gen: "3G", topo: "3G", category: "Services Supplémentaires",
    title: "Renvoi sur occupation (CFB) — UDUB : l'abonné refuse l'appel en attente",
    description: "B est en communication et l'appel en attente est actif : l'appel de l'appelant est présenté en attente. B le refuse (DISCONNECT cause #17 User busy) : c'est l'occupation déterminée par l'usager (UDUB). Le MSC Server applique alors le CFB vers le FTN ; l'ACM étant déjà parti, l'appelant est notifié par CPG. (La variante NDUB, sans appel en attente, est détaillée dans le workflow 2G.)",
    nodes: NOEUDS_CF3,
    steps: [].concat(
      [self("UE", "Contexte : B en communication, CW actif", "L'appel avec un premier correspondant est actif (TI 0). Le profil contient CW actif et CFB A+R+P.",
        { params: { "Appel 1 (TI 0)": { "État": "U10 Active" }, VLR: { "CW": "Actif", "CFB": "A+R+P → " + ID.FTN } } })],
      umtsMtcTete("CFU inactif : l'appel est routé vers le MSC Server visité, qui évaluera l'occupation."),
      [
        self("MSCS", "VLR : SIFIC → occupé, CW actif → appel en attente", "Le UE est déjà en communication : l'appel est présenté en attente sur la connexion existante.", { params: { VLR: { "État du mobile": "Busy", "CW": "Actif", "Résultat SIFIC": "Call waiting" } } }),
        st("MSCS", "UE", "SETUP (appel en attente)", { iface: "Iu-CS / Uu", proto: "CC", stack: "CC", desc: "Nouvelle transaction TI 8 ; tonalité d'appel en attente.", params: { CC: { "Transaction Identifier": "TI 8", "Signal": "Call waiting tone on", "Calling Party BCD Number": ID.B_NUM } } }),
        st("UE", "MSCS", "CALL CONFIRMED", { iface: "Uu / Iu-CS", proto: "CC", stack: "CC", desc: "Présentation acceptée, le UE est occupé.", params: { CC: { "Transaction Identifier": "TI 8", "Cause": "#17 User busy" } } }),
        st("UE", "MSCS", "ALERTING", { iface: "Uu / Iu-CS", proto: "CC", stack: "CC", desc: "B entend la tonalité d'attente.", params: { CC: { "Transaction Identifier": "TI 8" } } }),
        nc("MSCS", "GMSC", "ACM", { desc: "L'appelant entend le retour d'appel.", isup: { "Backward Call Indicators": "Subscriber free", "Generic Notification": "Call is a waiting call" } }),
        st("GMSC", "PSTN", "ISUP ACM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "Retour d'appel.", params: { ISUP: { "CIC": "91" } } }),
        st("UE", "MSCS", "DISCONNECT", { id: "udub", iface: "Uu / Iu-CS", proto: "CC", stack: "CC", desc: "B refuse l'appel en attente : occupation déterminée par l'usager (UDUB).", params: { CC: { "Transaction Identifier": "TI 8", "Cause": "#17 User busy" } } }),
        st("MSCS", "UE", "RELEASE", { iface: "Iu-CS / Uu", proto: "CC", stack: "CC", desc: "Libération de la transaction TI 8 (l'appel 1 continue).", params: { CC: { "Transaction Identifier": "TI 8" } } }),
        st("UE", "MSCS", "RELEASE COMPLETE", { iface: "Uu / Iu-CS", proto: "CC", stack: "CC", desc: "Transaction TI 8 terminée.", params: { CC: { "Transaction Identifier": "TI 8" } } }),
        self("MSCS", "UDUB → CFB", "Cause #17 reçue du mobile : le MSC Server applique le renvoi sur occupation.", { params: { MSC: { "Événement": "UDUB (User Determined User Busy)", "ss-Code": CF.cfb.ss, "FTN": ID.FTN } } }),
      ],
      umtsBrancheRenvoi("MSCS", CF.cfb, true)
    ),
  });

  SIM.workflows.push({
    id: "3g-cfnry", gen: "3G", topo: "3G", category: "Services Supplémentaires",
    title: "Renvoi sur non-réponse (CFNRy) — timer au MSC Server visité",
    description: "L'appel est présenté au UE (paging, RAB, ALERTING) qui ne répond pas. À l'expiration du timer de non-réponse (noReplyConditionTime de l'ISD), le MSC Server libère la branche radio (DISCONNECT #19, Iu Release, H.248 SUBTRACT) et renvoie l'appel vers le FTN ; l'appelant est notifié par CPG.",
    nodes: NOEUDS_CF3,
    steps: [].concat(
      umtsMtcTete("CFU inactif : l'appel est routé vers le MSC Server visité. CFNRy (A+R+P, 20 s) est connu du VLR."),
      [self("MSCS", "VLR : SIFIC → paginer le UE", "Le UE est libre : paging. CFNRy actif, timer de 20 s.", { params: { VLR: { "État": "Idle, attaché", "CFNRy": "A+R+P → " + ID.FTN, "noReplyConditionTime": "20 s" } } })],
      umtsMtcRadio(),
      [
        st("UE", "MSCS", "ALERTING", { iface: "Uu / Iu-CS", proto: "CC", stack: "CC", desc: "Le UE sonne : le MSC Server arme le timer de non-réponse.", params: { CC: { "Call State": "U7" }, MSC: { "Timer No Reply": "Démarré (20 s)" } } }),
        nc("MSCS", "GMSC", "ACM", { desc: "Le UE sonne.", isup: { "Backward Call Indicators": "Subscriber free" } }),
        st("GMSC", "PSTN", "ISUP ACM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "L'appelant entend sonner.", params: { ISUP: { "CIC": "91" } } }),
        self("MSCS", "Timer No Reply expiré (20 s) → CFNRy", "Pas de CONNECT dans le délai : renvoi sur non-réponse.", { id: "tnr", params: { MSC: { "Événement": "No reply", "ss-Code": CF.cfnry.ss, "FTN": ID.FTN } } }),
        st("MSCS", "UE", "DISCONNECT", { iface: "Iu-CS / Uu", proto: "CC", stack: "CC", desc: "Libération de l'appel présenté au UE.", params: { CC: { "Cause": "#19 User alerting, no answer" } } }),
        st("UE", "MSCS", "RELEASE", { iface: "Uu / Iu-CS", proto: "CC", stack: "CC", desc: "Le UE arrête de sonner.", params: { CC: { "Message": "Release" } } }),
        st("MSCS", "UE", "RELEASE COMPLETE", { iface: "Iu-CS / Uu", proto: "CC", stack: "CC", desc: "Transaction CC terminée.", params: { CC: { "Message": "Release Complete" } } }),
      ],
      umtsIuRelease("MSCS"),
      [st("MSCS", "MGW", "H.248 SUBTRACT.req (terminaison Iu)", { iface: "Mc (H.248)", proto: "H248", stack: "H.248", desc: "Suppression de la terminaison côté RAN dans le MGW.", params: { "H.248": { "Context": "4711", "Termination": "ip/iu/0017" } } })],
      umtsBrancheRenvoi("MSCS", CF.cfnry, true)
    ),
  });

  SIM.workflows.push({
    id: "3g-cfnrc", gen: "3G", topo: "3G", category: "Services Supplémentaires",
    title: "Renvoi sur non-joignable (CFNRc) — échec du paging au MSC Server",
    description: "Le VLR considère le UE attaché, mais celui-ci ne répond pas au paging RANAP. À l'expiration du timer de paging, le MSC Server applique le CFNRc vers le FTN.",
    nodes: NOEUDS_CF3,
    steps: [].concat(
      umtsMtcTete("CFU inactif : l'appel est routé vers le MSC Server visité. CFNRc est connu du VLR."),
      [
        self("MSCS", "VLR : SIFIC → paginer le UE", "UE attaché pour le VLR (pas d'IMSI detach).", { params: { VLR: { "IMSI Detach flag": "Attaché", "CFNRc": "A+R+P → " + ID.FTN } } }),
        st("MSCS", "RNC", "RANAP PAGING", { iface: "Iu-CS (CP)", proto: "RANAP", stack: "RANAP", desc: "Paging dans la zone de localisation.", params: { RANAP: { "Temporary UE ID": "TMSI " + ID.TMSI, "Paging Cause": "terminating conversational call" } } }),
        st("RNC", "UE", "PAGING TYPE 1", { iface: "Uu (PCH)", proto: "RRC", stack: "RRC", desc: "Le paging est diffusé mais le UE ne l'entend pas (hors couverture).", params: { RRC: { "Paging Record": "TMSI " + ID.TMSI, "Réponse": "Aucune" } } }),
        self("MSCS", "Timer de paging expiré → CFNRc", "Pas de PAGING RESPONSE (répétition comprise) : le UE est non joignable.", { id: "no-paging", params: { MSC: { "Événement": "Not reachable", "ss-Code": CF.cfnrc.ss, "FTN": ID.FTN } },
          note: "Sans CFNRc, le MSC Server libérerait l'appel avec la cause #20 Subscriber absent." }),
      ],
      umtsBrancheRenvoi("MSCS", CF.cfnrc, false)
    ),
  });

  SIM.workflows.push({
    id: "3g-cfnrc-hlr", gen: "3G", topo: "3G", category: "Services Supplémentaires",
    title: "Renvoi sur non-joignable (CFNRc) — UE détaché, traité au HLR",
    description: "Le UE a fait un IMSI detach : le VLR répond au PRN par Absent Subscriber. Le HLR applique le CFNRc et renvoie le FTN dans la réponse au SendRoutingInfo ; le GMSC Server route directement vers le FTN.",
    nodes: ["UE", "MSCS", "HLR", "GMSC", "PSTN", "EXT"],
    steps: [].concat(
      [self("UE", "Contexte : UE éteint (IMSI DETACH)", "Le UE a envoyé un IMSI DETACH INDICATION à la mise hors tension.", { params: { VLR: { "IMSI Detach flag": "Détaché", "CFNRc": "A+R+P → " + ID.FTN } } })],
      umtsMtcTete("CFU inactif : le HLR interroge le VLR pour obtenir un MSRN.").slice(0, 4),
      [
        st("MSCS", "HLR", "MAP PROVIDE ROAMING NUMBER (error)", { id: "prn-err", iface: "D (MAP)", proto: "MAP", stack: "TCAP End / MAP ReturnError",
          desc: "Le VLR refuse d'allouer un MSRN : l'abonné est détaché.", params: { TCAP: { "Component": "ReturnError" }, MAP: { "Error": "absentSubscriber (27)", "absentSubscriberReason": "imsiDetach (0)" } } }),
        self("HLR", "HLR : abonné absent → CFNRc", "Le HLR applique le renvoi sur non-joignable.", { params: { HLR: { "CFNRc": "A+R+P → " + ID.FTN, "Décision": "Forwarding data dans la réponse SRI" } } }),
        st("HLR", "GMSC", "MAP SEND ROUTING INFORMATION ack", { id: "sri-ack", iface: "C (MAP)", proto: "MAP", stack: "TCAP End / MAP", desc: "Le HLR retourne le FTN.",
          params: { MAP: { "extendedRoutingInfo": { "forwardingData": { "forwardedToNumber": "NoA International – " + ID.FTN, "forwardingOptions": "forwardingReason: " + CF.cfnrc.map } } } } }),
      ],
      umtsBrancheRenvoi("GMSC", CF.cfnrc, false)
    ),
  });

  /* ---------- 3G : Appel en attente (CW) et double appel (HOLD / RETRIEVE) ----------
   * TS 24.083 (CW, HOLD) : le mobile occupé répond au SETUP par CALL CONFIRMED cause #17,
   * puis ALERTING ; la mise en attente se fait par HOLD / HOLD ACKNOWLEDGE,
   * la reprise par RETRIEVE / RETRIEVE ACKNOWLEDGE. Notifications ISUP/BICC par CPG
   * (Generic Notification : remote hold / remote retrieval).
   */
  SIM.workflows.push({
    id: "3g-cw-hold", gen: "3G", topo: "3G", category: "Services Supplémentaires",
    title: "Appel en attente (CW) et double appel (HOLD / RETRIEVE)",
    description: "L'abonné B est en communication avec A. C appelle B : l'appel est présenté en attente (SETUP avec tonalité d'attente, CALL CONFIRMED cause #17). B met A en attente (HOLD) et répond à C, puis alterne entre les deux correspondants (HOLD / RETRIEVE). Le MSC Server reconfigure la topologie du contexte H.248 dans le MGW et notifie les correspondants par CPG.",
    nodes: ["UE", "RNC", "MSCS", "MGW", "GMSC", "PSTN"],
    steps: [
      self("UE", "Contexte : B en communication avec A", "L'appel B ↔ A est actif (TI 0). Le profil reçu dans l'ISD contient CW actif et HOLD provisionné.",
        { params: { "Appel 1 (TI 0)": { "Correspondant A": ID.B_NUM, "État": "U10 Active", "Contexte H.248": "4711 : ip/iu/0017 ↔ tdm/e1-3/ts-17 (CIC 210)" }, VLR: { "CW (0x41)": "Actif", "HOLD (0x42)": "Provisionné" } } }),
      st("PSTN", "GMSC", "ISUP IAM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "Un troisième abonné, C, appelle B.", params: { ISUP: { "CIC": "95", "Called Party Number": ID.MSISDN, "Calling Party Number": "999 25 30 77 77 (C)" } } }),
      nc("GMSC", "MSCS", "IAM", { label: "(MSRN)", appele: ID.MSRN, appelant: "999 25 30 77 77", desc: "Après SRI/PRN (cf. workflow MTC), l'appel de C arrive au MSC Server visité.", isup: { "Called Party Number": ID.MSRN + " (MSRN)", "Calling Party Number": "999 25 30 77 77" } }),
      self("MSCS", "VLR : SIFIC → occupé, CW actif → appel en attente", "Le mobile est déjà en communication mais l'appel en attente est actif : pas de renvoi sur occupation ni de paging, l'appel est présenté sur la connexion radio existante.",
        { id: "cw", params: { VLR: { "État du mobile": "Busy (TI 0 actif)", "CW": "Actif", "Résultat SIFIC": "Call waiting" } } }),
      st("MSCS", "UE", "SETUP (appel en attente)", { iface: "Iu-CS / Uu", proto: "CC", stack: "RANAP Direct Transfer / CC", desc: "Nouvelle transaction (TI 8) sur la connexion RRC déjà établie ; le mobile émet la tonalité d'appel en attente.",
        params: { CC: { "Transaction Identifier": "TI 8", "Signal": "Call waiting tone on (0x07)", "Calling Party BCD Number": "999 25 30 77 77" } } }),
      st("UE", "MSCS", "CALL CONFIRMED", { iface: "Uu / Iu-CS", proto: "CC", stack: "CC", desc: "Le mobile accepte la présentation de l'appel en attente en indiquant qu'il est occupé.", params: { CC: { "Transaction Identifier": "TI 8", "Cause": "#17 User busy" } } }),
      st("UE", "MSCS", "ALERTING", { iface: "Uu / Iu-CS", proto: "CC", stack: "CC", desc: "B entend la tonalité d'attente pendant sa communication avec A.", params: { CC: { "Transaction Identifier": "TI 8", "Call State": "U7 Call Received" } } }),
      nc("MSCS", "GMSC", "ACM", { desc: "C est informé que l'appel est en attente chez B.", isup: { "Backward Call Indicators": "Subscriber free", "Generic Notification": "Call is a waiting call" } }),
      st("GMSC", "PSTN", "ISUP ACM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "C entend le retour d'appel.", params: { ISUP: { "CIC": "95", "Generic Notification": "Call is a waiting call" } } }),
      self("UE", "B : « Mettre en attente et répondre »", "L'utilisateur accepte l'appel en attente : le mobile met d'abord l'appel 1 en attente, puis répond à l'appel 2.", { params: { "Action utilisateur": { "Appel 1 (A)": "→ en attente", "Appel 2 (C)": "→ réponse" } } }),
      st("UE", "MSCS", "HOLD", { id: "hold-a", iface: "Uu / Iu-CS", proto: "CC", stack: "CC", desc: "Demande de mise en attente de l'appel avec A.", params: { CC: { "Transaction Identifier": "TI 0" } } }),
      st("MSCS", "MGW", "H.248 MODIFY.req (isoler A)", { iface: "Mc (H.248)", proto: "H248", stack: "H.248", desc: "La terminaison de A est isolée dans le contexte : A n'entend plus B.", params: { "H.248": { "Context": "4711", "Termination": "tdm/e1-3/ts-17 (A)", "Topology": "ip/iu/0017, tdm/e1-3/ts-17, isolate", "Signals": "Annonce / musique d'attente vers A (option)" } } }),
      st("MSCS", "PSTN", "ISUP CPG (remote hold)", { iface: "ISUP/M3UA", proto: "ISUP", stack: "ISUP", desc: "A est notifié de la mise en attente.", params: { ISUP: { "CIC": "210", "Event Information": "Progress", "Generic Notification": "Remote hold (0x79)" } } }),
      st("MSCS", "UE", "HOLD ACKNOWLEDGE", { iface: "Iu-CS / Uu", proto: "CC", stack: "CC", desc: "L'appel avec A est en attente (état auxiliaire Call Held).", params: { CC: { "Transaction Identifier": "TI 0", "Auxiliary State": "Call held" } } }),
      st("UE", "MSCS", "CONNECT", { iface: "Uu / Iu-CS", proto: "CC", stack: "CC", desc: "B répond à C.", params: { CC: { "Transaction Identifier": "TI 8" } } }),
      st("MSCS", "MGW", "H.248 ADD.req (terminaison Nb vers C)", { iface: "Mc (H.248)", proto: "H248", stack: "H.248", desc: "Le support de C (Nb, négocié par BICC/IPBCP) est ajouté au contexte et relié au RAB de B ; A reste isolé.",
        params: { "H.248": { "Context": "4711", "Termination": "$ (Nb/RTP vers C)", "Topology": "ip/iu/0017 ↔ Nb(C) bothway ; tdm(A) isolate", "Stream Mode": "SendReceive" } } }),
      st("MGW", "MSCS", "H.248 ADD.reply", { iface: "Mc (H.248)", proto: "H248", stack: "H.248", desc: "Terminaison créée.", params: { "H.248": { "Context": "4711", "Termination": "ip/nb/0042" } } }),
      nc("MSCS", "GMSC", "ANM", { desc: "Réponse vers C.", isup: { "Message": "Answer" } }),
      ncAck("GMSC", "MSCS"),
      st("GMSC", "PSTN", "ISUP ANM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "Début de taxation de l'appel C → B.", params: { ISUP: { "CIC": "95" } } }),
      st("MSCS", "UE", "CONNECT ACKNOWLEDGE", { iface: "Iu-CS / Uu", proto: "CC", stack: "CC", desc: "B parle avec C ; A est en attente. Un seul RAB voix sert les deux appels.", params: { CC: { "Transaction Identifier": "TI 8", "Call State": "U10 Active" }, "Appel 1 (TI 0)": { "État": "Active + Call held" } } }),
      self("UE", "B : « Permuter » (double appel)", "L'utilisateur alterne : l'appel actif avec C passe en attente, l'appel avec A est repris.", { params: { "Action utilisateur": { "Appel 2 (C)": "→ en attente", "Appel 1 (A)": "→ reprise" } } }),
      st("UE", "MSCS", "HOLD", { iface: "Uu / Iu-CS", proto: "CC", stack: "CC", desc: "Mise en attente de C.", params: { CC: { "Transaction Identifier": "TI 8" } } }),
      nc("MSCS", "GMSC", "CPG", { label: "(remote hold)", apres: true, desc: "C est notifié de la mise en attente (après réponse : INFO en SIP-I).", isup: { "Event Information": "Progress", "Generic Notification": "Remote hold" } }),
      st("MSCS", "UE", "HOLD ACKNOWLEDGE", { iface: "Iu-CS / Uu", proto: "CC", stack: "CC", desc: "C en attente.", params: { CC: { "Transaction Identifier": "TI 8", "Auxiliary State": "Call held" } } }),
      st("UE", "MSCS", "RETRIEVE", { id: "retrieve-a", iface: "Uu / Iu-CS", proto: "CC", stack: "CC", desc: "Reprise de l'appel avec A.", params: { CC: { "Transaction Identifier": "TI 0" } } }),
      st("MSCS", "MGW", "H.248 MODIFY.req (relier A, isoler C)", { iface: "Mc (H.248)", proto: "H248", stack: "H.248", desc: "Nouvelle topologie du contexte : le RAB de B est relié à A, C est isolé.", params: { "H.248": { "Context": "4711", "Topology": "ip/iu/0017 ↔ tdm(A) bothway ; ip/nb/0042 (C) isolate" } } }),
      st("MSCS", "PSTN", "ISUP CPG (remote retrieval)", { iface: "ISUP/M3UA", proto: "ISUP", stack: "ISUP", desc: "A est notifié de la reprise.", params: { ISUP: { "CIC": "210", "Generic Notification": "Remote retrieval (0x7A)" } } }),
      st("MSCS", "UE", "RETRIEVE ACKNOWLEDGE", { iface: "Iu-CS / Uu", proto: "CC", stack: "CC", desc: "B parle de nouveau avec A ; C est en attente.", params: { CC: { "Transaction Identifier": "TI 0", "Auxiliary State": "Idle (appel repris)" } } }),
    ],
  });

  SIM.workflows.push({
    id: "3g-pdp", gen: "3G", topo: "3G", category: "Service Data (PS)",
    title: "Activation de Contexte PDP UMTS + gestion de la QoS",
    description: "Activation PDP sur Iu-PS : Service Request, Security Mode, contrôle de la QoS demandée vs souscrite, Create PDP Context (GTPv1-C), établissement du RAB par RANAP RAB Assignment (paramètres QoS) et Radio Bearer HSPA.",
    nodes: ["UE", "NODEB", "RNC", "SGSN", "GGSN", "PDN"],
    steps: [].concat(
      umtsRrc("originatingInteractiveCall", "SERVICE REQUEST", "SGSN", { "Service Type": "Signalling (000)", "P-TMSI": "0xC0FFEE21", "PDP Context Status": "Aucun actif" }, "GMM"),
      umtsSmc("SGSN"),
      [
        st("UE", "SGSN", "ACTIVATE PDP CONTEXT REQUEST", { id: "act-req", iface: "Uu / Iu-PS", proto: "SM", stack: "RRC / RANAP Direct Transfer / SM", desc: "Le UE demande une session de données avec une QoS déterminée.",
          params: { SM: { "NSAPI": "5", "Requested QoS": { "Traffic Class": "Interactive", "Traffic Handling Priority": "1", "Max Bit Rate UL / DL": "384 / 8640 kbit/s", "SDU Error Ratio": "1×10⁻⁴", "Residual BER": "1×10⁻⁵", "Delivery Order": "Non" }, "Requested PDP Address": "IPv4 dynamique", "Access Point Name": "internet", "PCO": "DNS Server IPv4 Request" } } }),
        self("SGSN", "SGSN : QoS demandée vs QoS souscrite", "Le SGSN borne la QoS demandée par le profil souscrit reçu du HLR (ISD) : MBR DL limité à 7200 kbit/s. Il résout ensuite l'APN par DNS.",
          { id: "qos", params: { SGSN: { "QoS souscrite (HLR)": "Interactive THP 1, MBR 384/7200 kbit/s", "QoS demandée": "MBR 384/8640", "QoS retenue": "MBR 384/7200 (bornée)", "DNS": "internet.mnc001.mcc001.gprs → 10.20.0.10" } } }),
        st("SGSN", "GGSN", "GTPv1 CREATE PDP CONTEXT REQUEST", { id: "cpc-req", iface: "Gn (GTPv1)", proto: "GTPC", stack: "UDP 2123 / GTPv1-C", desc: "Création du contexte au GGSN.",
          params: { GTPv1: { "Message Type": "16", "IMSI": ID.IMSI, "TEID Data I": "0x0A020007", "TEID Control Plane": "0x0A02C007", "NSAPI": "5", "Access Point Name": "internet", "End User Address": "IPv4 dynamique", "QoS Profile": "ARP 2, Interactive THP 1, MBR 384/7200", "RAT Type": "UTRAN (1)", "IMEI(SV)": "35 209900 176148 23", "MS Time Zone": "+1h" } } }),
        st("GGSN", "SGSN", "GTPv1 CREATE PDP CONTEXT RESPONSE", { id: "cpc-rsp", iface: "Gn (GTPv1)", proto: "GTPC", stack: "UDP 2123 / GTPv1-C", desc: "Contexte créé ; le GGSN peut encore abaisser la QoS (politique APN).",
          params: { GTPv1: { "Message Type": "17", "Cause": "128 – Request accepted", "TEID Data I": "0x2210A0C4", "End User Address": "IPv4 10.45.77.20", "QoS Profile négocié": "Interactive THP 1, MBR 384/7200", "Charging ID": "0x5A3F0F2B", "PCO": "DNS 10.0.0.53" } } }),
        st("SGSN", "RNC", "RANAP RAB ASSIGNMENT REQUEST", { iface: "Iu-PS", proto: "RANAP", stack: "RANAP", desc: "Établissement du RAB PS avec les paramètres QoS négociés.",
          params: { RANAP: { "RAB-ID": "5 (= NSAPI)", "RAB Parameters": { "Traffic Class": "Interactive", "THP": "1", "Max Bit Rate DL / UL": "7200 / 384 kbit/s", "SDU Error Ratio": "1×10⁻⁴", "Delivery Order": "Not requested" }, "User Plane Mode": "transparent", "Transport Layer Address": "10.10.4.2 (SGSN GTP-U)", "GTP-TEID": "0x0A020007", "PDP Type": "IPv4" } } }),
        self("RNC", "RNC : contrôle d'admission (CAC)", "Le RNC vérifie la charge de la cellule et choisit les canaux : HS-DSCH (HSDPA) en DL et E-DCH (HSUPA) en UL.", { params: { RNC: { "Charge cellule": "62 %", "Admission": "Acceptée", "DL": "HS-DSCH", "UL": "E-DCH 2 ms TTI" } } }),
        st("RNC", "UE", "RADIO BEARER SETUP", { iface: "Uu", proto: "RRC", stack: "RRC", desc: "Configuration du radio bearer de données.", params: { RRC: { "RB Identity": "6", "RLC": "AM, PDU 336 bits", "DL Transport Channel": "HS-DSCH", "UL Transport Channel": "E-DCH" } } }),
        st("UE", "RNC", "RADIO BEARER SETUP COMPLETE", { iface: "Uu", proto: "RRC", stack: "RRC", desc: "Radio bearer prêt.", params: { RRC: { "Message": "Radio Bearer Setup Complete" } } }),
        st("RNC", "SGSN", "RANAP RAB ASSIGNMENT RESPONSE", { iface: "Iu-PS", proto: "RANAP", stack: "RANAP", desc: "RAB établi, le RNC fournit son point de terminaison GTP-U.", params: { RANAP: { "RAB-ID": "5", "Transport Layer Address": "10.40.2.9 (RNC)", "GTP-TEID": "0x7F0011A2" } } }),
        st("SGSN", "UE", "ACTIVATE PDP CONTEXT ACCEPT", { id: "act-acc", iface: "Iu-PS / Uu", proto: "SM", stack: "SM", desc: "Le UE reçoit son IP et la QoS négociée (inférieure à la QoS demandée).",
          params: { SM: { "Negotiated QoS": "Interactive THP 1, MBR 384/7200 kbit/s", "PDP Address": "10.45.77.20", "Radio Priority": "1", "PCO": "DNS 10.0.0.53" } } }),
        st("UE", "PDN", "Trafic IP (plan usager)", { iface: "Uu ↔ Iu-PS (GTP-U) ↔ Gn (GTP-U) ↔ Gi", proto: "GTPU", stack: "PDCP/RLC — GTP-U UDP 2152", desc: "Deux tunnels GTP-U : RNC ↔ SGSN (Iu-PS) et SGSN ↔ GGSN (Gn). Avec Direct Tunnel, le RNC tunnelise directement vers le GGSN.",
          params: { "GTP-U": { "Iu-PS TEID (vers RNC)": "0x7F0011A2", "Gn TEID (vers GGSN)": "0x2210A0C4" }, IP: { "UE": "10.45.77.20" } } }),
      ]
    ),
  });

  /* ---------- 3G : Routing Area Update inter-SGSN (domaine PS) ---------- */
  SIM.workflows.push({
    id: "3g-rau", gen: "3G", topo: "3G", category: "Mobilité & Sécurité",
    title: "Routing Area Update inter-SGSN (PS) — SGSN Context + Update PDP Context",
    description: "Le UE, attaché PS avec un contexte PDP actif, entre dans une zone de routage servie par un nouveau SGSN. Le nouveau SGSN récupère les contextes MM et PDP auprès de l'ancien (SGSN Context Request/Response/Ack sur Gn), met à jour le GGSN (Update PDP Context), s'enregistre au HLR (Update GPRS Location), qui supprime l'ancien SGSN (Cancel Location), puis alloue un nouveau P-TMSI.",
    nodes: ["UE", "NODEB", "RNC", "SGSN", "SGSN_OLD", "HLR", "GGSN"],
    steps: [].concat(
      [self("UE", "Nouvelle zone de routage : RAC 0x01 → 0x05", "En mode PMM-IDLE, le UE lit une RAI différente dans les informations système : il doit faire un Routing Area Update.",
        { params: { USIM: { "RAI mémorisée": "001-01-0090-RAC 0x01", "P-TMSI": "0xC0FFEE21 (ancien SGSN)", "PDP actif": "NSAPI 5, APN internet" }, "SIB 1": { "RAI diffusée": "001-01-0100-RAC 0x05" } } })],
      umtsRrc("registration", "ROUTING AREA UPDATE REQUEST", "SGSN", { "Update Type": "RA updating (000)", "GPRS Ciphering Key Sequence Number": "1", "Old RAI": "001-01-0090-RAC 0x01", "P-TMSI": "0xC0FFEE21", "Old P-TMSI Signature": "0x3A7F11", "PDP Context Status": "NSAPI 5 actif" }, "GMM"),
      [
        self("SGSN", "SGSN : P-TMSI étranger → ancien SGSN", "Le nouveau SGSN déduit l'adresse de l'ancien SGSN de l'ancienne RAI (DNS : rac0001.lac0090.mnc001.mcc001.gprs).", { params: { SGSN: { "Ancienne RAI": "001-01-0090-RAC 0x01", "Ancien SGSN": "10.10.9.1" } } }),
        st("SGSN", "SGSN_OLD", "GTP SGSN CONTEXT REQUEST", { id: "ctx-req", iface: "Gn (ancien SGSN)", proto: "GTPC", stack: "UDP 2123 / GTPv1-C (TS 29.060)",
          desc: "Le nouveau SGSN demande les contextes MM et PDP du UE.", params: { GTPv1: { "Message Type": "50 (SGSN Context Request)", "Routeing Area Identity": "001-01-0090-RAC 0x01", "P-TMSI": "0xC0FFEE21", "P-TMSI Signature": "0x3A7F11", "TEID Control Plane": "0x0B110001", "SGSN Address for Control Plane": "10.10.4.1" } } }),
        st("SGSN_OLD", "SGSN", "GTP SGSN CONTEXT RESPONSE", { iface: "Gn (ancien SGSN)", proto: "GTPC", stack: "GTPv1-C",
          desc: "L'ancien SGSN valide la signature P-TMSI et transfère l'IMSI, le contexte MM (vecteurs restants) et les contextes PDP.",
          params: { GTPv1: { "Message Type": "51 (SGSN Context Response)", "Cause": "128 – Request accepted", "IMSI": ID.IMSI, "MM Context": "UMTS keys + 2 quintuplets restants", "PDP Context": { "NSAPI": "5", "APN": "internet", "PDP Address": "10.45.77.20", "GGSN Address (C / U)": "10.20.0.10 / 10.20.0.11", "TEID GGSN (données / contrôle)": "0x2210A0C4 / 0x2210C0C4", "QoS négociée": "Interactive THP 1, MBR 384/7200" } } } }),
      ],
      umtsSmc("SGSN"),
      [
        st("SGSN", "SGSN_OLD", "GTP SGSN CONTEXT ACKNOWLEDGE", { iface: "Gn (ancien SGSN)", proto: "GTPC", stack: "GTPv1-C",
          desc: "Le nouveau SGSN confirme : l'ancien SGSN peut lui transférer les paquets en attente et marque ses contextes comme invalides.", params: { GTPv1: { "Message Type": "52 (SGSN Context Acknowledge)", "Cause": "128 – Request accepted", "TEID Data II": "0x0A020101 (réacheminement des paquets en attente)" } } }),
        st("SGSN", "GGSN", "GTP UPDATE PDP CONTEXT REQUEST", { id: "upd-req", iface: "Gn (GTPv1)", proto: "GTPC", stack: "GTPv1-C",
          desc: "Le GGSN doit envoyer les données au nouveau SGSN.", params: { GTPv1: { "Message Type": "18 (Update PDP Context Request)", "TEID (en-tête)": "0x2210C0C4", "NSAPI": "5", "SGSN Address (C / U)": "10.10.4.1 / 10.10.4.2", "TEID Data I": "0x0A020007", "TEID Control Plane": "0x0A02C007", "QoS Profile": "Interactive THP 1, MBR 384/7200", "RAT Type": "UTRAN" } } }),
        st("GGSN", "SGSN", "GTP UPDATE PDP CONTEXT RESPONSE", { iface: "Gn (GTPv1)", proto: "GTPC", stack: "GTPv1-C",
          desc: "Le tunnel est basculé vers le nouveau SGSN ; l'adresse IP du UE ne change pas.", params: { GTPv1: { "Message Type": "19 (Update PDP Context Response)", "Cause": "128 – Request accepted", "Charging ID": "0x5A3F0F2B" } } }),
        st("SGSN", "HLR", "MAP UPDATE GPRS LOCATION", { iface: "Gr (MAP)", proto: "MAP", stack: "TCAP Begin / MAP", desc: "Enregistrement du nouveau SGSN.", params: { MAP: { "Operation": "updateGprsLocation (opCode 23)", "IMSI": ID.IMSI, "sgsn-Number": ID.SGSN_GT, "sgsn-Address": "10.10.4.1" } } }),
        st("HLR", "SGSN_OLD", "MAP CANCEL LOCATION", { iface: "Gr (MAP)", proto: "MAP", stack: "TCAP Begin / MAP", desc: "Le HLR supprime l'enregistrement de l'ancien SGSN.", params: { MAP: { "Operation": "cancelLocation (opCode 3)", "IMSI": ID.IMSI, "cancellationType": "updateProcedure (0)" } } }),
        st("SGSN_OLD", "HLR", "MAP CANCEL LOCATION ack", { iface: "Gr (MAP)", proto: "MAP", stack: "TCAP End / MAP", desc: "Contextes MM et PDP effacés dans l'ancien SGSN.", params: { MAP: { "Result": "OK" } } }),
        st("HLR", "SGSN", "MAP INSERT SUBSCRIBER DATA", { iface: "Gr (MAP)", proto: "MAP", stack: "TCAP Continue / MAP", desc: "Profil GPRS téléchargé.", params: { MAP: { "MSISDN": ID.MSISDN, "gprsSubscriptionData": "APN internet (QoS souscrite MBR 384/7200), APN mms" } } }),
        st("SGSN", "HLR", "MAP INSERT SUBSCRIBER DATA ack", { iface: "Gr (MAP)", proto: "MAP", stack: "TCAP Continue / MAP", desc: "Accusé.", params: { MAP: { "Result": "OK" } } }),
        st("HLR", "SGSN", "MAP UPDATE GPRS LOCATION ack", { iface: "Gr (MAP)", proto: "MAP", stack: "TCAP End / MAP", desc: "Enregistrement terminé.", params: { MAP: { "hlr-Number": ID.HLR_GT } } }),
        st("SGSN", "UE", "ROUTING AREA UPDATE ACCEPT", { iface: "Iu-PS / Uu", proto: "GMM", stack: "RANAP Direct Transfer / GMM", desc: "Nouvelle RAI et nouveau P-TMSI ; le contexte PDP est conservé.", params: { GMM: { "Update Result": "RA updated", "Periodic RA Update Timer": "54 min", "RAI": "001-01-0100-RAC 0x05", "Allocated P-TMSI": "0xC0FFEE88", "PDP Context Status": "NSAPI 5 actif" } } }),
        st("UE", "SGSN", "ROUTING AREA UPDATE COMPLETE", { iface: "Uu / Iu-PS", proto: "GMM", stack: "GMM", desc: "Le UE confirme le nouveau P-TMSI.", params: { GMM: { "Message": "RAU Complete" } } }),
      ],
      umtsIuRelease("SGSN")
    ),
  });

  /* ---------- 3G : Activation PDP avec Direct Tunnel (TS 23.919) ---------- */
  SIM.workflows.push({
    id: "3g-pdp-dt", gen: "3G", topo: "3G", category: "Service Data (PS)",
    title: "Activation PDP avec Direct Tunnel (RNC ↔ GGSN)",
    description: "Avec le Direct Tunnel, le SGSN garde la signalisation mais sort du plan usager : il donne au RNC l'adresse et le TEID du GGSN dans le RAB Assignment, puis transmet au GGSN l'adresse et le TEID du RNC par un Update PDP Context (indicateur DTI). Un seul tunnel GTP-U relie le RNC au GGSN.",
    nodes: ["UE", "RNC", "SGSN", "GGSN", "PDN"],
    steps: [
      self("UE", "Contexte : UE attaché PS, connexion RRC et sécurité établies", "Les étapes RRC, Service Request et Security Mode sont identiques au workflow « Activation PDP UMTS ».", { params: { UE: { "PMM": "PMM-CONNECTED", "Sécurité": "UIA2 / UEA2" } } }),
      st("UE", "SGSN", "ACTIVATE PDP CONTEXT REQUEST", { iface: "Uu / Iu-PS", proto: "SM", stack: "SM", desc: "Demande de session data.", params: { SM: { "NSAPI": "5", "Requested QoS": "Interactive THP 1, MBR 384/7200", "APN": "internet", "PDP Type": "IPv4" } } }),
      self("SGSN", "SGSN : Direct Tunnel autorisé", "Le SGSN vérifie que le Direct Tunnel est permis (pas d'itinérance sans accord, pas de taxation CAMEL au SGSN, RNC compatible).", { params: { SGSN: { "Direct Tunnel": "Autorisé (APN internet, abonné home)", "DNS APN": "internet.mnc001.mcc001.gprs → 10.20.0.10" } } }),
      st("SGSN", "GGSN", "GTP CREATE PDP CONTEXT REQUEST", { iface: "Gn (GTPv1)", proto: "GTPC", stack: "GTPv1-C", desc: "Création du contexte (TEID SGSN provisoire pour le plan usager).", params: { GTPv1: { "Message Type": "16", "IMSI": ID.IMSI, "NSAPI": "5", "APN": "internet", "TEID Data I": "0x0A020007 (SGSN, provisoire)", "QoS Profile": "Interactive THP 1, MBR 384/7200" } } }),
      st("GGSN", "SGSN", "GTP CREATE PDP CONTEXT RESPONSE", { iface: "Gn (GTPv1)", proto: "GTPC", stack: "GTPv1-C", desc: "Le GGSN fournit son adresse et son TEID de plan usager.", params: { GTPv1: { "Message Type": "17", "Cause": "128 – Request accepted", "End User Address": "IPv4 10.45.77.21", "GGSN Address for User Traffic": "10.20.0.11", "TEID Data I (GGSN)": "0x2210A0D7" } } }),
      st("SGSN", "RNC", "RANAP RAB ASSIGNMENT REQUEST", { id: "rab-dt", iface: "Iu-PS", proto: "RANAP", stack: "RANAP", desc: "Direct Tunnel : le RNC reçoit l'adresse et le TEID du GGSN, et non ceux du SGSN.",
        params: { RANAP: { "RAB-ID": "5", "RAB Parameters": "Interactive, MBR 7200/384", "Transport Layer Address": "10.20.0.11 (GGSN)", "GTP-TEID": "0x2210A0D7 (GGSN)" } } }),
      st("RNC", "UE", "RADIO BEARER SETUP", { iface: "Uu", proto: "RRC", stack: "RRC", desc: "Radio bearer HSPA.", params: { RRC: { "RB": "6, RLC AM", "DL / UL": "HS-DSCH / E-DCH" } } }),
      st("UE", "RNC", "RADIO BEARER SETUP COMPLETE", { iface: "Uu", proto: "RRC", stack: "RRC", desc: "Radio bearer prêt.", params: { RRC: { "Message": "Complete" } } }),
      st("RNC", "SGSN", "RANAP RAB ASSIGNMENT RESPONSE", { iface: "Iu-PS", proto: "RANAP", stack: "RANAP", desc: "Le RNC fournit son adresse et son TEID de plan usager.", params: { RANAP: { "RAB-ID": "5", "Transport Layer Address": "10.40.2.9 (RNC)", "GTP-TEID": "0x7F0011B5" } } }),
      st("SGSN", "GGSN", "GTP UPDATE PDP CONTEXT REQUEST (DTI)", { id: "upd-dti", iface: "Gn (GTPv1)", proto: "GTPC", stack: "GTPv1-C", desc: "Le SGSN remplace son propre point de terminaison par celui du RNC.",
        params: { GTPv1: { "Message Type": "18", "Direct Tunnel Flags": "DTI = 1", "NSAPI": "5", "SGSN Address for User Traffic": "10.40.2.9 (adresse du RNC)", "TEID Data I": "0x7F0011B5 (RNC)" } } }),
      st("GGSN", "SGSN", "GTP UPDATE PDP CONTEXT RESPONSE", { iface: "Gn (GTPv1)", proto: "GTPC", stack: "GTPv1-C", desc: "Le GGSN enverra les données descendantes directement au RNC.", params: { GTPv1: { "Message Type": "19", "Cause": "128 – Request accepted" } } }),
      st("SGSN", "UE", "ACTIVATE PDP CONTEXT ACCEPT", { iface: "Iu-PS / Uu", proto: "SM", stack: "SM", desc: "Session data active.", params: { SM: { "PDP Address": "10.45.77.21", "Negotiated QoS": "Interactive THP 1, MBR 384/7200" } } }),
      st("UE", "PDN", "Trafic IP — Direct Tunnel", { iface: "Uu ↔ Direct Tunnel GTP-U (RNC ↔ GGSN) ↔ Gi", proto: "GTPU", stack: "PDCP/RLC — GTP-U UDP 2152", path: ["UE", "NODEB", "RNC", "GGSN", "PDN"],
        desc: "Un seul tunnel GTP-U RNC ↔ GGSN : moins de latence et de charge sur le SGSN.", params: { "GTP-U": { "RNC → GGSN": "TEID 0x2210A0D7", "GGSN → RNC": "TEID 0x7F0011B5" } } }),
    ],
  });

  /* ---------- 3G : Contexte PDP secondaire (TFT, QoS streaming) ---------- */
  SIM.workflows.push({
    id: "3g-pdp-secondary", gen: "3G", topo: "3G", category: "Service Data (PS)",
    title: "Contexte PDP secondaire — QoS streaming et TFT",
    description: "Le UE dispose déjà d'un contexte PDP primaire (NSAPI 5, interactive). Une application de streaming demande une QoS garantie : le UE active un contexte secondaire (même adresse IP, même APN) avec une QoS streaming et un TFT qui permet au GGSN d'aiguiller les paquets descendants vers le bon tunnel.",
    nodes: ["UE", "RNC", "SGSN", "GGSN", "PDN"],
    steps: [
      self("UE", "Contexte : PDP primaire actif", "NSAPI 5, APN internet, IP 10.45.77.20, QoS interactive.", { params: { "PDP primaire": { "NSAPI": "5", "TI": "0", "PDP Address": "10.45.77.20", "QoS": "Interactive THP 1" } } }),
      st("UE", "SGSN", "ACTIVATE SECONDARY PDP CONTEXT REQUEST", { id: "sec-req", iface: "Uu / Iu-PS", proto: "SM", stack: "SM (TS 24.008)", desc: "Demande d'un second contexte sur la même adresse IP, lié au primaire.",
        params: { SM: { "NSAPI": "6", "Linked TI": "TI 0 (contexte primaire)", "Requested QoS": { "Traffic Class": "Streaming", "Guaranteed Bit Rate DL": "1024 kbit/s", "Max Bit Rate DL": "1536 kbit/s", "Transfer Delay": "300 ms" }, "TFT": { "Opération": "Create new TFT", "Filtre 1": "Source 203.0.113.50/32, port source 554–600 (RTSP/RTP), protocole UDP, priorité 0" } } } }),
      self("SGSN", "SGSN : contrôle QoS streaming", "Le SGSN vérifie la QoS souscrite (streaming autorisé jusqu'à 2 Mbit/s garanti).", { params: { SGSN: { "QoS souscrite": "Streaming, GBR ≤ 2048 kbit/s", "Décision": "Accepté" } } }),
      st("SGSN", "GGSN", "GTP CREATE PDP CONTEXT REQUEST (secondaire)", { iface: "Gn (GTPv1)", proto: "GTPC", stack: "GTPv1-C", desc: "Sans APN ni adresse : le GGSN rattache le contexte au primaire par le Linked NSAPI.",
        params: { GTPv1: { "Message Type": "16", "TEID (en-tête)": "0x2210C0C4 (contexte primaire)", "NSAPI": "6", "Linked NSAPI": "5", "TEID Data I": "0x0A020008", "QoS Profile": "Streaming, GBR 1024 / MBR 1536 kbit/s", "TFT": "Filtre 1 : 203.0.113.50, UDP 554–600" } } }),
      st("GGSN", "SGSN", "GTP CREATE PDP CONTEXT RESPONSE", { iface: "Gn (GTPv1)", proto: "GTPC", stack: "GTPv1-C", desc: "Second tunnel créé, même adresse IP.", params: { GTPv1: { "Message Type": "17", "Cause": "128 – Request accepted", "TEID Data I": "0x2210A0E8", "QoS Profile négocié": "Streaming, GBR 1024 / MBR 1536", "Charging ID": "0x5A3F0F2C" } } }),
      st("SGSN", "RNC", "RANAP RAB ASSIGNMENT REQUEST", { iface: "Iu-PS", proto: "RANAP", stack: "RANAP", desc: "Second RAB, à débit garanti.", params: { RANAP: { "RAB-ID": "6", "RAB Parameters": { "Traffic Class": "Streaming", "Guaranteed Bit Rate DL": "1024 kbit/s", "Max Bit Rate DL": "1536 kbit/s", "Transfer Delay": "300 ms" }, "GTP-TEID": "0x0A020008 (SGSN)" } } }),
      self("RNC", "RNC : contrôle d'admission GBR", "Le RNC réserve la puissance et les codes nécessaires au débit garanti.", { params: { RNC: { "Ressource": "HS-DSCH avec GBR 1024 kbit/s", "Admission": "Acceptée" } } }),
      st("RNC", "UE", "RADIO BEARER SETUP", { iface: "Uu", proto: "RRC", stack: "RRC", desc: "Radio bearer dédié au streaming.", params: { RRC: { "RB": "7, RLC UM", "RAB": "6 (CN domain PS)" } } }),
      st("UE", "RNC", "RADIO BEARER SETUP COMPLETE", { iface: "Uu", proto: "RRC", stack: "RRC", desc: "Prêt.", params: { RRC: { "Message": "Complete" } } }),
      st("RNC", "SGSN", "RANAP RAB ASSIGNMENT RESPONSE", { iface: "Iu-PS", proto: "RANAP", stack: "RANAP", desc: "RAB 6 établi.", params: { RANAP: { "RAB-ID": "6", "GTP-TEID": "0x7F0011C6 (RNC)" } } }),
      st("SGSN", "UE", "ACTIVATE SECONDARY PDP CONTEXT ACCEPT", { iface: "Iu-PS / Uu", proto: "SM", stack: "SM", desc: "Deux contextes sur la même IP : interactive (NSAPI 5) et streaming (NSAPI 6).", params: { SM: { "Negotiated QoS": "Streaming, GBR 1024 / MBR 1536", "Radio Priority": "1" } } }),
      st("PDN", "UE", "Flux RTP descendant — aiguillé par le TFT", { iface: "Gi ↔ Gn GTP-U (TEID contexte secondaire) ↔ Iu-PS ↔ Uu", proto: "GTPU", stack: "GTP-U UDP 2152",
        desc: "Le GGSN compare chaque paquet descendant aux filtres TFT : le flux du serveur de streaming part dans le tunnel du NSAPI 6, le reste dans celui du NSAPI 5.", params: { GGSN: { "Paquet": "203.0.113.50:556 → 10.45.77.20 (UDP)", "Filtre TFT": "Filtre 1 ✔", "Tunnel": "NSAPI 6, TEID 0x0A020008" } } }),
    ],
  });

})();
