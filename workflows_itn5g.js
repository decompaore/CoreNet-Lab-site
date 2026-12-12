/* =====================================================================
 * workflows_itn5g.js — Voix et SMS en itinérance 5G
 * VoNR : PDU Session ims en Home Routed (N9HR), IMS du réseau nominal,
 *        QoS Flow 5QI 1 demandé au réseau visité par N16.
 * SMS  : SMSF du réseau visité, enregistrée à l'UDM nominal ; SMS sortant
 *        et entrant par MAP (SS7) ou par SBI (Rel-17).
 * Références : TS 23.502 §4.3.3.3 (modification de session en Home Routed)
 *              et §4.13.3 (SMS over NAS), TS 29.502 (N16), TS 29.512 / 29.514
 *              (PCF), TS 29.540 (Nsmsf), TS 23.540 et 29.579 (SMS par SBI),
 *              TS 29.503 (Nudm), TS 29.002 (MAP), TS 24.229 (SIP),
 *              GSMA NG.113 (itinérance 5GS), NG.114 (voix sur NR)
 * ===================================================================== */
(function () {
  "use strict";
  const SIM = (window.SIM = window.SIM || { topologies: {}, workflows: [], tps: [], nodeInfo: {}, ifaceInfo: {} });
  const st = (from, to, msg, o = {}) => Object.assign({ from, to, msg }, o);
  const self = (node, msg, desc, o = {}) => Object.assign({ from: node, to: node, msg, proto: "INTERNAL", iface: "Traitement interne", desc }, o);
  const ID = SIM.ID || {};
  const IMSI = ID.IMSI || "001010123456789";
  const SUPI = "imsi-" + IMSI, GPSI = "msisdn-99970112233";
  const ZONES = (v, t, w) => [
    { x0: 0, x1: v, label: "Réseau visité · 002-05 · +998" },
    { x0: v, x1: t, label: "Transit", cls: "transit" },
    { x0: t, x1: w, label: "Réseau nominal · 001-01 · +999" },
  ];

  /* ---------------- Variantes ---------------- */
  SIM.variantes = Object.assign(SIM.variantes || {}, {
    "5QI 1 en itinérance": { libelle: "Voix 5QI 1 dans l'accord d'itinérance", options: ["Autorisée", "Refusée"], defaut: "Autorisée" },
    "Transport des SMS": { libelle: "Transport des SMS entre opérateurs", options: ["MAP / SS7", "SBI (Rel-17)"], defaut: "MAP / SS7" },
  });
  const OK_SEUL = { "Refusée": { omit: true } };
  const REFUS_SEUL = { "Autorisée": { omit: true } };
  const REFUS = (o) => ({ "Refusée": o });
  const enSBI = (o) => ({ "SBI (Rel-17)": o });

  /* =================================================================
   * TOPOLOGIES
   * ================================================================= */
  SIM.topologies["5G-ITN-VOIX"] = {
    label: "VoNR en itinérance : PDU Session ims en Home Routed, IMS du réseau nominal",
    w: 1480, h: 520, zones: ZONES(600, 780, 1480),
    nodes: {
      UE:    { label: "UE",            sub: "Abonné en itinérance", x: 50,   y: 260, info: "UE" },
      GNB:   { label: "gNodeB",        sub: "Réseau visité",        x: 180,  y: 260, info: "GNB" },
      VAMF:  { label: "AMF visitée",   sub: "VPLMN 002-05",         x: 340,  y: 110, info: "VAMF" },
      VSMF:  { label: "SMF visité",    sub: "V-SMF",                x: 340,  y: 260, info: "VSMF" },
      VUPF:  { label: "UPF visité",    sub: "V-UPF",                x: 340,  y: 410, info: "VUPF" },
      VSEPP: { label: "SEPP visité",   sub: "vSEPP",                x: 520,  y: 160, info: "SEPP" },
      IPX:   { label: "IPX",           sub: "N32 + N9",             x: 690,  y: 260, info: "IPX" },
      HSEPP: { label: "SEPP nominal",  sub: "hSEPP",                x: 870,  y: 160, info: "SEPP" },
      HSMF:  { label: "SMF nominal",   sub: "H-SMF",                x: 1030, y: 260, info: "SMF" },
      HPCF:  { label: "PCF nominal",   sub: "H-PCF",                x: 1030, y: 80,  info: "PCF" },
      HUPF:  { label: "UPF nominal",   sub: "H-UPF (ancre)",        x: 1030, y: 410, info: "UPF" },
      PCSCF: { label: "P-CSCF",        sub: "IMS nominal",          x: 1210, y: 170, info: "PCSCF" },
      SCSCF: { label: "S-CSCF",        sub: "IMS nominal",          x: 1380, y: 110, info: "SCSCF" },
      MGCF:  { label: "MGCF / IM-MGW", sub: "Réseau nominal",       x: 1380, y: 290, info: "MGCF" },
      PSTN:  { label: "PSTN",          sub: "Pays d'origine",       x: 1380, y: 440, info: "PSTN" },
    },
    links: [
      { a: "UE", b: "GNB", iface: "NR-Uu" },
      { a: "GNB", b: "VAMF", iface: "N2 (NGAP)" },
      { a: "GNB", b: "VUPF", iface: "N3" },
      { a: "VAMF", b: "VSMF", iface: "N11 (Nsmf)" },
      { a: "VSMF", b: "VUPF", iface: "N4 (PFCP)" },
      { a: "VSMF", b: "VSEPP", iface: "SBI → SEPP" },
      { a: "VSEPP", b: "IPX", iface: "N32 (IPX)" },
      { a: "IPX", b: "HSEPP", iface: "N32 (IPX)" },
      { a: "HSEPP", b: "HSMF", iface: "SBI → SEPP" },
      { a: "VUPF", b: "IPX", iface: "N9 (GTP-U, IPX)" },
      { a: "IPX", b: "HUPF", iface: "N9 (GTP-U, IPX)" },
      { a: "HSMF", b: "HPCF", iface: "N7 (Npcf)" },
      { a: "HSMF", b: "HUPF", iface: "N4 (PFCP)" },
      { a: "HPCF", b: "PCSCF", iface: "N5 (Npcf)" },
      { a: "HUPF", b: "PCSCF", iface: "N6 (DNN ims)" },
      { a: "HUPF", b: "MGCF", iface: "Mb (RTP)" },
      { a: "PCSCF", b: "SCSCF", iface: "Mw" },
      { a: "SCSCF", b: "MGCF", iface: "Mg (SIP)" },
      { a: "MGCF", b: "PSTN", iface: "ISUP" },
    ],
  };

  SIM.topologies["5G-ITN-SMS"] = {
    label: "SMS over NAS en itinérance : SMSF visitée, UDM et centre de messages nominaux",
    w: 1260, h: 500, zones: ZONES(610, 790, 1260),
    nodes: {
      UE:    { label: "UE",            sub: "Abonné en itinérance",   x: 50,   y: 250, info: "UE" },
      GNB:   { label: "gNodeB",        sub: "Réseau visité",          x: 180,  y: 250, info: "GNB" },
      VAMF:  { label: "AMF visitée",   sub: "VPLMN 002-05",           x: 340,  y: 250, info: "VAMF" },
      VNRF:  { label: "NRF visité",    sub: "vNRF",                   x: 340,  y: 80,  info: "VNRF" },
      VSMSF: { label: "SMSF visitée",  sub: "998 50 00 06 01",        x: 520,  y: 380, info: "VSMSF" },
      VSEPP: { label: "SEPP visité",   sub: "vSEPP",                  x: 520,  y: 160, info: "SEPP" },
      IPX:   { label: "IPX",           sub: "N32",                    x: 700,  y: 160, info: "IPX" },
      SIGI:  { label: "Transit SS7",   sub: "STP international (GT)", x: 700,  y: 400, info: "SIGI" },
      HSEPP: { label: "SEPP nominal",  sub: "hSEPP",                  x: 880,  y: 160, info: "SEPP" },
      HUDM:  { label: "UDM / HLR",     sub: "Réseau nominal",         x: 1120, y: 130, info: "UDM" },
      SMSC:  { label: "SMSC nominal",  sub: "IWMSC / SMS-GMSC",       x: 1120, y: 380, info: "HSMSC" },
    },
    links: [
      { a: "UE", b: "GNB", iface: "NR-Uu" },
      { a: "GNB", b: "VAMF", iface: "N2 (NGAP)" },
      { a: "VAMF", b: "VNRF", iface: "Nnrf" },
      { a: "VAMF", b: "VSMSF", iface: "N20 (Nsmsf)" },
      { a: "VAMF", b: "VSEPP", iface: "SBI → SEPP" },
      { a: "VSMSF", b: "VSEPP", iface: "SBI → SEPP" },
      { a: "VSEPP", b: "IPX", iface: "N32 (IPX)" },
      { a: "IPX", b: "HSEPP", iface: "N32 (IPX)" },
      { a: "HSEPP", b: "HUDM", iface: "SBI → SEPP" },
      { a: "HSEPP", b: "SMSC", iface: "SBI → SEPP" },
      { a: "VSMSF", b: "SIGI", iface: "SCCP international (GT)" },
      { a: "SIGI", b: "SMSC", iface: "SCCP international (GT)" },
      { a: "HUDM", b: "SMSC", iface: "C (MAP)" },
    ],
  };

  Object.assign(SIM.nodeInfo, {
    VSMSF: { title: "SMSF visitée", text: "Fonction SMS du réseau visité, choisie par l'AMF visitée. Elle s'enregistre auprès de l'UDM nominal (registre smsf-3gpp-access) : c'est ainsi que le centre de messages nominal sait où remettre les SMS entrants. Elle échange les SMS avec lui par MAP à travers le transit SS7, par Diameter (SGd), ou par SBI à travers les SEPP depuis la Rel-17.", specs: "TS 23.502 §4.13.3, 29.540, 23.540" },
  });

  /* ---------------- Aides ---------------- */
  const sbi = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ proto: "HTTP2", stack: "HTTP/2 — SBI (JSON)" }, o));
  const SEPPS = ["VSEPP", "IPX", "HSEPP"];
  // Requête ou réponse SBI entre les deux réseaux ; sens : "H" vers le nominal, "V" vers le visité
  const n32 = (from, to, sens, msg, o = {}) => sbi(from, to, msg, Object.assign({ iface: "N32 (IPX)", stack: "HTTP/2 / TLS — SBI (JSON) ; N32-f entre SEPP", path: [from].concat(sens === "H" ? SEPPS : SEPPS.slice().reverse(), to) }, o));
  const nas = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ iface: from === "UE" ? "NR-Uu / N2" : "N2 / NR-Uu", proto: "NAS-5GMM", stack: "RRC / NGAP / 5GMM (TS 24.501)", path: from === "UE" ? ["UE", "GNB", "VAMF"] : ["VAMF", "GNB", "UE"] }, o));

  /* =================================================================
   * VoNR EN ITINÉRANCE (N9HR)
   * ================================================================= */
  const IMS = "ims.mnc001.mcc001.3gppnetwork.org";
  const UE_IP = "10.48.0.9", MGW_IP = "10.80.1.5";
  const GM = ["UE", "GNB", "VUPF", "IPX", "HUPF", "PCSCF"];
  const BOUT = GM.concat("SCSCF", "MGCF");
  const sip = (chemin, sens, msg, o = {}) => {
    const p = sens === "up" ? chemin.slice() : chemin.slice().reverse();
    return st(p[0], p[p.length - 1], msg, Object.assign({ iface: chemin.length > GM.length ? "Gm / Mw / Mg" : "Gm (SIP) sur la PDU Session ims", proto: "SIP", stack: "SIP / IPsec / IP — QoS Flow 5QI 5, GTP-U sur N3 et N9", path: p }, o));
  };
  const isup = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ iface: "ISUP", proto: "ISUP", stack: "ISUP" }, o));

  SIM.workflows.push({
    id: "5g-itn-vonr", gen: "5G", topo: "5G-ITN-VOIX", category: "Itinérance internationale",
    title: "VoNR en itinérance (Home Routed) — IMS nominal, QoS Flow 5QI 1 demandé au réseau visité par N16",
    description: "Comme le S8HR de la 4G, la voix 5G en itinérance est traitée par l'IMS du pays d'origine : la PDU Session ims est ancrée dans l'UPF nominal (N9 sur l'IPX). Le PCF et le SMF nominaux décident du QoS Flow 5QI 1, mais c'est le réseau visité qui le réalise : la demande passe par N16 entre les deux SMF, à travers les SEPP. Si l'accord d'itinérance ne couvre pas la voix, le SMF visité refuse le flux et l'appel échoue, alors que l'enregistrement IMS fonctionne.",
    nodes: ["UE", "GNB", "VAMF", "VSMF", "VUPF", "VSEPP", "IPX", "HSEPP", "HSMF", "HPCF", "HUPF", "PCSCF", "SCSCF", "MGCF", "PSTN"],
    steps: [
      self("UE", "Contexte : enregistré en 5G et à l'IMS nominal", "L'abonné est enregistré dans le réseau visité. Sa PDU Session ims est en Home Routed : adresse IP, P-CSCF et IMS du pays d'origine. Le réseau visité a annoncé la voix IMS dans le Registration Accept. L'abonné appelle un fixe de son pays.",
        { id: "itnv-ctx", params: { UE: { "PDU Session ims": "ID 2, Home Routed, QFI 1 (5QI 5)", "Adresse IP": UE_IP + " (pool nominal)", "P-CSCF": "10.48.0.20 (réseau nominal)", "IMS VoPS (Registration Accept)": "voix IMS prise en charge sur l'accès 3GPP" } } }),
      sip(GM, "up", "SIP INVITE", { id: "itnv-invite", desc: "La signalisation SIP traverse le réseau visité dans le plan usager : il ne voit que des paquets IP sur un QoS Flow 5QI 5. Le terminal indique la cellule visitée.",
        params: { SIP: { "Request-Line": "INVITE tel:+99925300000 SIP/2.0", "P-Access-Network-Info": "3GPP-NR-FDD; utran-cell-id-3gpp=00205001A010002B0C01", "P-Preferred-Service": "urn:urn-7:3gpp-service.ims.icsi.mmtel", "Supported": "100rel, precondition" }, SDP: { "c=": "IN IP4 " + UE_IP, "m=": "audio 49152 RTP/AVP 116 118 100", "a=rtpmap": "116 AMR-WB/16000 · 118 AMR/8000", "Préconditions": "a=curr:qos local none · a=des:qos mandatory local sendrecv" } } }),
      st("PCSCF", "MGCF", "SIP INVITE", { iface: "Mw / Mg", proto: "SIP", stack: "SIP", path: ["PCSCF", "SCSCF", "MGCF"], desc: "Le S-CSCF nominal applique les services de l'abonné, puis sort vers le réseau fixe.", params: { SIP: { "P-Asserted-Identity": "<sip:+99970112233@" + IMS + ">", "P-Visited-Network-ID": "reçu à l'enregistrement : mnc005.mcc002.3gppnetwork.org" } } }),
      isup("MGCF", "PSTN", "ISUP IAM (test de continuité demandé)", { desc: "Appel national dans le pays d'origine ; la sonnerie attend la réservation des ressources.", params: { ISUP: { "CIC": "840", "Called Party Number": "25 30 00 00", "Nature of Connection Indicators": "Continuity check performed on previous circuit" } } }),
      st("MGCF", "PCSCF", "SIP 183 Session Progress (SDP)", { id: "itnv-183", iface: "Mg / Mw", proto: "SIP", stack: "SIP", path: ["MGCF", "SCSCF", "PCSCF"], desc: "Réponse média de la passerelle : le P-CSCF connaît maintenant les deux extrémités du flux voix.", params: { SDP: { "c=": "IN IP4 " + MGW_IP, "m=": "audio 30020 RTP/AVP 116 100" } } }),
      sbi("PCSCF", "HPCF", "Npcf_PolicyAuthorization_Create", { id: "itnv-n5", iface: "N5 (Npcf)", desc: "Le P-CSCF demande la QoS de la voix au PCF de son propre réseau : le réseau visité n'intervient pas encore.", params: { HTTP2: { ":method": "POST", ":path": "/npcf-policyauthorization/v1/app-sessions" }, "AppSessionContextReqData": { "ueIpv4": UE_IP, "medComponents": "AUDIO, AMR-WB, 49 Kbps par sens", "evSubsc": "FAILED_RESOURCES_ALLOCATION, PLMN_CHG" } } }),
      sbi("HPCF", "HSMF", "Npcf_SMPolicyControl_UpdateNotify", { id: "itnv-n7", iface: "N7 (Npcf)", desc: "Règle PCC de la voix pour la PDU Session ims.", params: { "SmPolicyDecision": { "pccRules": "voice-1 (flux RTP)", "qosDecs": { "5qi": "1", "gbrUl / gbrDl": "49 Kbps", "arp": "priorityLevel 2" } } } }),
      n32("HSMF", "VSMF", "V", "Nsmf_PDUSession_Update (N16) — ajout du QoS Flow 5QI 1", { id: "itnv-n16", desc: "Le SMF nominal demande au SMF visité d'ajouter le flux voix. C'est l'équivalent du Create Bearer Request sur S8 en 4G.",
        params: { HTTP2: { ":method": "POST", ":path": "{vsmfPduSessionUri}/modify" }, "VsmfUpdateData": { "requestIndication": "NW_REQ_PDU_SES_MOD", "qosFlowsAddModRequestList": "QFI 2, 5QI 1, GFBR / MFBR 49 kbit/s, ARP 2", "n1SmInfoToUe": "règle QoS QRI 2 (filtres RTP)" } } }),
      self("VSMF", "SMF visité : contrôle de l'accord d'itinérance", "La politique du réseau visité pour les abonnés 001-01 autorise le 5QI 1 dans la limite prévue par l'accord : le flux est accepté.",
        { id: "itnv-ctrl", params: { "Politique d'itinérance (001-01)": { "5QI autorisés": "1, 5, 9", "GFBR maximal par flux": "128 kbit/s", "Décision": "accepter QFI 2" } },
          variants: REFUS({ desc: "La politique du réseau visité pour les abonnés 001-01 ne contient pas le 5QI 1 : l'accord d'itinérance signé ne couvre que les données et la signalisation IMS. Le flux voix est refusé avant même d'atteindre le gNodeB.", params: { "Politique d'itinérance (001-01)": { "5QI autorisés": "5, 9", "5QI demandé": "1", "Décision": "refuser QFI 2" } } }) }),
      st("VSMF", "VUPF", "PFCP SESSION MODIFICATION REQUEST / RESPONSE", { id: "itnv-pfcp-v", iface: "N4 (PFCP)", proto: "PFCP", stack: "UDP 8805 / PFCP (TS 29.244)", desc: "L'UPF visité relaiera le QFI 2 entre N3 et N9.", params: { PFCP: { "Create PDR (UL)": "N3, QFI 2 → FAR vers N9", "Create PDR (DL)": "N9, QFI 2 → FAR vers N3", "Create QER": "QFI 2, GBR / MBR 49 kbit/s" } }, variants: OK_SEUL }),
      sbi("VSMF", "VAMF", "Namf_Communication_N1N2MessageTransfer", { id: "itnv-n1n2", iface: "N11 (Nsmf)", desc: "Message NAS pour le terminal et demande de ressources pour le gNodeB.", params: { "N1 (5GSM)": "PDU Session Modification Command : QRI 2, QFI 2", "N2 (NGAP)": "PDU Session Resource Modify Request Transfer : QFI 2, 5QI 1, GFBR / MFBR 49 kbit/s, ARP 2" }, variants: OK_SEUL }),
      st("VAMF", "GNB", "NGAP PDU SESSION RESOURCE MODIFY REQUEST", { id: "itnv-ngap", iface: "N2 (NGAP)", proto: "NGAP", stack: "NGAP / 5GSM", desc: "Le gNodeB visité doit admettre un flux à débit garanti pour un abonné étranger.", params: { NGAP: { "PDU Session ID": "2", "QoS Flow Add or Modify": "QFI 2, 5QI 1, GFBR 49 kbit/s" } }, variants: OK_SEUL }),
      st("GNB", "UE", "RRC RECONFIGURATION / COMPLETE", { id: "itnv-rrc", iface: "NR-Uu", proto: "RRC", stack: "RRC", desc: "DRB de la voix : RLC non acquitté, ROHC.", params: { RRC: { "drb-ToAddModList": "DRB 3, RLC UM, ROHC", "sdap-Config": "PDU session 2, QFI 2 → DRB 3" } }, variants: OK_SEUL }),
      st("GNB", "VSMF", "NGAP PDU SESSION RESOURCE MODIFY RESPONSE → UpdateSMContext", { id: "itnv-ngap-rsp", iface: "N2 / N11", proto: "NGAP", stack: "NGAP, puis SBI (N11)", path: ["GNB", "VAMF", "VSMF"], desc: "Le QoS Flow est établi ; l'AMF remet le résultat au SMF visité.", params: { NGAP: { "QoS Flow Add or Modify Response List": "QFI 2" } }, variants: OK_SEUL }),
      st("UE", "VSMF", "PDU SESSION MODIFICATION COMPLETE", { id: "itnv-n1", iface: "NR-Uu / N2 / N11", proto: "NAS-5GSM", stack: "UL NAS Transport (5GMM) / 5GSM", path: ["UE", "GNB", "VAMF", "VSMF"], desc: "Le terminal confirme la règle QoS.", params: { "NAS-5GSM": { "PDU session ID": "2" } }, variants: OK_SEUL }),
      n32("VSMF", "HSMF", "H", "200 OK (VsmfUpdatedData) — QoS Flow ajouté", { id: "itnv-n16-rsp", desc: "Le SMF visité ne répond sur N16 qu'une fois le flux réellement établi dans l'accès radio.", params: { HTTP2: { ":status": "200" }, "VsmfUpdatedData": { "qosFlowsAddModList": "QFI 2", "ueLocation": "NR CGI 002-05 / 0x0002B0C01" } },
        variants: REFUS({ msg: "200 OK (VsmfUpdatedData) — QoS Flow refusé par le V-SMF", desc: "La réponse HTTP est un succès : c'est la liste des flux refusés par le SMF visité qui porte l'échec. Un filtre sur les seules erreurs HTTP ne montrerait rien.", params: { HTTP2: { ":status": "200" }, "VsmfUpdatedData": { "qosFlowsVsmfRejectedAddModList": "QFI 2", "qosFlowsAddModList": "—" } } }) }),
      st("HSMF", "HUPF", "PFCP SESSION MODIFICATION REQUEST / RESPONSE", { iface: "N4 (PFCP)", proto: "PFCP", stack: "UDP 8805 / PFCP (TS 29.244)", desc: "L'UPF nominal marque les paquets voix descendants avec le QFI 2 et les envoie sur N9.", params: { PFCP: { "Create PDR (DL)": "N6, " + MGW_IP + ":30020 → " + UE_IP + " → FAR vers N9, QFI 2", "Create PDR (UL)": "N9, QFI 2 → FAR vers N6" } }, variants: OK_SEUL }),
      sbi("HSMF", "HPCF", "Npcf_SMPolicyControl_Update (règle active)", { id: "itnv-n7-rep", iface: "N7 (Npcf)", desc: "Le SMF nominal signale que la règle voix est en service.", params: { "ruleReports": { "pccRuleIds": "voice-1", "ruleStatus": "ACTIVE" } },
        variants: REFUS({ msg: "Npcf_SMPolicyControl_Update (règle inactive)", desc: "Le SMF nominal signale l'échec de la règle voix.", params: { "ruleReports": { "pccRuleIds": "voice-1", "ruleStatus": "INACTIVE", "failureCode": "RES_ALLO_FAIL" } } }) }),
      // --- Accord sans 5QI 1 : l'appel échoue
      sbi("HPCF", "PCSCF", "Npcf_PolicyAuthorization_Notify", { iface: "N5 (Npcf)", desc: "Le PCF prévient le P-CSCF : les ressources de la voix ne sont pas disponibles.", params: { "EventsNotification": { "evNotifs": "FAILED_RESOURCES_ALLOCATION", "failedResourcAllocReports": "voice-1, RES_ALLO_FAIL" } }, variants: REFUS_SEUL }),
      st("PCSCF", "MGCF", "SIP CANCEL / 487 Request Terminated", { iface: "Mw / Mg", proto: "SIP", stack: "SIP", path: ["PCSCF", "SCSCF", "MGCF"], desc: "Le P-CSCF annule l'appel vers l'aval.", params: { SIP: { "Method": "CANCEL", "Réponse à l'INVITE": "487 Request Terminated" } }, variants: REFUS_SEUL }),
      isup("MGCF", "PSTN", "ISUP REL", { desc: "Le circuit est libéré ; le correspondant n'a jamais sonné.", params: { ISUP: { "CIC": "840", "Cause": "31 (normal, unspecified)" } }, variants: REFUS_SEUL }),
      sip(GM, "down", "SIP 503 Service Unavailable", { id: "itnv-503", desc: "Le terminal reçoit un échec SIP. La cause réelle est bien plus bas : le refus du QoS Flow dans le réseau visité.", params: { SIP: { "Status-Line": "SIP/2.0 503 Service Unavailable" } }, variants: REFUS_SEUL }),
      // --- Accord avec 5QI 1 : fin de l'établissement
      sip(GM, "down", "SIP 183 Session Progress", { desc: "La réponse SDP est remise au terminal, dont le flux voix est déjà établi.", params: { SDP: { "m=": "audio 30020 RTP/AVP 116 100" } }, variants: OK_SEUL }),
      sip(BOUT, "up", "SIP PRACK puis UPDATE (préconditions remplies) / 200 OK", { id: "itnv-update", desc: "Les ressources locales sont réservées.", params: { SDP: { "Préconditions": "a=curr:qos local sendrecv · a=curr:qos remote sendrecv" } }, variants: OK_SEUL }),
      isup("MGCF", "PSTN", "ISUP COT", { desc: "Le correspondant peut sonner.", params: { ISUP: { "CIC": "840", "Continuity Indicators": "Continuity check successful" } }, variants: OK_SEUL }),
      st("PSTN", "UE", "ISUP ACM → SIP 180 Ringing", { iface: "ISUP / Mg / Mw / Gm", proto: "SIP", stack: "ISUP ↔ SIP", path: ["PSTN"].concat(BOUT.slice().reverse()), desc: "Le poste du correspondant sonne.", params: { SIP: { "Status-Line": "SIP/2.0 180 Ringing" } }, variants: OK_SEUL }),
      st("PSTN", "UE", "ISUP ANM → SIP 200 OK (INVITE)", { iface: "ISUP / Mg / Mw / Gm", proto: "SIP", stack: "ISUP ↔ SIP", path: ["PSTN"].concat(BOUT.slice().reverse()), desc: "Le correspondant décroche ; le terminal acquitte (ACK).", params: { SIP: { "Status-Line": "SIP/2.0 200 OK" } }, variants: OK_SEUL }),
      st("UE", "PSTN", "Voix RTP AMR-WB — QoS Flow 5QI 1 sur N3 et N9", { iface: "NR-Uu ↔ N3 ↔ N9 (IPX) ↔ Mb ↔ ISUP", proto: "VOICE", stack: "RTP / UDP / IP (ROHC) — G.711 côté PSTN", path: ["UE", "GNB", "VUPF", "IPX", "HUPF", "MGCF", "PSTN"], desc: "Le média traverse l'IPX jusqu'au pays d'origine, même si les deux correspondants sont dans le pays visité.", params: { Média: { "QoS Flow": "QFI 2, 5QI 1, GFBR 49 kbit/s", "Chemin": "UPF visité → IPX → UPF nominal → IM-MGW" } }, variants: OK_SEUL }),
      self("UE", "Bilan", "Le réseau nominal commande, le réseau visité exécute : il n'a pas besoin d'IMS, mais il doit accepter le 5QI 1. Contreparties : latence de l'IPX, et appels d'urgence toujours traités par le réseau visité.",
        { params: { "VoNR en Home Routed": { "IMS": "réseau nominal", "QoS de la voix": "décidée par le PCF nominal, réalisée par le réseau visité (N16)", "Équivalent 4G": "S8HR, bearer QCI 1", "Appel d'urgence": "réseau visité (session locale)" } },
          variants: REFUS({ desc: "L'enregistrement IMS réussit (5QI 5 accepté), mais aucun appel n'aboutit. Corrections possibles : ajouter le 5QI 1 à l'accord et à la politique du SMF visité, ou ne pas annoncer la voix IMS aux abonnés de ce partenaire, pour que le terminal utilise la 4G (S8HR) ou la 2G / 3G.", params: { Diagnostic: { "Symptôme": "IMS enregistré, appels en échec 503", "Preuve": "qosFlowsVsmfRejectedAddModList sur N16", "Incohérence": "voix IMS annoncée (IMS VoPS) sans 5QI 1 dans l'accord", "Action": "accord et politique d'itinérance du réseau visité, ou IMS VoPS retirée" } } }) }),
    ],
  });

  /* =================================================================
   * SMS OVER NAS EN ITINÉRANCE
   * ================================================================= */
  const SC = "999 70 00 01 00", SMSF_GT = "998 50 00 06 01", UDM_GT = ID.HLR_GT || "999 70 00 02 01";
  const CTX = "/nsmsf-sms/v2/ue-contexts/" + SUPI;
  const mapI = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ iface: "SCCP international (GT)", proto: "MAP", stack: "MTP3 / SCCP (routage GT) / TCAP / MAP (TS 29.002)", path: [from, "SIGI", to] }, o));
  const VIA_H = ["VSMSF"].concat(SEPPS, "SMSC"), VIA_V = VIA_H.slice().reverse();
  const PILE_SBI = "HTTP/2 / TLS — SBI (TS 23.540) ; N32-f entre SEPP";

  SIM.workflows.push({
    id: "5g-itn-sms", gen: "5G", topo: "5G-ITN-SMS", category: "Itinérance internationale",
    title: "SMS en itinérance 5G — SMSF visitée enregistrée à l'UDM nominal, SMS sortant puis entrant",
    description: "Le SMS over NAS utilise la SMSF du réseau visité. Celle-ci s'enregistre auprès de l'UDM nominal et y lit les droits SMS de l'abonné. Un SMS sortant part toujours vers le centre de messages du pays d'origine, dont le numéro est dans la SIM. Pour un SMS entrant, ce centre demande à l'UDM nominal quelle SMSF sert l'abonné, puis lui remet le message. Entre opérateurs, les SMS voyagent par MAP sur le transit SS7 ou, depuis la Rel-17, par SBI à travers les SEPP.",
    nodes: ["UE", "GNB", "VAMF", "VNRF", "VSMSF", "VSEPP", "IPX", "SIGI", "HSEPP", "HUDM", "SMSC"],
    steps: [
      nas("UE", "VAMF", "REGISTRATION REQUEST (SMS demandé)", { id: "itns-reg", desc: "Le terminal demande le service SMS over NAS. L'authentification et l'enregistrement de l'AMF à l'UDM nominal sont détaillés dans le workflow « enregistrement en itinérance ».", params: { "NAS-5GMM": { "5GS registration type": "initial registration", "5GS mobile identity": "SUCI 001-01", "5GS update type": "SMS over NAS requested = 1" } } }),
      n32("VAMF", "HUDM", "H", "Nudm_SDM_Get (smsf-select-data)", { desc: "L'AMF visitée vérifie auprès de l'UDM nominal que l'abonné a droit au SMS over NAS.", params: { HTTP2: { ":method": "GET", ":path": "/nudm-sdm/v2/" + SUPI + "/smsf-select-data" }, "Réponse": { ":status": "200", "subscribedSmsfSupport": "true" } } }),
      sbi("VAMF", "VNRF", "Nnrf_NFDiscovery (SMSF) / 200 OK", { iface: "Nnrf", desc: "La SMSF est choisie dans le réseau visité, pas dans le réseau nominal.", params: { HTTP2: { ":method": "GET", ":path": "/nnrf-disc/v1/nf-instances?target-nf-type=SMSF&requester-nf-type=AMF" }, "SearchResult": { "nfInstances": "smsf-v01 (002-05)" } } }),
      sbi("VAMF", "VSMSF", "Nsmsf_SMService_Activate", { id: "itns-act", iface: "N20 (Nsmsf)", desc: "Création du contexte SMS de l'abonné.", params: { HTTP2: { ":method": "PUT", ":path": CTX }, "UeSmsContextData": { "supi": SUPI, "gpsi": GPSI, "amfId": "amf-v01", "accessType": "3GPP_ACCESS" } } }),
      n32("VSMSF", "HUDM", "H", "Nudm_UECM_Registration (smsf-3gpp-access)", { id: "itns-uecm", desc: "Étape clé : l'UDM nominal retient l'adresse de la SMSF visitée. Sans cet enregistrement, les SMS sortants partiraient peut-être, mais aucun SMS entrant ne trouverait l'abonné.",
        params: { HTTP2: { ":method": "PUT", ":path": "/nudm-uecm/v1/" + SUPI + "/registrations/smsf-3gpp-access", ":status": "201" }, "SmsfRegistration": { "smsfInstanceId": "smsf-v01", "plmnId": "002-05", "smsfMAPAddress": "99850000601" } },
        variants: enSBI({ params: { HTTP2: { ":method": "PUT", ":path": "/nudm-uecm/v1/" + SUPI + "/registrations/smsf-3gpp-access", ":status": "201" }, "SmsfRegistration": { "smsfInstanceId": "smsf-v01", "plmnId": "002-05", "smsfMAPAddress": "99850000601", "smsfSbiSupInd": "true" } } }) }),
      n32("VSMSF", "HUDM", "H", "Nudm_SDM_Get (sms-mng-data)", { desc: "Droits SMS de l'abonné, avec les interdictions propres à l'itinérance.", params: { HTTP2: { ":method": "GET", ":path": "/nudm-sdm/v2/" + SUPI + "/sms-mng-data" }, "SmsManagementSubscriptionData": { "moSmsSubscribed": "true", "mtSmsSubscribed": "true", "moSmsBarringRoaming": "false", "mtSmsBarringRoaming": "false" } } }),
      sbi("VSMSF", "VAMF", "201 Created (UeSmsContext)", { iface: "N20 (Nsmsf)", desc: "Service SMS actif.", params: { HTTP2: { ":status": "201", "location": CTX } } }),
      nas("VAMF", "UE", "REGISTRATION ACCEPT (SMS over NAS allowed)", { desc: "Le terminal peut envoyer et recevoir des SMS.", params: { "NAS-5GMM": { "5GS registration result": "3GPP access, SMS over NAS allowed = 1" } } }),
      // --- SMS sortant
      nas("UE", "VAMF", "UL NAS TRANSPORT [CP-DATA (RP-DATA, SMS-SUBMIT)]", { id: "itns-mo", desc: "L'abonné envoie un SMS. Le centre de messages inscrit dans la SIM est celui du pays d'origine.", params: { "NAS-5GMM": { "Payload container type": "SMS" }, "RP": { "RP-Message Type": "RP-DATA (MS → réseau)", "RP-Destination Address": "+" + SC + " (SMSC nominal)" }, "TPDU": { "TP-MTI": "SMS-SUBMIT", "TP-DA": "+99925300000", "TP-UD": "« Bien arrivé »" } } }),
      sbi("VAMF", "VSMSF", "Nsmsf_SMService_UplinkSMS", { iface: "N20 (Nsmsf)", desc: "L'AMF transmet le contenu sans l'interpréter ; la SMSF contrôle les droits et renvoie un CP-ACK au terminal.", params: { HTTP2: { ":method": "POST", ":path": CTX + "/sendsms" }, "SmsRecordData": { "smsRecordId": "smsr-0214", "smsPayload": "CP-DATA (RP-DATA, SMS-SUBMIT)" } } }),
      mapI("VSMSF", "SMSC", "MAP MO-FORWARD-SHORT-MESSAGE", { id: "itns-mofsm", desc: "La SMSF visitée adresse le SMS au Global Title du SMSC nominal, à travers le transit SS7 international, comme un MSC en 2G.", params: { SCCP: { "Called Party Address": "GT " + SC + ", NP E.164", "Calling Party Address": "GT " + SMSF_GT }, MAP: { "Opération": "mo-forwardSM (46)", "sm-RP-DA": "serviceCentreAddressDA +" + SC, "sm-RP-OA": "msisdn +99970112233", "sm-RP-UI": "SMS-SUBMIT" } },
        variants: enSBI({ msg: "Niwmsc_SMService_MoForwardSm", proto: "HTTP2", iface: "N32 (IPX)", stack: PILE_SBI, path: VIA_H, desc: "La SMSF visitée remet le SMS à la SMS-IWMSC nominale par une requête HTTP/2, à travers les SEPP : le transit SS7 n'est plus nécessaire.", params: { HTTP2: { ":method": "POST", ":path": "/niwmsc-smservice/v1/mo-sm-infos/" + SUPI + "/sendsms" }, "SmsData": { "smsPayload": "SMS-SUBMIT (contenu binaire)" } } }) }),
      mapI("SMSC", "VSMSF", "MAP MO-FORWARD-SHORT-MESSAGE (résultat)", { desc: "Le SMSC nominal accepte le message : il le remettra au destinataire et taxera l'abonné.", params: { MAP: { "Résultat": "succès" } },
        variants: enSBI({ msg: "200 OK (SmsDeliveryData)", proto: "HTTP2", iface: "N32 (IPX)", stack: PILE_SBI, path: VIA_V, params: { HTTP2: { ":status": "200" }, "SmsDeliveryData": { "smsPayload": "SMS-SUBMIT-REPORT" } } }) }),
      st("VSMSF", "UE", "N1N2MessageTransfer → DL NAS TRANSPORT [CP-DATA (RP-ACK)]", { iface: "N20 / N2 / NR-Uu", proto: "NAS-5GMM", stack: "SBI (N20), puis NGAP / 5GMM", path: ["VSMSF", "VAMF", "GNB", "UE"], desc: "Le téléphone affiche « Message envoyé ».", params: { "NAS-5GMM": { "Payload container type": "SMS" }, "RP": { "RP-Message Type": "RP-ACK (réseau → MS)" } } }),
      // --- SMS entrant
      self("SMSC", "SMSC nominal : SMS reçu pour l'abonné", "Un correspondant répond quelques minutes plus tard. Le SMSC ne sait pas que l'abonné est à l'étranger : il doit demander où il se trouve.", { dt: 300000, params: { SMSC: { "Destinataire": "+99970112233", "Action": "demande d'acheminement à l'UDM / HLR" } } }),
      st("SMSC", "HUDM", "MAP SEND-ROUTING-INFO-FOR-SM / résultat", { id: "itns-sri", iface: "C (MAP)", proto: "MAP", stack: "SCCP / TCAP / MAP (TS 29.002)", desc: "Interrogation dans le réseau nominal : la réponse contient l'adresse de la SMSF visitée, enregistrée plus haut.", params: { MAP: { "Opération": "sendRoutingInfoForSM (45)", "msisdn": "+99970112233", "Adresse de l'UDM / HLR": UDM_GT }, "Résultat": { "imsi": IMSI, "Nœud servant (SMSF, accès 3GPP)": SMSF_GT } },
        variants: enSBI({ msg: "Nudm_UECM_SendRoutingInfoForSm / 200 OK", iface: "Nudm (SBI)", proto: "HTTP2", stack: "HTTP/2 — SBI (JSON)", desc: "Interrogation par SBI : l'UDM renvoie l'enregistrement de la SMSF visitée, qui accepte le SBI.", params: { HTTP2: { ":method": "POST", ":path": "/nudm-uecm/v1/" + GPSI + "/registrations/send-routing-info-sm" }, "RoutingInfoSmResponse": { "supi": SUPI, "smsf3Gpp": { "smsfInstanceId": "smsf-v01", "plmnId": "002-05", "smsfSbiSupInd": "true" } } } }) }),
      mapI("SMSC", "VSMSF", "MAP MT-FORWARD-SHORT-MESSAGE", { id: "itns-mtfsm", desc: "Le SMS part vers le Global Title de la SMSF visitée : le transit doit savoir router cette adresse, et le partenaire l'accepter.", params: { SCCP: { "Called Party Address": "GT " + SMSF_GT + ", NP E.164", "Calling Party Address": "GT " + SC }, MAP: { "Opération": "mt-forwardSM (44)", "sm-RP-DA": "imsi " + IMSI, "sm-RP-OA": "serviceCentreAddressOA +" + SC, "sm-RP-UI": "SMS-DELIVER" } },
        variants: enSBI({ msg: "Nsmsf_SMService_MtForwardSm", proto: "HTTP2", iface: "N32 (IPX)", stack: PILE_SBI, path: VIA_V, desc: "La SMS-GMSC nominale remet le SMS à la SMSF visitée à travers les SEPP.", params: { HTTP2: { ":method": "POST", ":path": CTX + "/send-mt-sms" }, "Contenu": { "smsPayload": "SMS-DELIVER (contenu binaire)" } } }) }),
      sbi("VSMSF", "VAMF", "Namf_MT_EnableUEReachability", { iface: "N20 (Nsmsf)", desc: "Le terminal est en veille (CM-IDLE) : la SMSF demande à l'AMF de le rendre joignable.", params: { HTTP2: { ":method": "PUT", ":path": "/namf-mt/v1/ue-contexts/" + SUPI + "/ue-reachind" }, "EnableUeReachabilityReqData": { "reachability": "REACHABLE" } } }),
      st("VAMF", "UE", "PAGING → SERVICE REQUEST / ACCEPT", { id: "itns-paging", iface: "N2 / NR-Uu", proto: "NGAP", stack: "NGAP Paging / RRC Paging, puis 5GMM Service Request", path: ["VAMF", "GNB", "UE"], desc: "Le terminal est recherché dans sa liste de zones, puis revient en connexion ; l'AMF confirme à la SMSF qu'il est joignable.", params: { NGAP: { "UE Paging Identity": "5G-S-TMSI", "TAI List for Paging": "002-05-0x001A01" }, "NAS-5GMM": { "Service type": "mobile terminated services" } } }),
      st("VSMSF", "UE", "N1N2MessageTransfer → DL NAS TRANSPORT [CP-DATA (RP-DATA, SMS-DELIVER)]", { id: "itns-mt", iface: "N20 / N2 / NR-Uu", proto: "NAS-5GMM", stack: "SBI (N20), puis NGAP / 5GMM", path: ["VSMSF", "VAMF", "GNB", "UE"], desc: "Le SMS est remis au terminal.", params: { "NAS-5GMM": { "Payload container type": "SMS" }, "RP": { "RP-Message Type": "RP-DATA (réseau → MS)", "RP-Originating Address": "+" + SC }, "TPDU": { "TP-MTI": "SMS-DELIVER", "TP-OA": "+99925300000", "TP-UD": "« Bon séjour »" } } }),
      st("UE", "VSMSF", "UL NAS TRANSPORT [CP-ACK, puis CP-DATA (RP-ACK)] → UplinkSMS", { iface: "NR-Uu / N2 / N20", proto: "NAS-5GMM", stack: "5GMM / NGAP, puis SBI (N20)", path: ["UE", "GNB", "VAMF", "VSMSF"], desc: "Le terminal accuse réception du message.", params: { "RP": { "RP-Message Type": "RP-ACK (MS → réseau)" } } }),
      mapI("VSMSF", "SMSC", "MAP MT-FORWARD-SHORT-MESSAGE (résultat)", { id: "itns-mtres", desc: "Le SMSC nominal sait que le SMS est remis et l'efface de sa file.", params: { MAP: { "Résultat": "succès" } },
        variants: enSBI({ msg: "200 OK (SMS remis)", proto: "HTTP2", iface: "N32 (IPX)", stack: PILE_SBI, path: VIA_H, params: { HTTP2: { ":status": "200" }, "Contenu": { "smsPayload": "SMS-DELIVER-REPORT" } } }) }),
      self("SMSC", "Bilan", "Le réseau visité fournit la SMSF, le réseau nominal garde l'abonnement et le centre de messages. Même en cœur 5G, le transport par MAP impose de conserver un accès au SS7 international.",
        { params: { "SMS en itinérance 5G": { "SMSF": "réseau visité", "Droits et localisation": "UDM nominal", "Centre de messages": "réseau nominal (MO et MT)", "À vérifier si les SMS entrants échouent": "adresse de la SMSF dans l'UDM, route du Global Title 998 50 00 06 01" } },
          variants: enSBI({ desc: "Avec le SBI, les SMS suivent le même chemin sécurisé que le reste de la signalisation 5G (SEPP, N32) : plus de SS7 entre ces deux opérateurs. Les deux réseaux doivent le prendre en charge ; sinon, on revient au MAP ou au Diameter.", params: { "SMS en itinérance 5G": { "SMSF": "réseau visité (smsfSbiSupInd = true)", "Centre de messages": "réseau nominal", "Transport": "SBI par les SEPP (TS 23.540)", "Repli": "MAP ou Diameter si un côté n'a pas le SBI" } } }) }),
    ],
  });
})();
