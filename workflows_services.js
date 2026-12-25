/* =====================================================================
 * workflows_services.js — Banc de services sur un cœur 5G et IMS (M19)
 * SMS sur IMS (SIP MESSAGE, couches RP et TPDU) remis par un SMSC adapté au
 * contexte : remise immédiate, abonné absent puis de retour, délai de garde
 * dépassé et avis de non-remise ; QoS à la demande d'une application par N5
 * (PCF → SMF → UPF et AMF → gNodeB) ; ce que livre un SBA ouvert.
 * Valeurs reprises du TP réel (module M19, docs/tp-services) et de ses
 * captures de référence : Open5GS v2.8 et Kamailio IMS de docker_open5gs,
 * réseau 172.22.0.0/24 (AMF .10, SMF .7, UPF .8, AUSF .11, NRF .12, UDM .13,
 * UDR .14, PyHSS .18, I-CSCF .19, S-CSCF .20, P-CSCF .21, PCF .27, SMSC .33,
 * SCP .35), UE A 22670000001 (192.168.101.3), UE B 22670000002 (192.168.101.2).
 * Références : TS 24.341 (SMS sur IP), TS 24.011 (couche RP), TS 23.040 (TPDU),
 *              TS 23.204 (IP-SM-GW), RFC 3680 (événement reg), RFC 3428 (MESSAGE),
 *              TS 29.228 (Cx), TS 29.514 (Npcf_PolicyAuthorization), TS 29.512,
 *              TS 29.244 (PFCP), TS 38.413 (NGAP), TS 29.510 (NRF), TS 29.505
 *              (UDR), TS 29.509 (AUSF), TS 33.501 §13 (sécurité du SBA).
 * ===================================================================== */
