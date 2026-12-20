/* =====================================================================
 * workflows_itinerance.js — Itinérance internationale (roaming) 2G à 5G
 * Topologies en trois zones : réseau visité (VPLMN), transit international,
 * réseau nominal (HPLMN).
 * Références : TS 23.012, 29.002 (MAP), 23.078 / 29.078 (CAMEL / CAP),
 *              23.060 (GPRS, Gp), 23.040 (SMS), 23.401 / 29.272 / 29.274 (EPS, S6a, S8),
 *              29.215 (S9), GSMA IR.88 / IR.65 (LTE et VoLTE en itinérance, S8HR),
 *              23.501 / 23.502 / 29.573 (5GS, SEPP, N32), GSMA TD.57 (TAP)
 * ===================================================================== */
(function () {
  "use strict";
  const SIM = (window.SIM = window.SIM || { topologies: {}, workflows: [], tps: [], nodeInfo: {}, ifaceInfo: {} });
  const st = (from, to, msg, o = {}) => Object.assign({ from, to, msg }, o);
  const self = (node, msg, desc, o = {}) => Object.assign({ from: node, to: node, msg, proto: "INTERNAL", iface: "Traitement interne", desc }, o);
  const ID = SIM.ID || {};

  /* ---------------- Identités des deux réseaux ---------------- */
  const IMSI = ID.IMSI || "001010123456789";
  const MSISDN = ID.MSISDN || "999 70 11 22 33";
  const HPLMN = "MCC 001 / MNC 01 (pays d'origine, indicatif +999)";
  const VPLMN = "MCC 002 / MNC 05 (pays visité, indicatif +998)";
  const MGT = "999 70 0123456789 (E.214 : indicatif et NDC du réseau nominal + MSIN)";
  const HLR_GT = ID.HLR_GT || "999 70 00 02 01";
  const HVLR_GT = ID.VLR_GT || "999 70 00 01 02";
  const VMSC_GT = "998 50 00 01 01", VVLR_GT = "998 50 00 01 02", VSGSN_GT = "998 50 00 04 01";
  const MSRN_V = "998 50 90 00 42";
  const SMSC_GT = "999 70 00 01 00";
  const SCF_GT = "999 70 00 07 01";
  const REALM_H = "epc.mnc001.mcc001.3gppnetwork.org", REALM_V = "epc.mnc005.mcc002.3gppnetwork.org";
  const SUPI = "imsi-" + IMSI;

  /* ---------------- Variante : architecture de l'itinérance data ---------------- */
  SIM.variantes = Object.assign(SIM.variantes || {}, {
    "Itinérance data": { libelle: "Itinérance data", options: ["Home Routed", "Local Breakout"], defaut: "Home Routed" },
  });
  const HR_SEUL = { "Local Breakout": { omit: true } };     // étape présente seulement en Home Routed
  const LBO_SEUL = { "Home Routed": { omit: true } };       // étape présente seulement en Local Breakout
  const enLBO = (o) => ({ "Local Breakout": o });

  /* ---------------- Aides ---------------- */
  // MAP (ou CAP) acheminé par Global Title à travers le transit SS7 international
  const mapI = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ iface: "SCCP international (GT)", proto: "MAP", stack: "MTP3 / SCCP (routage GT) / TCAP / MAP (TS 29.002)" }, o));
  const capI = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ iface: "SCCP international (GT)", proto: "CAP", stack: "MTP3 / SCCP (routage GT) / TCAP / CAP phase 2 (TS 29.078)" }, o));
  const sccp = (calledGT, callingGT, np) => ({ "Called Party Address": "GT " + calledGT + (np ? ", NP " + np : ", NP E.164") + ", SSN " + (np === "E.214" ? "6 (HLR)" : "selon le destinataire"), "Calling Party Address": "GT " + callingGT });
  // Diameter entre les deux réseaux : MME ou PCRF ↔ DEA visité ↔ IPX ↔ DEA nominal ↔ HSS ou PCRF
  const CH_S6A = ["VMME", "DEA_V", "IPX", "DEA_H", "HSS"];
  const dia = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ iface: "S6a (via DEA et IPX)", proto: "DIAMETER", stack: "SCTP / Diameter S6a (TS 29.272) — routage par Destination-Realm",
    path: from === "VMME" ? CH_S6A : CH_S6A.slice().reverse() }, o));
  const nasE = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ iface: from === "UE" ? "LTE-Uu / S1-MME" : "S1-MME / LTE-Uu", proto: "NAS-EMM", stack: "RRC / S1AP / NAS EMM (TS 24.301)" }, o));
  const sbiR = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ proto: "HTTP2", stack: "HTTP/2 / TLS — SBI (JSON) ; N32-f entre SEPP" }, o));
  const nas5 = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ iface: from === "UE" ? "NR-Uu / N2" : "N2 / NR-Uu", proto: "NAS-5GMM", stack: "RRC / NGAP / 5GMM (TS 24.501)" }, o));
  const viaSepp = (a, b) => [a, "VSEPP", "IPX", "HSEPP", b];

  /* =================================================================
   * TOPOLOGIES
   * ================================================================= */
  const ZONES = (v, t, w) => [
    { x0: 0, x1: v, label: "Réseau visité · 002-05 · +998" },
    { x0: v, x1: t, label: "Transit", cls: "transit" },
    { x0: t, x1: w, label: "Réseau nominal · 001-01 · +999" },
  ];

  SIM.topologies["2G-ITN"] = {
    label: "Itinérance internationale GSM / GPRS",
    w: 1280, h: 500, zones: ZONES(560, 720, 1280),
    nodes: {
      MS:    { label: "MS",              sub: "Abonné en itinérance",   x: 50,   y: 220, info: "MS" },
      BTS:   { label: "BTS",             sub: "Réseau visité",          x: 165,  y: 220, info: "BTS" },
      BSC:   { label: "BSC/PCU",         sub: "Réseau visité",          x: 285,  y: 220, info: "BSC" },
      VMSC:  { label: "MSC/VLR visité",  sub: "VPLMN 002-05",           x: 440,  y: 120, info: "VMSC" },
      VSGSN: { label: "SGSN visité",     sub: "VPLMN 002-05",           x: 440,  y: 340, info: "VSGSN" },
      SIGI:  { label: "Transit SS7",     sub: "STP international (GT)", x: 640,  y: 70,  info: "SIGI" },
      INTL:  { label: "Transit voix",    sub: "Opérateur international", x: 640, y: 220, info: "INTL" },
      GRX:   { label: "GRX / IPX",       sub: "IP inter-opérateurs",    x: 640,  y: 380, info: "GRX" },
      HLR:   { label: "HLR/AuC",         sub: "Réseau nominal",         x: 820,  y: 70,  info: "HLR" },
      SMSC:  { label: "SMSC",            sub: "SMS-GMSC / IWMSC",       x: 1000, y: 0,   info: "HSMSC" },
      HVLR:  { label: "MSC/VLR nominal", sub: "Ancien VLR",             x: 1000, y: 130, info: "HVLR" },
      GMSC:  { label: "GMSC nominal",    sub: "Passerelle internationale", x: 820, y: 230, info: "GMSC" },
      PSTN:  { label: "PSTN",            sub: "Pays d'origine",         x: 1000, y: 250, info: "PSTN" },
      HSGSN: { label: "SGSN nominal",    sub: "Ancien SGSN",            x: 1170, y: 320, info: "HSGSN" },
      HGGSN: { label: "GGSN nominal",    sub: "Ancrage des données",    x: 820,  y: 390, info: "GGSN" },
      PDN:   { label: "Internet",        sub: "Via le pays d'origine",  x: 1000, y: 420, info: "PDN" },
    },
    links: [
      { a: "MS", b: "BTS", iface: "Um" },
      { a: "BTS", b: "BSC", iface: "Abis" },
      { a: "BSC", b: "VMSC", iface: "A" },
      { a: "BSC", b: "VSGSN", iface: "Gb" },
      { a: "VMSC", b: "SIGI", iface: "SCCP international (GT)" },
      { a: "VSGSN", b: "SIGI", iface: "SCCP international (GT)" },
      { a: "SIGI", b: "HLR", iface: "SCCP international (GT)" },
      { a: "SIGI", b: "SMSC", iface: "SCCP international (GT)" },
      { a: "HLR", b: "HVLR", iface: "D (MAP)" },
      { a: "HLR", b: "SMSC", iface: "C (MAP)" },
      { a: "HLR", b: "GMSC", iface: "C (MAP)" },
      { a: "HLR", b: "HSGSN", iface: "Gr (MAP)" },
      { a: "VMSC", b: "INTL", iface: "ISUP international" },
      { a: "INTL", b: "GMSC", iface: "ISUP international" },
      { a: "GMSC", b: "PSTN", iface: "ISUP" },
      { a: "VSGSN", b: "GRX", iface: "Gp (GTP)" },
      { a: "GRX", b: "HGGSN", iface: "Gp (GTP)" },
      { a: "HGGSN", b: "PDN", iface: "Gi" },
    ],
  };

  SIM.topologies["3G-ITN"] = {
    label: "Itinérance internationale UMTS (CS / PS, CAMEL)",
    w: 1280, h: 500, zones: ZONES(560, 720, 1280),
    nodes: {
      UE:     { label: "UE",              sub: "Abonné en itinérance",   x: 50,   y: 220, info: "UE" },
      NODEB:  { label: "NodeB",           sub: "Réseau visité",          x: 165,  y: 220, info: "NODEB" },
      RNC:    { label: "RNC",             sub: "Réseau visité",          x: 285,  y: 220, info: "RNC" },
      VMSC:   { label: "MSC Server visité", sub: "VPLMN 002-05",         x: 440,  y: 120, info: "VMSC" },
      VSGSN:  { label: "SGSN visité",     sub: "VPLMN 002-05",           x: 440,  y: 340, info: "VSGSN" },
      SIGI:   { label: "Transit SS7",     sub: "STP international (GT)", x: 640,  y: 70,  info: "SIGI" },
      INTL:   { label: "Transit voix",    sub: "Opérateur international", x: 640, y: 220, info: "INTL" },
      GRX:    { label: "GRX / IPX",       sub: "IP inter-opérateurs",    x: 640,  y: 380, info: "GRX" },
      HLR:    { label: "HLR/AuC",         sub: "Réseau nominal",         x: 820,  y: 70,  info: "HLR" },
      GSMSCF: { label: "gsmSCF",          sub: "Service prépayé (IN)",   x: 1000, y: 0,   info: "GSMSCF" },
      GMSC:   { label: "GMSC nominal",    sub: "Passerelle internationale", x: 820, y: 230, info: "GMSC" },
      PSTN:   { label: "PSTN",            sub: "Pays d'origine",         x: 1000, y: 250, info: "PSTN" },
      HSGSN:  { label: "SGSN nominal",    sub: "Ancien SGSN",            x: 1170, y: 320, info: "HSGSN" },
      HGGSN:  { label: "GGSN nominal",    sub: "Ancrage des données",    x: 820,  y: 390, info: "GGSN" },
      PDN:    { label: "Internet",        sub: "Via le pays d'origine",  x: 1000, y: 420, info: "PDN" },
    },
    links: [
      { a: "UE", b: "NODEB", iface: "Uu" },
      { a: "NODEB", b: "RNC", iface: "Iub" },
      { a: "RNC", b: "VMSC", iface: "Iu-CS" },
      { a: "RNC", b: "VSGSN", iface: "Iu-PS" },
      { a: "VMSC", b: "SIGI", iface: "SCCP international (GT)" },
      { a: "VSGSN", b: "SIGI", iface: "SCCP international (GT)" },
      { a: "SIGI", b: "HLR", iface: "SCCP international (GT)" },
      { a: "SIGI", b: "GSMSCF", iface: "SCCP international (GT)" },
      { a: "HLR", b: "GMSC", iface: "C (MAP)" },
      { a: "HLR", b: "HSGSN", iface: "Gr (MAP)" },
      { a: "VMSC", b: "INTL", iface: "ISUP international" },
      { a: "INTL", b: "GMSC", iface: "ISUP international" },
      { a: "GMSC", b: "PSTN", iface: "ISUP" },
      { a: "VSGSN", b: "GRX", iface: "Gp (GTP)" },
      { a: "GRX", b: "HGGSN", iface: "Gp (GTP)" },
      { a: "HGGSN", b: "PDN", iface: "Gi" },
    ],
  };

  SIM.topologies["4G-ITN"] = {
    label: "Itinérance internationale LTE / VoLTE (IPX, DEA, S8)",
    w: 1440, h: 540, zones: ZONES(600, 780, 1440),
    nodes: {
      UE:    { label: "UE",              sub: "Abonné en itinérance",   x: 50,   y: 240, info: "UE" },
      ENB:   { label: "eNodeB",          sub: "Réseau visité",          x: 170,  y: 240, info: "ENB" },
      VMME:  { label: "MME visitée",     sub: "VPLMN 002-05",           x: 330,  y: 120, info: "VMME" },
      VSGW:  { label: "S-GW visité",     sub: "VPLMN 002-05",           x: 330,  y: 320, info: "VSGW" },
      DEA_V: { label: "DEA visité",      sub: "Diameter Edge Agent",    x: 500,  y: 60,  info: "DEA" },
      VPCRF: { label: "PCRF visité",     sub: "Local Breakout",         x: 500,  y: 230, info: "VPCRF" },
      VPGW:  { label: "P-GW visité",     sub: "Local Breakout",         x: 500,  y: 390, info: "VPGW" },
      DN_V:  { label: "Internet",        sub: "Sortie locale",          x: 500,  y: 500, info: "PDN" },
      IPX:   { label: "IPX",             sub: "Diameter + GTP",         x: 690,  y: 220, info: "IPX" },
      DEA_H: { label: "DEA nominal",     sub: "Diameter Edge Agent",    x: 880,  y: 60,  info: "DEA" },
      HSS:   { label: "HSS",             sub: "Réseau nominal",         x: 1060, y: 40,  info: "HSS" },
      HPCRF: { label: "PCRF nominal",    sub: "Réseau nominal",         x: 1060, y: 190, info: "PCRF" },
      HPGW:  { label: "P-GW nominal",    sub: "APN internet et ims",    x: 880,  y: 330, info: "PGW" },
      DN_H:  { label: "Internet",        sub: "Sortie nominale",        x: 880,  y: 480, info: "PDN" },
      PCSCF: { label: "P-CSCF nominal",  sub: "IMS (S8HR)",             x: 1060, y: 330, info: "PCSCF" },
      SCSCF: { label: "S-CSCF / TAS",    sub: "IMS nominal",            x: 1240, y: 230, info: "SCSCF" },
      MGCF:  { label: "MGCF / IM-MGW",   sub: "Passerelle IMS ↔ CS",    x: 1240, y: 430, info: "MGCF" },
      PSTN:  { label: "PSTN",            sub: "Pays d'origine",         x: 1390, y: 430, info: "PSTN" },
    },
    links: [
      { a: "UE", b: "ENB", iface: "LTE-Uu" },
      { a: "ENB", b: "VMME", iface: "S1-MME" },
      { a: "ENB", b: "VSGW", iface: "S1-U" },
      { a: "VMME", b: "VSGW", iface: "S11" },
      { a: "VMME", b: "DEA_V", iface: "S6a" },
      { a: "VSGW", b: "VPGW", iface: "S5/S8" },
      { a: "VPGW", b: "VPCRF", iface: "Gx" },
      { a: "VPCRF", b: "DEA_V", iface: "S9 (Diameter)" },
      { a: "VPGW", b: "DN_V", iface: "SGi" },
      { a: "DEA_V", b: "IPX", iface: "Diameter (IPX)" },
      { a: "IPX", b: "DEA_H", iface: "Diameter (IPX)" },
      { a: "VSGW", b: "IPX", iface: "S8 (GTP, IPX)" },
      { a: "IPX", b: "HPGW", iface: "S8 (GTP, IPX)" },
      { a: "DEA_H", b: "HSS", iface: "S6a" },
      { a: "DEA_H", b: "HPCRF", iface: "S9 (Diameter)" },
      { a: "HPGW", b: "HPCRF", iface: "Gx" },
      { a: "HPGW", b: "DN_H", iface: "SGi" },
      { a: "HPGW", b: "PCSCF", iface: "SGi (APN ims)" },
      { a: "PCSCF", b: "HPCRF", iface: "Rx" },
      { a: "PCSCF", b: "SCSCF", iface: "Mw" },
      { a: "SCSCF", b: "HSS", iface: "Cx" },
      { a: "SCSCF", b: "MGCF", iface: "Mg / Mj (SIP)" },
      { a: "HPGW", b: "MGCF", iface: "Mb (RTP)" },
      { a: "MGCF", b: "PSTN", iface: "ISUP" },
    ],
  };

  SIM.topologies["5G-ITN"] = {
    label: "Itinérance internationale 5G (SEPP, N32, N9)",
    w: 1400, h: 520, zones: ZONES(600, 780, 1400),
    nodes: {
      UE:    { label: "UE",              sub: "Abonné en itinérance",   x: 50,   y: 240, info: "UE" },
      GNB:   { label: "gNodeB",          sub: "Réseau visité",          x: 170,  y: 240, info: "GNB" },
      VAMF:  { label: "AMF visitée",     sub: "VPLMN 002-05",           x: 330,  y: 130, info: "VAMF" },
      VSMF:  { label: "SMF visité",      sub: "V-SMF",                  x: 330,  y: 290, info: "VSMF" },
      VUPF:  { label: "UPF visité",      sub: "V-UPF",                  x: 330,  y: 430, info: "VUPF" },
      VNRF:  { label: "NRF visité",      sub: "vNRF",                   x: 500,  y: 40,  info: "VNRF" },
      VSEPP: { label: "SEPP visité",     sub: "vSEPP",                  x: 520,  y: 190, info: "SEPP" },
      VPCF:  { label: "PCF visité",      sub: "Local Breakout",         x: 500,  y: 330, info: "VPCF" },
      DN_V:  { label: "Internet",        sub: "Sortie locale",          x: 500,  y: 470, info: "PDN" },
      IPX:   { label: "IPX",             sub: "N32 + N9",               x: 690,  y: 250, info: "IPX" },
      HSEPP: { label: "SEPP nominal",    sub: "hSEPP",                  x: 870,  y: 190, info: "SEPP" },
      HNRF:  { label: "NRF nominal",     sub: "hNRF",                   x: 870,  y: 40,  info: "NRF" },
      HAUSF: { label: "AUSF",            sub: "Réseau nominal",         x: 1040, y: 40,  info: "AUSF" },
      HUDM:  { label: "UDM",             sub: "Réseau nominal",         x: 1220, y: 40,  info: "UDM" },
      HSMF:  { label: "SMF nominal",     sub: "H-SMF",                  x: 1040, y: 230, info: "SMF" },
      HPCF:  { label: "PCF nominal",     sub: "H-PCF",                  x: 1220, y: 230, info: "PCF" },
      HUPF:  { label: "UPF nominal",     sub: "H-UPF (ancre)",          x: 1040, y: 390, info: "UPF" },
      DN_H:  { label: "Internet",        sub: "Sortie nominale",        x: 1220, y: 430, info: "PDN" },
    },
    links: [
      { a: "UE", b: "GNB", iface: "NR-Uu" },
      { a: "GNB", b: "VAMF", iface: "N2 (NGAP)" },
      { a: "GNB", b: "VUPF", iface: "N3" },
      { a: "VAMF", b: "VSMF", iface: "N11 (Nsmf)" },
      { a: "VSMF", b: "VUPF", iface: "N4 (PFCP)" },
      { a: "VAMF", b: "VNRF", iface: "Nnrf" },
      { a: "VAMF", b: "VSEPP", iface: "SBI → SEPP" },
      { a: "VSMF", b: "VSEPP", iface: "SBI → SEPP" },
      { a: "VNRF", b: "VSEPP", iface: "SBI → SEPP" },
      { a: "VSMF", b: "VPCF", iface: "N7 (Npcf)" },
      { a: "VUPF", b: "DN_V", iface: "N6" },
      { a: "VSEPP", b: "IPX", iface: "N32 (IPX)" },
      { a: "IPX", b: "HSEPP", iface: "N32 (IPX)" },
      { a: "VUPF", b: "IPX", iface: "N9 (GTP-U, IPX)" },
      { a: "IPX", b: "HUPF", iface: "N9 (GTP-U, IPX)" },
      { a: "HSEPP", b: "HNRF", iface: "SBI → SEPP" },
      { a: "HSEPP", b: "HAUSF", iface: "SBI → SEPP" },
      { a: "HSEPP", b: "HUDM", iface: "SBI → SEPP" },
      { a: "HSEPP", b: "HSMF", iface: "SBI → SEPP" },
      { a: "HAUSF", b: "HUDM", iface: "N13 (Nudm)" },
      { a: "HSMF", b: "HUDM", iface: "N10 (Nudm)" },
      { a: "HSMF", b: "HPCF", iface: "N7 (Npcf)" },
      { a: "HSMF", b: "HUPF", iface: "N4 (PFCP)" },
      { a: "HUPF", b: "DN_H", iface: "N6" },
    ],
  };

  /* ---------------- Fiches des équipements et des interfaces ---------------- */
  Object.assign(SIM.nodeInfo, {
    VMSC: { title: "MSC/VLR visité", text: "Commutateur du pays visité qui sert l'abonné étranger. Le VLR ne peut pas interroger l'ancien VLR (autre opérateur) : il demande l'IMSI au mobile, puis dialogue avec le HLR nominal par MAP à travers le transit SS7 international. Il alloue les MSRN pour les appels entrants et produit les tickets de taxation reversés au réseau nominal (TAP).", specs: "TS 23.012, 29.002, GSMA TD.57" },
    VSGSN: { title: "SGSN visité", text: "Nœud de service GPRS / UMTS du pays visité. Il met à jour le HLR nominal (Update GPRS Location) et, si le profil n'autorise pas une adresse du réseau visité (VPLMN address allowed = non), ouvre le contexte PDP sur le GGSN nominal par l'interface Gp à travers le GRX.", specs: "TS 23.060, 29.060" },
    HVLR: { title: "MSC/VLR nominal (ancien VLR)", text: "VLR du pays d'origine qui servait l'abonné avant son départ. Quand l'abonné s'enregistre à l'étranger, le HLR l'efface par un MAP Cancel Location.", specs: "TS 29.002" },
    HSGSN: { title: "SGSN nominal (ancien SGSN)", text: "SGSN du pays d'origine qui servait l'abonné avant son départ ; effacé par le HLR (Cancel Location) lors de l'Update GPRS Location venant du réseau visité.", specs: "TS 23.060" },
    SIGI: { title: "Transit SS7 international (STP / passerelle SCCP)", text: "Réseau sémaphore international entre opérateurs. Il achemine les messages MAP et CAP par Global Title (traduction SCCP) : vers le HLR par le Mobile Global Title (E.214) construit à partir de l'IMSI, vers les autres nœuds par leur numéro E.164. Sans règle de traduction ou accord, le message revient (SCCP UDTS).", specs: "ITU-T Q.713 / Q.714, E.214" },
    INTL: { title: "Opérateur de transit international (voix)", text: "Opérateur qui achemine les appels ISUP entre pays. L'appel entrant vers un abonné en itinérance l'emprunte : le GMSC nominal route vers le MSRN étranger, d'où le « trombone » et la taxation de la partie internationale à l'appelé.", specs: "ITU-T Q.764, Q.767" },
    GRX: { title: "GRX / IPX — réseau IP inter-opérateurs", text: "Réseau IP privé qui relie les opérateurs mobiles pour l'itinérance data (Gp, S8) : routage, DNS racine GRX (résolution des APN …mncXXX.mccYYY.gprs) et qualité de service. L'IPX en est l'évolution (Diameter, SIP, SBI).", specs: "GSMA IR.34, IR.67" },
    IPX: { title: "IPX — IP Packet eXchange", text: "Réseau inter-opérateurs pour la 4G et la 5G : il transporte le Diameter (S6a, S9) entre DEA, le GTP du plan contrôle et du plan usager (S8, N9) et le N32 entre SEPP. Les fournisseurs IPX garantissent la qualité de service et peuvent relayer et filtrer la signalisation.", specs: "GSMA IR.34, IR.88" },
    DEA: { title: "DEA — Diameter Edge Agent", text: "Agent Diameter en bordure du réseau : seul point d'entrée et de sortie du Diameter d'itinérance. Il route selon le Destination-Realm, masque la topologie interne et filtre les messages (pare-feu de signalisation). Un realm sans route donne 3002 DIAMETER_UNABLE_TO_DELIVER.", specs: "GSMA IR.88, RFC 6733" },
    VMME: { title: "MME visitée", text: "MME du pays visité. Elle obtient les vecteurs EPS et le profil auprès du HSS nominal (S6a à travers les DEA et l'IPX), puis choisit le P-GW : nominal (Home Routed, S8) ou visité (Local Breakout) selon le profil (VPLMN-Dynamic-Address-Allowed) et l'accord d'itinérance.", specs: "TS 23.401, 29.272, GSMA IR.88" },
    VSGW: { title: "S-GW visité", text: "Serving Gateway du pays visité : il termine S1-U et rejoint le P-GW nominal par S8 (GTP sur l'IPX) en Home Routed, ou le P-GW visité par S5 en Local Breakout. Il produit les tickets de taxation data du réseau visité (TAP).", specs: "TS 23.401, 29.274" },
    VPGW: { title: "P-GW visité (Local Breakout)", text: "Passerelle du pays visité utilisée en Local Breakout : l'adresse IP et la sortie Internet sont locales (latence réduite), la politique vient du PCRF visité, qui peut consulter le PCRF nominal (S9).", specs: "TS 23.401, GSMA IR.88" },
    VPCRF: { title: "PCRF visité (V-PCRF)", text: "En Local Breakout, il fournit au P-GW visité les règles PCC ; il relaie la session vers le PCRF nominal par S9 pour appliquer la politique de l'opérateur nominal.", specs: "TS 29.215" },
    VAMF: { title: "AMF visitée", text: "AMF du pays visité. L'authentification reste contrôlée par l'AUSF nominale (confirmation 5G-AKA) ; l'enregistrement et le profil sont gérés par l'UDM nominal. Toute la signalisation vers le réseau nominal passe par les SEPP (N32).", specs: "TS 23.502 §4.2.2.2, 33.501" },
    VSMF: { title: "SMF visité (V-SMF)", text: "En Home Routed, il contrôle l'UPF visité (N3 / N9) et relaie la session vers le SMF nominal (N16). En Local Breakout, il gère seul la session avec l'UPF visité comme ancre.", specs: "TS 23.502 §4.3.2.2.2" },
    VUPF: { title: "UPF visité (V-UPF)", text: "UPF du pays visité : en Home Routed, il relaie le trafic vers l'UPF nominal par N9 à travers l'IPX ; en Local Breakout, il est l'ancre de la session et donne accès à Internet localement (N6).", specs: "TS 23.501, 29.244" },
    VNRF: { title: "NRF visité (vNRF)", text: "Annuaire des fonctions du réseau visité. Pour trouver une fonction du réseau nominal (AUSF, UDM, H-SMF), il interroge le NRF nominal à travers les SEPP.", specs: "TS 29.510" },
    VPCF: { title: "PCF visité (V-PCF)", text: "En Local Breakout, il fournit au SMF visité la politique de la session, dans le cadre de l'accord d'itinérance.", specs: "TS 29.512" },
    SEPP: { title: "SEPP — Security Edge Protection Proxy", text: "Passerelle de sécurité en bordure du cœur 5G. Les deux SEPP négocient la sécurité (N32-c, TLS ou PRINS), puis relaient les requêtes SBI entre réseaux (N32-f), en masquant la topologie et en filtrant les messages. Sans N32 établi, aucune signalisation d'itinérance 5G ne passe.", specs: "TS 29.573, 33.501 §13" },
    GSMSCF: { title: "gsmSCF — CAMEL Service Control Function", text: "Plate-forme de services intelligents du réseau nominal (prépayé, VPN, numéros courts). Grâce à CAMEL, le MSC visité l'interroge (CAP InitialDP) dès que le profil de l'abonné contient un O-CSI : contrôle du crédit et taxation en temps réel depuis le pays d'origine.", specs: "TS 23.078, 29.078" },
    HSMSC: { title: "SMSC nominal (SMS-GMSC / SMS-IWMSC)", text: "Centre de messages de l'opérateur nominal. Il reçoit les SMS envoyés par l'abonné à l'étranger (MO-ForwardSM international) et livre les SMS qui lui sont destinés : SRI-for-SM au HLR, puis MT-ForwardSM au MSC visité.", specs: "TS 23.040, 29.002" },
  });

  Object.assign(SIM.ifaceInfo, {
    "SCCP international (GT)": "Signalisation SS7 entre pays : MAP et CAP acheminés par Global Title à travers les STP internationaux (traduction SCCP).",
    "ISUP international": "Circuits et signalisation ISUP entre pays (ISUP international, Q.767), via un opérateur de transit.",
    "Gp (GTP)": "SGSN visité ↔ GGSN nominal : GTPv1 à travers le GRX (itinérance data 2G / 3G).",
    "Diameter (IPX)": "DEA ↔ DEA : Diameter (S6a, S9) entre opérateurs sur l'IPX, routé par realm.",
    "S8 (GTP, IPX)": "S-GW visité ↔ P-GW nominal : GTPv2-C et GTP-U sur l'IPX (Home Routed, S8HR pour VoLTE).",
    "S9 (Diameter)": "PCRF visité ↔ PCRF nominal : Diameter S9 (politique en Local Breakout), via les DEA.",
    "N32 (IPX)": "SEPP ↔ SEPP : N32-c (négociation de la sécurité) et N32-f (requêtes SBI protégées).",
    "SBI → SEPP": "Fonction 5GC ↔ SEPP : requêtes SBI destinées à l'autre réseau (en-tête 3gpp-Sbi-Target-apiRoot).",
    "N9 (GTP-U, IPX)": "UPF visité ↔ UPF nominal : GTP-U du plan usager en Home Routed, sur l'IPX.",
  });

  /* =================================================================
   * 2G — LOCATION UPDATE EN ITINÉRANCE
   * ================================================================= */
  SIM.workflows.push({
    id: "2g-itn-lu", gen: "2G", topo: "2G-ITN", category: "Itinérance internationale",
    title: "Location Update en itinérance internationale — MAP par Global Title (E.214), accord d'itinérance",
    description: "L'abonné allume son téléphone à l'étranger. Le VLR visité ne connaît pas son TMSI (attribué par un autre opérateur) : il demande l'IMSI, en déduit le Mobile Global Title (E.214) du HLR nominal et l'interroge à travers le transit SS7 international. Le HLR vérifie l'accord d'itinérance, efface l'ancien VLR du pays d'origine et envoie le profil au VLR visité.",
    nodes: ["MS", "BTS", "BSC", "VMSC", "SIGI", "HLR", "HVLR"],
    steps: [
      self("MS", "MS : sélection d'un réseau étranger", "Le réseau nominal n'est pas disponible ; la SIM classe les réseaux partenaires (liste « Operator controlled PLMN »).", { params: { SIM: { "HPLMN": "001-01 (absent)", "OPLMN préféré": "002-05", "Réseau choisi": "002-05 (accord d'itinérance)" } } }),
      st("MS", "BSC", "RR CHANNEL REQUEST / IMMEDIATE ASSIGNMENT", { iface: "Um / Abis", proto: "RR", stack: "RR (TS 44.018)", desc: "Accès radio : un canal de signalisation (SDCCH) est attribué.", params: { RR: { "Establishment cause": "Location updating", "Canal": "SDCCH/8" } } }),
      st("MS", "VMSC", "MM LOCATION UPDATING REQUEST", { id: "itn-lur", iface: "Um / A", proto: "MM", stack: "MM (TS 24.008) / BSSAP", desc: "Le mobile présente son ancien TMSI et l'ancienne zone, qui appartiennent au réseau nominal.", params: { MM: { "Location updating type": "Normal", "Mobile identity": "TMSI " + (ID.TMSI || "0x4F2A19C3"), "Old LAI": "MCC 001 / MNC 01 / LAC 0x0100 (autre PLMN)", "Mobile Station Classmark 1": "A5/1, A5/3" } } }),
      self("VMSC", "VLR : ancien LAI d'un autre réseau", "Le VLR ne peut pas demander l'identité à l'ancien VLR (Send Identification) : il appartient à un autre opérateur, dans un autre pays.", { params: { VLR: { "Old LAI": "001-01 ≠ PLMN visité 002-05", "Décision": "Identity Request (IMSI)" } } }),
      st("VMSC", "MS", "MM IDENTITY REQUEST / RESPONSE", { iface: "A / Um", proto: "MM", stack: "MM", desc: "Le mobile transmet son IMSI en clair (une seule fois, avant le chiffrement).", params: { MM: { "Identity type": "IMSI", "IMSI": IMSI } } }),
      self("VMSC", "VLR : analyse de l'IMSI et routage", "MCC 001 / MNC 01 : abonné étranger. Le VLR vérifie qu'un accord d'itinérance existe et construit le Mobile Global Title du HLR (E.214).", { id: "itn-mgt", params: { VLR: { "HPLMN de l'abonné": "001-01", "Accord d'itinérance": "oui (accord bilatéral 002-05 ↔ 001-01)", "Adresse SCCP du HLR": MGT } } }),
      mapI("VMSC", "HLR", "MAP SEND AUTHENTICATION INFO", { desc: "Demande de triplets au HLR / AuC du pays d'origine, par Global Title à travers le transit international.", params: { SCCP: sccp(MGT, VVLR_GT, "E.214"), MAP: { "Operation": "sendAuthenticationInfo (opCode 56)", "IMSI": IMSI, "numberOfRequestedVectors": "5" } } }),
      mapI("HLR", "VMSC", "MAP SEND AUTHENTICATION INFO ack", { desc: "L'AuC calcule les triplets ; le VLR visité les garde pour les prochaines authentifications.", params: { SCCP: sccp(VVLR_GT, HLR_GT), MAP: { "authenticationSetList": "5 triplets (RAND, SRES, Kc)" } } }),
      st("VMSC", "MS", "MM AUTHENTICATION REQUEST / RESPONSE", { iface: "A / Um", proto: "MM", stack: "MM", desc: "Le VLR visité authentifie l'abonné avec un triplet du réseau nominal (SRES = XRES).", params: { MM: { "RAND": "0x6C1F…", "SRES": "0x8D2A61E0 (conforme)" } } }),
      st("VMSC", "MS", "BSSMAP CIPHER MODE COMMAND / COMPLETE", { iface: "A / Um", proto: "BSSMAP", stack: "BSSMAP / RR", desc: "Chiffrement radio avec Kc.", params: { BSSMAP: { "Encryption": "A5/3", "Kc": "issu du triplet" } } }),
      mapI("VMSC", "HLR", "MAP UPDATE LOCATION", { id: "itn-ul", desc: "Le VLR visité s'enregistre auprès du HLR nominal comme VLR servant.", params: { SCCP: sccp(MGT, VVLR_GT, "E.214"), MAP: { "Operation": "updateLocation (opCode 2)", "IMSI": IMSI, "msc-Number": VMSC_GT, "vlr-Number": VVLR_GT, "vlr-Capability": "supportedCamelPhases 1, 2" } } }),
      self("HLR", "HLR : contrôle de l'itinérance", "Le HLR vérifie que l'abonné peut être accueilli par ce réseau (accord, interdictions de l'opérateur, ODB).", { id: "itn-hlr-roam", params: { HLR: { "PLMN visité": "002-05 (liste des partenaires)", "Interdiction d'itinérance (ODB)": "non", "Restriction régionale": "aucune", "Nouveau VLR": VVLR_GT } } }),
      st("HLR", "HVLR", "MAP CANCEL LOCATION", { iface: "D (MAP)", proto: "MAP", stack: "TCAP / MAP", desc: "L'ancien VLR, dans le pays d'origine, efface l'abonné.", params: { MAP: { "Operation": "cancelLocation (opCode 3)", "IMSI": IMSI, "cancellationType": "updateProcedure" } } }),
      st("HVLR", "HLR", "MAP CANCEL LOCATION ack", { iface: "D (MAP)", proto: "MAP", stack: "TCAP / MAP", desc: "Effacement confirmé.", params: { MAP: { "Résultat": "succès" } } }),
      mapI("HLR", "VMSC", "MAP INSERT SUBSCRIBER DATA", { desc: "Profil de l'abonné envoyé au VLR visité, y compris ses services et les éventuelles restrictions.", params: { SCCP: sccp(VVLR_GT, HLR_GT), MAP: { "msisdn": MSISDN, "category": "ordinary subscriber", "teleserviceList": "TS11 téléphonie, TS21/22 SMS", "provisionedSS": "CFU (inactif), CW, CLIP", "odb-GeneralData": "aucun", "O-CSI": "absent (abonné postpayé)" } } }),
      mapI("VMSC", "HLR", "MAP INSERT SUBSCRIBER DATA ack", { desc: "Profil accepté par le VLR.", params: { SCCP: sccp(HLR_GT, VVLR_GT), MAP: { "Résultat": "succès" } } }),
      mapI("HLR", "VMSC", "MAP UPDATE LOCATION ack", { desc: "Enregistrement terminé ; le HLR donne son propre numéro.", params: { SCCP: sccp(VVLR_GT, HLR_GT), MAP: { "hlr-Number": HLR_GT } } }),
      st("VMSC", "MS", "MM LOCATION UPDATING ACCEPT", { iface: "A / Um", proto: "MM", stack: "MM", desc: "L'abonné reçoit un TMSI du réseau visité ; le téléphone affiche le nom de l'opérateur étranger.", params: { MM: { "LAI": "MCC 002 / MNC 05 / LAC 0x0A10", "Mobile identity": "TMSI 0x91D07B22 (réseau visité)" } } }),
      st("MS", "VMSC", "MM TMSI REALLOCATION COMPLETE", { iface: "Um / A", proto: "MM", stack: "MM", desc: "Le mobile est enregistré en itinérance : il peut appeler et être appelé.", params: { MM: { "Message": "TMSI Reallocation Complete" } } }),
    ],
  });

  /* =================================================================
   * 2G — APPEL ENTRANT VERS UN ABONNÉ EN ITINÉRANCE (TROMBONE)
   * ================================================================= */
  SIM.workflows.push({
    id: "2g-itn-mtc", gen: "2G", topo: "2G-ITN", category: "Itinérance internationale",
    title: "Appel entrant vers un abonné en itinérance — PRN international, MSRN étranger, « trombone »",
    description: "Un correspondant du pays d'origine appelle l'abonné parti à l'étranger. Le GMSC nominal interroge le HLR, qui obtient un MSRN auprès du VLR visité : un numéro du pays visité. L'appel repart donc à l'international vers le MSC visité. C'est le « trombone » : l'appelant paie un appel national, l'abonné en itinérance paie la partie internationale.",
    nodes: ["MS", "BTS", "BSC", "VMSC", "SIGI", "INTL", "HLR", "GMSC", "PSTN"],
    steps: [
      st("PSTN", "GMSC", "ISUP IAM", { iface: "ISUP", proto: "ISUP", stack: "MTP3 / ISUP", desc: "Appel national vers le numéro mobile de l'abonné.", params: { ISUP: { "Called Party Number": MSISDN + " (national)", "Calling Party Number": (ID.B_NUM || "999 25 30 00 00"), "Transmission Medium Requirement": "speech" } } }),
      st("GMSC", "HLR", "MAP SEND ROUTING INFORMATION", { iface: "C (MAP)", proto: "MAP", stack: "TCAP / MAP", desc: "Le GMSC demande où joindre l'abonné.", params: { MAP: { "Operation": "sendRoutingInfo (opCode 22)", "msisdn": MSISDN, "gmsc-Address": ID.GMSC_GT || "999 70 00 03 01", "interrogationType": "basicCall" } } }),
      self("HLR", "HLR : abonné en itinérance", "Le VLR servant est à l'étranger : il faut lui demander un numéro de routage.", { params: { HLR: { "VLR servant": VVLR_GT + " (PLMN 002-05)", "Renvois actifs": "aucun" } } }),
      mapI("HLR", "VMSC", "MAP PROVIDE ROAMING NUMBER", { id: "itn-prn", desc: "Demande d'un MSRN au VLR visité, à travers le transit SS7 international.", params: { SCCP: sccp(VVLR_GT, HLR_GT), MAP: { "Operation": "provideRoamingNumber (opCode 4)", "IMSI": IMSI, "msc-Number": VMSC_GT, "msisdn": MSISDN, "gmsc-Address": ID.GMSC_GT || "999 70 00 03 01" } } }),
      self("VMSC", "VLR : allocation d'un MSRN", "Le MSRN est pris dans la plage du réseau visité : c'est un numéro du pays visité.", { params: { VLR: { "MSRN": "+" + MSRN_V, "Durée de validité": "30 s" } } }),
      mapI("VMSC", "HLR", "MAP PROVIDE ROAMING NUMBER ack", { desc: "Le MSRN est renvoyé au HLR.", params: { SCCP: sccp(HLR_GT, VVLR_GT), MAP: { "roamingNumber": "+" + MSRN_V } } }),
      st("HLR", "GMSC", "MAP SEND ROUTING INFORMATION ack", { iface: "C (MAP)", proto: "MAP", stack: "TCAP / MAP", desc: "Le GMSC reçoit un numéro international.", params: { MAP: { "IMSI": IMSI, "roamingNumber": "+" + MSRN_V + " (international)" } } }),
      self("GMSC", "GMSC : routage international", "Le préfixe 998 désigne le pays visité : l'appel part vers l'opérateur de transit international. La partie internationale est taxée à l'abonné en itinérance.", { id: "itn-trombone", params: { GMSC: { "Analyse du numéro": "+998 → route internationale", "Ticket": "Roaming call forwarding (partie internationale à la charge de l'appelé)" } } }),
      st("GMSC", "VMSC", "ISUP IAM (international)", { iface: "ISUP international", proto: "ISUP", stack: "MTP3 / ISUP international (Q.767)", desc: "L'appel traverse l'opérateur de transit jusqu'au MSC visité.", params: { ISUP: { "Called Party Number": "+" + MSRN_V + " (NAI : international)", "Calling Party Number": "+999 25 30 00 00", "Original Called Number": "+" + MSISDN } } }),
      st("VMSC", "MS", "BSSMAP PAGING / PAGING RESPONSE", { iface: "A / Um", proto: "BSSMAP", stack: "BSSMAP / RR", desc: "Le MSC visité retrouve l'abonné grâce au MSRN et le pagine.", params: { BSSMAP: { "TMSI": "0x91D07B22", "LAC": "0x0A10" } } }),
      st("VMSC", "MS", "CC SETUP / CALL CONFIRMED", { iface: "A / Um", proto: "CC", stack: "CC (TS 24.008)", desc: "Présentation de l'appel (après authentification et chiffrement, non détaillés).", params: { CC: { "Calling party BCD number": "+999 25 30 00 00", "Signal": "alerting on" } } }),
      st("VMSC", "MS", "BSSMAP ASSIGNMENT REQUEST / COMPLETE", { iface: "A / Um", proto: "BSSMAP", stack: "BSSMAP / RR", desc: "Allocation du canal de trafic avant la sonnerie.", params: { BSSMAP: { "Channel type": "TCH/F, AMR", "Circuit Identity Code": "0x0045" } } }),
      st("MS", "VMSC", "CC ALERTING", { iface: "Um / A", proto: "CC", stack: "CC", desc: "Le téléphone sonne.", params: { CC: { "Message": "Alerting" } } }),
      st("VMSC", "PSTN", "ISUP ACM", { iface: "ISUP international / ISUP", proto: "ISUP", stack: "ISUP", path: ["VMSC", "INTL", "GMSC", "PSTN"], desc: "L'appelant entend la tonalité de retour d'appel.", params: { ISUP: { "Backward Call Indicators": "subscriber free, ordinary" } } }),
      st("MS", "VMSC", "CC CONNECT", { iface: "Um / A", proto: "CC", stack: "CC", desc: "L'abonné décroche.", params: { CC: { "Message": "Connect" } } }),
      st("VMSC", "PSTN", "ISUP ANM", { iface: "ISUP international / ISUP", proto: "ISUP", stack: "ISUP", path: ["VMSC", "INTL", "GMSC", "PSTN"], desc: "Réponse : la taxation commence sur les deux parties de l'appel.", params: { ISUP: { "Message": "Answer" } } }),
      st("PSTN", "MS", "Voix — circuit national + circuit international", { iface: "ISUP ↔ ISUP international ↔ A ↔ Um", proto: "VOICE", stack: "G.711 ↔ GSM AMR", path: ["PSTN", "GMSC", "INTL", "VMSC", "BSC", "BTS", "MS"], desc: "La communication emprunte un circuit international, même si l'appelant et l'abonné sont tous deux dans le pays visité (double traversée).", params: { Média: { "Circuits": "national (PSTN ↔ GMSC) + international (GMSC ↔ MSC visité)" } } }),
    ],
  });

  /* =================================================================
   * 2G — SMS EN ITINÉRANCE (MO puis MT)
   * ================================================================= */
  SIM.workflows.push({
    id: "2g-itn-sms", gen: "2G", topo: "2G-ITN", category: "Itinérance internationale",
    title: "SMS en itinérance — envoi (MO-ForwardSM) puis réception (SRI-for-SM, MT-ForwardSM)",
    description: "À l'étranger, l'abonné envoie un SMS : le MSC visité le transmet au centre de messages de l'opérateur nominal (adresse du SC lue dans la SIM) par MAP international. Puis il reçoit un SMS : le centre de messages demande au HLR où se trouve l'abonné (SRI-for-SM), qui donne le MSC visité ; le SMS lui est livré par MAP à travers le transit international.",
    nodes: ["MS", "BTS", "BSC", "VMSC", "SIGI", "HLR", "SMSC"],
    steps: [
      st("MS", "VMSC", "CP-DATA [RP-DATA (SMS-SUBMIT)]", { iface: "Um / A", proto: "SM", stack: "SDCCH / CP-RP (TS 24.011) / TPDU (TS 23.040)", desc: "Le SMS est envoyé au MSC visité ; l'adresse du centre de messages est celle du réseau nominal.", params: { CP: { "Message type": "CP-DATA" }, RP: { "RP-Message Type": "RP-DATA (MS → réseau)", "RP-Message Reference": "0x17", "RP-Destination Address": "+" + SMSC_GT + " (SMSC nominal)" }, TPDU: { "TP-MTI": "SMS-SUBMIT", "TP-DA": "+999 25 30 00 00", "TP-UD": "« Bien arrivé ! »" } } }),
      st("VMSC", "MS", "CP-ACK", { iface: "A / Um", proto: "SM", stack: "CP (TS 24.011)", desc: "Accusé de la couche CP.", params: { CP: { "Message type": "CP-ACK" } } }),
      self("VMSC", "MSC visité : contrôle et routage", "Le VLR vérifie le droit d'envoyer des SMS (profil reçu par ISD), puis route vers le centre de messages par son Global Title, à l'international.", { params: { VLR: { "TS22 (SMS MO)": "autorisé", "Interdictions (ODB, BAOC)": "aucune" } } }),
      mapI("VMSC", "SMSC", "MAP MO-FORWARD-SHORT-MESSAGE", { id: "itn-mo-fsm", desc: "Le SMS est remis à la passerelle SMS-IWMSC de l'opérateur nominal, puis au centre de messages.", params: { SCCP: sccp(SMSC_GT, VMSC_GT), MAP: { "Operation": "mo-forwardSM (46)", "sm-RP-DA": "serviceCentreAddressDA +" + SMSC_GT, "sm-RP-OA": "msisdn +" + MSISDN.replace(/ /g, ""), "sm-RP-UI": "TPDU SMS-SUBMIT" } } }),
      mapI("SMSC", "VMSC", "MAP MO-FORWARD-SHORT-MESSAGE ack", { desc: "Le centre de messages a accepté le SMS.", params: { SCCP: sccp(VMSC_GT, SMSC_GT), MAP: { "Résultat": "succès", "sm-RP-UI": "SMS-SUBMIT-REPORT" } } }),
      st("VMSC", "MS", "CP-DATA [RP-ACK] / CP-ACK", { iface: "A / Um", proto: "SM", stack: "CP-RP", desc: "Le téléphone affiche « Message envoyé ».", params: { RP: { "RP-Message Type": "RP-ACK", "RP-Message Reference": "0x17" } } }),
      self("SMSC", "SMSC : un SMS arrive pour l'abonné", "Un correspondant envoie un SMS à l'abonné ; le centre de messages doit le livrer.", { params: { SMSC: { "Destinataire": MSISDN, "Expéditeur": "+999 25 30 00 00", "Texte": "« Bonne visite ! »" } } }),
      st("SMSC", "HLR", "MAP SEND ROUTING INFO FOR SM", { iface: "C (MAP)", proto: "MAP", stack: "TCAP / MAP", desc: "La passerelle SMS-GMSC demande au HLR où livrer le SMS.", params: { MAP: { "Operation": "sendRoutingInfoForSM (45)", "msisdn": MSISDN, "sm-RP-PRI": "true", "serviceCentreAddress": "+" + SMSC_GT } } }),
      st("HLR", "SMSC", "MAP SEND ROUTING INFO FOR SM ack", { iface: "C (MAP)", proto: "MAP", stack: "TCAP / MAP", desc: "Le HLR donne l'IMSI et le MSC visité qui sert l'abonné.", params: { MAP: { "IMSI": IMSI, "networkNode-Number": VMSC_GT + " (MSC visité, PLMN 002-05)" } } }),
      mapI("SMSC", "VMSC", "MAP MT-FORWARD-SHORT-MESSAGE", { id: "itn-mt-fsm", desc: "Le SMS est envoyé au MSC visité à travers le transit international.", params: { SCCP: sccp(VMSC_GT, SMSC_GT), MAP: { "Operation": "mt-forwardSM (44)", "sm-RP-DA": "IMSI " + IMSI, "sm-RP-OA": "serviceCentreAddressOA +" + SMSC_GT, "sm-RP-UI": "TPDU SMS-DELIVER" } } }),
      st("VMSC", "MS", "BSSMAP PAGING / PAGING RESPONSE", { iface: "A / Um", proto: "BSSMAP", stack: "BSSMAP / RR", desc: "Le MSC visité pagine l'abonné pour lui livrer le SMS.", params: { BSSMAP: { "TMSI": "0x91D07B22" } } }),
      st("VMSC", "MS", "CP-DATA [RP-DATA (SMS-DELIVER)]", { iface: "A / Um", proto: "SM", stack: "CP-RP / TPDU", desc: "Livraison du SMS au téléphone.", params: { RP: { "RP-Message Type": "RP-DATA (réseau → MS)", "RP-Originator Address": "+" + SMSC_GT }, TPDU: { "TP-MTI": "SMS-DELIVER", "TP-OA": "+999 25 30 00 00", "TP-UD": "« Bonne visite ! »" } } }),
      st("MS", "VMSC", "CP-ACK / CP-DATA [RP-ACK]", { iface: "Um / A", proto: "SM", stack: "CP-RP", desc: "Le téléphone accuse réception.", params: { RP: { "RP-Message Type": "RP-ACK" } } }),
      mapI("VMSC", "SMSC", "MAP MT-FORWARD-SHORT-MESSAGE ack", { desc: "Livraison confirmée au centre de messages.", params: { SCCP: sccp(SMSC_GT, VMSC_GT), MAP: { "Résultat": "succès" } } }),
    ],
  });

  /* =================================================================
   * 2G — GPRS EN ITINÉRANCE (Home Routed via le GRX)
   * ================================================================= */
  SIM.workflows.push({
    id: "2g-itn-gprs", gen: "2G", topo: "2G-ITN", category: "Itinérance internationale",
    title: "GPRS en itinérance — Attach (Gr international) et contexte PDP vers le GGSN nominal (Gp, GRX)",
    description: "À l'étranger, le mobile s'attache au SGSN visité, qui met à jour le HLR nominal par MAP international. Le profil interdit d'utiliser un GGSN du réseau visité : le SGSN résout l'APN dans le DNS du GRX et ouvre le contexte PDP sur le GGSN du pays d'origine (interface Gp). Le trafic fait l'aller-retour par le pays d'origine.",
    nodes: ["MS", "BTS", "BSC", "VSGSN", "SIGI", "GRX", "HLR", "HSGSN", "HGGSN", "PDN"],
    steps: [
      st("MS", "VSGSN", "GMM ATTACH REQUEST", { iface: "Um / Gb", proto: "GMM", stack: "LLC / GMM (TS 24.008)", desc: "Le mobile présente son ancien P-TMSI, attribué par le réseau nominal.", params: { GMM: { "Attach type": "GPRS attach", "Mobile identity": "P-TMSI 0xC4D21A07", "Old RAI": "MCC 001 / MNC 01 / LAC 0x0100 / RAC 0x01" } } }),
      st("VSGSN", "MS", "GMM IDENTITY REQUEST / RESPONSE", { iface: "Gb / Um", proto: "GMM", stack: "GMM", desc: "L'ancien SGSN est à l'étranger : le SGSN visité demande l'IMSI.", params: { GMM: { "Identity type": "IMSI", "IMSI": IMSI } } }),
      mapI("VSGSN", "HLR", "MAP SEND AUTHENTICATION INFO / ack", { desc: "Triplets demandés au HLR / AuC nominal.", params: { SCCP: sccp(MGT, VSGSN_GT, "E.214"), MAP: { "IMSI": IMSI, "Résultat": "5 triplets" } } }),
      st("VSGSN", "MS", "GMM AUTHENTICATION AND CIPHERING REQUEST / RESPONSE", { iface: "Gb / Um", proto: "GMM", stack: "GMM", desc: "Authentification et chiffrement GPRS (GEA).", params: { GMM: { "Ciphering algorithm": "GEA3", "SRES": "conforme" } } }),
      mapI("VSGSN", "HLR", "MAP UPDATE GPRS LOCATION", { id: "itn-ugl", desc: "Le SGSN visité s'enregistre auprès du HLR nominal.", params: { SCCP: sccp(MGT, VSGSN_GT, "E.214"), MAP: { "Operation": "updateGprsLocation (opCode 23)", "IMSI": IMSI, "sgsn-Number": VSGSN_GT, "sgsn-Address": "IPv4 198.18.50.4 (adresse Gp du SGSN visité)" } } }),
      st("HLR", "HSGSN", "MAP CANCEL LOCATION / ack", { iface: "Gr (MAP)", proto: "MAP", stack: "TCAP / MAP", desc: "L'ancien SGSN, dans le pays d'origine, efface l'abonné.", params: { MAP: { "cancellationType": "updateProcedure" } } }),
      mapI("HLR", "VSGSN", "MAP INSERT SUBSCRIBER DATA", { id: "itn-gprs-isd", desc: "Profil GPRS : l'APN internet doit être ancré au réseau nominal.", params: { SCCP: sccp(VSGSN_GT, HLR_GT), MAP: { "gprsSubscriptionData": { "pdp-ContextId 1": "APN internet, IPv4, QoS interactive", "vplmnAddressAllowed": "false (GGSN nominal obligatoire)" } } } }),
      mapI("VSGSN", "HLR", "MAP INSERT SUBSCRIBER DATA ack / UPDATE GPRS LOCATION ack", { desc: "Profil accepté ; enregistrement terminé.", params: { SCCP: sccp(HLR_GT, VSGSN_GT), MAP: { "hlr-Number": HLR_GT } } }),
      st("VSGSN", "MS", "GMM ATTACH ACCEPT / ATTACH COMPLETE", { iface: "Gb / Um", proto: "GMM", stack: "GMM", desc: "Le mobile est attaché au réseau GPRS visité.", params: { GMM: { "P-TMSI": "0xE2B71C40 (réseau visité)", "RAI": "002-05 / LAC 0x0A10 / RAC 0x03" } } }),
      st("MS", "VSGSN", "SM ACTIVATE PDP CONTEXT REQUEST", { iface: "Um / Gb", proto: "SM", stack: "LLC / SM (TS 24.008)", desc: "Le mobile demande une session de données (APN internet).", params: { SM: { "Requested NSAPI": "5", "Access Point Name": "internet", "Requested PDP address": "IPv4 dynamique" } } }),
      self("VSGSN", "SGSN visité : choix du GGSN", "vplmnAddressAllowed = false : le GGSN doit appartenir au réseau nominal. L'APN complet est construit avec l'identité du réseau nominal.", { params: { SGSN: { "APN complet": "internet.mnc001.mcc001.gprs", "GGSN": "réseau nominal (Home Routed)" } } }),
      st("VSGSN", "GRX", "DNS — requête de l'APN", { iface: "Gp (GTP)", proto: "DNS", stack: "UDP 53 / DNS", desc: "Le DNS racine du GRX renvoie l'adresse du GGSN de l'opérateur nominal.", params: { DNS: { "Question": "internet.mnc001.mcc001.gprs (A)", "Réponse": "203.0.113.20 (GGSN nominal)" } } }),
      st("VSGSN", "HGGSN", "GTP CREATE PDP CONTEXT REQUEST", { id: "itn-gp-cpc", iface: "Gp (GTP)", proto: "GTPC", stack: "UDP 2123 / GTPv1-C (TS 29.060)", path: ["VSGSN", "GRX", "HGGSN"], desc: "Création du contexte sur le GGSN nominal, à travers le GRX.", params: { GTP: { "Message Type": "16", "IMSI": IMSI, "APN": "internet", "SGSN Address for signalling": "198.18.50.4", "Selection Mode": "MS or network provided APN, subscribed", "Charging Characteristics": "normal", "RAI": "002-05 / 0x0A10 / 0x03 (réseau visité)" } } }),
      st("HGGSN", "VSGSN", "GTP CREATE PDP CONTEXT RESPONSE", { iface: "Gp (GTP)", proto: "GTPC", stack: "GTPv1-C", path: ["HGGSN", "GRX", "VSGSN"], desc: "Le GGSN nominal attribue l'adresse IP (pool du pays d'origine).", params: { GTP: { "Message Type": "17", "Cause": "128 – Request accepted", "End User Address": "IPv4 10.40.7.21", "GGSN Address for user traffic": "203.0.113.21", "Charging ID": "0x5C10A3" } } }),
      st("VSGSN", "MS", "SM ACTIVATE PDP CONTEXT ACCEPT", { iface: "Gb / Um", proto: "SM", stack: "SM", desc: "Le mobile a son adresse IP.", params: { SM: { "PDP address": "IPv4 10.40.7.21", "Negotiated QoS": "interactive, 256 kbit/s" } } }),
      st("MS", "PDN", "Trafic IP — par le pays d'origine", { iface: "Gb ↔ Gp (GRX) ↔ Gi", proto: "GTPU", stack: "LLC / SNDCP — GTP-U", path: ["MS", "BTS", "BSC", "VSGSN", "GRX", "HGGSN", "PDN"], desc: "Chaque paquet fait l'aller-retour par le pays d'origine (latence plus élevée) ; le SGSN visité compte les volumes pour la facturation entre opérateurs (TAP).", params: { "GTP-U": { "Tunnel": "SGSN visité ↔ GGSN nominal", "Facturation": "S-CDR (réseau visité) → TAP, G-CDR (réseau nominal)" } } }),
    ],
  });

  /* =================================================================
   * 3G — APPEL SORTANT EN ITINÉRANCE AVEC CAMEL (PRÉPAYÉ)
   * ================================================================= */
  SIM.workflows.push({
    id: "3g-itn-camel", gen: "3G", topo: "3G-ITN", category: "Itinérance internationale",
    title: "Appel sortant en itinérance avec CAMEL (prépayé) — CAP InitialDP, ApplyCharging, EventReport",
    description: "Un abonné prépayé appelle son pays d'origine depuis l'étranger. Son profil contient un O-CSI : le MSC visité suspend l'appel et interroge le gsmSCF du réseau nominal (CAP InitialDP). Le gsmSCF vérifie le crédit, autorise une durée maximale et demande à être prévenu de la réponse et de la fin de l'appel ; il débite le compte à la fin.",
    nodes: ["UE", "NODEB", "RNC", "VMSC", "SIGI", "GSMSCF", "INTL", "GMSC", "PSTN"],
    steps: [
      st("UE", "VMSC", "MM CM SERVICE REQUEST", { iface: "Uu / Iu-CS", proto: "MM", stack: "RRC / RANAP Initial UE Message / MM", desc: "L'abonné compose un numéro du pays d'origine.", params: { MM: { "CM service type": "Mobile originating call", "Mobile identity": "TMSI 0x91D07B22 (réseau visité)" } } }),
      st("VMSC", "UE", "Authentification AKA et Security Mode", { iface: "Iu-CS / Uu", proto: "RANAP", stack: "MM / RANAP Security Mode", desc: "Authentification avec un quintuplet du réseau nominal (gardé par le VLR) et chiffrement.", params: { RANAP: { "Integrity": "UIA2", "Encryption": "UEA2" } } }),
      st("UE", "VMSC", "CC SETUP", { iface: "Uu / Iu-CS", proto: "CC", stack: "CC (TS 24.008)", desc: "Numéro au format international.", params: { CC: { "Called party BCD number": "+999 25 30 00 00", "Bearer capability": "speech" } } }),
      self("VMSC", "VLR : O-CSI de l'abonné", "Le profil reçu à l'enregistrement contient un O-CSI : l'appel est suspendu et le contrôle passe au gsmSCF du réseau nominal.", { id: "itn-ocsi", params: { VLR: { "O-CSI": "gsmSCF " + SCF_GT + ", serviceKey 10, DP Collected_Info", "Phase CAMEL": "2 (acceptée par le réseau visité)" } } }),
      capI("VMSC", "GSMSCF", "CAP INITIAL DP", { id: "itn-idp", desc: "Le MSC visité (gsmSSF) interroge le service prépayé du pays d'origine.", params: { SCCP: sccp(SCF_GT, VMSC_GT), CAP: { "Operation": "initialDP (0)", "serviceKey": "10", "callingPartyNumber": "+" + MSISDN.replace(/ /g, ""), "calledPartyBCDNumber": "+999 25 30 00 00", "eventTypeBCSM": "collectedInfo", "IMSI": IMSI, "locationInformation": "VLR " + VVLR_GT + ", CGI 002-05-0A10-3301", "mscAddress": VMSC_GT } } }),
      self("GSMSCF", "gsmSCF : contrôle du crédit", "Tarif de l'itinérance (zone 2, appel vers le pays d'origine) appliqué au solde.", { params: { gsmSCF: { "Solde": "4,20 €", "Tarif": "0,95 €/min", "Durée autorisée": "265 s" } } }),
      capI("GSMSCF", "VMSC", "CAP REQUEST REPORT BCSM EVENT + APPLY CHARGING + CONTINUE", { id: "itn-cap-ctu", desc: "Dans le même message TCAP : surveiller la réponse et la fin de l'appel, limiter la durée, puis poursuivre l'établissement.", params: { SCCP: sccp(VMSC_GT, SCF_GT), CAP: { "RequestReportBCSMEvent": "oAnswer, oDisconnect, oCalledPartyBusy, oNoAnswer, routeSelectFailure", "ApplyCharging": "maxCallPeriodDuration 2650 (×100 ms), releaseIfDurationExceeded, tone", "Continue": "reprise du traitement d'appel" } } }),
      st("VMSC", "UE", "CC CALL PROCEEDING + RANAP RAB ASSIGNMENT", { iface: "Iu-CS / Uu", proto: "RANAP", stack: "CC / RANAP", desc: "Établissement du support radio de la voix (avant la sonnerie).", params: { RANAP: { "RAB": "conversational, AMR 12,2 kbit/s" } } }),
      st("VMSC", "GMSC", "ISUP IAM (international)", { iface: "ISUP international", proto: "ISUP", stack: "ISUP international (Q.767)", desc: "L'appel part vers le pays d'origine par l'opérateur de transit ; le GMSC nominal sert de passerelle internationale.", params: { ISUP: { "Called Party Number": "+999 25 30 00 00 (international)", "Calling Party Number": "+" + MSISDN.replace(/ /g, "") } } }),
      st("GMSC", "PSTN", "ISUP IAM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "Remise de l'appel au réseau fixe national.", params: { ISUP: { "Called Party Number": "25 30 00 00 (national)" } } }),
      st("PSTN", "VMSC", "ISUP ACM", { iface: "ISUP ↔ ISUP international", proto: "ISUP", stack: "ISUP", path: ["PSTN", "GMSC", "INTL", "VMSC"], desc: "Le correspondant est libre ; tonalité de retour d'appel.", params: { ISUP: { "Backward Call Indicators": "subscriber free" } } }),
      st("VMSC", "UE", "CC ALERTING", { iface: "Iu-CS / Uu", proto: "CC", stack: "CC", desc: "L'abonné entend la sonnerie.", params: { CC: { "Message": "Alerting" } } }),
      st("PSTN", "VMSC", "ISUP ANM", { iface: "ISUP ↔ ISUP international", proto: "ISUP", stack: "ISUP", path: ["PSTN", "GMSC", "INTL", "VMSC"], desc: "Le correspondant décroche.", params: { ISUP: { "Message": "Answer" } } }),
      capI("VMSC", "GSMSCF", "CAP EVENT REPORT BCSM (oAnswer)", { desc: "Le gsmSCF est prévenu de la réponse : le décompte commence.", params: { SCCP: sccp(SCF_GT, VMSC_GT), CAP: { "eventTypeBCSM": "oAnswer", "messageType": "notification" } } }),
      st("VMSC", "UE", "CC CONNECT / CONNECT ACKNOWLEDGE", { iface: "Iu-CS / Uu", proto: "CC", stack: "CC", desc: "Communication établie.", params: { CC: { "Message": "Connect" } } }),
      st("UE", "PSTN", "Voix — circuit international", { iface: "Uu ↔ Iu-CS ↔ ISUP international ↔ ISUP", proto: "VOICE", stack: "AMR ↔ G.711", path: ["UE", "NODEB", "RNC", "VMSC", "INTL", "GMSC", "PSTN"], desc: "Conversation (4 min).", params: { Média: { "Durée": "240 s" } } }),
      st("UE", "VMSC", "CC DISCONNECT", { iface: "Uu / Iu-CS", proto: "CC", stack: "CC", desc: "L'abonné raccroche.", params: { CC: { "Cause": "#16 Normal call clearing" } } }),
      capI("VMSC", "GSMSCF", "CAP APPLY CHARGING REPORT + EVENT REPORT BCSM (oDisconnect)", { desc: "Le MSC visité rend compte de la durée et de la fin de l'appel.", params: { SCCP: sccp(SCF_GT, VMSC_GT), CAP: { "timeInformation": "timeIfNoTariffSwitch 2400 (×100 ms = 240 s)", "callActive": "false", "eventTypeBCSM": "oDisconnect, legID 1" } } }),
      self("GSMSCF", "gsmSCF : débit du compte", "Le compte prépayé est débité en temps réel depuis le pays d'origine.", { params: { gsmSCF: { "Débit": "3,80 €", "Nouveau solde": "0,40 €" } } }),
      st("VMSC", "PSTN", "ISUP REL / RLC", { iface: "ISUP international ↔ ISUP", proto: "ISUP", stack: "ISUP", path: ["VMSC", "INTL", "GMSC", "PSTN"], desc: "Libération des circuits ; le MSC visité produit un ticket pour la facturation entre opérateurs (TAP).", params: { ISUP: { "Cause Value": "#16 Normal call clearing" } } }),
    ],
  });

  /* =================================================================
   * 3G — DONNÉES UMTS EN ITINÉRANCE
   * ================================================================= */
  SIM.workflows.push({
    id: "3g-itn-data", gen: "3G", topo: "3G-ITN", category: "Itinérance internationale",
    title: "Données UMTS en itinérance — AKA avec les vecteurs du réseau nominal, contexte PDP par Gp",
    description: "L'abonné 3G active les données à l'étranger. Le SGSN visité obtient des quintuplets AKA du HLR / AuC nominal (authentification mutuelle : la USIM vérifie aussi le réseau nominal), met à jour le HLR, puis ouvre le contexte PDP sur le GGSN nominal à travers le GRX, avec la QoS du profil et la taxation des deux opérateurs.",
    nodes: ["UE", "NODEB", "RNC", "VSGSN", "SIGI", "GRX", "HLR", "HSGSN", "HGGSN", "PDN"],
    steps: [
      st("UE", "VSGSN", "GMM ATTACH REQUEST", { iface: "Uu / Iu-PS", proto: "GMM", stack: "RRC / RANAP Initial UE Message / GMM", desc: "Rattachement PS dans le réseau visité, avec l'ancien P-TMSI du réseau nominal.", params: { GMM: { "Attach type": "GPRS attach", "Mobile identity": "P-TMSI 0xC4D21A07", "Old RAI": "001-01 / 0x0100 / 0x01" } } }),
      st("VSGSN", "UE", "GMM IDENTITY REQUEST / RESPONSE", { iface: "Iu-PS / Uu", proto: "GMM", stack: "GMM", desc: "IMSI demandé au terminal.", params: { GMM: { "IMSI": IMSI } } }),
      mapI("VSGSN", "HLR", "MAP SEND AUTHENTICATION INFO", { desc: "Le SGSN visité demande des quintuplets UMTS au réseau nominal.", params: { SCCP: sccp(MGT, VSGSN_GT, "E.214"), MAP: { "IMSI": IMSI, "numberOfRequestedVectors": "5", "requestingNodeType": "sgsn" } } }),
      mapI("HLR", "VSGSN", "MAP SEND AUTHENTICATION INFO ack", { id: "itn-quint", desc: "L'AuC nominal calcule les quintuplets ; les clés CK et IK quittent le pays d'origine dans ce message (d'où la protection des liaisons inter-opérateurs).", params: { SCCP: sccp(VSGSN_GT, HLR_GT), MAP: { "authenticationSetList": "5 quintuplets (RAND, XRES, CK, IK, AUTN)" } } }),
      st("VSGSN", "UE", "GMM AUTHENTICATION AND CIPHERING REQUEST", { iface: "Iu-PS / Uu", proto: "GMM", stack: "GMM", desc: "La USIM vérifie AUTN : le challenge vient bien de son réseau nominal.", params: { GMM: { "RAND": "0x2F9E…", "AUTN": "0x51A0… (SQN, AMF, MAC)" } } }),
      st("UE", "VSGSN", "GMM AUTHENTICATION AND CIPHERING RESPONSE", { iface: "Uu / Iu-PS", proto: "GMM", stack: "GMM", desc: "RES = XRES : le réseau visité authentifie l'abonné.", params: { GMM: { "RES": "0x9C3D27A1 (conforme)" } } }),
      st("VSGSN", "RNC", "RANAP SECURITY MODE COMMAND / COMPLETE", { iface: "Iu-PS", proto: "RANAP", stack: "RANAP", desc: "Intégrité et chiffrement de la couche d'accès avec CK et IK.", params: { RANAP: { "Integrity": "UIA2", "Encryption": "UEA2" } } }),
      mapI("VSGSN", "HLR", "MAP UPDATE GPRS LOCATION", { desc: "Enregistrement du SGSN visité auprès du HLR nominal.", params: { SCCP: sccp(MGT, VSGSN_GT, "E.214"), MAP: { "IMSI": IMSI, "sgsn-Number": VSGSN_GT, "sgsn-Capability": "Gs, super-charger" } } }),
      st("HLR", "HSGSN", "MAP CANCEL LOCATION / ack", { iface: "Gr (MAP)", proto: "MAP", stack: "TCAP / MAP", desc: "Effacement dans l'ancien SGSN du pays d'origine.", params: { MAP: { "cancellationType": "updateProcedure" } } }),
      mapI("HLR", "VSGSN", "MAP INSERT SUBSCRIBER DATA / ack", { desc: "Profil PS : APN internet ancré au réseau nominal, QoS souscrite.", params: { SCCP: sccp(VSGSN_GT, HLR_GT), MAP: { "pdp-Context 1": "APN internet, QoS interactive THP 2, MBR 8 Mbit/s", "vplmnAddressAllowed": "false" } } }),
      mapI("HLR", "VSGSN", "MAP UPDATE GPRS LOCATION ack", { desc: "Enregistrement confirmé.", params: { SCCP: sccp(VSGSN_GT, HLR_GT), MAP: { "hlr-Number": HLR_GT } } }),
      st("VSGSN", "UE", "GMM ATTACH ACCEPT / COMPLETE", { iface: "Iu-PS / Uu", proto: "GMM", stack: "GMM", desc: "Le terminal est attaché au réseau PS visité.", params: { GMM: { "P-TMSI": "0xE2B71C40", "RAI": "002-05 / 0x0A10 / 0x03" } } }),
      st("UE", "VSGSN", "SM ACTIVATE PDP CONTEXT REQUEST", { iface: "Uu / Iu-PS", proto: "SM", stack: "SM (TS 24.008)", desc: "Demande d'une session de données.", params: { SM: { "APN": "internet", "Requested QoS": "interactive, 8 Mbit/s" } } }),
      st("VSGSN", "HGGSN", "GTP CREATE PDP CONTEXT REQUEST", { id: "itn-3g-cpc", iface: "Gp (GTP)", proto: "GTPC", stack: "GTPv1-C (TS 29.060)", path: ["VSGSN", "GRX", "HGGSN"], desc: "APN résolu dans le DNS du GRX (internet.mnc001.mcc001.gprs) ; création du contexte sur le GGSN nominal.", params: { GTP: { "Message Type": "16", "APN": "internet", "QoS Profile": "interactive THP 2, MBR 8 Mbit/s (plafonnée par l'accord d'itinérance)", "RAT Type": "UTRAN", "User Location Information": "002-05, SAI 0x0A10-0x3301" } } }),
      st("HGGSN", "VSGSN", "GTP CREATE PDP CONTEXT RESPONSE", { iface: "Gp (GTP)", proto: "GTPC", stack: "GTPv1-C", path: ["HGGSN", "GRX", "VSGSN"], desc: "Contexte accepté.", params: { GTP: { "Cause": "128 – Request accepted", "End User Address": "IPv4 10.40.7.22", "QoS Profile négocié": "interactive, 8 Mbit/s" } } }),
      st("VSGSN", "RNC", "RANAP RAB ASSIGNMENT REQUEST / RESPONSE", { iface: "Iu-PS", proto: "RANAP", stack: "RANAP", desc: "Support radio de la session de données.", params: { RANAP: { "RAB": "interactive, 8 Mbit/s DL" } } }),
      st("VSGSN", "UE", "SM ACTIVATE PDP CONTEXT ACCEPT", { iface: "Iu-PS / Uu", proto: "SM", stack: "SM", desc: "Le terminal reçoit son adresse IP du pays d'origine.", params: { SM: { "PDP address": "IPv4 10.40.7.22" } } }),
      st("UE", "PDN", "Trafic IP — par le pays d'origine", { iface: "Uu ↔ Iu-PS ↔ Gp (GRX) ↔ Gi", proto: "GTPU", stack: "PDCP — GTP-U", path: ["UE", "NODEB", "RNC", "VSGSN", "GRX", "HGGSN", "PDN"], desc: "Les volumes comptés par le SGSN visité sont facturés à l'opérateur nominal (TAP), qui les refacture à l'abonné.", params: { Taxation: { "Réseau visité": "S-CDR → fichier TAP", "Réseau nominal": "G-CDR + tarif d'itinérance" } } }),
    ],
  });

  /* =================================================================
   * 4G — EPS ATTACH EN ITINÉRANCE (Home Routed / Local Breakout)
   * ================================================================= */
  const CH_S8 = ["VSGW", "IPX", "HPGW"];
  SIM.workflows.push({
    id: "4g-itn-attach", gen: "4G", topo: "4G-ITN", category: "Itinérance internationale",
    title: "EPS Attach en itinérance — S6a par les DEA et l'IPX, S8 (Home Routed) ou Local Breakout",
    description: "À l'étranger, la MME visitée obtient les vecteurs et le profil auprès du HSS nominal : le Diameter S6a passe par le DEA visité, l'IPX et le DEA nominal, routé par realm. En Home Routed, la session est ancrée au P-GW nominal (S8 sur l'IPX) ; avec la variante Local Breakout, elle est ancrée au P-GW visité, et le PCRF visité consulte le PCRF nominal (S9).",
    nodes: ["UE", "ENB", "VMME", "VSGW", "DEA_V", "IPX", "DEA_H", "HSS"],
    steps: [
      nasE("UE", "VMME", "ATTACH REQUEST + PDN CONNECTIVITY REQUEST", { desc: "Le terminal présente son GUTI du réseau nominal.", params: { "NAS-EMM": { "EPS attach type": "EPS attach", "EPS mobile identity": "GUTI 001-01 / MMEGI 0x8001 / M-TMSI 0xD4C3B2A1", "Last visited TAI": "001-01 / 0x1A2B" }, "NAS-ESM": { "PDN type": "IPv4", "APN": "(défaut)" } } }),
      self("VMME", "MME visitée : GUTI d'un autre réseau", "L'ancienne MME est dans un autre pays : pas de Context Request sur S10. L'IMSI est demandé au terminal.", { params: { MME: { "GUTI": "PLMN 001-01 ≠ 002-05", "Décision": "Identity Request" } } }),
      nasE("VMME", "UE", "IDENTITY REQUEST / RESPONSE", { desc: "Le terminal donne son IMSI.", params: { "NAS-EMM": { "Identity type": "IMSI", "IMSI": IMSI } } }),
      dia("VMME", "HSS", "DIAMETER AIR (Authentication-Information-Request)", { id: "itn-air", desc: "Demande de vecteurs EPS. Le DEA visité route d'après le Destination-Realm vers l'IPX, puis le DEA nominal vers le HSS.", params: { Diameter: { "Command-Code": "318 (AIR)", "Origin-Realm": REALM_V, "Destination-Realm": REALM_H, "User-Name": IMSI, "Visited-PLMN-Id": "002-05", "Requested-EUTRAN-Authentication-Info": "1 vecteur" } } }),
      dia("HSS", "VMME", "DIAMETER AIA", { id: "itn-aia", desc: "Le vecteur est lié au réseau visité : KASME est dérivée avec l'identité 002-05.", params: { Diameter: { "Result-Code": "2001 DIAMETER_SUCCESS", "E-UTRAN-Vector": "RAND, XRES, AUTN, KASME (SN id 002-05)" } } }),
      nasE("VMME", "UE", "AUTHENTICATION REQUEST / RESPONSE", { desc: "EPS-AKA ; la USIM vérifie que le vecteur vient de son réseau nominal.", params: { "NAS-EMM": { "RES": "conforme à XRES" } } }),
      nasE("VMME", "UE", "SECURITY MODE COMMAND / COMPLETE", { desc: "Sécurité NAS activée.", params: { "NAS-EMM": { "Algorithmes": "128-EEA2 / 128-EIA2" } } }),
      dia("VMME", "HSS", "DIAMETER ULR (Update-Location-Request)", { id: "itn-ulr", desc: "La MME visitée s'enregistre auprès du HSS nominal.", params: { Diameter: { "Command-Code": "316 (ULR)", "Origin-Realm": REALM_V, "Destination-Realm": REALM_H, "User-Name": IMSI, "Visited-PLMN-Id": "002-05", "RAT-Type": "EUTRAN", "ULR-Flags": "S6a/S6d indicator, Initial-Attach-Indicator" } } }),
      self("HSS", "HSS : contrôle de l'itinérance", "Accord d'itinérance LTE avec 002-05 et interdictions de l'opérateur vérifiés ; l'ancienne MME du pays d'origine est effacée (CLR, non détaillé).", { params: { HSS: { "PLMN visité": "002-05 autorisé (LTE)", "Operator-Determined-Barring": "aucun", "Ancienne MME": "effacée (CLR)" } } }),
      dia("HSS", "VMME", "DIAMETER ULA", { id: "itn-ula", desc: "Profil de l'abonné : APN autorisés et possibilité, ou non, d'ancrer la session dans le réseau visité.", params: { Diameter: { "Result-Code": "2001 DIAMETER_SUCCESS", "Subscription-Data": { "APN-Configuration": "internet (défaut, QCI 9, APN-AMBR 50 / 100 Mbit/s), ims (QCI 5)", "VPLMN-Dynamic-Address-Allowed": "NOTALLOWED (0)", "PDN-GW-Allocation-Type": "DYNAMIC" } } },
        variants: enLBO({ desc: "Profil de l'abonné : l'APN internet peut être ancré dans le réseau visité (Local Breakout).", params: { Diameter: { "Result-Code": "2001 DIAMETER_SUCCESS", "Subscription-Data": { "APN-Configuration": "internet (défaut, QCI 9, APN-AMBR 50 / 100 Mbit/s), ims (QCI 5)", "VPLMN-Dynamic-Address-Allowed": "ALLOWED (1)", "PDN-GW-Allocation-Type": "DYNAMIC" } } } }) }),
      self("VMME", "MME visitée : choix du P-GW", "VPLMN-Dynamic-Address-Allowed = NOTALLOWED : le P-GW doit être celui du réseau nominal (requête DNS dans le domaine du réseau nominal).", { id: "itn-pgw-sel", params: { MME: { "Requête DNS": "internet.apn.epc.mnc001.mcc001.3gppnetwork.org (NAPTR, S8)", "P-GW": "pgw01 du réseau nominal (Home Routed)" } },
        variants: enLBO({ desc: "VPLMN-Dynamic-Address-Allowed = ALLOWED et l'accord le prévoit : le P-GW du réseau visité est choisi.", params: { MME: { "Requête DNS": "internet.apn.epc.mnc005.mcc002.3gppnetwork.org (NAPTR, S5)", "P-GW": "pgw du réseau visité (Local Breakout)" } } }) }),
      st("VMME", "VSGW", "GTPv2 CREATE SESSION REQUEST", { iface: "S11", proto: "GTPC", stack: "UDP 2123 / GTPv2-C (TS 29.274)", desc: "Création de la session sur le S-GW visité, avec l'adresse du P-GW choisi.", params: { GTPv2: { "Message Type": "32", "IMSI": IMSI, "APN": "internet", "Serving Network": "002-05", "PGW S5/S8 Address": "203.0.113.40 (P-GW nominal)", "RAT Type": "EUTRAN" } },
        variants: enLBO({ params: { GTPv2: { "Message Type": "32", "IMSI": IMSI, "APN": "internet", "Serving Network": "002-05", "PGW S5/S8 Address": "10.60.0.40 (P-GW visité)", "RAT Type": "EUTRAN" } } }) }),
      st("VSGW", "HPGW", "GTPv2 CREATE SESSION REQUEST (S8)", { id: "itn-s8-csr", iface: "S8 (GTP, IPX)", proto: "GTPC", stack: "GTPv2-C sur l'IPX", path: CH_S8, desc: "Le S-GW visité joint le P-GW nominal par S8, à travers l'IPX.", params: { GTPv2: { "Message Type": "32", "Sender F-TEID (S8)": "S-GW visité 198.18.60.10", "Bearer Contexts": "EBI 5, QCI 9" } },
        variants: enLBO({ to: "VPGW", iface: "S5/S8", stack: "GTPv2-C (S5, réseau visité)", path: ["VSGW", "VPGW"], desc: "Le S-GW visité joint le P-GW du réseau visité (S5).", params: { GTPv2: { "Message Type": "32", "Bearer Contexts": "EBI 5, QCI 9" } } }) }),
      st("HPGW", "HPCRF", "DIAMETER CCR-I (Gx)", { iface: "Gx", proto: "DIAMETER", stack: "Diameter Gx (TS 29.212)", desc: "Le P-GW nominal demande la politique au PCRF nominal.", params: { Diameter: { "CC-Request-Type": "INITIAL_REQUEST (1)", "Subscription-Id": IMSI, "3GPP-SGSN-MCC-MNC": "00205 (réseau visité)", "Framed-IP-Address": "10.47.0.31" } },
        variants: enLBO({ from: "VPGW", to: "VPCRF", desc: "Le P-GW visité demande la politique au PCRF visité.", params: { Diameter: { "CC-Request-Type": "INITIAL_REQUEST (1)", "Subscription-Id": IMSI, "Framed-IP-Address": "100.80.3.17" } } }) }),
      st("VPCRF", "HPCRF", "DIAMETER CCR (S9)", { iface: "S9 (Diameter)", proto: "DIAMETER", stack: "Diameter S9 (TS 29.215), via les DEA", path: ["VPCRF", "DEA_V", "IPX", "DEA_H", "HPCRF"], desc: "Le PCRF visité consulte le PCRF nominal pour appliquer la politique de l'opérateur nominal.", params: { Diameter: { "Command-Code": "272 (CCR, S9)", "Origin-Realm": REALM_V, "Destination-Realm": REALM_H, "Subsession-Enforcement-Info": "PDN internet, P-GW visité" } }, variants: LBO_SEUL }),
      st("HPCRF", "VPCRF", "DIAMETER CCA (S9)", { iface: "S9 (Diameter)", proto: "DIAMETER", stack: "Diameter S9", path: ["HPCRF", "DEA_H", "IPX", "DEA_V", "VPCRF"], desc: "Règles du PCRF nominal, appliquées dans les limites de l'accord d'itinérance.", params: { Diameter: { "Result-Code": "2001 DIAMETER_SUCCESS", "QoS": "QCI 9, APN-AMBR 50 / 100 Mbit/s" } }, variants: LBO_SEUL }),
      st("HPCRF", "HPGW", "DIAMETER CCA-I (Gx)", { iface: "Gx", proto: "DIAMETER", stack: "Diameter Gx", desc: "Règles PCC de la session.", params: { Diameter: { "Result-Code": "2001 DIAMETER_SUCCESS", "Default-EPS-Bearer-QoS": "QCI 9, ARP 8", "APN-AMBR": "50 / 100 Mbit/s" } },
        variants: enLBO({ from: "VPCRF", to: "VPGW" }) }),
      st("HPGW", "VSGW", "GTPv2 CREATE SESSION RESPONSE (S8)", { iface: "S8 (GTP, IPX)", proto: "GTPC", stack: "GTPv2-C sur l'IPX", path: CH_S8.slice().reverse(), desc: "Adresse IP prise dans le pool du réseau nominal.", params: { GTPv2: { "Cause": "16 – Request accepted", "PDN Address Allocation": "IPv4 10.47.0.31 (pool nominal)", "PGW S5/S8 F-TEID": "203.0.113.40" } },
        variants: enLBO({ from: "VPGW", iface: "S5/S8", stack: "GTPv2-C (S5)", path: ["VPGW", "VSGW"], desc: "Adresse IP prise dans le pool du réseau visité.", params: { GTPv2: { "Cause": "16 – Request accepted", "PDN Address Allocation": "IPv4 100.80.3.17 (pool visité)" } } }) }),
      st("VSGW", "VMME", "GTPv2 CREATE SESSION RESPONSE", { iface: "S11", proto: "GTPC", stack: "GTPv2-C", desc: "Session créée.", params: { GTPv2: { "Cause": "16 – Request accepted", "S1-U SGW F-TEID": "10.60.1.10" } } }),
      st("VMME", "ENB", "S1AP INITIAL CONTEXT SETUP REQUEST [ATTACH ACCEPT]", { iface: "S1-MME", proto: "S1AP", stack: "S1AP / NAS", desc: "Bearer par défaut et Attach Accept avec un GUTI du réseau visité.", params: { S1AP: { "E-RAB": "EBI 5, QCI 9" }, "NAS-EMM": { "GUTI": "002-05 / MMEGI 0x0502 / M-TMSI 0x3A9C0E11", "TAI list": "002-05 / 0x2201" } } }),
      st("ENB", "UE", "RRC CONNECTION RECONFIGURATION / COMPLETE", { iface: "LTE-Uu", proto: "RRC", stack: "RRC", desc: "Création du support radio.", params: { RRC: { "DRB": "1 (QCI 9)" } } }),
      st("ENB", "VMME", "S1AP INITIAL CONTEXT SETUP RESPONSE + ATTACH COMPLETE", { iface: "S1-MME", proto: "S1AP", stack: "S1AP / NAS", desc: "Tunnel S1-U descendant fourni ; le terminal confirme l'attachement.", params: { S1AP: { "eNB F-TEID": "10.60.2.5" } } }),
      st("VMME", "VSGW", "GTPv2 MODIFY BEARER REQUEST / RESPONSE", { iface: "S11", proto: "GTPC", stack: "GTPv2-C", desc: "Le S-GW visité connaît le tunnel de l'eNodeB : le chemin est complet.", params: { GTPv2: { "eNB F-TEID": "10.60.2.5" } } }),
      st("UE", "DN_H", "Trafic IP — sortie par le pays d'origine", { iface: "LTE-Uu ↔ S1-U ↔ S8 (IPX) ↔ SGi", proto: "GTPU", stack: "GTP-U", path: ["UE", "ENB", "VSGW", "IPX", "HPGW", "DN_H"], desc: "Home Routed : le trafic ressort dans le pays d'origine (services de l'opérateur, contrôle parental, mêmes règles qu'à la maison), au prix d'une latence plus élevée.", params: { Taxation: { "Réseau visité": "SGW-CDR → TAP", "Réseau nominal": "PGW-CDR" } },
        variants: enLBO({ to: "DN_V", iface: "LTE-Uu ↔ S1-U ↔ S5 ↔ SGi", path: ["UE", "ENB", "VSGW", "VPGW", "DN_V"], desc: "Local Breakout : le trafic sort directement dans le pays visité (latence faible, adresse IP locale) ; l'opérateur nominal garde le contrôle de la politique par S9.", params: { Taxation: { "Réseau visité": "SGW-CDR et PGW-CDR → TAP" } } }) }),
    ],
  });

  /* =================================================================
   * 4G — VoLTE EN ITINÉRANCE (S8HR)
   * ================================================================= */
  const CH_GM_R = ["UE", "ENB", "VSGW", "IPX", "HPGW", "PCSCF"];
  const gmR = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ iface: "Gm (SIP) sur S8", proto: "SIP", stack: "SIP / IPsec / IP — bearer QCI 5 ancré au P-GW nominal",
    path: from === "UE" ? CH_GM_R : CH_GM_R.slice().reverse() }, o));
  SIM.workflows.push({
    id: "4g-itn-volte", gen: "4G", topo: "4G-ITN", category: "Itinérance internationale",
    title: "VoLTE en itinérance (S8HR) — appel sortant vers le pays d'origine, bearer QCI 1 sur S8",
    description: "Modèle S8 Home Routing (GSMA IR.65) : l'APN ims est ancré au P-GW nominal, et le P-CSCF comme tout l'IMS sont ceux du pays d'origine. Le réseau visité ne voit que des bearers : il doit accepter le bearer voix QCI 1 demandé à travers S8. L'IMS nominal reçoit la localisation du réseau visité (P-Access-Network-Info).",
    nodes: ["UE", "ENB", "VMME", "VSGW", "IPX", "HPGW", "HPCRF", "PCSCF", "SCSCF", "MGCF", "PSTN"],
    steps: [
      self("UE", "UE : VoLTE en itinérance", "Le terminal est attaché dans le réseau visité ; la connexion PDN ims passe par S8 jusqu'au P-GW nominal, et le terminal est enregistré auprès de l'IMS nominal.", { params: { UE: { "APN ims": "P-GW nominal (S8HR)", "P-CSCF": "10.48.0.20 (réseau nominal)", "Bearer IMS": "EBI 6, QCI 5" } } }),
      gmR("UE", "PCSCF", "SIP INVITE", { id: "itn-volte-invite", desc: "Appel vers un fixe du pays d'origine. Le terminal indique la cellule du réseau visité.", params: { SIP: { "Request-URI": "tel:+99925300000", "P-Access-Network-Info": "3GPP-E-UTRAN-FDD; utran-cell-id-3gpp=00205 2201 0A1B3C01", "P-Preferred-Service": "urn:urn-7:3gpp-service.ims.icsi.mmtel" }, SDP: { "m=": "audio 31000 RTP/AVP 116 (AMR-WB)", "a=": "des:qos mandatory local sendrecv" } } }),
      st("PCSCF", "SCSCF", "SIP INVITE", { iface: "Mw", proto: "SIP", stack: "SIP", desc: "Le P-CSCF nominal relaie vers le S-CSCF ; le TAS applique les services (non détaillé).", params: { SIP: { "P-Visited-Network-ID": "\"mnc005.mcc002.3gppnetwork.org\"" } } }),
      st("SCSCF", "MGCF", "SIP INVITE", { iface: "Mg / Mj (SIP)", proto: "SIP", stack: "SIP", desc: "Numéro du réseau fixe : sortie par le MGCF nominal.", params: { SIP: { "Request-URI": "tel:+99925300000" } } }),
      st("MGCF", "PSTN", "ISUP IAM", { iface: "ISUP", proto: "ISUP", stack: "ISUP", desc: "Appel national dans le pays d'origine.", params: { ISUP: { "Called Party Number": "25 30 00 00" } } }),
      st("MGCF", "PCSCF", "SIP 183 Session Progress (SDP)", { iface: "Mg / Mw", proto: "SIP", stack: "SIP", path: ["MGCF", "SCSCF", "PCSCF"], desc: "Réponse média de la passerelle.", params: { SDP: { "m=": "audio 40200 RTP/AVP 116" } } }),
      st("PCSCF", "HPCRF", "DIAMETER AAR (Rx)", { iface: "Rx", proto: "DIAMETER", stack: "Diameter Rx", desc: "Le P-CSCF nominal demande la QoS de la voix.", params: { Diameter: { "Media-Component-Description": "audio, AMR-WB, 41 kbit/s" } } }),
      st("HPCRF", "PCSCF", "DIAMETER AAA (Rx)", { iface: "Rx", proto: "DIAMETER", stack: "Diameter Rx", desc: "Accordé.", params: { Diameter: { "Result-Code": "2001 DIAMETER_SUCCESS" } } }),
      st("HPCRF", "HPGW", "DIAMETER RAR / RAA (Gx)", { iface: "Gx", proto: "DIAMETER", stack: "Diameter Gx", desc: "Règle PCC de la voix installée sur le P-GW nominal.", params: { Diameter: { "Charging-Rule-Install": "volte-audio-1, QCI 1, GBR 41 kbit/s" } } }),
      st("HPGW", "VSGW", "GTPv2 CREATE BEARER REQUEST (S8)", { id: "itn-volte-cbr", iface: "S8 (GTP, IPX)", proto: "GTPC", stack: "GTPv2-C sur l'IPX", path: CH_S8.slice().reverse(), desc: "Le P-GW nominal demande au réseau visité un bearer dédié QCI 1 : l'accord d'itinérance doit autoriser la voix QCI 1 (S8HR).", params: { GTPv2: { "Message Type": "95", "Linked EBI": "6", "Bearer QoS": "QCI 1, ARP 2, GBR 41 / 41 kbit/s", "TFT": "RTP 10.48.0.9:31000 ↔ 10.48.9.40:40200" } } }),
      st("VSGW", "VMME", "GTPv2 CREATE BEARER REQUEST", { iface: "S11", proto: "GTPC", stack: "GTPv2-C", desc: "Relais vers la MME visitée.", params: { GTPv2: { "Bearer QoS": "QCI 1, GBR 41 kbit/s" } } }),
      st("VMME", "ENB", "S1AP E-RAB SETUP REQUEST [ACTIVATE DEDICATED EPS BEARER]", { iface: "S1-MME", proto: "S1AP", stack: "S1AP / NAS ESM", desc: "L'eNodeB visité doit admettre le bearer GBR de la voix.", params: { S1AP: { "E-RAB": "EBI 7, QCI 1, GBR 41 kbit/s" } } }),
      st("ENB", "UE", "RRC CONNECTION RECONFIGURATION / COMPLETE", { iface: "LTE-Uu", proto: "RRC", stack: "RRC", desc: "DRB voix (RLC UM, ROHC).", params: { RRC: { "DRB": "3 (QCI 1)" } } }),
      st("ENB", "VMME", "S1AP E-RAB SETUP RESPONSE + ESM ACCEPT", { iface: "S1-MME", proto: "S1AP", stack: "S1AP / NAS ESM", desc: "Bearer voix établi dans le réseau visité.", params: { S1AP: { "E-RAB Setup List": "EBI 7" } } }),
      st("VMME", "HPGW", "GTPv2 CREATE BEARER RESPONSE", { iface: "S11 / S8 (GTP, IPX)", proto: "GTPC", stack: "GTPv2-C", path: ["VMME", "VSGW", "IPX", "HPGW"], desc: "Réponse remontée jusqu'au P-GW nominal.", params: { GTPv2: { "Cause": "16 – Request accepted", "EBI": "7" } } }),
      st("PSTN", "UE", "ISUP ACM → SIP 180 Ringing", { iface: "ISUP / Mg / Mw / Gm", proto: "SIP", stack: "ISUP ↔ SIP", path: ["PSTN", "MGCF", "SCSCF", "PCSCF", "HPGW", "IPX", "VSGW", "ENB", "UE"], desc: "Préconditions remplies : le correspondant sonne.", params: { SIP: { "Status-Line": "SIP/2.0 180 Ringing" } } }),
      st("PSTN", "UE", "ISUP ANM → SIP 200 OK", { iface: "ISUP / Mg / Mw / Gm", proto: "SIP", stack: "ISUP ↔ SIP", path: ["PSTN", "MGCF", "SCSCF", "PCSCF", "HPGW", "IPX", "VSGW", "ENB", "UE"], desc: "Le correspondant décroche ; le terminal acquitte (ACK).", params: { SIP: { "Status-Line": "SIP/2.0 200 OK" } } }),
      st("UE", "PSTN", "Voix RTP — bearer QCI 1 sur S8", { iface: "LTE-Uu ↔ S1-U ↔ S8 (IPX) ↔ Mb ↔ ISUP", proto: "VOICE", stack: "RTP AMR-WB ↔ G.711", path: ["UE", "ENB", "VSGW", "IPX", "HPGW", "MGCF", "PSTN"], desc: "Le média traverse l'IPX jusqu'au pays d'origine. Avantage du S8HR : aucun IMS n'est nécessaire dans le réseau visité ; inconvénients : latence, et appels d'urgence à traiter localement.", params: { Média: { "Bearer": "EBI 7, QCI 1", "Chemin": "réseau visité → IPX → P-GW nominal" } } }),
    ],
  });

  /* =================================================================
   * 5G — ENREGISTREMENT EN ITINÉRANCE (SEPP, N32)
   * ================================================================= */
  SIM.workflows.push({
    id: "5g-itn-reg", gen: "5G", topo: "5G-ITN", category: "Itinérance internationale",
    title: "Enregistrement 5G en itinérance — SEPP et N32, AUSF et UDM nominaux, confirmation 5G-AKA",
    description: "À l'étranger, le UE s'enregistre auprès de l'AMF visitée avec son SUCI. Les deux SEPP ont négocié la sécurité N32 ; toute requête vers le réseau nominal les traverse. L'AMF découvre l'AUSF nominale par les NRF des deux réseaux ; l'authentification est confirmée par le réseau nominal lui-même (l'AUSF vérifie RES*), puis l'AMF s'enregistre à l'UDM nominal et lit le profil.",
    nodes: ["UE", "GNB", "VAMF", "VNRF", "VSEPP", "IPX", "HSEPP", "HNRF", "HAUSF", "HUDM"],
    steps: [
      st("VSEPP", "HSEPP", "N32-c Exchange Capability (négociation entre SEPP)", { id: "itn5-n32c", iface: "N32 (IPX)", proto: "HTTP2", stack: "HTTP/2 / TLS — N32-c (TS 29.573)", path: ["VSEPP", "IPX", "HSEPP"], desc: "Les SEPP des deux opérateurs ont négocié la méthode de protection : TLS de bout en bout (ou PRINS si l'IPX doit lire certains champs).", params: { HTTP2: { ":method": "POST", ":path": "/n32c-handshake/v1/exchange-capability" }, "SecNegotiateReqData": { "sender": "sepp01.5gc.mnc005.mcc002.3gppnetwork.org", "supportedSecCapabilityList": "TLS, PRINS", "Résultat": "selectedSecCapability TLS" }, "TP réel (M18, Open5GS v2.8)": { "Négociation capturée": "POST /n32c-handshake/v1/exchange-capability, port 7778", "Mécanisme retenu": "TLS (Open5GS ne propose pas PRINS)", "N32 en TLS mutuel": "TLS 1.3, TLS_AES_256_GCM_SHA384, SNI = nom 3GPP du SEPP" } } }),
      nas5("UE", "VAMF", "REGISTRATION REQUEST (SUCI)", { desc: "Identité chiffrée avec la clé publique du réseau nominal : le réseau visité ne voit pas le SUPI.", params: { "NAS-5GMM": { "5GS registration type": "Initial registration", "5GS mobile identity": "SUCI : MCC 001, MNC 01, routing indicator 0000, profil A, MSIN chiffré", "Requested NSSAI": "SST 1" } } }),
      self("VAMF", "AMF visitée : abonné d'un autre réseau", "Le SUCI désigne le réseau nominal 001-01 : l'authentification sera faite par son AUSF.", { params: { AMF: { "PLMN nominal": "001-01", "Accord d'itinérance 5G": "oui" } } }),
      st("VAMF", "VNRF", "Nnrf_NFDiscovery (AUSF, réseau 001-01)", { iface: "Nnrf", proto: "HTTP2", stack: "HTTP/2 — SBI", desc: "L'AMF cherche une AUSF du réseau nominal.", params: { HTTP2: { ":method": "GET", ":path": "/nnrf-disc/v1/nf-instances?target-nf-type=AUSF&requester-nf-type=AMF&target-plmn-list=[{\"mcc\":\"001\",\"mnc\":\"01\"}]&requester-plmn-list=[{\"mcc\":\"002\",\"mnc\":\"05\"}]" } } }),
      sbiR("VNRF", "HNRF", "Nnrf_NFDiscovery (relayé par les SEPP)", { id: "itn5-disc", iface: "N32 (IPX)", path: ["VNRF", "VSEPP", "IPX", "HSEPP", "HNRF"], desc: "Le NRF visité interroge le NRF nominal ; la requête traverse les deux SEPP.", params: { HTTP2: { ":authority": "nrf.5gc.mnc001.mcc001.3gppnetwork.org", "3gpp-Sbi-Target-apiRoot": "https://nrf.5gc.mnc001.mcc001.3gppnetwork.org" } } }),
      sbiR("HNRF", "VAMF", "200 OK (ausf01 du réseau nominal)", { iface: "N32 (IPX)", path: ["HNRF", "HSEPP", "IPX", "VSEPP", "VNRF", "VAMF"], desc: "Le NRF nominal désigne une AUSF ; le NRF visité transmet le résultat à l'AMF.", params: { "SearchResult": { "nfInstances": "ausf01.5gc.mnc001.mcc001.3gppnetwork.org", "validityPeriod": "3600 s" } } }),
      sbiR("VAMF", "HAUSF", "Nausf_UEAuthentication_Authenticate", { id: "itn5-auth", iface: "SBI → SEPP / N32", path: viaSepp("VAMF", "HAUSF"), desc: "L'AMF demande l'authentification à l'AUSF nominale, en donnant le nom du réseau de service.", params: { HTTP2: { ":method": "POST", ":path": "/nausf-auth/v1/ue-authentications", "3gpp-Sbi-Target-apiRoot": "https://ausf01.5gc.mnc001.mcc001.3gppnetwork.org" }, "AuthenticationInfo": { "supiOrSuci": "suci-0-001-01-0000-1-1-…", "servingNetworkName": "5G:mnc005.mcc002.3gppnetwork.org" } } }),
      sbiR("HAUSF", "HUDM", "Nudm_UEAuthentication_Get", { iface: "N13 (Nudm)", path: ["HAUSF", "HUDM"], stack: "HTTP/2 — SBI", desc: "L'UDM déchiffre le SUCI et produit le vecteur 5G-AKA lié au réseau visité.", params: { "AuthenticationInfoRequest": { "servingNetworkName": "5G:mnc005.mcc002.3gppnetwork.org" }, "Résultat": "SUPI " + SUPI + ", 5G HE AV (RAND, AUTN, XRES*, KAUSF)" } }),
      sbiR("HAUSF", "VAMF", "201 Created (5G SE AV)", { iface: "N32 (IPX)", path: viaSepp("HAUSF", "VAMF").reverse(), desc: "Le réseau visité ne reçoit que HXRES* : seul le réseau nominal pourra confirmer l'authentification.", params: { "UEAuthenticationCtx": { "authType": "5G_AKA", "5gAuthData": "RAND, AUTN, HXRES*", "_links": "5g-aka-confirmation" } } }),
      nas5("VAMF", "UE", "AUTHENTICATION REQUEST / RESPONSE", { desc: "Le UE vérifie AUTN puis renvoie RES*.", params: { "NAS-5GMM": { "RAND": "0x7A0C…", "RES*": "0x4E1B…" } } }),
      sbiR("VAMF", "HAUSF", "PUT 5g-aka-confirmation (RES*)", { id: "itn5-confirm", iface: "N32 (IPX)", path: viaSepp("VAMF", "HAUSF"), desc: "L'AMF transmet RES* : c'est l'AUSF nominale qui décide (protection contre un réseau visité malveillant).", params: { HTTP2: { ":method": "PUT", ":path": "/nausf-auth/v1/ue-authentications/ctx-77/5g-aka-confirmation" }, "ConfirmationData": { "resStar": "0x4E1B…" } } }),
      sbiR("HAUSF", "VAMF", "200 OK (AUTHENTICATION_SUCCESS, SUPI, KSEAF)", { iface: "N32 (IPX)", path: viaSepp("HAUSF", "VAMF").reverse(), desc: "RES* = XRES* : le réseau nominal confirme et donne la clé d'ancrage KSEAF et le SUPI.", params: { "ConfirmationDataResponse": { "authResult": "AUTHENTICATION_SUCCESS", "supi": SUPI, "kseaf": "(256 bits)" }, "TP réel (M18)": { "N32 en HTTP clair": "supi et kseaf lisibles par tout observateur de l'IPX", "N32 en TLS": "plus aucun champ lisible sur l'interconnexion" } } }),
      nas5("VAMF", "UE", "SECURITY MODE COMMAND / COMPLETE", { desc: "Sécurité NAS activée (KAMF dérivée de KSEAF).", params: { "NAS-5GMM": { "Algorithmes": "5G-EA2 / 5G-IA2" } } }),
      sbiR("VAMF", "HUDM", "Nudm_UECM_Registration (amf-3gpp-access)", { id: "itn5-uecm", iface: "N32 (IPX)", path: viaSepp("VAMF", "HUDM"), desc: "L'AMF visitée s'enregistre auprès de l'UDM nominal.", params: { HTTP2: { ":method": "PUT", ":path": "/nudm-uecm/v1/" + SUPI + "/registrations/amf-3gpp-access" }, "Amf3GppAccessRegistration": { "amfInstanceId": "amf-v01", "guami": "002-05-02-001-00", "ratType": "NR" } } }),
      sbiR("HUDM", "VAMF", "201 Created", { iface: "N32 (IPX)", path: viaSepp("HUDM", "VAMF").reverse(), desc: "Enregistrement accepté (l'éventuelle AMF précédente est prévenue).", params: { HTTP2: { ":status": "201" } } }),
      sbiR("VAMF", "HUDM", "Nudm_SDM_Get (am-data, plmn-id 002-05)", { iface: "N32 (IPX)", path: viaSepp("VAMF", "HUDM"), desc: "Profil d'accès pour ce réseau visité.", params: { HTTP2: { ":method": "GET", ":path": "/nudm-sdm/v2/" + SUPI + "/am-data?plmn-id={\"mcc\":\"002\",\"mnc\":\"05\"}" }, "Réponse": { "nssai": "SST 1", "subscribedUeAmbr": "100 / 200 Mbps (plafond d'itinérance)", "ratRestrictions": "aucune" } } }),
      nas5("VAMF", "UE", "REGISTRATION ACCEPT", { desc: "5G-GUTI du réseau visité ; tranches autorisées et leur correspondance avec celles du réseau nominal.", params: { "NAS-5GMM": { "5G-GUTI": "002-05 / AMF Region 0x02 / Set 0x001 / 5G-TMSI 0x6B11D0F2", "Allowed NSSAI": "SST 1", "Mapped S-NSSAI": "SST 1 du réseau nominal" } } }),
      nas5("UE", "VAMF", "REGISTRATION COMPLETE", { desc: "Le UE est enregistré en itinérance.", params: { "NAS-5GMM": { "Message": "Registration Complete" } } }),
    ],
  });

  /* =================================================================
   * 5G — PDU SESSION EN ITINÉRANCE (Home Routed / Local Breakout)
   * ================================================================= */
  SIM.workflows.push({
    id: "5g-itn-pdu", gen: "5G", topo: "5G-ITN", category: "Itinérance internationale",
    title: "PDU Session en itinérance — V-SMF / H-SMF (N16), N9 sur l'IPX (Home Routed) ou Local Breakout",
    description: "En Home Routed, la session a deux SMF : le SMF visité contrôle l'UPF visité, le SMF nominal contrôle l'UPF nominal qui ancre la session ; ils dialoguent par N16 à travers les SEPP, et le trafic passe de l'UPF visité à l'UPF nominal par N9 sur l'IPX. Avec la variante Local Breakout, le SMF et l'UPF visités gèrent seuls la session, qui sort localement ; les données de session viennent de l'UDM nominal.",
    nodes: ["UE", "GNB", "VAMF", "VSMF", "VUPF"],
    steps: [
      st("UE", "VAMF", "UL NAS TRANSPORT [PDU SESSION ESTABLISHMENT REQUEST]", { iface: "NR-Uu / N2", proto: "NAS-5GSM", stack: "RRC / NGAP / 5GMM / 5GSM", desc: "Demande d'une session vers le DNN internet.", params: { "NAS-5GMM": { "PDU session ID": "1", "DNN": "internet", "S-NSSAI": "SST 1" }, "NAS-5GSM": { "PDU session type": "IPv4", "SSC mode": "1" } } }),
      self("VAMF", "AMF visitée : choix du mode", "Le profil (dnnConfiguration) n'autorise pas le Local Breakout pour internet : l'AMF choisit un SMF visité et un SMF nominal (Home Routed).", { id: "itn5-mode", params: { AMF: { "lboRoamingAllowed": "false", "V-SMF": "smf-v01 (réseau visité)", "H-SMF": "smf01.5gc.mnc001.mcc001 (découvert via les NRF)" } },
        variants: enLBO({ desc: "Le profil autorise le Local Breakout pour internet et l'accord le prévoit : un seul SMF, celui du réseau visité.", params: { AMF: { "lboRoamingAllowed": "true", "SMF": "smf-v01 (réseau visité, ancre de la session)" } } }) }),
      st("VAMF", "VSMF", "Nsmf_PDUSession_CreateSMContext", { iface: "N11 (Nsmf)", proto: "HTTP2", stack: "HTTP/2 — SBI", desc: "Contexte créé dans le SMF visité, avec l'adresse du SMF nominal.", params: { "SmContextCreateData": { "supi": SUPI, "dnn": "internet", "sNssai": "SST 1", "hSmfUri": "https://smf01.5gc.mnc001.mcc001.3gppnetwork.org", "servingNetwork": "002-05" } },
        variants: enLBO({ desc: "Contexte créé dans le SMF visité, qui gère seul la session.", params: { "SmContextCreateData": { "supi": SUPI, "dnn": "internet", "sNssai": "SST 1", "servingNetwork": "002-05" } } }) }),
      st("VSMF", "VUPF", "PFCP SESSION ESTABLISHMENT REQUEST", { iface: "N4 (PFCP)", proto: "PFCP", stack: "PFCP (TS 29.244)", desc: "L'UPF visité relaiera le trafic entre N3 et N9 (vers l'UPF nominal).", params: { PFCP: { "Create PDR (UL)": "Access (N3) → FAR vers N9 (Core)", "Create PDR (DL)": "Core (N9) → FAR vers N3", "Rôle": "UPF intermédiaire (pas d'adresse IP du UE)" } },
        variants: enLBO({ desc: "L'UPF visité est l'ancre de la session : il donne accès à Internet localement (N6).", params: { PFCP: { "Create PDR (UL)": "Access (N3) → FAR vers N6", "Create PDR (DL)": "UE IP 100.81.4.9 → FAR vers N3", "Rôle": "ancre de session (PSA)" } } }) }),
      st("VUPF", "VSMF", "PFCP SESSION ESTABLISHMENT RESPONSE", { iface: "N4 (PFCP)", proto: "PFCP", stack: "PFCP", desc: "Points de terminaison de l'UPF visité.", params: { PFCP: { "Cause": "1 – Request accepted", "F-TEID N3": "10.70.0.2 / 0x0000A001", "F-TEID N9": "198.18.70.2 / 0x0000A002" } } }),
      sbiR("VSMF", "HSMF", "Nsmf_PDUSession_Create (N16)", { id: "itn5-n16", iface: "N32 (IPX)", path: viaSepp("VSMF", "HSMF"), desc: "Le SMF visité crée la session chez le SMF nominal, en lui donnant le tunnel N9 de l'UPF visité.", params: { HTTP2: { ":method": "POST", ":path": "/nsmf-pdusession/v1/pdu-sessions", "3gpp-Sbi-Target-apiRoot": "https://smf01.5gc.mnc001.mcc001.3gppnetwork.org" }, "PduSessionCreateData": { "supi": SUPI, "dnn": "internet", "vsmfId": "smf-v01", "vcnTunnelInfo": "198.18.70.2 / 0x0000A002", "servingNetwork": "002-05", "anType": "3GPP_ACCESS", "ratType": "NR" } }, variants: HR_SEUL }),
      sbiR("HSMF", "HUDM", "Nudm_SDM_Get (sm-data) + UECM", { iface: "N10 (Nudm)", path: ["HSMF", "HUDM"], stack: "HTTP/2 — SBI", desc: "Le SMF nominal lit les données de session et s'enregistre à l'UDM.", params: { "SessionManagementSubscriptionData": { "dnnConfigurations.internet": "IPV4, 5QI 9, Session-AMBR 50 / 100 Mbps, lboRoamingAllowed false" } }, variants: HR_SEUL }),
      sbiR("HSMF", "HPCF", "Npcf_SMPolicyControl_Create", { iface: "N7 (Npcf)", path: ["HSMF", "HPCF"], stack: "HTTP/2 — SBI", desc: "Politique de session décidée par le réseau nominal.", params: { "SmPolicyDecision": { "authDefQos": "5QI 9, ARP 8", "sessAmbr": "50 / 100 Mbps" } }, variants: HR_SEUL }),
      st("HSMF", "HUPF", "PFCP SESSION ESTABLISHMENT REQUEST / RESPONSE", { iface: "N4 (PFCP)", proto: "PFCP", stack: "PFCP", desc: "L'UPF nominal ancre la session : adresse IP du pool nominal, sortie N6 dans le pays d'origine.", params: { PFCP: { "Create PDR (UL)": "Core (N9) → FAR vers N6", "Create PDR (DL)": "UE IP 10.47.0.77 → FAR vers N9 (UPF visité 198.18.70.2 / 0x0000A002)", "F-TEID N9 de l'UPF nominal": "203.0.113.80 / 0x0000B001" } }, variants: HR_SEUL }),
      sbiR("HSMF", "VSMF", "201 Created (hcnTunnelInfo, adresse du UE)", { iface: "N32 (IPX)", path: viaSepp("HSMF", "VSMF").reverse(), desc: "Le SMF nominal renvoie le tunnel N9 de l'UPF nominal, l'adresse IP et la QoS autorisée.", params: { "PduSessionCreatedData": { "hcnTunnelInfo": "203.0.113.80 / 0x0000B001", "ueIpv4Address": "10.47.0.77", "sessionAmbr": "50 / 100 Mbps", "qosFlowsSetupList": "QFI 1, 5QI 9" } }, variants: HR_SEUL }),
      sbiR("VSMF", "HUDM", "Nudm_SDM_Get (sm-data)", { iface: "N32 (IPX)", path: viaSepp("VSMF", "HUDM"), desc: "En Local Breakout, le SMF visité lit lui-même les données de session dans l'UDM nominal.", params: { "SessionManagementSubscriptionData": { "dnnConfigurations.internet": "IPV4, 5QI 9, Session-AMBR 50 / 100 Mbps, lboRoamingAllowed true" } }, variants: LBO_SEUL }),
      st("VSMF", "VPCF", "Npcf_SMPolicyControl_Create", { iface: "N7 (Npcf)", proto: "HTTP2", stack: "HTTP/2 — SBI", desc: "Politique fournie par le PCF visité, dans le cadre de l'accord d'itinérance.", params: { "SmPolicyDecision": { "authDefQos": "5QI 9, ARP 8", "sessAmbr": "50 / 100 Mbps" } }, variants: LBO_SEUL }),
      st("VSMF", "VUPF", "PFCP SESSION MODIFICATION REQUEST / RESPONSE", { iface: "N4 (PFCP)", proto: "PFCP", stack: "PFCP", desc: "Le FAR montant de l'UPF visité pointe vers l'UPF nominal (N9).", params: { PFCP: { "Update FAR (UL)": "FORW, GTP-U vers 203.0.113.80 / 0x0000B001 (N9)" } }, variants: HR_SEUL }),
      st("VSMF", "VAMF", "Namf_Communication_N1N2MessageTransfer", { iface: "N11 (Nsmf)", proto: "HTTP2", stack: "HTTP/2 — SBI", desc: "Accept pour le UE et ressources pour le gNodeB.", params: { "N2": "UL N3 10.70.0.2 / 0x0000A001, QFI 1 (5QI 9)", "N1": "PDU Session Establishment Accept, PDU address 10.47.0.77" },
        variants: enLBO({ params: { "N2": "UL N3 10.70.0.2 / 0x0000A001, QFI 1 (5QI 9)", "N1": "PDU Session Establishment Accept, PDU address 100.81.4.9" } }) }),
      st("VAMF", "GNB", "NGAP PDU SESSION RESOURCE SETUP REQUEST [ACCEPT]", { iface: "N2 (NGAP)", proto: "NGAP", stack: "NGAP / 5GSM", desc: "Le gNodeB visité réserve les ressources radio ; l'Accept est remis au UE.", params: { NGAP: { "PDU Session ID": "1", "QoS Flow": "QFI 1, 5QI 9" } } }),
      st("GNB", "UE", "RRC RECONFIGURATION / COMPLETE", { iface: "NR-Uu", proto: "RRC", stack: "RRC", desc: "DRB et correspondance QFI → DRB.", params: { RRC: { "sdap-Config": "PDU session 1, QFI 1 → DRB 1" } } }),
      st("GNB", "VAMF", "NGAP PDU SESSION RESOURCE SETUP RESPONSE", { iface: "N2 (NGAP)", proto: "NGAP", stack: "NGAP", desc: "Tunnel N3 descendant du gNodeB.", params: { NGAP: { "DL NG-U UP TNL Information": "10.70.5.1 / 0x00D00001" } } }),
      st("VAMF", "VUPF", "UpdateSMContext → PFCP SESSION MODIFICATION", { iface: "N11 / N4", proto: "PFCP", stack: "SBI puis PFCP", path: ["VAMF", "VSMF", "VUPF"], desc: "Le SMF visité donne à l'UPF visité le tunnel du gNodeB : le chemin est complet.", params: { PFCP: { "Update FAR (DL)": "FORW, GTP-U vers 10.70.5.1 / 0x00D00001 (N3)" } } }),
      st("UE", "DN_H", "Trafic IP — sortie par le pays d'origine (N9)", { iface: "NR-Uu ↔ N3 ↔ N9 (IPX) ↔ N6", proto: "GTPU", stack: "SDAP / PDCP — GTP-U (QFI 1)", path: ["UE", "GNB", "VUPF", "IPX", "HUPF", "DN_H"], desc: "Home Routed : l'UPF nominal ancre la session ; l'UPF visité compte les volumes pour la facturation entre opérateurs.", params: { "GTP-U": { "N3": "gNodeB ↔ UPF visité", "N9": "UPF visité ↔ UPF nominal (IPX)", "Adresse du UE": "10.47.0.77 (pool nominal)" }, "TP réel (M18, 100 ms entre opérateurs)": { "vers un service du pays d'origine": "148 ms aller-retour médian", "vers un service du pays visité": "243 ms : le trafic fait l'aller-retour par le pays d'origine (« trombone »)" } },
        variants: enLBO({ to: "DN_V", iface: "NR-Uu ↔ N3 ↔ N6", path: ["UE", "GNB", "VUPF", "DN_V"], desc: "Local Breakout : le trafic sort dans le pays visité, avec une adresse IP locale et une latence minimale.", params: { "GTP-U": { "N3": "gNodeB ↔ UPF visité (ancre)", "Adresse du UE": "100.81.4.9 (pool visité)" }, "TP réel (M18, 100 ms entre opérateurs)": { "vers un service du pays visité": "48 ms aller-retour médian (ne dépend plus de l'interconnexion)", "vers un service du pays d'origine": "148 ms" } } }) }),
    ],
  });
})();
