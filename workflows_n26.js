/* =====================================================================
 * workflows_n26.js — Interfonctionnement 5GS ↔ EPS (interface N26)
 * Handover 5GS → EPS en connexion (avec ou sans N26), mobilité au repos
 * EPS → 5GS (avec ou sans N26), handover EPS → 5GS en connexion.
 * Références : TS 23.501 §5.17.2 (interfonctionnement avec l'EPC),
 *              TS 23.502 §4.11.1.2.1 (handover 5GS → EPS, N26),
 *              §4.11.1.2.2 (handover EPS → 5GS, N26),
 *              §4.11.1.3.3 (mobilité au repos EPS → 5GS, N26),
 *              §4.11.2.2 / 4.11.2.3 (mobilité sans N26),
 *              TS 29.274 (GTPv2-C sur N26), TS 33.501 §8.5 (correspondance
 *              des contextes de sécurité), TS 24.501 / 24.301 (NAS).
 * Le UE est en mode « single-registration » : il n'est enregistré que dans
 * un seul système à la fois. Topologie « 5G » (gNodeB, eNodeB, AMF, MME,
 * S-GW, SMF+PGW-C, UPF+PGW-U, UDM / HSS).
 * ===================================================================== */
(function () {
  "use strict";
  const SIM = (window.SIM = window.SIM || { topologies: {}, workflows: [], tps: [], nodeInfo: {}, ifaceInfo: {} });
  const st = (from, to, msg, o = {}) => Object.assign({ from, to, msg }, o);
  const self = (node, msg, desc, o = {}) => Object.assign({ from: node, to: node, msg, proto: "INTERNAL", iface: "Traitement interne", desc }, o);
  const sbi = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ proto: "HTTP2", stack: "HTTP/2 / TLS / TCP — SBI (JSON)" }, o));
  const n26 = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ iface: "N26", proto: "GTPC", stack: "UDP 2123 / GTPv2-C (TS 29.274)" }, o));
  const s11 = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ iface: "S11", proto: "GTPC", stack: "UDP 2123 / GTPv2-C (TS 29.274)" }, o));
  const s5 = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ iface: "S5-C", proto: "GTPC", stack: "UDP 2123 / GTPv2-C (TS 29.274)" }, o));
  const ngap = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ iface: "N2 (NGAP)", proto: "NGAP", stack: "SCTP / NGAP (TS 38.413)" }, o));
  const s1ap = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ iface: "S1-MME", proto: "S1AP", stack: "SCTP / S1AP (TS 36.413)" }, o));
  const pfcp = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ iface: "N4 (PFCP)", proto: "PFCP", stack: "UDP 8805 / PFCP (TS 29.244)" }, o));
  const dia = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ iface: "S6a", proto: "DIAMETER", stack: "SCTP / Diameter S6a (TS 29.272)" }, o));
  const nas5 = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ iface: from === "UE" ? "NR-Uu / N2" : "N2 / NR-Uu", proto: "NAS-5GMM",
    stack: from === "UE" ? "RRC / NGAP Uplink NAS Transport / 5GMM (TS 24.501)" : "NGAP Downlink NAS Transport / RRC / 5GMM (TS 24.501)",
    path: from === "UE" ? ["UE", "GNB", to] : [from, "GNB", "UE"] }, o));
  const emm = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ iface: "LTE-Uu / S1-MME", proto: "NAS-EMM", stack: "RRC / S1AP / EMM (TS 24.301)",
    path: from === "UE" ? ["UE", "ENB", to] : [from, "ENB", "UE"] }, o));

  const IMSI = "001010123456789", SUPI = "imsi-001010123456789";
  const UE_IP = "10.45.0.12";
  const PGWC = "10.100.0.31";
  const SMF_FQDN = "smf01.5gc.mnc001.mcc001.3gppnetwork.org";
  const GUTI4 = "001-01 / MMEGI 0x8001 / MMEC 0x01 / M-TMSI 0x6E21F0A4";
  const GUTI5_MAP = "001-01 / AMF Region 0x80 / Set 0x004 / Pointer 1 / 5G-TMSI 0x6E21F0A4 (mappé depuis le GUTI EPS)";
  const GUTI5 = "001-01 / AMF Region 0x01 / Set 0x001 / Pointer 0 / 5G-TMSI 0xC0A80188";
  const DL = ["DN", "UPF", "SGW", "ENB", "UE"];

  /* ---------------- Variante ---------------- */
  SIM.variantes = Object.assign(SIM.variantes || {}, {
    "Interface N26": { libelle: "Interface AMF ↔ MME", options: ["Avec N26", "Sans N26"], defaut: "Avec N26" },
  });
  const AVEC_SEUL = { "Sans N26": { omit: true } };   // étape présente seulement avec N26
  const SANS_SEUL = { "Avec N26": { omit: true } };   // étape présente seulement sans N26
  const SANS = (o) => ({ "Sans N26": o });

  /* =================================================================
   * 1. Handover 5GS → EPS en connexion (avec ou sans N26)
   * ================================================================= */
  SIM.workflows.push({
    id: "5g-iwk-ho-5g4g", gen: "5G", topo: "5G", category: "Interfonctionnement 4G / 5G",
    title: "Handover 5GS → EPS en connexion — avec N26 (sans coupure) ou sans N26 (redirection et Attach « handover »)",
    description: "Le UE télécharge en 5G et sort de la couverture NR. Avec N26, l'AMF prépare le handover chez la MME (Forward Relocation) : la PDU Session devient une connexion PDN, ancrée au même SMF+PGW-C et au même UPF+PGW-U, avec la même adresse IP, et les données en transit sont réacheminées. Sans N26, le gNodeB ne peut que relâcher le UE vers le LTE : le UE fait un Attach avec une demande de connexion PDN de type « handover », la MME trouve le SMF+PGW-C dans le HSS+UDM et l'adresse IP est conservée, mais au prix d'une coupure et de paquets perdus.",
    nodes: ["UE", "GNB", "ENB", "AMF", "MME", "SGW", "UDM", "SMF", "UPF", "DN"],
    steps: [
      self("UE", "Contexte : téléchargement en 5G, interfonctionnement annoncé", "Le UE est enregistré en 5GS. À l'établissement, le SMF+PGW-C a attribué à la PDU Session un EBI (identifiant de bearer EPS) et s'est enregistré à l'UDM avec son FQDN de PGW-C : ces deux informations servent au passage en EPS.",
        { id: "iwk1-ctx", params: { UE: { "PDU Session": "PSI 1, DNN internet, S-NSSAI SST 1, IPv4 " + UE_IP, "EBI attribué": "5 (QFI 1 → bearer par défaut QCI 9)", "Mode": "single-registration" },
          "Registration Accept (rappel)": { "5GS network feature support": "IWK N26 = 1 (interfonctionnement avec N26)" }, UDM: { "UeContextInSmfData": "PDU Session 1, DNN internet, SMF " + SMF_FQDN + ", PGW-C FQDN pgw01" } },
          variants: SANS({ desc: "Le UE est enregistré en 5GS, mais l'opérateur n'a pas déployé N26 : le réseau l'a annoncé au UE. Le SMF+PGW-C s'est enregistré à l'UDM avec son FQDN de PGW-C, que la MME retrouvera dans le profil (HSS+UDM).",
            params: { UE: { "PDU Session": "PSI 1, DNN internet, S-NSSAI SST 1, IPv4 " + UE_IP, "Mode": "single-registration" }, "Registration Accept (rappel)": { "5GS network feature support": "IWK N26 = 0 → interworking without N26" }, UDM: { "UeContextInSmfData": "PDU Session 1, DNN internet, PGW-C FQDN pgw01.epc.mnc001.mcc001.3gppnetwork.org" } } }) }),
      self("GNB", "gNodeB : couverture NR insuffisante", "Les mesures du UE (événement B2 : NR sous un seuil, LTE au-dessus d'un autre) montrent qu'une cellule LTE voisine est meilleure. Avec N26, le gNodeB peut faire un vrai handover inter-système.",
        { id: "iwk1-mes", params: { gNodeB: { "Mesure NR (RSRP)": "−118 dBm", "Mesure LTE (RSRP)": "−95 dBm, eNodeB 0x01A2B, PCI 211", "Décision": "Handover vers l'E-UTRAN" } },
          variants: SANS({ desc: "Une cellule LTE voisine est meilleure, mais sans N26 aucun handover inter-système n'est possible : le gNodeB va relâcher le UE en le redirigeant vers la fréquence LTE.", params: { gNodeB: { "Mesure NR (RSRP)": "−118 dBm", "Mesure LTE (RSRP)": "−95 dBm, EARFCN 1300", "Décision": "RRC Release avec redirection (pas de handover)" } } }) }),

      // ---- Avec N26 : préparation ----
      ngap("GNB", "AMF", "NGAP HANDOVER REQUIRED", { id: "iwk1-hreq", desc: "Le gNodeB demande un handover vers le LTE.",
        params: { NGAP: { "Procedure Code": "12 (HandoverPreparation)", "Handover Type": "fivegs-to-eps", "Cause": "radioNetwork : handover-desirable-for-radio-reasons", "Target ID": "Global eNB ID 0x01A2B, TAI 001-01-0x1A2B", "Source to Target Transparent Container": "conteneur E-UTRAN (capacités radio du UE)" } }, variants: AVEC_SEUL }),
      self("AMF", "AMF : cible E-UTRAN → choix de la MME", "La cible est une cellule LTE : l'AMF cherche la MME qui sert ce TAI par une requête DNS et passera par N26.",
        { id: "iwk1-mme", params: { AMF: { "Requête DNS": "tac-lb2B.tac-hb1A.tac.epc.mnc001.mcc001.3gppnetwork.org (S-NAPTR, x-3gpp-mme:x-gn / x-s10)", "MME choisie": "mme01, 10.60.0.11 (N26)" } }, variants: AVEC_SEUL }),
      sbi("AMF", "SMF", "Nsmf_PDUSession_Context (retrieve, format EPS)", { iface: "N11 (Nsmf)", desc: "L'AMF demande au SMF+PGW-C l'équivalent EPS de la PDU Session (connexion PDN).",
        params: { HTTP2: { ":method": "POST", ":path": "/nsmf-pdusession/v1/sm-contexts/smc-0001/retrieve" }, "SmContextRetrieveData": { "targetMmeCap": "nonIpSupported : false", "smContextType": "EPS_PDN_CONNECTION" } }, variants: AVEC_SEUL }),
      sbi("SMF", "AMF", "200 OK (contexte EPS)", { iface: "N11 (Nsmf)", desc: "Contexte de la connexion PDN, préparé par le PGW-C.",
        params: { HTTP2: { ":status": "200" }, "SmContextRetrievedData (EPS)": { "APN": "internet", "PDN Type": "IPv4, PAA " + UE_IP, "Bearer par défaut": "EBI 5, QCI 9, ARP 8", "APN-AMBR": "100 / 200 Mbit/s", "PGW S5/S8 F-TEID (C)": PGWC + " / TEID 0x0000C105" } }, variants: AVEC_SEUL }),
      n26("AMF", "MME", "GTPv2 FORWARD RELOCATION REQUEST", { id: "iwk1-frr", desc: "L'AMF transmet à la MME le contexte de mobilité et la connexion PDN. Le contexte de sécurité est « mappé » : la clé K'ASME est dérivée de KAMF, sans nouvelle authentification.",
        params: { GTPv2: { "Message Type": "133 (Forward Relocation Request)", "IMSI": IMSI, "Sender F-TEID (N26)": "AMF 10.70.0.5 / TEID 0x00A0F001", "MM Context": "EPS security context mappé : K'ASME = KDF(KAMF, compteur NAS montant), eKSI mappé, algorithmes EEA2 / EIA2", "PDN Connections": "APN internet, EBI 5, PGW-C = SMF+PGW-C " + PGWC, "Target Identification": "eNB 0x01A2B, TAI 001-01-0x1A2B", "F-Container": "Source to Target Transparent Container", "Indication": "Direct Forwarding non possible (pas de lien gNodeB ↔ eNodeB)" } }, variants: AVEC_SEUL }),
      s11("MME", "SGW", "GTPv2 CREATE SESSION REQUEST", { desc: "La MME choisit un S-GW ; la session reste ancrée au SMF+PGW-C.",
        params: { GTPv2: { "Message Type": "32", "IMSI": IMSI, "RAT Type": "EUTRAN", "Bearer Contexts": "EBI 5", "PGW S5/S8 F-TEID (C)": PGWC + " / 0x0000C105", "Indication": "Handover Indication = 0 (handover avec N26 : pas un Attach)" } }, variants: AVEC_SEUL }),
      s11("SGW", "MME", "GTPv2 CREATE SESSION RESPONSE", { desc: "Le S-GW fournit son adresse S1-U.",
        params: { GTPv2: { "Message Type": "33", "Cause": "16 – Request accepted", "S1-U SGW F-TEID": "10.50.0.2 / TEID 0x0000B605" } }, variants: AVEC_SEUL }),
      s1ap("MME", "ENB", "S1AP HANDOVER REQUEST", { desc: "Réservation des ressources dans l'eNodeB cible.",
        params: { S1AP: { "Procedure Code": "1 (HandoverResourceAllocation)", "Handover Type": "FiveGStoEPS", "E-RABs To Be Setup": "E-RAB 5, QCI 9, S1-U SGW 10.50.0.2 / 0x0000B605", "Security Context": "KeNB dérivée de K'ASME, NCC 2", "Source to Target Transparent Container": "transmis tel quel" } }, variants: AVEC_SEUL }),
      s1ap("ENB", "MME", "S1AP HANDOVER REQUEST ACKNOWLEDGE", { desc: "Ressources réservées ; la commande RRC destinée au UE est jointe.",
        params: { S1AP: { "E-RABs Admitted List": "E-RAB 5, DL F-TEID eNB 10.30.0.7 / 0x00E00005, DL Forwarding F-TEID 0x00E10005", "Target to Source Transparent Container": "RRCConnectionReconfiguration (mobilityControlInfo, PCI 211, C-RNTI 0x4A21)" } }, variants: AVEC_SEUL }),
      s11("MME", "SGW", "GTPv2 CREATE INDIRECT DATA FORWARDING TUNNEL REQUEST / RESPONSE", { desc: "Pas de lien direct entre le gNodeB et l'eNodeB : les données en transit passeront par l'UPF et le S-GW (réacheminement indirect).",
        params: { GTPv2: { "Message Type": "166 / 167", "Bearer Contexts": "EBI 5 : eNB DL Forwarding F-TEID 10.30.0.7 / 0x00E10005", "Réponse": "SGW Forwarding F-TEID 10.50.0.2 / 0x0000F605" } }, variants: AVEC_SEUL }),
      n26("MME", "AMF", "GTPv2 FORWARD RELOCATION RESPONSE", { desc: "La préparation est terminée côté EPS.",
        params: { GTPv2: { "Message Type": "134", "Cause": "16 – Request accepted", "List of Set-up Bearers": "EBI 5", "S1-U Data Forwarding": "SGW 10.50.0.2 / 0x0000F605", "F-Container": "Target to Source Transparent Container" } }, variants: AVEC_SEUL }),
      sbi("AMF", "SMF", "Nsmf_PDUSession_UpdateSMContext (tunnel de réacheminement)", { iface: "N11 (Nsmf)", desc: "Le SMF fait créer dans l'UPF le tunnel qui réachemine les paquets descendants vers le S-GW.",
        params: { HTTP2: { ":method": "POST", ":path": "/nsmf-pdusession/v1/sm-contexts/smc-0001/modify" }, "SmContextUpdateData": { "hoState": "PREPARED", "dataForwarding": "true", "forwardingFTeid": "SGW 10.50.0.2 / 0x0000F605" } }, variants: AVEC_SEUL }),
      pfcp("SMF", "UPF", "PFCP SESSION MODIFICATION REQUEST (réacheminement)", { desc: "Un FAR supplémentaire envoie les paquets reçus du gNodeB vers le S-GW.",
        params: { PFCP: { "Message Type": "52", "Create PDR": "paquets réacheminés depuis le gNodeB (N3)", "Create FAR": "Outer Header Creation GTP-U → 10.50.0.2 / 0x0000F605" } }, variants: AVEC_SEUL }),
      ngap("AMF", "GNB", "NGAP HANDOVER COMMAND", { desc: "Ordre de handover pour le gNodeB source, avec le tunnel de réacheminement.",
        params: { NGAP: { "Handover Type": "fivegs-to-eps", "PDU Session Resource Handover List": "PSI 1 : réacheminement vers l'UPF", "Target to Source Transparent Container": "commande RRC E-UTRA" } }, variants: AVEC_SEUL }),
      st("GNB", "UE", "RRC MOBILITY FROM NR COMMAND", { iface: "NR-Uu", proto: "RRC", stack: "RRC (TS 38.331)", desc: "Le UE bascule vers la cellule LTE.",
        params: { RRC: { "targetRAT-Type": "eutra", "targetRAT-MessageContainer": "RRCConnectionReconfiguration (mobilityControlInfo, PCI 211)", "nas-SecurityParamFromNR": "4 bits de poids faible du compteur NAS descendant" } }, variants: AVEC_SEUL }),
      st("GNB", "ENB", "Données en transit réacheminées (indirect)", { iface: "N3 / S1-U (GTP-U)", proto: "GTPU", stack: "GTP-U", path: ["GNB", "UPF", "SGW", "ENB"], desc: "Les paquets descendants reçus par le gNodeB pendant la bascule repartent vers l'eNodeB par l'UPF et le S-GW : aucun paquet n'est perdu.",
        params: { "GTP-U": { "Chemin": "gNodeB → UPF → S-GW (0x0000F605) → eNodeB (0x00E10005)", "Marqueur de fin": "End Marker envoyé à la fin" } }, variants: AVEC_SEUL }),
      st("UE", "ENB", "RRC CONNECTION RECONFIGURATION COMPLETE", { iface: "LTE-Uu", proto: "RRC", stack: "RRC (TS 36.331)", desc: "Le UE est arrivé sur la cellule LTE.", params: { RRC: { "Message": "Handover Complete", "C-RNTI": "0x4A21" } }, variants: AVEC_SEUL }),
      s1ap("ENB", "MME", "S1AP HANDOVER NOTIFY", { desc: "L'eNodeB confirme l'arrivée du UE.", params: { S1AP: { "TAI": "001-01-0x1A2B", "EUTRAN-CGI": "001-01-0x01A2B301" } }, variants: AVEC_SEUL }),
      n26("MME", "AMF", "GTPv2 FORWARD RELOCATION COMPLETE NOTIFICATION / ACKNOWLEDGE", { desc: "L'AMF apprend que le UE a quitté la 5G ; elle déclenche la libération du contexte NG dans le gNodeB.", params: { GTPv2: { "Message Type": "135 / 136", "Cause": "16 – Request accepted" } }, variants: AVEC_SEUL }),
      s11("MME", "SGW", "GTPv2 MODIFY BEARER REQUEST", { desc: "La MME donne au S-GW l'adresse S1-U de l'eNodeB.", params: { GTPv2: { "Message Type": "34", "Bearer Contexts": "EBI 5, S1-U eNB F-TEID 10.30.0.7 / 0x00E00005" } }, variants: AVEC_SEUL }),
      s5("SGW", "SMF", "GTPv2 MODIFY BEARER REQUEST (S5)", { desc: "Le SMF+PGW-C apprend que la session passe désormais par un S-GW, en LTE.", params: { GTPv2: { "Message Type": "34", "RAT Type": "EUTRAN", "S5/S8-U SGW F-TEID": "10.50.0.3 / 0x0000B705" } }, variants: AVEC_SEUL }),
      pfcp("SMF", "UPF", "PFCP SESSION MODIFICATION REQUEST (bascule N3 → S5-U)", { id: "iwk1-switch", desc: "Le chemin descendant bascule du tunnel N3 (gNodeB) vers le tunnel S5-U (S-GW). L'adresse IP du UE et l'UPF d'ancrage ne changent pas.",
        params: { PFCP: { "Message Type": "52", "Update FAR (DL)": "Outer Header Creation → S-GW 10.50.0.3 / 0x0000B705, interface S5/S8-U", "Remove FAR": "réacheminement (après l'End Marker)" } }, variants: AVEC_SEUL }),
      s5("SMF", "SGW", "GTPv2 MODIFY BEARER RESPONSE (S5 puis S11)", { path: ["SMF", "SGW", "MME"], iface: "S5-C / S11", desc: "Le chemin complet passe par le LTE.", params: { GTPv2: { "Message Type": "35", "Cause": "16 – Request accepted" } }, variants: AVEC_SEUL }),

      // ---- Sans N26 : redirection puis Attach « handover » ----
      st("GNB", "UE", "RRC RELEASE (redirection vers l'E-UTRA)", { id: "iwk1-redir", iface: "NR-Uu", proto: "RRC", stack: "RRC (TS 38.331)", desc: "Le gNodeB coupe la connexion radio et indique au UE la fréquence LTE à utiliser. Les paquets descendants en transit sont perdus.",
        params: { RRC: { "Message": "RRCRelease", "redirectedCarrierInfo": "eutra : EARFCN 1300", "Cause (NGAP qui suit)": "radioNetwork : redirection" } }, variants: SANS_SEUL }),
      ngap("GNB", "AMF", "NGAP UE CONTEXT RELEASE REQUEST / COMMAND / COMPLETE", { desc: "Le contexte NG du UE est libéré ; l'AMF demande au SMF de désactiver le tunnel N3. La PDU Session existe toujours dans le SMF+PGW-C.",
        params: { NGAP: { "Cause": "radioNetwork : redirection", "PDU Session Resource List": "PSI 1 (plan usager désactivé)" } }, variants: SANS_SEUL }),
      self("UE", "UE : interworking without N26 → Attach avec « handover »", "Le UE a appris à l'enregistrement que le réseau fonctionne sans N26. Arrivé en LTE, il ne fait pas de TAU (la MME ne pourrait pas récupérer son contexte) : il fait un Attach et demande que la PDU Session soit transférée en connexion PDN.",
        { params: { UE: { "Indication reçue": "interworking without N26", "Procédure": "Attach, PDN Connectivity Request de type handover", "APN": "internet (DNN de la PDU Session 1)" } }, variants: SANS_SEUL }),
      emm("UE", "MME", "ATTACH REQUEST [PDN CONNECTIVITY REQUEST — request type handover]", { id: "iwk1-attach", desc: "Le UE s'identifie avec le GUTI mappé et demande la reprise de la session internet.",
        params: { "NAS-EMM": { "EPS attach type": "EPS attach", "EPS mobile identity": "GUTI mappé depuis le 5G-GUTI", "UE network capability": "N1 mode supporté" }, "NAS-ESM": { "Message": "PDN Connectivity Request", "Request type": "handover (2)", "APN": "internet", "PDN type": "IPv4" } }, variants: SANS_SEUL }),
      dia("MME", "UDM", "DIAMETER AIR / AIA + authentification EPS-AKA", { desc: "La MME n'a aucun contexte du UE : elle obtient un vecteur EPS du HSS+UDM et authentifie le UE (Authentication puis Security Mode Command en NAS).",
        params: { Diameter: { "Command-Code": "318 (AIR / AIA)", "User-Name": IMSI, "Result-Code": "2001 DIAMETER_SUCCESS", "E-UTRAN-Vector": "RAND, XRES, AUTN, KASME" } }, variants: SANS_SEUL }),
      dia("MME", "UDM", "DIAMETER ULR (Update-Location-Request)", { desc: "La MME s'enregistre auprès du HSS+UDM.",
        params: { Diameter: { "Command-Code": "316 (ULR)", "User-Name": IMSI, "RAT-Type": "EUTRAN", "ULR-Flags": "S6a/S6d indicator, Initial-Attach-Indicator" } }, variants: SANS_SEUL }),
      sbi("UDM", "AMF", "Nudm_UECM_DeregistrationNotification (5GS → EPS)", { iface: "N8 (Nudm)", desc: "Le HSS+UDM avertit l'AMF que le UE est désormais servi par une MME : l'AMF supprime son contexte.",
        params: { HTTP2: { ":method": "POST", ":path": "{deregCallbackUri}" }, "DeregistrationData": { "deregReason": "5GS_TO_EPS_MOBILITY", "accessType": "3GPP_ACCESS" } }, variants: SANS_SEUL }),
      dia("UDM", "MME", "DIAMETER ULA — APN internet avec l'identité du SMF+PGW-C", { id: "iwk1-ula", desc: "Point clé de l'interfonctionnement sans N26 : le profil indique, pour l'APN internet, le PGW-C en service (enregistré par le SMF+PGW-C dans l'UDM). La MME pourra rejoindre la même ancre.",
        params: { Diameter: { "Result-Code": "2001 DIAMETER_SUCCESS", "APN-Configuration": "internet, QCI 9, APN-AMBR 100 / 200 Mbit/s", "MIP6-Agent-Info": "pgw01.epc.mnc001.mcc001.3gppnetwork.org (SMF+PGW-C en service)", "PDN-GW-Allocation-Type": "DYNAMIC" } }, variants: SANS_SEUL }),
      s11("MME", "SGW", "GTPv2 CREATE SESSION REQUEST (Handover Indication)", { desc: "Request type handover : la MME n'interroge pas le DNS, elle utilise le PGW-C donné par le HSS+UDM et positionne l'indicateur de handover.",
        params: { GTPv2: { "Message Type": "32", "IMSI": IMSI, "APN": "internet", "PGW S5/S8 address": "pgw01 → " + PGWC, "Indication": "HI = 1 (Handover Indication)", "Bearer Contexts": "EBI 5, QCI 9" } }, variants: SANS_SEUL }),
      s5("SGW", "SMF", "GTPv2 CREATE SESSION REQUEST (S5, Handover Indication)", { desc: "Le SMF+PGW-C reconnaît la PDU Session existante (même IMSI, même APN / DNN).",
        params: { GTPv2: { "Message Type": "32", "Indication": "HI = 1", "RAT Type": "EUTRAN", "S5/S8-U SGW F-TEID": "10.50.0.3 / 0x0000B705" } }, variants: SANS_SEUL }),
      self("SMF", "SMF+PGW-C : la PDU Session devient une connexion PDN", "Avec l'indicateur de handover, le SMF+PGW-C ne crée pas de nouvelle session : il conserve l'adresse IP et transforme la PDU Session en connexion PDN (QFI 1 → EBI 5).",
        { id: "iwk1-ancre", params: { "SMF+PGW-C": { "Session": "PSI 1 → connexion PDN internet", "PAA": UE_IP + " (inchangée)", "QoS": "5QI 9 → QCI 9" } }, variants: SANS_SEUL }),
      pfcp("SMF", "UPF", "PFCP SESSION MODIFICATION REQUEST (vers S5-U)", { desc: "Le chemin descendant passe sur le tunnel S5-U du S-GW.",
        params: { PFCP: { "Message Type": "52", "Update FAR (DL)": "Outer Header Creation → S-GW 10.50.0.3 / 0x0000B705" } }, variants: SANS_SEUL }),
      s5("SMF", "SGW", "GTPv2 CREATE SESSION RESPONSE (S5 puis S11)", { path: ["SMF", "SGW", "MME"], iface: "S5-C / S11", desc: "La même adresse IP est rendue au UE.",
        params: { GTPv2: { "Message Type": "33", "Cause": "16 – Request accepted", "PAA": UE_IP, "APN Restriction": "0" } }, variants: SANS_SEUL }),
      s1ap("MME", "ENB", "S1AP INITIAL CONTEXT SETUP [ATTACH ACCEPT + ACTIVATE DEFAULT EPS BEARER]", { desc: "Le bearer par défaut est créé ; le UE retrouve son adresse.",
        params: { S1AP: { "E-RAB To Be Setup": "E-RAB 5, QCI 9" }, "NAS-EMM": { "Message": "Attach Accept", "GUTI": GUTI4 }, "NAS-ESM": { "Message": "Activate Default EPS Bearer Context Request", "PDN address": UE_IP } }, variants: SANS_SEUL }),
      emm("UE", "MME", "ATTACH COMPLETE + MODIFY BEARER (S11 / S5)", { desc: "Le UE confirme ; la MME donne au S-GW l'adresse de l'eNodeB. Le plan usager est rétabli.",
        params: { "NAS-EMM": { "Message": "Attach Complete" }, GTPv2: { "Modify Bearer Request": "S1-U eNB F-TEID 10.30.0.7 / 0x00E00005" } }, variants: SANS_SEUL }),

      // ---- Commun ----
      st("DN", "UE", "Données descendantes en LTE (même adresse IP)", { id: "iwk1-data", iface: "N6 / S5-U / S1-U", proto: "GTPU", stack: "IP / GTP-U", path: DL, desc: "Le téléchargement continue sans coupure perceptible : même ancre, même adresse IP, et les paquets en transit ont été réacheminés.",
        params: { "Plan usager": { "Chemin": "DN → UPF+PGW-U → S-GW → eNodeB → UE", "Adresse du UE": UE_IP, "Interruption": "quelques dizaines de ms, aucun paquet perdu" } },
        variants: SANS({ desc: "Le téléchargement reprend avec la même adresse IP (les connexions TCP survivent), mais après une coupure de l'ordre de la seconde et avec des paquets perdus pendant la redirection et l'Attach.", params: { "Plan usager": { "Chemin": "DN → UPF+PGW-U → S-GW → eNodeB → UE", "Adresse du UE": UE_IP, "Interruption": "≈ 1 s (Release, resélection, Attach), paquets perdus" } } }) }),
      emm("UE", "MME", "TRACKING AREA UPDATE REQUEST / ACCEPT / COMPLETE", { desc: "Après le handover, le UE met à jour sa zone de suivi en EPS et reçoit un GUTI EPS.",
        params: { "NAS-EMM": { "EPS update type": "TA updating", "Old GUTI": "GUTI mappé depuis le 5G-GUTI", "Nouveau GUTI": GUTI4 } }, variants: AVEC_SEUL }),
      dia("MME", "UDM", "DIAMETER ULR / ULA (single registration)", { desc: "La MME s'enregistre auprès du HSS+UDM, qui avertit l'AMF (Nudm_UECM_DeregistrationNotification) : le UE n'est enregistré que dans un système à la fois.",
        params: { Diameter: { "Command-Code": "316", "ULR-Flags": "S6a/S6d indicator, Single-Registration-Indication", "Result-Code": "2001" }, UDM: { "Notification à l'AMF": "deregReason 5GS_TO_EPS_MOBILITY" } }, variants: AVEC_SEUL }),
      self("AMF", "Bilan : avec N26", "Le UE est passé en LTE en restant connecté. N26 a permis de transférer la sécurité (pas de nouvelle authentification) et les sessions (même ancre, même IP), et de réacheminer les données.",
        { params: { "Avec N26": { "Coupure": "quelques dizaines de ms", "Authentification": "non (contexte mappé)", "Adresse IP": "conservée", "Paquets perdus": "aucun (réacheminement indirect)" } },
          variants: SANS({ msg: "Bilan : sans N26", desc: "Le UE est passé en LTE après une redirection et un Attach complet. Le HSS+UDM a permis de retrouver le SMF+PGW-C, donc de garder l'adresse IP, mais il a fallu une nouvelle authentification et des paquets ont été perdus.",
            params: { "Sans N26": { "Coupure": "≈ 1 s", "Authentification": "oui (Attach)", "Adresse IP": "conservée (PGW-C trouvé dans le HSS+UDM)", "Paquets perdus": "oui", "Intérêt": "pas d'interface entre l'AMF et la MME (fournisseurs différents, déploiement simplifié)" } } }) }),
    ],
  });

  /* =================================================================
   * 2. Mobilité au repos EPS → 5GS (avec ou sans N26)
   * ================================================================= */
  SIM.workflows.push({
    id: "5g-iwk-idle-4g5g", gen: "5G", topo: "5G", category: "Interfonctionnement 4G / 5G",
    title: "Mobilité au repos EPS → 5GS — Registration avec Context Request sur N26, ou sans N26 (« existing PDU Session »)",
    description: "Le UE au repos en LTE resélectionne une cellule NR. Avec N26, il fait une Mobility Registration Update avec un 5G-GUTI mappé : l'AMF récupère son contexte chez la MME (Context Request / Response) et chaque connexion PDN devient une PDU Session, sans nouvelle authentification. Sans N26, l'AMF ne peut rien récupérer : elle authentifie le UE comme à un enregistrement initial, puis le UE redemande chaque session avec l'indication « existing PDU Session » ; le SMF+PGW-C, trouvé dans l'UDM, conserve l'adresse IP et libère le côté EPS.",
    nodes: ["UE", "GNB", "ENB", "AMF", "MME", "SGW", "AUSF", "UDM", "SMF", "UPF"],
    steps: [
      self("UE", "Contexte : au repos en LTE, sessions préparées pour la 5G", "Le UE est enregistré en EPS. À l'établissement de la connexion PDN, le SMF+PGW-C lui a donné dans l'ePCO les paramètres 5G correspondants (PDU Session ID, S-NSSAI, règles QoS) : la session pourra passer en 5GS.",
        { id: "iwk2-ctx", params: { UE: { "État": "EMM-REGISTERED, ECM-IDLE", "GUTI EPS": GUTI4, "Connexion PDN": "internet, EBI 5, IPv4 " + UE_IP }, "ePCO (rappel)": { "PDU Session ID": "1", "S-NSSAI": "SST 1", "Session-AMBR": "100 / 200 Mbit/s" } } }),
      self("UE", "UE : resélection d'une cellule NR", "La cellule NR est meilleure ; son TAI n'appartient pas à la liste reçue en EPS : le UE doit s'enregistrer en 5GS.",
        { params: { UE: { "Cellule NR": "NCI 0x000A1B2C1, TAC 0x000101", "Mode N1": "activé" } } }),
      nas5("UE", "AMF", "REGISTRATION REQUEST (mobility registration updating, depuis l'EPS)", { id: "iwk2-reg", desc: "Le UE présente un 5G-GUTI mappé depuis son GUTI EPS et joint le TAU Request protégé par le contexte EPS, pour que l'AMF puisse le faire vérifier par la MME.",
        params: { "NAS-5GMM": { "5GS registration type": "mobility registration updating", "5GS mobile identity": GUTI5_MAP, "UE status": "S1 mode : enregistré (EMM-REGISTERED)", "EPS NAS message container": "TAU Request complet, protégé en intégrité (contexte EPS)", "PDU session status": "PSI 1 actif (mappé depuis EBI 5)" } },
        variants: SANS({ desc: "Le UE présente le 5G-GUTI mappé. Sans N26, l'AMF ne pourra pas le traduire en contexte : elle traitera la demande comme un enregistrement initial." }) }),
      self("AMF", "AMF : GUTI mappé → MME servante", "Le 5G-GUTI mappé contient l'identité de la MME (MMEGI → AMF Region / Set, MMEC → Pointer). L'AMF la joint par N26.",
        { params: { AMF: { "MMEGI 0x8001 / MMEC 0x01": "mme01.mmec01.mmegi8001.mme.epc.mnc001.mcc001.3gppnetwork.org", "Adresse N26": "10.60.0.11" } }, variants: AVEC_SEUL }),
      n26("AMF", "MME", "GTPv2 CONTEXT REQUEST", { id: "iwk2-ctxreq", desc: "L'AMF demande le contexte du UE et transmet le TAU Request pour que la MME en vérifie l'intégrité.",
        params: { GTPv2: { "Message Type": "130 (Context Request)", "GUTI": GUTI4, "Complete TAU Request message": "joint (vérification de l'intégrité par la MME)", "Sender F-TEID (N26)": "AMF 10.70.0.5 / 0x00A0F002", "RAT Type": "NR" } }, variants: AVEC_SEUL }),
      n26("MME", "AMF", "GTPv2 CONTEXT RESPONSE", { id: "iwk2-ctxrsp", desc: "Intégrité vérifiée : la MME livre le contexte de sécurité EPS et les connexions PDN, avec l'adresse de leur PGW-C (le SMF).",
        params: { GTPv2: { "Message Type": "131 (Context Response)", "Cause": "16 – Request accepted", "IMSI": IMSI, "MM Context": "EPS security context (KASME, eKSI, compteurs NAS)", "PDN Connections": "internet, EBI 5, QCI 9, PGW-C " + PGWC + " / 0x0000C105, PAA " + UE_IP } }, variants: AVEC_SEUL }),
      self("AMF", "AMF : contexte de sécurité mappé", "L'AMF dérive KAMF' de KASME (TS 33.501 §8.5) : pas de nouvelle authentification. Elle peut aussi décider d'en faire une, selon la politique de l'opérateur.",
        { params: { AMF: { "KAMF'": "KDF(KASME, compteur NAS montant)", "ngKSI": "mappé depuis eKSI", "Authentification": "non nécessaire" } }, variants: AVEC_SEUL }),
      sbi("AMF", "SMF", "Nsmf_PDUSession_CreateSMContext (connexion PDN EPS)", { desc: "Pour chaque connexion PDN, l'AMF crée le contexte SM auprès du SMF+PGW-C qui l'ancre déjà.",
        params: { HTTP2: { ":method": "POST", ":path": "/nsmf-pdusession/v1/sm-contexts" }, "SmContextCreateData": { "supi": SUPI, "pduSessionId": "1", "epsBearerId": "5", "pgwS8cFteid": PGWC + " / 0x0000C105", "ratType": "NR", "anType": "3GPP_ACCESS" } }, variants: AVEC_SEUL }),
      sbi("SMF", "AMF", "201 Created (contexte SM)", { desc: "La PDU Session existe côté 5GS ; le plan usager sera activé au prochain Service Request.",
        params: { HTTP2: { ":status": "201", "location": ".../sm-contexts/smc-0007" }, "SmContextCreatedData": { "pduSessionId": "1", "sNssai": "SST 1", "upCnxState": "DEACTIVATED" } }, variants: AVEC_SEUL }),
      n26("AMF", "MME", "GTPv2 CONTEXT ACKNOWLEDGE", { desc: "L'AMF confirme : la MME garde le contexte jusqu'à l'annulation par le HSS+UDM.", params: { GTPv2: { "Message Type": "132", "Cause": "16 – Request accepted" } }, variants: AVEC_SEUL }),

      // ---- Sans N26 : enregistrement initial ----
      nas5("AMF", "UE", "IDENTITY REQUEST / RESPONSE (SUCI)", { desc: "L'AMF ne connaît pas le GUTI mappé et ne peut pas interroger la MME : elle demande l'identité chiffrée du UE.",
        params: { "NAS-5GMM": { "Identity type": "SUCI", "Réponse": "suci-0-001-01-0000-1-1-…" } }, variants: SANS_SEUL }),
      sbi("AMF", "AUSF", "Authentification 5G-AKA (AUSF / UDM)", { iface: "N12 (Nausf)", desc: "Authentification complète, comme à un enregistrement initial (vecteur 5G HE AV de l'UDM, RES* vérifié par l'AUSF), puis Security Mode Command en NAS.",
        params: { HTTP2: { ":method": "POST", ":path": "/nausf-auth/v1/ue-authentications" }, "AuthenticationInfo": { "supiOrSuci": "suci-0-001-01-…", "servingNetworkName": "5G:mnc001.mcc001.3gppnetwork.org" } }, variants: SANS_SEUL }),

      // ---- Commun : UDM ----
      sbi("AMF", "UDM", "Nudm_UECM_Registration (amf-3gpp-access)", { desc: "L'AMF s'enregistre comme AMF servante.",
        params: { HTTP2: { ":method": "PUT", ":path": "/nudm-uecm/v1/" + SUPI + "/registrations/amf-3gpp-access" }, "Amf3GppAccessRegistration": { "amfInstanceId": "amf01", "ratType": "NR", "initialRegistrationInd": "false" } },
        variants: SANS({ params: { HTTP2: { ":method": "PUT", ":path": "/nudm-uecm/v1/" + SUPI + "/registrations/amf-3gpp-access" }, "Amf3GppAccessRegistration": { "amfInstanceId": "amf01", "ratType": "NR", "initialRegistrationInd": "true" } } }) }),
      dia("UDM", "MME", "DIAMETER CLR (Cancel-Location-Request)", { desc: "Le HSS+UDM efface l'enregistrement de la MME. Avec N26, la MME libère le S-GW sans toucher au PGW-C (la session continue en 5GS).",
        params: { Diameter: { "Command-Code": "317 (CLR)", "User-Name": IMSI, "Cancellation-Type": "MME_UPDATE_PROCEDURE (0)" }, "Suite (S11)": { "Delete Session Request": "Operation Indication = 0 : le PGW-C garde la session" } }, variants: AVEC_SEUL }),
      sbi("AMF", "UDM", "Nudm_SDM_Get (am-data, smf-select-data, ue-context-in-smf-data)", { id: "iwk2-sdm", desc: "L'AMF lit le profil. Sans N26, la donnée « UE context in SMF » est essentielle : elle indique quel SMF+PGW-C ancre la session internet.",
        params: { HTTP2: { ":method": "GET", ":path": "/nudm-sdm/v2/" + SUPI + "?dataset-names=AM,SMF_SEL,UEC_SMF" }, "UeContextInSmfData": { "pduSessions": "1 : dnn internet, smfInstanceId smf01, plmnId 001-01" } } }),
      nas5("AMF", "UE", "REGISTRATION ACCEPT", { id: "iwk2-acc", desc: "Le UE est enregistré en 5GS ; la PDU Session 1 est active côté réseau.",
        params: { "NAS-5GMM": { "5GS registration result": "3GPP access", "5G-GUTI": GUTI5, "TAI list": "001-01-0x000101, 0x000102", "Allowed NSSAI": "SST 1", "PDU session status": "PSI 1 actif", "5GS network feature support": "IWK N26 = 1" } },
        variants: SANS({ desc: "Le UE est enregistré en 5GS, mais aucune session n'a été transférée : il doit les redemander une à une.", params: { "NAS-5GMM": { "5GS registration result": "3GPP access", "5G-GUTI": GUTI5, "Allowed NSSAI": "SST 1", "PDU session status": "aucune", "5GS network feature support": "IWK N26 = 0 (interworking without N26)" } } }) }),
      nas5("UE", "AMF", "REGISTRATION COMPLETE", { desc: "Le UE accuse réception du 5G-GUTI.", params: { "NAS-5GMM": { "Message": "Registration Complete" } } }),

      // ---- Sans N26 : PDU Session « existing » ----
      st("UE", "AMF", "UL NAS TRANSPORT [PDU SESSION ESTABLISHMENT REQUEST — existing PDU Session]", { id: "iwk2-exist", iface: "NR-Uu / N2", proto: "NAS-5GSM", stack: "RRC / NGAP / 5GMM UL NAS Transport / 5GSM (TS 24.501)", path: ["UE", "GNB", "AMF"], desc: "Le UE redemande la session internet en indiquant qu'elle existe déjà en EPS, avec le PDU Session ID reçu dans l'ePCO.",
        params: { "NAS-5GMM": { "Request type": "existing PDU session (2)", "PDU session ID": "1", "DNN": "internet", "S-NSSAI": "SST 1" }, "NAS-5GSM": { "Message": "PDU Session Establishment Request", "PDU session type": "IPv4" } }, variants: SANS_SEUL }),
      sbi("AMF", "SMF", "Nsmf_PDUSession_CreateSMContext (EXISTING_PDU_SESSION)", { desc: "L'AMF choisit le SMF indiqué par l'UDM (et non un nouveau SMF) : c'est lui qui détient l'adresse IP.",
        params: { HTTP2: { ":method": "POST", ":path": "/nsmf-pdusession/v1/sm-contexts" }, "SmContextCreateData": { "supi": SUPI, "pduSessionId": "1", "dnn": "internet", "requestType": "EXISTING_PDU_SESSION", "smfInstanceId": "smf01 (UeContextInSmfData)" } }, variants: SANS_SEUL }),
      self("SMF", "SMF+PGW-C : la connexion PDN redevient une PDU Session", "Le SMF+PGW-C retrouve la connexion PDN du même abonné pour le même DNN : il garde l'adresse IP et prépare le plan usager 5G.",
        { params: { "SMF+PGW-C": { "Connexion PDN": "internet, EBI 5 → PSI 1", "Adresse IP": UE_IP + " (inchangée)", "Côté EPS": "à libérer" } }, variants: SANS_SEUL }),
      pfcp("SMF", "UPF", "PFCP SESSION MODIFICATION REQUEST (tunnel N3)", { desc: "L'UPF+PGW-U garde la session et prépare le tunnel N3 montant.",
        params: { PFCP: { "Message Type": "52", "Create PDR (UL)": "interface access, F-TEID N3 10.110.0.2 / 0x0000E007, QFI 1" } }, variants: SANS_SEUL }),
      ngap("AMF", "GNB", "NGAP PDU SESSION RESOURCE SETUP REQUEST [PDU SESSION ESTABLISHMENT ACCEPT]", { desc: "Le gNodeB crée le DRB ; le UE reçoit l'acceptation avec la même adresse IP.",
        params: { NGAP: { "PDU Session ID": "1", "QoS Flow": "QFI 1, 5QI 9", "UL NG-U UP TNL": "10.110.0.2 / 0x0000E007" }, "NAS-5GSM": { "Message": "PDU Session Establishment Accept", "PDU address": UE_IP } }, variants: SANS_SEUL }),
      s5("SMF", "SGW", "GTPv2 DELETE BEARER REQUEST (libération du côté EPS)", { path: ["SMF", "SGW", "MME"], iface: "S5-C / S11", desc: "La session a quitté l'EPS : le SMF+PGW-C fait libérer le bearer dans le S-GW et la MME (qui supprimera le contexte du UE).",
        params: { GTPv2: { "Message Type": "99", "Linked EBI": "5", "Motif": "connexion PDN transférée en 5GS (EPS → 5GS sans N26)" } }, variants: SANS_SEUL }),
      self("UE", "Bilan", "Avec N26, le passage EPS → 5GS au repos ne demande ni authentification ni nouvelle demande de session : la Registration suffit, et la session est réactivée au premier Service Request.",
        { params: { "Avec N26": { "Authentification": "non (contexte mappé)", "Sessions": "transférées par la Registration", "Échanges NAS": "Registration Request / Accept / Complete" } },
          variants: SANS({ desc: "Sans N26, il faut une authentification et une demande de session par connexion PDN. L'adresse IP est conservée grâce à l'UDM, qui sait quel SMF+PGW-C ancre chaque DNN.",
            params: { "Sans N26": { "Authentification": "oui", "Sessions": "redemandées une à une (existing PDU Session)", "Adresse IP": "conservée", "Point de défaillance": "UeContextInSmfData absent ou périmé dans l'UDM → nouvelle adresse IP" } } }) }),
    ],
  });

  /* =================================================================
   * 3. Handover EPS → 5GS en connexion (N26)
   * ================================================================= */
  SIM.workflows.push({
    id: "5g-iwk-ho-4g5g", gen: "5G", topo: "5G", category: "Interfonctionnement 4G / 5G",
    title: "Handover EPS → 5GS en connexion par N26 — Forward Relocation, création du contexte SM, bascule S5-U → N3",
    description: "Le UE en communication de données en LTE entre dans la couverture NR. L'eNodeB demande un handover vers un gNodeB ; la MME transmet le contexte à l'AMF par N26 (Forward Relocation Request). L'AMF fait créer le contexte SM par le SMF+PGW-C qui ancre déjà la connexion PDN, prépare le gNodeB, puis le UE bascule. Le plan usager passe du tunnel S5-U (S-GW) au tunnel N3 (gNodeB), sans changer d'adresse IP. Ce handover n'existe qu'avec N26.",
    nodes: ["UE", "ENB", "GNB", "MME", "AMF", "SGW", "UDM", "SMF", "UPF", "DN"],
    steps: [
      self("UE", "Contexte : données en LTE, couverture NR détectée", "Le UE est connecté en LTE (connexion PDN internet, EBI 5). Le réseau lui a donné les paramètres 5G correspondants dans l'ePCO ; le cœur annonce l'interfonctionnement par N26.",
        { params: { UE: { "État": "ECM-CONNECTED", "Connexion PDN": "internet, EBI 5, IPv4 " + UE_IP, "Paramètres 5G (ePCO)": "PSI 1, S-NSSAI SST 1" }, eNodeB: { "Mesure B1 (NR)": "−92 dBm, gNodeB 0x000A1B, PCI 512" } } }),
      s1ap("ENB", "MME", "S1AP HANDOVER REQUIRED", { id: "iwk3-hreq", desc: "L'eNodeB demande un handover vers une cellule NR.",
        params: { S1AP: { "Procedure Code": "0 (HandoverPreparation)", "Handover Type": "EPSto5GS", "Target ID": "Global gNB ID 0x000A1B, TAI 5GS 001-01-0x000101", "Cause": "radioNetwork : handover-desirable-for-radio-reason", "Source to Target Transparent Container": "conteneur NG-RAN" } } }),
      self("MME", "MME : cible 5GS → choix de l'AMF", "La cible est un gNodeB : la MME cherche l'AMF qui sert ce TAI 5GS (DNS) et la joint par N26.",
        { params: { MME: { "Requête DNS": "tac-lb01.tac-mb00.tac-hb00.tac.5gc.mnc001.mcc001.3gppnetwork.org (S-NAPTR, x-3gpp-amf:x-n26)", "AMF choisie": "amf01, 10.70.0.5" } } }),
      n26("MME", "AMF", "GTPv2 FORWARD RELOCATION REQUEST", { id: "iwk3-frr", desc: "La MME transmet le contexte de mobilité (sécurité EPS) et les connexions PDN, avec l'adresse de leur PGW-C.",
        params: { GTPv2: { "Message Type": "133", "IMSI": IMSI, "MM Context": "EPS security context (KASME, eKSI, compteur NAS montant)", "PDN Connections": "internet, EBI 5, QCI 9, PGW-C " + PGWC + " / 0x0000C105", "Target Identification": "gNB 0x000A1B, TAI 001-01-0x000101", "F-Container": "Source to Target Transparent Container" } } }),
      self("AMF", "AMF : contexte de sécurité mappé", "L'AMF dérive KAMF' de KASME (TS 33.501 §8.5.2), puis la clé du gNodeB (KgNB) : la sécurité est active dès l'arrivée en 5G, sans authentification.",
        { params: { AMF: { "KAMF'": "KDF(KASME, compteur NAS)", "KgNB": "dérivée de KAMF'", "ngKSI": "mappé depuis eKSI" } } }),
      sbi("AMF", "SMF", "Nsmf_PDUSession_CreateSMContext (préparation du handover)", { id: "iwk3-create", desc: "L'AMF demande au SMF+PGW-C de préparer la PDU Session correspondant à la connexion PDN.",
        params: { HTTP2: { ":method": "POST", ":path": "/nsmf-pdusession/v1/sm-contexts" }, "SmContextCreateData": { "supi": SUPI, "epsBearerId": "5", "pgwS8cFteid": PGWC + " / 0x0000C105", "hoState": "PREPARING", "targetId": "gNB 0x000A1B" } } }),
      pfcp("SMF", "UPF", "PFCP SESSION MODIFICATION REQUEST (tunnel N3 montant)", { desc: "L'UPF+PGW-U prépare le tunnel N3 qu'utilisera le gNodeB pour le trafic montant.",
        params: { PFCP: { "Message Type": "52", "Create PDR (UL)": "interface access, F-TEID N3 10.110.0.2 / 0x0000E005, QFI 1" } } }),
      sbi("SMF", "AMF", "201 Created (N2 SM Information)", { desc: "Le SMF fournit au gNodeB la description de la session : EBI 5 → QFI 1, 5QI 9.",
        params: { HTTP2: { ":status": "201" }, "n2SmInfo": "PDU Session Resource Setup Request Transfer : PSI 1, QoS Flow QFI 1 (5QI 9), UL NG-U 10.110.0.2 / 0x0000E005" } }),
      ngap("AMF", "GNB", "NGAP HANDOVER REQUEST", { desc: "Le gNodeB cible réserve les ressources.",
        params: { NGAP: { "Procedure Code": "13 (HandoverResourceAllocation)", "Handover Type": "eps-to-5gs", "PDU Session Resource Setup List": "PSI 1, QFI 1 (5QI 9), S-NSSAI SST 1", "Security Context": "KgNB, NCC 1", "Source to Target Transparent Container": "transmis tel quel" } } }),
      ngap("GNB", "AMF", "NGAP HANDOVER REQUEST ACKNOWLEDGE", { desc: "Ressources réservées ; la commande RRC destinée au UE est jointe.",
        params: { NGAP: { "PDU Session Resource Admitted List": "PSI 1 : DL NG-U gNB 10.120.0.5 / 0x00B00005", "Target to Source Transparent Container": "RRCReconfiguration (reconfigurationWithSync, PCI 512)" } } }),
      sbi("AMF", "SMF", "Nsmf_PDUSession_UpdateSMContext (hoState PREPARED)", { desc: "Le SMF enregistre l'adresse N3 du gNodeB (elle sera activée à l'arrivée du UE).",
        params: { HTTP2: { ":method": "POST", ":path": "/nsmf-pdusession/v1/sm-contexts/smc-0008/modify" }, "SmContextUpdateData": { "hoState": "PREPARED", "n2SmInfo": "DL NG-U 10.120.0.5 / 0x00B00005" } } }),
      n26("AMF", "MME", "GTPv2 FORWARD RELOCATION RESPONSE", { desc: "La préparation est terminée côté 5GS.",
        params: { GTPv2: { "Message Type": "134", "Cause": "16 – Request accepted", "F-Container": "Target to Source Transparent Container", "List of Set-up Bearers": "EBI 5" } } }),
      s1ap("MME", "ENB", "S1AP HANDOVER COMMAND", { desc: "Ordre de handover pour l'eNodeB source.", params: { S1AP: { "Handover Type": "EPSto5GS", "Target to Source Transparent Container": "commande RRC NR" } } }),
      st("ENB", "UE", "RRC MOBILITY FROM EUTRA COMMAND", { iface: "LTE-Uu", proto: "RRC", stack: "RRC (TS 36.331)", desc: "Le UE bascule vers la cellule NR.",
        params: { RRC: { "purpose": "handover", "targetRAT-Type": "nr", "targetRAT-MessageContainer": "RRCReconfiguration (reconfigurationWithSync, PCI 512)", "nas-SecurityParamFromEUTRA": "compteur NAS descendant" } } }),
      st("UE", "GNB", "RRC RECONFIGURATION COMPLETE", { iface: "NR-Uu", proto: "RRC", stack: "RRC (TS 38.331)", desc: "Le UE est arrivé en 5G.", params: { RRC: { "Message": "RRCReconfigurationComplete" } } }),
      ngap("GNB", "AMF", "NGAP HANDOVER NOTIFY", { desc: "Le gNodeB confirme l'arrivée du UE.", params: { NGAP: { "User Location Information": "NR CGI 001-01-0x000A1B2C1, TAI 001-01-0x000101" } } }),
      n26("AMF", "MME", "GTPv2 FORWARD RELOCATION COMPLETE NOTIFICATION / ACKNOWLEDGE", { desc: "La MME apprend que le UE a quitté le LTE ; elle libère l'eNodeB et le S-GW après une temporisation.", params: { GTPv2: { "Message Type": "135 / 136" } } }),
      sbi("AMF", "SMF", "Nsmf_PDUSession_UpdateSMContext (hoState COMPLETED)", { desc: "Le handover est terminé : le SMF bascule le plan usager.",
        params: { HTTP2: { ":method": "POST", ":path": "/nsmf-pdusession/v1/sm-contexts/smc-0008/modify" }, "SmContextUpdateData": { "hoState": "COMPLETED", "ratType": "NR" } } }),
      pfcp("SMF", "UPF", "PFCP SESSION MODIFICATION REQUEST (bascule S5-U → N3)", { id: "iwk3-switch", desc: "Le chemin descendant passe du tunnel S5-U (S-GW) au tunnel N3 du gNodeB. L'UPF+PGW-U envoie un End Marker sur l'ancien chemin.",
        params: { PFCP: { "Message Type": "52", "Update FAR (DL)": "Outer Header Creation → gNB 10.120.0.5 / 0x00B00005, interface access (N3)", "Apply Action": "End Marker vers le S-GW" } } }),
      st("DN", "UE", "Données descendantes en 5G (même adresse IP)", { iface: "N6 / N3", proto: "GTPU", stack: "IP / GTP-U (QFI 1)", path: ["DN", "UPF", "GNB", "UE"], desc: "Le téléchargement continue en NR : même UPF d'ancrage, même adresse IP.",
        params: { "Plan usager": { "Chemin": "DN → UPF+PGW-U → gNodeB → UE", "Adresse du UE": UE_IP, "QoS": "QCI 9 → 5QI 9 (QFI 1)" } } }),
      s11("MME", "SGW", "GTPv2 DELETE SESSION REQUEST / RESPONSE", { desc: "La MME libère le S-GW, sans supprimer la session dans le PGW-C (elle continue en 5GS).",
        params: { GTPv2: { "Message Type": "36 / 37", "Indication": "Operation Indication = 0 (pas de suppression au PGW-C)", "Cause": "16 – Request accepted" } } }),
      nas5("UE", "AMF", "REGISTRATION REQUEST / ACCEPT (mobility registration updating)", { desc: "Après le handover, le UE se met à jour en 5GS : l'AMF lui attribue un 5G-GUTI et s'enregistre à l'UDM ; le HSS+UDM annule l'enregistrement de la MME (CLR).",
        params: { "NAS-5GMM": { "5GS registration type": "mobility registration updating", "5G-GUTI attribué": GUTI5, "Allowed NSSAI": "SST 1" }, UDM: { "Nudm_UECM_Registration": "amf01", "Diameter CLR vers la MME": "Cancellation-Type MME_UPDATE_PROCEDURE" } } }),
    ],
  });
})();