(function () {
  "use strict";
  const SIM = (window.SIM = window.SIM || { topologies: {}, workflows: [], tps: [], nodeInfo: {}, ifaceInfo: {} });
  const st = (from, to, msg, o = {}) => Object.assign({ from, to, msg }, o);
  const self = (node, msg, desc, o = {}) => Object.assign({ from: node, to: node, msg, proto: "INTERNAL", iface: "Traitement interne", desc }, o);
  const sip = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ proto: "SIP", stack: "SIP / UDP" }, o));
  const sbi = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ proto: "HTTP2", stack: "HTTP/2 en clair (h2c) / TCP 7777 — SBI (JSON)" }, o));
  const dia = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ proto: "DIAMETER", iface: "Cx (HSS)", stack: "TCP 3868 / Diameter Cx (TS 29.229)" }, o));

  const DOM = "ims.mnc001.mcc001.3gppnetwork.org";
  const A = "22670000001", B = "22670000002", NUM_SMSC = "22670000999";
  const IMSI_A = "001011234567895", IMSI_B = "001011234567896";
  const SUPI = "imsi-" + IMSI_A;
  // Chemins SIP : terminal ↔ P-CSCF (PDU Session ims, par le gNodeB et l'UPF) ↔ S-CSCF
  const VERS_SMSC_A = ["UE_A", "GNB", "UPF", "PCSCF", "SCSCF", "SMSC"];
  const VERS_SMSC_B = ["UE_B", "GNB", "UPF", "PCSCF", "SCSCF", "SMSC"];
  const rev = (p) => p.slice().reverse();
  const DEPUIS_SMSC_A = ["SMSC", "ICSCF", "SCSCF", "PCSCF", "UPF", "GNB", "UE_A"];

  /* ---------------- Variantes ---------------- */
  SIM.variantes = Object.assign(SIM.variantes || {}, {
    "Destinataire du SMS": { libelle: "Destinataire du SMS", options: ["B en ligne", "B absent puis de retour", "B absent au-delà de la garde"], defaut: "B en ligne" },
    "DNN de la demande N5": { libelle: "DNN de la demande de QoS", options: ["DNN ims", "DNN internet sans règle PCC", "DNN internet avec règles PCC"], defaut: "DNN ims" },
    "Protection du SBA": { libelle: "Protection du SBA", options: ["SBA du banc (h2c, sans OAuth2)", "TLS mutuel et OAuth2 (M15)"], defaut: "SBA du banc (h2c, sans OAuth2)" },
  });
  const OMIT = { omit: true };
  const ABSENT_SEUL = { "B en ligne": OMIT };
  const RETOUR_SEUL = { "B en ligne": OMIT, "B absent au-delà de la garde": OMIT };
  const EXPIRE_SEUL = { "B en ligne": OMIT, "B absent puis de retour": OMIT };
  const SAUF_EXPIRE = { "B absent au-delà de la garde": OMIT };
  const ABSENT = (o) => ({ "B absent puis de retour": o, "B absent au-delà de la garde": o });
  const SANS_REGLE = (o) => ({ "DNN internet sans règle PCC": o });
  const SANS_REGLE_SEUL = { "DNN ims": OMIT, "DNN internet avec règles PCC": OMIT };
  const ACCORDE_SEUL = { "DNN internet sans règle PCC": OMIT };
  const PROTEGE = (o) => ({ "TLS mutuel et OAuth2 (M15)": o });
  const OUVERT_SEUL = { "TLS mutuel et OAuth2 (M15)": OMIT };

  /* =================================================================
   * TOPOLOGIE
   * ================================================================= */
  SIM.topologies["5G-SRV"] = {
    label: "Banc de services (M19) — cœur 5G Open5GS, IMS Kamailio, SMSC adapté, API du SBA",
    w: 1300, h: 520,
    nodes: {
      UE_A:  { label: "UE A",            sub: A + " — .101.3",   x: 50,   y: 200, info: "UE" },
      UE_B:  { label: "UE B",            sub: B + " — .101.2",   x: 50,   y: 400, info: "UE" },
      GNB:   { label: "gNodeB",          sub: "UERANSIM — .23", x: 200,  y: 300, info: "GNB" },
      AMF:   { label: "AMF",             sub: "172.22.0.10",            x: 360,  y: 180, info: "AMF" },
      UPF:   { label: "UPF",             sub: "172.22.0.8",             x: 360,  y: 420, info: "UPF" },
      SMF:   { label: "SMF",             sub: "172.22.0.7",             x: 540,  y: 300, info: "SMF" },
      OUTIL: { label: "Programme sur le réseau du cœur", sub: "sba.sh — 172.22.0.1", x: 560, y: 50, info: "OUTIL" },
      AUSF:  { label: "AUSF",            sub: "172.22.0.11",            x: 560,  y: 170, info: "AUSF" },
      SCP:   { label: "SCP",             sub: "172.22.0.35",            x: 760,  y: 170, info: "SCP" },
      PCF:   { label: "PCF",             sub: "172.22.0.27",            x: 760,  y: 300, info: "PCF" },
      NRF:   { label: "NRF",             sub: "172.22.0.12",            x: 990,  y: 50,  info: "NRF" },
      AFAPP: { label: "Application (AF)", sub: "vidéo — sba.sh qos",    x: 990,  y: 300, info: "AFAPP" },
      UDM:   { label: "UDM",             sub: "172.22.0.13",            x: 990,  y: 170, info: "UDM" },
      UDR:   { label: "UDR",             sub: "172.22.0.14",            x: 1190, y: 170, info: "UDR" },
      PCSCF: { label: "P-CSCF",          sub: "172.22.0.21",            x: 560,  y: 460, info: "PCSCF" },
      SCSCF: { label: "S-CSCF",          sub: "172.22.0.20",            x: 780,  y: 460, info: "SCSCF" },
      ICSCF: { label: "I-CSCF",          sub: "172.22.0.19",            x: 990,  y: 460, info: "ICSCF" },
      HSS:   { label: "PyHSS",           sub: "HSS — 172.22.0.18",  x: 1190, y: 460, info: "HSS" },
      SMSC:  { label: "SMSC adapté",     sub: "172.22.0.33", x: 1190, y: 320, info: "SMSCIMS" },
    },
    links: [
      { a: "UE_A", b: "GNB", iface: "NR-Uu" },
      { a: "UE_B", b: "GNB", iface: "NR-Uu" },
      { a: "GNB", b: "AMF", iface: "N2 (NGAP)" },
      { a: "GNB", b: "UPF", iface: "N3" },
      { a: "SMF", b: "UPF", iface: "N4 (PFCP)" },
      { a: "UPF", b: "PCSCF", iface: "N6 (DNN ims)" },
      { a: "AMF", b: "SCP", iface: "SBI indirect (SCP)" },
      { a: "SMF", b: "SCP", iface: "SBI indirect (SCP)" },
      { a: "AUSF", b: "SCP", iface: "SBI indirect (SCP)" },
      { a: "PCF", b: "SCP", iface: "SBI indirect (SCP)" },
      { a: "UDM", b: "SCP", iface: "SBI indirect (SCP)" },
      { a: "UDR", b: "SCP", iface: "SBI indirect (SCP)" },
      { a: "SCP", b: "NRF", iface: "Nnrf" },
      { a: "AFAPP", b: "SCP", iface: "N5 (Npcf)" },
      { a: "OUTIL", b: "NRF", iface: "Réseau du cœur" },
      { a: "OUTIL", b: "AUSF", iface: "Réseau du cœur" },
      { a: "OUTIL", b: "UDR", iface: "Réseau du cœur" },
      { a: "PCSCF", b: "SCSCF", iface: "Mw" },
      { a: "SCSCF", b: "ICSCF", iface: "Mw" },
      { a: "ICSCF", b: "HSS", iface: "Cx (HSS)" },
      { a: "SCSCF", b: "SMSC", iface: "ISC" },
      { a: "SMSC", b: "ICSCF", iface: "Ma (SIP)" },
    ],
  };

  Object.assign(SIM.nodeInfo, {
    SMSCIMS: { title: "SMSC adapté (IP-SM-GW simplifié)", text: "Centre de messages du banc : un Kamailio qui reçoit les SMS sur IMS par l'iFC du S-CSCF (MESSAGE de type application/vnd.3gpp.sms), les stocke dans MySQL, accuse réception (RP-ACK) et les remet au destinataire. Version adaptée au contexte du TP M19 : premier essai dès la réception, essais espacés (10, 20, 40 s… plafond 300 s), nouvel abonnement à l'état d'enregistrement à chaque essai, garde réglable (24 h par défaut) et avis de non-remise à l'expéditeur. Il remplace le SMSC de docker_open5gs, qui remettait en 30 à 53 s et perdait les SMS d'un abonné absent plus de 90 s.", specs: "TS 24.341, TS 23.204, TS 24.011, TS 23.040 ; docs/tp-services/smsc-local" },
    AFAPP: { title: "Application tierce (Application Function)", text: "Application qui demande au réseau une qualité de service pour un flux d'un abonné : télémédecine, cours à distance, vidéosurveillance. Dans le banc, c'est sba.sh qos qui joue ce rôle et appelle directement le PCF (Npcf_PolicyAuthorization) par le SCP. En exploitation, une application extérieure passe par la NEF (Nnef_AFsessionWithQoS), qui l'authentifie et applique son contrat.", specs: "TS 29.514, TS 29.522, TS 23.503 §6.1.3" },
    OUTIL: { title: "Programme branché sur le réseau du cœur", text: "sba.sh, lancé depuis la VM du banc (pont Docker 172.22.0.1) : il appelle les API des fonctions comme le ferait n'importe quel programme qui atteint le port 7777. Il sert à tester les API, et montre ce qu'un SBA ouvert livre sans authentification.", specs: "TS 29.500, TS 33.501 §13 ; docs/tp-services/sba.sh" },
  });
  Object.assign(SIM.ifaceInfo, {
    "Ma (SIP)": "Serveur d'application ↔ I-CSCF : requêtes SIP émises par un serveur d'application (ici le SMSC) vers un abonné ; l'I-CSCF trouve son S-CSCF par une LIR au HSS.",
  });

  /* =================================================================
   * 1. SMS SUR IMS ET SMSC ADAPTÉ
   * ================================================================= */
  const RP_SUBMIT = { "RP-Message Type": "RP-DATA (UE → réseau)", "RP-Message Reference": "149", "RP-Destination Address": NUM_SMSC + " (centre de messages)" };
  const TP_SUBMIT = { "TP-MTI": "SMS-SUBMIT", "TP-MR": "40", "TP-DA": B, "TP-DCS": "0x00 (alphabet GSM 7 bits)", "TP-UD": "« Mesure 1 » (8 caractères)" };
  const NOTIFY_ACTIF = { "Subscription-State": "active;expires=3600", "Content-Type": "application/reginfo+xml (840 octets)", "reginfo": "version 2, state full", ["registration sip:" + B + "@" + DOM]: "active", "contact": "sip:" + IMSI_B + "@192.168.101.2:5060 — registered, expires 599, +g.3gpp.smsip" };
  SIM.workflows.push({
    id: "5g-srv-sms-ims", gen: "5G", topo: "5G-SRV", category: "Banc de services",
    title: "SMS sur IMS — envoi, stockage et remise par un SMSC adapté (abonné en ligne, absent puis de retour, délai de garde dépassé)",
    description: "UE A envoie un SMS à UE B dans l'IMS : une requête SIP MESSAGE porte un message de la couche relais (RP-DATA) qui contient la TPDU SMS-SUBMIT. L'iFC du S-CSCF la confie au SMSC, qui la stocke, accuse réception (RP-ACK), s'abonne à l'état d'enregistrement de B, puis lui remet le SMS (SMS-DELIVER) dès qu'il connaît son contact. Variantes : B absent puis de retour (nouvel abonnement à chaque essai, remise dès son retour), B absent au-delà de la garde (avis de non-remise à A). Délais et contenus repris de la capture de référence du TP M19.",
    nodes: ["UE_A", "UE_B", "PCSCF", "SCSCF", "SMSC", "ICSCF", "HSS"],
    steps: [
      sip("UE_A", "PCSCF", "SIP MESSAGE [RP-DATA (SMS-SUBMIT)]", { id: "sms-mo", iface: "Gm (SIP) sur PDU Session ims", dt: 0, path: ["UE_A", "GNB", "UPF", "PCSCF"],
        desc: "L'usager de A envoie un SMS. Le téléphone le place dans une requête SIP MESSAGE adressée au numéro du centre de messages ; le corps est binaire : couche RP (TS 24.011), qui contient la TPDU (TS 23.040).",
        params: { SIP: { "Request-Line": "MESSAGE sip:" + NUM_SMSC + "@" + DOM + " SIP/2.0", "From": "<sip:" + A + "@" + DOM + ">", "Content-Type": "application/vnd.3gpp.sms", "Corps (33 octets)": "00 95 00 07 91 22 76 00 00 99 f9 15 11 28 0b 91 22 76 00 00 00 f2 00 00 a7 08 cd f2 bc 2e 2f 83 62" }, RP: RP_SUBMIT, TPDU: TP_SUBMIT },
        variants: ABSENT({ params: { SIP: { "Request-Line": "MESSAGE sip:" + NUM_SMSC + "@" + DOM + " SIP/2.0", "Content-Type": "application/vnd.3gpp.sms", "Corps (51 octets)": "00 b5 00 07 91 22 76 00 00 99 f9 27 11 23 0b 91 …" }, RP: Object.assign({}, RP_SUBMIT, { "RP-Message Reference": "181" }), TPDU: Object.assign({}, TP_SUBMIT, { "TP-MR": "35", "TP-UD": "« Envoi pendant l'absence de B » (28 caractères)" }), "État de B": "désenregistré depuis 1,2 s (REGISTER Expires: 0)" } }) }),
      sip("PCSCF", "SCSCF", "SIP MESSAGE", { iface: "Mw", dt: 2,
        desc: "Le P-CSCF relaie la requête vers le S-CSCF de A, comme toute requête de l'abonné.",
        params: { SIP: { "Request-Line": "MESSAGE sip:" + NUM_SMSC + "@" + DOM + " SIP/2.0", "P-Asserted-Identity": "<sip:" + A + "@" + DOM + ">" } } }),
      self("SCSCF", "S-CSCF : iFC du profil de A → SMSC", "Le S-CSCF évalue les critères de filtrage initiaux (iFC) du profil de A, téléchargé du HSS à l'enregistrement : un MESSAGE dont le type est application/vnd.3gpp.sms part vers le serveur d'application SMS.",
        { id: "sms-ifc", dt: 1, params: { "iFC (profil IMS de A)": { "Méthode": "MESSAGE", "Content-Type": "application/vnd.3gpp.sms", "Serveur d'application": "sip:smsc." + DOM + " (enregistrement DNS SRV, port 7090)", "Si le SMSC ne répond pas": "SESSION_CONTINUED" } } }),
      sip("SCSCF", "SMSC", "SIP MESSAGE", { iface: "ISC", dt: 2,
        desc: "Le SMS arrive au centre de messages.",
        params: { SIP: { "Request-Line": "MESSAGE sip:" + NUM_SMSC + "@" + DOM + " SIP/2.0", "Destination": "172.22.0.33:7090" } } }),
      sip("SMSC", "UE_A", "SIP 202 Accepted", { id: "sms-202", iface: "ISC / Mw / Gm", path: rev(VERS_SMSC_A), dt: 1,
        desc: "Le SMSC accepte la requête SIP. 202 signifie « reçu, traitement à suivre » : ce n'est pas encore l'accusé du SMS (il viendra par un RP-ACK). Mesuré : 6 ms entre l'envoi du MESSAGE et la réception du 202.",
        params: { SIP: { "Status-Line": "SIP/2.0 202 Accepted", "CSeq": "1 MESSAGE" } } }),
      self("SMSC", "SMSC : SMS stocké, premier essai immédiat", "Le SMSC adapté inscrit le SMS dans sa base avec sa date limite de garde, puis lance tout de suite le premier essai de remise (le SMSC d'origine attendait le passage suivant de son minuteur de 30 s).",
        { id: "sms-stocke", dt: 1, params: { "Journal smsc_local": { "1": "CoreNet : SMS 8 de " + A + " pour " + B + " stocké (garde 86400 s)", "2": "CoreNet : essai 1 pour le SMS 8 vers " + B + ", suivant dans 10 s" }, "Table messages (MySQL)": { "valid": "date_add(now(), interval 86400 second)", "Essais": "0" } },
          variants: { "B absent au-delà de la garde": { params: { "Journal smsc_local": { "1": "CoreNet : SMS 24 de " + A + " pour " + B + " stocké (garde 120 s)", "2": "CoreNet : essai 1 pour le SMS 24 vers " + B + ", suivant dans 10 s" }, "Réglage de l'essai": "SMS_GARDE=120 (au lieu de 86400 s), pour voir l'expiration en 2 min" } } } }),
      sip("SMSC", "UE_A", "SIP MESSAGE [RP-ACK]", { id: "sms-rpack-a", iface: "Ma / Mw / Gm", path: DEPUIS_SMSC_A, dt: 1,
        desc: "Accusé de la couche RP : le SMSC a pris le SMS en charge. Le téléphone de A affiche « Message envoyé ». Cela ne dit rien de la remise à B. Mesuré : 26 ms après l'envoi (dont 16 ms dans l'I-CSCF, qui cherche le S-CSCF de A au HSS).",
        params: { SIP: { "Request-Line": "MESSAGE sip:" + A + "@" + DOM + " SIP/2.0", "From": "<sip:" + NUM_SMSC + "@" + DOM + ">", "Content-Type": "application/vnd.3gpp.sms", "Corps (13 octets)": "03 95 41 09 01 00 62 21 32 71 02 82 00" }, RP: { "RP-Message Type": "RP-ACK (réseau → UE)", "RP-Message Reference": "149 (celle du RP-DATA de A)", "RP-User Data": "SMS-SUBMIT-REPORT, horodatage du centre 2026-12-23 17:20:28" } } }),
      sip("UE_A", "SMSC", "SIP 200 OK", { iface: "Gm / Mw / Ma", path: rev(DEPUIS_SMSC_A), dt: 3,
        desc: "Le terminal de A accepte le MESSAGE qui porte l'accusé.", params: { SIP: { "Status-Line": "SIP/2.0 200 OK", "CSeq": "10 MESSAGE" } } }),
      sip("SMSC", "ICSCF", "SIP SUBSCRIBE (Event: reg) pour B", { id: "sms-subscribe", iface: "Ma (SIP)", dt: 1,
        desc: "Le SMSC ne connaît pas encore de contact pour B : il s'abonne à son état d'enregistrement (RFC 3680). Le S-CSCF de B lui répondra par un NOTIFY qui liste ses contacts et leurs capacités.",
        params: { SIP: { "Request-Line": "SUBSCRIBE sip:" + B + "@" + DOM + " SIP/2.0", "Event": "reg", "P-Asserted-Identity": "sip:" + B + "@" + DOM, "Expires": "3600", "CSeq": "10 SUBSCRIBE" } } }),
      sip("ICSCF", "SCSCF", "SIP SUBSCRIBE", { iface: "Mw", dt: 19,
        desc: "L'I-CSCF a trouvé le S-CSCF qui sert B (requête Cx LIR au HSS, comme pour le MESSAGE plus bas) et lui transmet l'abonnement.",
        params: { SIP: { "Request-Line": "SUBSCRIBE sip:" + B + "@" + DOM + " SIP/2.0", "Event": "reg" } } }),
      sip("SCSCF", "SMSC", "SIP 200 Subscription to REG saved", { iface: "Mw / Ma", path: ["SCSCF", "ICSCF", "SMSC"], dt: 1,
        desc: "Le S-CSCF enregistre l'abonnement.", params: { SIP: { "Status-Line": "SIP/2.0 200 Subscription to REG saved", "CSeq": "10 SUBSCRIBE" } } }),
      sip("SCSCF", "SMSC", "SIP NOTIFY (reg : B enregistré)", { id: "sms-notify", iface: "ISC", dt: 3,
        desc: "Premier NOTIFY de l'abonnement : il porte l'état complet de B. Un contact actif, qui annonce la capacité SMS sur IP (+g.3gpp.smsip) : le SMSC peut remettre.",
        params: { SIP: { "Request-Line": "NOTIFY sip:smsc." + DOM + " SIP/2.0", "Event": "reg" }, "Corps": NOTIFY_ACTIF, "Journal smsc_local": "CoreNet : NOTIFY reg pour " + B + " (active;expires=3600), résultat 1" },
        variants: ABSENT({ msg: "SIP NOTIFY (reg : B non enregistré)", desc: "Premier NOTIFY : B n'est pas enregistré. Aucun contact : le SMS reste en base. Le SMSC d'origine s'arrêtait là, et le S-CSCF n'envoyait plus rien au retour de B.",
          params: { SIP: { "Request-Line": "NOTIFY sip:smsc." + DOM + " SIP/2.0", "Event": "reg", "Subscription-State": "active;expires=3600" }, "Corps (461 octets)": { "reginfo": "version 4, state full", ["registration sip:" + B + "@" + DOM]: "terminated, sans contact", ["registration tel:" + B]: "terminated" }, "Journal smsc_local": "CoreNet : NOTIFY reg pour " + B + " (active;expires=3600), résultat -1" } }) }),
      sip("SMSC", "SCSCF", "SIP 202 Accepted (NOTIFY)", { iface: "ISC", dt: 1, desc: "Le SMSC accuse réception du NOTIFY.", params: { SIP: { "Status-Line": "SIP/2.0 202 Accepted", "CSeq": "13 NOTIFY" } } }),

      // ---- B absent : essais suivants
      self("SMSC", "SMSC : aucun contact, essais espacés", "Le SMS reste en base. Le SMSC adapté réessaie à intervalles doublés, plafonnés à SMS_ATTENTE_MAX, et reprend à chaque essai un nouvel abonnement à l'état de B : le premier NOTIFY de chaque abonnement donne l'état courant.",
        { id: "sms-attente", dt: 2, params: { "Journal smsc_local": { "1": "CoreNet : " + B + " : aucun contact connu, abonnement à son état d'enregistrement", "2": "CoreNet : essai 2 dans 20 s, essai 3 dans 40 s…" }, "Réglages": { "SMS_INTERVALLE": "10 s", "SMS_ATTENTE_MAX": "300 s" }, "SMSC d'origine, dans ce cas": "« Dropping SMS … after 2 retries » vers 90 s, sans avis à A" }, variants: ABSENT_SEUL }),
      sip("SMSC", "SCSCF", "SIP SUBSCRIBE (reg) — essai suivant", { id: "sms-resub", iface: "Ma / Mw", path: ["SMSC", "ICSCF", "SCSCF"], dt: 18250,
        desc: "18 s plus tard, nouvel essai : nouvel abonnement (CSeq 12), même réponse tant que B est absent (NOTIFY sans contact). Le suivant part 20 s après (CSeq 13).",
        params: { SIP: { "Request-Line": "SUBSCRIBE sip:" + B + "@" + DOM + " SIP/2.0", "Event": "reg", "CSeq": "12 SUBSCRIBE" }, "NOTIFY reçu": "reginfo version 5 : terminated, sans contact (résultat -1)" }, variants: ABSENT_SEUL }),

      // ---- B revient
      sip("UE_B", "SCSCF", "SIP REGISTER (B de retour, +g.3gpp.smsip)", { id: "sms-retour", iface: "Gm / Mw", path: ["UE_B", "GNB", "UPF", "PCSCF", "ICSCF", "SCSCF"], dt: 16600,
        desc: "B retrouve la couverture et se réenregistre (authentification IMS AKA non détaillée). Son contact annonce de nouveau la capacité SMS sur IP.",
        params: { SIP: { "Request-Line": "REGISTER sip:" + DOM + " SIP/2.0", "Contact": "<sip:" + IMSI_B + "@192.168.101.2:5060>;expires=600;+g.3gpp.smsip", "Résultat": "401 puis 200 OK" } }, variants: RETOUR_SEUL }),
      sip("SMSC", "SCSCF", "SIP SUBSCRIBE (reg) — essai suivant", { iface: "Ma / Mw", path: ["SMSC", "ICSCF", "SCSCF"], dt: 3400,
        desc: "Essai suivant, 3,4 s après le retour de B : nouvel abonnement (CSeq 13).",
        params: { SIP: { "Request-Line": "SUBSCRIBE sip:" + B + "@" + DOM + " SIP/2.0", "Event": "reg", "CSeq": "13 SUBSCRIBE" } }, variants: RETOUR_SEUL }),
      sip("SCSCF", "SMSC", "SIP NOTIFY (reg : B enregistré)", { id: "sms-notify-retour", iface: "ISC", dt: 99,
        desc: "Cette fois, le premier NOTIFY de l'abonnement porte le contact de B : le SMSC lance aussitôt la remise.",
        params: { SIP: { "Request-Line": "NOTIFY sip:smsc." + DOM + " SIP/2.0", "Event": "reg", "CSeq": "17 NOTIFY" }, "Corps": NOTIFY_ACTIF, "Journal smsc_local": { "1": "CoreNet : NOTIFY reg pour " + B + " (active;expires=3600), résultat 1", "2": "CoreNet : " + B + " enregistré, remise immédiate du SMS 10" } }, variants: RETOUR_SEUL }),

      // ---- Délai de garde dépassé
      self("SMSC", "SMSC : délai de garde dépassé, SMS expiré", "B ne revient pas avant la fin de la garde. Au passage suivant, le SMSC trouve le SMS périmé (valid < now()) : il l'efface et prévient l'expéditeur.",
        { id: "sms-expire", dt: 101000, params: { "Journal smsc_local": { "1": "CoreNet : SMS 24 pour " + B + " expiré (garde 120 s), avis à " + A, "2": "CoreNet : SMS 24 supprimé" }, "Avec la garde par défaut": "86400 s : l'abonné a 24 h pour revenir" }, variants: EXPIRE_SEUL }),
      sip("SMSC", "UE_A", "SIP MESSAGE [RP-DATA (SMS-DELIVER) : avis de non-remise]", { id: "sms-avis", iface: "Ma / Mw / Gm", path: DEPUIS_SMSC_A, dt: 1,
        desc: "Le SMSC envoie à A un SMS ordinaire, signé du numéro du centre. Il est codé en UCS-2 pour garder les accents. La norme prévoit aussi un rapport de remise (SMS-STATUS-REPORT), si l'expéditeur l'a demandé : c'est un projet du TP.",
        params: { SIP: { "Request-Line": "MESSAGE sip:" + A + "@" + DOM + " SIP/2.0", "From": "<sip:" + NUM_SMSC + "@" + DOM + ">", "Content-Type": "application/vnd.3gpp.sms" }, TPDU: { "TP-MTI": "SMS-DELIVER", "TP-OA": NUM_SMSC, "TP-DCS": "0x08 (UCS-2)", "TP-UD": "« Votre SMS pour " + B + " n'a pas été remis : délai de garde dépassé. »" } }, variants: EXPIRE_SEUL }),
      sip("UE_A", "SMSC", "SIP 200 OK + MESSAGE [RP-ACK]", { iface: "Gm / Mw / ISC", path: VERS_SMSC_A, dt: 4,
        desc: "Le terminal de A accepte l'avis et en accuse réception (RP-ACK). L'usager sait que son correspondant n'a pas eu le message.",
        params: { SIP: { "Réponse": "200 OK", "Puis": "MESSAGE sip:" + NUM_SMSC + "@" + DOM + " → 202 Accepted" }, RP: { "RP-Message Type": "RP-ACK (UE → réseau)" } }, variants: EXPIRE_SEUL }),

      // ---- Remise à B (en ligne, ou de retour)
      self("SMSC", "SMSC : contact de B connu, envoi", "Le SMSC a le contact de B et sa capacité SMS : il fabrique le SMS-DELIVER (expéditeur, horodatage du centre, texte) et l'envoie.",
        { id: "sms-envoi", dt: 2, params: { "Journal smsc_local": "CoreNet : " + B + " : 1 contact(s) connu(s), envoi" }, variants: SAUF_EXPIRE }),
      sip("SMSC", "ICSCF", "SIP MESSAGE [RP-DATA (SMS-DELIVER)]", { id: "sms-mt", iface: "Ma (SIP)", dt: 1,
        desc: "Le SMS part vers B, adressé à son numéro. L'en-tête X-MSG-ID relie la réponse au SMS de la base.",
        params: { SIP: { "Request-Line": "MESSAGE sip:" + B + "@" + DOM + " SIP/2.0", "From": "<sip:" + NUM_SMSC + "@" + DOM + ">", "Content-Type": "application/vnd.3gpp.sms", "Request-Disposition": "no-fork", "Accept-Contact": "*;+g.3gpp.smsip", "X-MSG-ID": "8", "Corps (38 octets)": "01 08 07 91 22 76 00 00 00 f1 00 1a 04 0b 91 22 76 00 00 00 f1 00 00 62 21 32 71 02 82 00 08 cd f2 bc 2e 2f 83 62" }, RP: { "RP-Message Type": "RP-DATA (réseau → UE)", "RP-Message Reference": "8", "RP-Originator Address": A }, TPDU: { "TP-MTI": "SMS-DELIVER", "TP-OA": A, "TP-SCTS": "2026-12-23 17:20:28", "TP-DCS": "0x00 (GSM 7 bits)", "TP-UD": "« Mesure 1 »" } },
        variants: { "B absent puis de retour": { params: { SIP: { "Request-Line": "MESSAGE sip:" + B + "@" + DOM + " SIP/2.0", "Content-Type": "application/vnd.3gpp.sms", "X-MSG-ID": "10" }, TPDU: { "TP-MTI": "SMS-DELIVER", "TP-OA": A, "TP-UD": "« Envoi pendant l'absence de B »" } } }, "B absent au-delà de la garde": OMIT } }),
      dia("ICSCF", "HSS", "Cx LIR (Location-Info-Request)", { id: "sms-lir", dt: 45,
        desc: "L'I-CSCF demande au HSS quel S-CSCF sert B. C'est l'étape la plus longue de la remise : environ 90 ms entre l'entrée et la sortie de l'I-CSCF (la capture de référence ne garde que SIP).",
        params: { Diameter: { "Command-Code": "302 (LIR)", "Public-Identity": "sip:" + B + "@" + DOM, "Destination-Realm": DOM } }, variants: { "B absent au-delà de la garde": OMIT } }),
      dia("HSS", "ICSCF", "Cx LIA (Server-Name)", { dt: 45,
        desc: "PyHSS rend le S-CSCF de B. (La partie A du TP montre que PyHSS répond de même pour un abonné non enregistré, au lieu d'une erreur.)",
        params: { Diameter: { "Result-Code": "2001 (DIAMETER_SUCCESS)", "Server-Name": "sip:scscf." + DOM + ":6060" } }, variants: { "B absent au-delà de la garde": OMIT } }),
      sip("ICSCF", "UE_B", "SIP MESSAGE (vers le contact de B)", { iface: "Mw / Gm", path: ["ICSCF", "SCSCF", "PCSCF", "UPF", "GNB", "UE_B"], dt: 4,
        desc: "Le S-CSCF remplace l'adresse par le contact enregistré de B ; le P-CSCF le lui remet sur sa PDU Session ims.",
        params: { SIP: { "Request-Line (S-CSCF → P-CSCF)": "MESSAGE sip:" + IMSI_B + "@192.168.101.2:5060;alias=192.168.101.2~5060~1 SIP/2.0", "Request-Line (P-CSCF → B)": "MESSAGE sip:" + IMSI_B + "@192.168.101.2:5060 SIP/2.0" } }, variants: { "B absent au-delà de la garde": OMIT } }),
      sip("UE_B", "SMSC", "SIP 200 OK", { iface: "Gm / Mw / Ma", path: ["UE_B", "GNB", "UPF", "PCSCF", "SCSCF", "ICSCF", "SMSC"], dt: 1,
        desc: "Le terminal de B accepte la requête SIP.", params: { SIP: { "Status-Line": "SIP/2.0 200 OK", "CSeq": "10 MESSAGE" } }, variants: { "B absent au-delà de la garde": OMIT } }),
      sip("UE_B", "SMSC", "SIP MESSAGE [RP-ACK]", { id: "sms-rpack-b", iface: "Gm / Mw / ISC", path: VERS_SMSC_B, dt: 1,
        desc: "B accuse réception du SMS au niveau RP (2 octets : type et référence). C'est cet accusé qui permet au SMSC de considérer le SMS comme remis.",
        params: { SIP: { "Request-Line": "MESSAGE sip:" + NUM_SMSC + "@" + DOM + " SIP/2.0", "Content-Type": "application/vnd.3gpp.sms", "Corps (2 octets)": "02 08" }, RP: { "RP-Message Type": "RP-ACK (UE → réseau)", "RP-Message Reference": "8" } }, variants: { "B absent au-delà de la garde": OMIT } }),
      sip("SMSC", "UE_B", "SIP 202 Accepted", { iface: "ISC / Mw / Gm", path: rev(VERS_SMSC_B), dt: 6,
        desc: "Le SMSC accepte l'accusé.", params: { SIP: { "Status-Line": "SIP/2.0 202 Accepted" } }, variants: { "B absent au-delà de la garde": OMIT } }),
      self("SMSC", "SMSC : SMS remis, effacé de la base", "Le SMS est remis et effacé. En ligne : 133 ms entre l'envoi par A et la réception par B (mesures du TP : 130 à 209 ms ; 30 à 53 s avec le SMSC d'origine).",
        { id: "sms-remis", dt: 1, params: { "Journal smsc_local": "CoreNet : SMS 8 remis (essai 1)", "Délai d'envoi à remise": "133 ms" },
          variants: { "B absent puis de retour": { desc: "Le SMS est remis et effacé, 3,6 s après le retour de B (au plus SMS_ATTENTE_MAX après). Avec le SMSC d'origine, il était perdu.", params: { "Journal smsc_local": "CoreNet : SMS 10 remis", "Délai après le retour de B": "3,6 s (mesure du TP)", "SMSC d'origine": "SMS perdu, aucun avis" } }, "B absent au-delà de la garde": OMIT } }),
    ],
  });

  /* =================================================================
   * 2. QOS À LA DEMANDE PAR N5
   * ================================================================= */
  const ASC = (dnn, ip, dl, ul) => ({ "afAppId": "corenet-video", "dnn": dnn, "ueIpv4": ip, "medComponents[0]": "medType VIDEO, marBwDl " + dl + " Kbps, marBwUl " + ul + " Kbps", "fDescs": "permit out 17 from 10.45.0.1 5004 to " + ip + " 5004 ; permit in 17 from " + ip + " 5004 to 10.45.0.1 5004", "notifUri": "http://172.22.0.1:9999" });
  const INTERNET = (o) => ({ "DNN internet sans règle PCC": o, "DNN internet avec règles PCC": o });
  const AVEC_REGLES = (o) => ({ "DNN internet avec règles PCC": o });
  SIM.workflows.push({
    id: "5g-srv-qos-n5", gen: "5G", topo: "5G-SRV", category: "Banc de services",
    title: "QoS à la demande — une application obtient un débit garanti pour un flux vidéo (N5, PCF → SMF → UPF et gNodeB)",
    description: "Une application (ici sba.sh qos) demande au PCF, par le SCP, un flux vidéo garanti pour un abonné identifié par son adresse IP. Le PCF retrouve sa session, vérifie qu'une règle PCC du 5QI demandé existe pour ce DNN, prévient le SMF, qui installe le flux dans l'UPF et le fait réserver par le gNodeB : 7 à 9 ms dans le TP, de la demande de l'application à l'ordre au gNodeB. Variantes : DNN internet sans règle PCC (403), puis avec les règles ajoutées par qos-internet.sh. Valeurs de la capture de référence du TP M19.",
    nodes: ["AFAPP", "SCP", "NRF", "PCF", "SMF", "UPF", "AMF", "GNB", "UE_A"],
    steps: [
      sbi("AFAPP", "SCP", "Npcf_PolicyAuthorization_Create (POST /app-sessions)", { id: "qos-demande", iface: "N5 (Npcf)", dt: 0,
        desc: "L'application décrit le flux à garantir : adresse de l'abonné, DNN, débits, filtres IP. Elle passe par le SCP, qui exige un User-Agent égal au type de la fonction appelante (sans lui : 400 « Invalid User-Agent »).",
        params: { HTTP2: { ":method": "POST", ":path": "/npcf-policyauthorization/v1/app-sessions", "user-agent": "AF", "3gpp-sbi-discovery-target-nf-type": "PCF", "3gpp-sbi-discovery-service-names": "npcf-policyauthorization" }, "AppSessionContext.ascReqData": ASC("ims", "192.168.101.3", 2000, 500) },
        variants: Object.assign(INTERNET({ params: { HTTP2: { ":method": "POST", ":path": "/npcf-policyauthorization/v1/app-sessions", "user-agent": "AF", "3gpp-sbi-discovery-target-nf-type": "PCF" }, "AppSessionContext.ascReqData": ASC("internet", "192.168.100.3", 2000, 500) } }),
          AVEC_REGLES({ params: { HTTP2: { ":method": "POST", ":path": "/npcf-policyauthorization/v1/app-sessions", "user-agent": "AF", "3gpp-sbi-discovery-target-nf-type": "PCF" }, "AppSessionContext.ascReqData": ASC("internet", "192.168.100.3", 3000, 1000) } })) }),
      sbi("SCP", "NRF", "Nnrf_NFDiscovery (PCF, demandeur AF)", { iface: "Nnrf", dt: 0,
        desc: "Découverte déléguée : le SCP cherche lui-même, à la NRF, un PCF qui offre le service demandé. Dans la collecte de référence du TP, il l'a fait avant chaque requête (dix essais sur dix, moins d'une milliseconde).",
        params: { HTTP2: { ":method": "GET", ":path": "/nnrf-disc/v1/nf-instances?target-nf-type=PCF&requester-nf-type=AF&service-names=npcf-policyauthorization" } } }),
      sbi("NRF", "SCP", "200 OK (PCF 172.22.0.27)", { iface: "Nnrf", dt: 1,
        desc: "La NRF rend le profil du PCF.", params: { HTTP2: { ":status": "200" }, "SearchResult": { "nfInstances": "PCF 172.22.0.27:7777 — npcf-policyauthorization" } } }),
      sbi("SCP", "PCF", "POST /npcf-policyauthorization/v1/app-sessions", { iface: "SBI indirect (SCP)", dt: 2,
        desc: "Le SCP relaie la requête au PCF trouvé.",
        params: { SCP: { "Appelant": "AF (User-Agent)", "Cible choisie": "PCF 172.22.0.27:7777" } } }),
      self("PCF", "PCF : session de l'abonné et règle PCC", "Le PCF retrouve la session SM de l'abonné par son adresse IP et son DNN, puis cherche dans son profil une règle PCC du 5QI du média (2 pour la vidéo) sur ce DNN.",
        { id: "qos-pcc", dt: 1, params: { "Session SM": { "UE": SUPI, "DNN": "ims", "Adresse": "192.168.101.3", "SM Policy": "4" }, "Profil (MongoDB)": { "DNN ims : règles PCC": "5QI 1 (voix) et 5QI 2 (vidéo), créées par le TP M11" }, "Décision": "flux accordé : 5QI 2, GBR" },
          variants: Object.assign(SANS_REGLE({ params: { "Session SM": { "UE": SUPI, "DNN": "internet", "Adresse": "192.168.100.3" }, "Profil (MongoDB)": { "DNN internet : règles PCC": "aucune" }, "Décision": "refus : pas de règle PCC pour le 5QI 2 sur ce DNN" } }),
            AVEC_REGLES({ params: { "Session SM": { "UE": SUPI, "DNN": "internet", "Adresse": "192.168.100.3" }, "Profil (MongoDB)": { "DNN internet : règles PCC": "5QI 1 (ARP 2, 128 kbit/s) et 5QI 2 (ARP 4, 512 kbit/s), ajoutées par qos-internet.sh", "Réattachement de l'UE": "inutile : le PCF relit le profil à chaque demande" }, "Décision": "flux accordé : 5QI 2, GBR" } })) }),
      sbi("PCF", "AFAPP", "403 Forbidden (No PCC Rule)", { id: "qos-refus", iface: "N5 (Npcf)", path: ["PCF", "SCP", "AFAPP"], dt: 1,
        desc: "Le PCF d'Open5GS refuse. C'est la limite rencontrée au TP M19 : le M11 ne crée de règles PCC que sur le DNN ims. sh qos-internet.sh ajouter les crée sur internet (variante suivante).",
        params: { HTTP2: { ":status": "403" }, "ProblemDetails": { "status": "403", "cause": "« No PCC Rule in DB [QoS Index:2] - Please add PCC Rule using WEBUI »" } }, variants: SANS_REGLE_SEUL }),
      sbi("PCF", "SMF", "Npcf_SMPolicyControl_UpdateNotify (nouvelle règle PCC)", { id: "qos-notify", iface: "N7 (Npcf)", path: ["PCF", "SCP", "SMF"], dt: 1,
        desc: "Le PCF pousse au SMF une règle PCC dynamique pour le flux de l'application, avec sa QoS garantie.",
        params: { HTTP2: { ":method": "POST", ":path": "/nsmf-callback/v1/sm-policy-notify/4/update" }, "SmPolicyDecision": { "pccRules": "flux vidéo : filtres de l'application, précédence", "qosDecs": "5QI 2, ARP 4, GBR DL 2 Mbit/s, GBR UL 500 kbit/s" } },
        variants: Object.assign(SANS_REGLE({ omit: true }), AVEC_REGLES({ params: { HTTP2: { ":method": "POST", ":path": "/nsmf-callback/v1/sm-policy-notify/…/update" }, "SmPolicyDecision": { "qosDecs": "5QI 2, GBR DL 3 Mbit/s, GBR UL 1 Mbit/s" } } })) }),
      sbi("PCF", "AFAPP", "201 Created (app-session 54)", { id: "qos-201", iface: "N5 (Npcf)", path: ["PCF", "SCP", "AFAPP"], dt: 0,
        desc: "L'application reçoit l'adresse de sa session : elle s'en servira pour la modifier ou la supprimer. La réponse arrive avant que le gNodeB ait reçu l'ordre : elle dit « accordé », pas « en place ».",
        params: { HTTP2: { ":status": "201", "location": "http://172.22.0.27:7777/npcf-policyauthorization/v1/app-sessions/54" } }, variants: SANS_REGLE({ omit: true }) }),
      st("SMF", "UPF", "PFCP Session Modification Request", { id: "qos-pfcp", iface: "N4 (PFCP)", proto: "PFCP", stack: "UDP 8805 / PFCP (TS 29.244)", dt: 1,
        desc: "Le SMF installe le flux dans l'UPF : règles de détection pour les filtres de l'application, et règle de QoS qui marque ses paquets (QFI) et applique le débit.",
        params: { PFCP: { "Create PDR": "descendant et montant, filtres « permit out 17 from 10.45.0.1 5004 to … 5004 »", "Create QER": "QFI du flux vidéo, GBR DL 2 Mbit/s, UL 500 kbit/s" } }, variants: ACCORDE_SEUL }),
      sbi("SMF", "AMF", "Namf_Communication_N1N2MessageTransfer", { iface: "SBI indirect (SCP)", path: ["SMF", "SCP", "AMF"], dt: 0,
        desc: "Le SMF demande à l'AMF de transmettre au gNodeB la modification de la session (message NGAP joint au corps HTTP/2, en multipart) et au terminal la commande NAS correspondante.",
        params: { HTTP2: { ":method": "POST", ":path": "/namf-comm/v1/ue-contexts/" + SUPI + "/n1-n2-messages", "content-type": "multipart/related" }, "Parties jointes": { "N2": "PDUSessionResourceModifyRequestTransfer", "N1": "PDU SESSION MODIFICATION COMMAND (5GSM)" } }, variants: ACCORDE_SEUL }),
      st("AMF", "GNB", "NGAP PDUSessionResourceModifyRequest", { id: "qos-ngap", iface: "N2 (NGAP)", proto: "NGAP", stack: "SCTP / NGAP (TS 38.413)", dt: 2,
        desc: "Le gNodeB reçoit le nouveau flux à réserver sur la radio : 7 à 9 ms après la demande de l'application (mesures du TP, dix essais par DNN).",
        params: { NGAP: { "QosFlowAddOrModifyRequestItem": "fiveQI 2", "guaranteedFlowBitRateDL": "2000000 bits/s", "guaranteedFlowBitRateUL": "500000 bits/s", "NAS-PDU": "PDU SESSION MODIFICATION COMMAND" } },
        variants: Object.assign(SANS_REGLE({ omit: true }), AVEC_REGLES({ params: { NGAP: { "QosFlowAddOrModifyRequestItem": "fiveQI 2", "guaranteedFlowBitRateDL": "3000000 bits/s", "guaranteedFlowBitRateUL": "1000000 bits/s" } } })) }),
      st("GNB", "UE_A", "RRC : flux vidéo garanti", { iface: "NR-Uu", proto: "RRC", stack: "RRC (simulé par UERANSIM)", dt: 2,
        desc: "Le gNodeB associe le nouveau flux à une ressource radio et transmet la commande NAS au terminal. UERANSIM simule cette étape sans ordonnanceur radio réel : le banc vérifie la chaîne de signalisation, pas le débit sur l'air.",
        params: { RRC: { "Flux": "QFI du flux vidéo, 5QI 2 (GBR)", "Commande NAS": "PDU SESSION MODIFICATION COMMAND → COMPLETE" } }, variants: ACCORDE_SEUL }),
      sbi("AFAPP", "PCF", "Npcf_PolicyAuthorization_Delete (POST /app-sessions/54/delete)", { id: "qos-fin", iface: "N5 (Npcf)", path: ["AFAPP", "SCP", "PCF"], dt: 5072,
        desc: "La séance vidéo est finie : l'application supprime sa session. La même chaîne retire le flux (PCF → SMF → UPF et gNodeB). Une application qui oublie cette étape garde des ressources réservées : à surveiller en exploitation.",
        params: { HTTP2: { ":method": "POST", ":path": "/npcf-policyauthorization/v1/app-sessions/54/delete", "Réponse": "204 No Content" } }, variants: ACCORDE_SEUL }),
    ],
  });

  /* =================================================================
   * 3. CE QUE LIVRE UN SBA OUVERT
   * ================================================================= */
  SIM.workflows.push({
    id: "5g-srv-sba-ouvert", gen: "5G", topo: "5G-SRV", category: "Banc de services",
    title: "API du SBA — découverte, clé K d'un abonné et vecteur 5G-AKA obtenus sans authentification (puis avec TLS mutuel et OAuth2)",
    description: "Un programme branché sur le réseau du cœur (sba.sh) interroge les fonctions en HTTP/2 : la NRF filtre la découverte d'après le type de fonction déclaré, mais rien ne vérifie ce type ; l'UDR rend la clé K et l'OPc d'un abonné ; l'AUSF fabrique un vecteur d'authentification pour qui le demande, en 4 ms. Variante : TLS mutuel et OAuth2, mis en place au module M15, refusent ces requêtes. Valeurs de la capture de référence du TP M19.",
    nodes: ["OUTIL", "NRF", "UDR", "AUSF", "SCP", "UDM"],
    steps: [
      sbi("OUTIL", "NRF", "Nnrf_NFDiscovery (UDM, demandeur AF)", { id: "sba-disc-af", iface: "Réseau du cœur", dt: 0,
        desc: "Le programme cherche l'UDM en se déclarant AF.",
        params: { HTTP2: { ":method": "GET", ":path": "/nnrf-disc/v1/nf-instances?target-nf-type=UDM&requester-nf-type=AF" } },
        variants: PROTEGE({ proto: "TLS", stack: "TLS 1.3 (RFC 8446) / TCP 7777", msg: "TLS ClientHello vers la NRF", desc: "Le programme tente une connexion. La NRF exige TLS et un certificat client signé par l'autorité de l'opérateur.", params: { TLS: { "ClientHello": "TLS 1.3", "CertificateRequest de la NRF": "certificat client exigé" } } }) }),
      sbi("NRF", "OUTIL", "200 OK (nfInstances: [])", { iface: "Réseau du cœur", dt: 2,
        desc: "Liste vide : le profil de l'UDM n'autorise pas le type AF (allowedNfTypes). Ce filtre suppose que le demandeur dit vrai.",
        params: { HTTP2: { ":status": "200" }, "SearchResult": { "nfInstances": "[]" } },
        variants: PROTEGE({ proto: "TLS", stack: "TLS 1.3 / TCP 7777", msg: "Alerte TLS certificate_required", desc: "Sans certificat, la NRF coupe la poignée de main : aucune requête HTTP n'est lue.", params: { TLS: { "Alerte": "certificate_required (116)", "Requête HTTP/2": "jamais reçue" } } }) }),
      sbi("OUTIL", "NRF", "Nnrf_NFDiscovery (UDM, demandeur AMF)", { id: "sba-disc-amf", iface: "Réseau du cœur", dt: 300,
        desc: "Même requête, en se déclarant AMF.",
        params: { HTTP2: { ":method": "GET", ":path": "/nnrf-disc/v1/nf-instances?target-nf-type=UDM&requester-nf-type=AMF" } }, variants: OUVERT_SEUL }),
      sbi("NRF", "OUTIL", "200 OK (UDM 172.22.0.13)", { iface: "Réseau du cœur", dt: 2,
        desc: "Il suffit de se dire AMF pour obtenir l'adresse de l'UDM : la NRF ne demande aucune preuve.",
        params: { HTTP2: { ":status": "200" }, "SearchResult": { "nfInstances": "UDM 172.22.0.13:7777 — nudm-ueau, nudm-uecm, nudm-sdm" } }, variants: OUVERT_SEUL }),
      sbi("OUTIL", "UDR", "Nudr_DataRepository GET …/authentication-subscription", { id: "sba-cle", iface: "Réseau du cœur", dt: 300,
        desc: "Le programme lit directement dans l'UDR les données d'authentification d'un abonné.",
        params: { HTTP2: { ":method": "GET", ":path": "/nudr-dr/v1/subscription-data/" + SUPI + "/authentication-data/authentication-subscription" } },
        variants: PROTEGE({ proto: "TLS", stack: "TLS 1.3 / TCP 7777", msg: "TLS vers l'UDR : refusé", desc: "Même sort à l'UDR. Et un programme muni d'un certificat devrait encore présenter un jeton OAuth2 de la bonne portée (nudr-dr), délivré par la NRF à la seule UDM.", params: { TLS: { "Alerte": "certificate_required (116)" }, "OAuth2 (si TLS passait)": "jeton exigé, portée nudr-dr, audience UDR" } }) }),
      sbi("UDR", "OUTIL", "200 OK (clé K et OPc en clair)", { iface: "Réseau du cœur", dt: 2,
        desc: "Malgré leur nom (enc…), la clé K de la carte SIM et l'OPc sont en clair. Avec elles, on peut cloner la carte de l'abonné et calculer ses clés de session. Réponse en 2 ms.",
        params: { HTTP2: { ":status": "200" }, "AuthenticationSubscription": { "authenticationMethod": "5G_AKA", "encPermanentKey (K)": "8baf473f… (32 chiffres hexadécimaux, masquée ici)", "encOpcKey (OPc)": "8e27b6af… (masquée)", "sequenceNumber.sqn": "000000000401" } }, variants: OUVERT_SEUL }),
      sbi("OUTIL", "AUSF", "Nausf_UEAuthentication_Authenticate (SUCI nul)", { id: "sba-ausf", iface: "Réseau du cœur", dt: 1194,
        desc: "Après avoir découvert l'AUSF (en se disant AMF), le programme lui demande d'authentifier un abonné, comme le ferait une AMF. Le SUCI utilise le schéma nul : l'IMSI y est en clair.",
        params: { HTTP2: { ":method": "POST", ":path": "/nausf-auth/v1/ue-authentications" }, "AuthenticationInfo": { "supiOrSuci": "suci-0-001-01-0000-0-0-1234567895 (schéma 0 : nul)", "servingNetworkName": "5G:mnc001.mcc001.3gppnetwork.org" } },
        variants: PROTEGE({ proto: "TLS", stack: "TLS 1.3 / TCP 7777", msg: "TLS vers l'AUSF : refusé", desc: "Refusé de la même façon.", params: { TLS: { "Alerte": "certificate_required (116)" } } }) }),
      sbi("AUSF", "UDM", "Nudm_UEAuthentication_Get (generate-auth-data)", { iface: "SBI indirect (SCP)", path: ["AUSF", "SCP", "UDM"], dt: 0,
        desc: "L'AUSF demande un vecteur à l'UDM, par le SCP.",
        params: { HTTP2: { ":method": "POST", ":path": "/nudm-ueau/v1/suci-0-001-01-0000-0-0-1234567895/security-information/generate-auth-data" } }, variants: OUVERT_SEUL }),
      sbi("UDM", "UDR", "Nudr GET …/authentication-subscription", { iface: "SBI indirect (SCP)", path: ["UDM", "SCP", "UDR"], dt: 1,
        desc: "L'UDM lit K, OPc et SQN de l'abonné dans l'UDR, puis calcule le vecteur.",
        params: { HTTP2: { ":method": "GET", ":path": "/nudr-dr/v1/subscription-data/" + SUPI + "/authentication-data/authentication-subscription" } }, variants: OUVERT_SEUL }),
      sbi("UDR", "UDM", "200 OK", { iface: "SBI indirect (SCP)", path: ["UDR", "SCP", "UDM"], dt: 2,
        desc: "Données d'authentification rendues ; l'UDM fabrique le vecteur 5G HE AV.", params: { HTTP2: { ":status": "200" } }, variants: OUVERT_SEUL }),
      sbi("AUSF", "OUTIL", "201 Created (vecteur 5G-AKA)", { id: "sba-vecteur", iface: "Réseau du cœur", dt: 1,
        desc: "Le programme obtient RAND, AUTN et HXRES* : de quoi jouer un faux réseau auprès du terminal de l'abonné. 4 ms pour toute la chaîne (programme → AUSF → SCP → UDM → UDR et retour).",
        params: { HTTP2: { ":status": "201", "location": "/nausf-auth/v1/ue-authentications/…" }, "UEAuthenticationCtx": { "authType": "5G_AKA", "5gAuthData": "rand, autn, hxresStar", "_links": "5g-aka : …/5g-aka-confirmation" } }, variants: OUVERT_SEUL }),
      self("OUTIL", "Bilan : ce que livre ce SBA", "Sur le banc, tout programme qui atteint le port 7777 lit l'annuaire, les clés des abonnés et obtient des vecteurs d'authentification. Les protections (TLS mutuel, OAuth2, segmentation, SUCI chiffré) sont l'objet du module M15.",
        { id: "sba-bilan", dt: 1, params: { "Obtenu sans authentification": { "Annuaire et adresses des fonctions": "oui (en se disant AMF)", "Clé K et OPc d'un abonné": "oui", "Vecteur 5G-AKA": "oui", "QoS pour n'importe quel abonné": "oui (voir le call flow N5)" }, "À retenir": "le banc est fait pour tester : ne l'exposez jamais tel quel" },
          variants: PROTEGE({ desc: "Avec TLS mutuel et OAuth2 (M15), aucune de ces requêtes n'atteint une API : la poignée de main échoue faute de certificat. Une fonction légitime présente en plus un jeton OAuth2 de portée limitée.", params: { "Avec TLS mutuel et OAuth2": { "Annuaire": "refusé (TLS)", "Clé K": "refusée (TLS)", "Vecteur 5G-AKA": "refusé (TLS)" }, "Reste à faire": "segmentation du réseau du cœur, SUCI chiffré (M15)" } }) }),
    ],
  });
})();
