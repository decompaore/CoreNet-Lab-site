/* =====================================================================
 * workflows_roaming.js — Itinérance 5G, valeurs du TP réel (module M18)
 * Sécurité de l'interconnexion (N32 en clair, en TLS mutuel, faux SEPP) ;
 * Home Routed ou Local Breakout mesurés (le « trombone ») ; pannes de
 * l'interconnexion (lien IPX coupé, SEPP arrêté, accord d'itinérance retiré).
 * Valeurs reprises du TP réel (docs/tp-itinerance) : deux cœurs Open5GS v2.8,
 * réseau visité 999-70 (AMF .161, SMF .158, UPF .159, SEPP .160, service .162),
 * réseau nominal 001-01 (AUSF .132, UDM .133, SMF .138, UPF .139, SEPP .140,
 * service .142), UE srsUE (pool nominal 192.168.130.0/24, pool visité
 * 192.168.120.0/24), interconnexion simulée par tc netem.
 * Références : TS 33.501 §13 (SEPP, N32), TS 29.573 (N32-c, N32-f), TS 29.500
 *              §6.1.4.3 (routage par les SEPP), TS 23.501 §4.2.4 (architectures
 *              Home Routed et LBO), TS 23.502 §4.3.2.2.2, TS 24.501 §5.5.1.2.5
 *              (causes de refus), GSMA FS.36 / NG.113, UIT-T G.114.
 * ===================================================================== */
(function () {
  "use strict";
  const SIM = (window.SIM = window.SIM || { topologies: {}, workflows: [], tps: [], nodeInfo: {}, ifaceInfo: {} });
  const st = (from, to, msg, o = {}) => Object.assign({ from, to, msg }, o);
  const self = (node, msg, desc, o = {}) => Object.assign({ from: node, to: node, msg, proto: "INTERNAL", iface: "Traitement interne", desc }, o);
  const n32 = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ iface: "N32-f (IPX)", proto: "HTTP2", stack: "HTTP/2 / TLS 1.3 — N32-f entre SEPP (TS 29.573)" }, o));
  const nas5 = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ iface: from === "UE" ? "NR-Uu / N2" : "N2 / NR-Uu", proto: "NAS-5GMM", stack: "RRC / NGAP / 5GMM (TS 24.501)" }, o));
  const gtpu = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ proto: "GTPU", stack: "IP / GTP-U / UDP 2152" }, o));
  const via = (a, b) => [a, "VSEPP", "IPX", "HSEPP", b];

  const SUPI = "imsi-001011234567897", SUCI = "suci-0-001-01-0000-0-0-1234567897";
  const SEPP_V = "sepp.5gc.mnc070.mcc999.3gppnetwork.org", SEPP_H = "sepp.5gc.mnc001.mcc001.3gppnetwork.org";
  const SNN = "5G:mnc070.mcc999.3gppnetwork.org";

  /* ---------------- Variantes ---------------- */
  SIM.variantes = Object.assign(SIM.variantes || {}, {
    "Protection de N32": { libelle: "Protection de N32 entre les SEPP", options: ["TLS mutuel", "HTTP en clair", "Certificat intrus"], defaut: "TLS mutuel" },
    "Panne d'interconnexion": { libelle: "Panne d'interconnexion", options: ["Lien IPX coupé", "SEPP visité arrêté", "Accord d'itinérance retiré"], defaut: "Lien IPX coupé" },
    // « Itinérance data » (Home Routed / Local Breakout) est définie par workflows_itinerance.js
  });
  const CLAIR = (o) => ({ "HTTP en clair": o });
  const INTRUS = (o) => ({ "Certificat intrus": o });
  const TLS_SEUL = { "HTTP en clair": { omit: true }, "Certificat intrus": { omit: true } };
  const SAUF_INTRUS = { "Certificat intrus": { omit: true } };
  const INTRUS_SEUL = { "TLS mutuel": { omit: true }, "HTTP en clair": { omit: true } };
  const HR_SEUL = { "Local Breakout": { omit: true } };
  const LBO_SEUL = { "Home Routed": { omit: true } };
  const enLBO = (o) => ({ "Local Breakout": o });
  const SEPP_ARRETE = (o) => ({ "SEPP visité arrêté": o });
  const ACCORD = (o) => ({ "Accord d'itinérance retiré": o });

  /* =================================================================
   * TOPOLOGIE
   * ================================================================= */
  SIM.topologies["5G-ITN-TP"] = {
    label: "Itinérance 5G du TP réel : deux cœurs Open5GS (999-70 visité, 001-01 nominal) reliés par leurs SEPP",
    w: 1400, h: 520,
    zones: [
      { x0: 0, x1: 600, label: "Réseau visité · 999-70" },
      { x0: 600, x1: 780, label: "Interconnexion (IPX)", cls: "transit" },
      { x0: 780, x1: 1400, label: "Réseau nominal · 001-01" },
    ],
    nodes: {
      UE:    { label: "UE (srsUE)",       sub: "abonné 001-01",           x: 50,   y: 250, info: "UE" },
      GNB:   { label: "gNodeB (srsRAN)",  sub: "CU / DU · 172.22.0.1",    x: 170,  y: 250, info: "GNB" },
      VAMF:  { label: "AMF visitée",      sub: "172.22.0.161",            x: 330,  y: 110, info: "VAMF" },
      VSMF:  { label: "SMF visité",       sub: "V-SMF · .158",            x: 330,  y: 260, info: "VSMF" },
      VUPF:  { label: "UPF visité",       sub: "V-UPF · .159",            x: 330,  y: 410, info: "VUPF" },
      VAPP:  { label: "Service local",    sub: "pays visité · .162",      x: 500,  y: 470, info: "VAPP" },
      VSEPP: { label: "SEPP visité",      sub: ".160 · N32 7778 / 7779",  x: 510,  y: 180, info: "SEPP" },
      IPX:   { label: "IPX",              sub: "N32 + N9 (tc netem)",     x: 690,  y: 250, info: "IPX" },
      HSEPP: { label: "SEPP nominal",     sub: ".140",                    x: 870,  y: 180, info: "SEPP" },
      HAUSF: { label: "AUSF",             sub: "ausf.5gc… · .132",        x: 1040, y: 60,  info: "AUSF" },
      HUDM:  { label: "UDM",              sub: "udm.5gc… · .133",         x: 1220, y: 60,  info: "UDM" },
      HSMF:  { label: "SMF nominal",      sub: "H-SMF · .138",            x: 1040, y: 250, info: "SMF" },
      HUPF:  { label: "UPF nominal",      sub: "H-UPF · .139",            x: 1040, y: 410, info: "UPF" },
      HAPP:  { label: "Service nominal",  sub: "pays d'origine · .142",   x: 1220, y: 470, info: "HAPP" },
      SONDE: { label: "Supervision",      sub: "sonde + Prometheus",      x: 1240, y: 290, info: "SONDE" },
    },
    links: [
      { a: "UE", b: "GNB", iface: "NR-Uu" },
      { a: "GNB", b: "VAMF", iface: "N2 (NGAP)" },
      { a: "GNB", b: "VUPF", iface: "N3" },
      { a: "VAMF", b: "VSMF", iface: "N11 (Nsmf)" },
      { a: "VSMF", b: "VUPF", iface: "N4 (PFCP)" },
      { a: "VUPF", b: "VAPP", iface: "N6" },
      { a: "VAMF", b: "VSEPP", iface: "SBI → SEPP" },
      { a: "VSMF", b: "VSEPP", iface: "SBI → SEPP" },
      { a: "VSEPP", b: "IPX", iface: "N32" },
      { a: "IPX", b: "HSEPP", iface: "N32" },
      { a: "VUPF", b: "IPX", iface: "N9" },
      { a: "IPX", b: "HUPF", iface: "N9" },
      { a: "HSEPP", b: "HAUSF", iface: "SEPP → fonction" },
      { a: "HSEPP", b: "HUDM", iface: "SEPP → fonction" },
      { a: "HSEPP", b: "HSMF", iface: "SEPP → fonction" },
      { a: "HAUSF", b: "HUDM", iface: "N13 (Nudm)" },
      { a: "HSMF", b: "HUPF", iface: "N4 (PFCP)" },
      { a: "HUPF", b: "HAPP", iface: "N6" },
    ],
  };

  Object.assign(SIM.nodeInfo, {
    VAPP: { title: "Service du pays visité", text: "Un service installé dans le pays où se trouve l'abonné : site d'actualité local, serveur de jeu, passerelle de paiement, appel vers un numéro local. Dans le TP réel, un écho UDP et un serveur HTTP (172.22.0.162) qui renvoient aussi l'adresse d'où ils voient arriver le paquet : l'UPF de sortie.", specs: "TP réel M18 : v_app" },
    HAPP: { title: "Service du pays d'origine", text: "Un service installé chez l'opérateur nominal : messagerie d'entreprise, intranet, contenus réservés aux abonnés du pays. Dans le TP réel : 172.22.0.142, même programme que le service visité.", specs: "TP réel M18 : h_app" },
    SONDE: { title: "Supervision de l'itinérance", text: "Sonde qui mesure, depuis l'UE, l'aller-retour vers les deux services et constate par quel UPF le trafic sort ; elle suit aussi l'état de N32 (négocié, SEPP joignable, chiffrement) et compte les refus de l'AMF visitée par cause. Prometheus en tire onze alertes.", specs: "TP réel M18 : itinerance_export.py, port 9105" },
  });
  Object.assign(SIM.ifaceInfo, {
    "N32": "SEPP ↔ SEPP à travers l'IPX : N32-c (négociation de la sécurité, port 7778 dans le TP) et N32-f (requêtes SBI relayées, port 7779), en TLS de bout en bout ou avec PRINS (TS 29.573).",
    "N9": "UPF visité ↔ UPF nominal : tunnel GTP-U du trafic en Home Routed, à travers l'IPX. Il ne passe PAS par les SEPP.",
    "SEPP → fonction": "SEPP nominal ↔ AUSF, UDM, SMF nominaux : la requête reçue par N32-f est remise à la fonction visée (par le SCP nominal dans le TP), en HTTP sur le port 80.",
  });

  /* =================================================================
   * 1. SÉCURITÉ DE N32 : CE QUE VOIT L'IPX
   * ================================================================= */
  SIM.workflows.push({
    id: "5g-itn-n32", gen: "5G", topo: "5G-ITN-TP", category: "Itinérance internationale",
    title: "Itinérance 5G — sécurité de N32 : TLS mutuel entre SEPP, ce que lit un observateur de l'IPX, faux SEPP refusé",
    description: "Avant tout itinérant, les deux SEPP ouvrent N32 : connexion TLS (chacun vérifie le certificat de l'autre, signé par l'autorité de l'interconnexion et portant le nom 3GPP du SEPP), puis négociation N32-c. Ensuite, chaque requête du réseau visité vers le réseau nominal (authentification, profil, session) passe par N32-f. Variantes : N32 en HTTP clair, où l'IPX lit le SUPI et la clé K_SEAF, et un SEPP au certificat signé par une autre autorité, refusé.",
    nodes: ["UE", "GNB", "VAMF", "VSEPP", "IPX", "HSEPP", "HAUSF", "HUDM", "SONDE"],
    steps: [
      st("VSEPP", "HSEPP", "TLS 1.3 ClientHello (SNI " + SEPP_H + ", ALPN h2)", { id: "n32-hello", iface: "N32-c (IPX)", proto: "TLS", stack: "TCP 7778 / TLS 1.3", path: ["VSEPP", "IPX", "HSEPP"],
        desc: "Le SEPP visité ouvre N32-c vers le SEPP nominal. Le nom demandé (SNI) est le nom 3GPP du SEPP : c'est lui que le certificat doit porter.",
        params: { TLS: { "Version": "1.3", "SNI": SEPP_H, "ALPN": "h2, http/1.1" } },
        variants: CLAIR({ msg: "TCP 7778 — HTTP/2 sans TLS (h2c)", proto: "HTTP2", stack: "TCP 7778 / HTTP/2 en clair", desc: "Réglage « http » du TP : aucune poignée de main, aucun certificat. C'est le réglage des exemples d'Open5GS… et de trop de laboratoires.", params: { "Connexion": { "Chiffrement": "aucun", "Authentification du partenaire": "aucune (seule l'adresse IP le désigne)" } } }) }),
      st("HSEPP", "VSEPP", "ServerHello, Certificate, CertificateRequest", { id: "n32-cert", iface: "N32-c (IPX)", proto: "TLS", stack: "TLS 1.3", path: ["HSEPP", "IPX", "VSEPP"],
        desc: "Le SEPP nominal présente son certificat et demande celui du SEPP visité (TLS mutuel : verify_client).",
        params: { "Certificat du SEPP nominal": { "Sujet": "O = CoreNet Nominal 001-01, CN = " + SEPP_H, "subjectAltName": "DNS:" + SEPP_H, "Émetteur": "CA IPX CoreNet", "Suite retenue": "TLS_AES_256_GCM_SHA384" } },
        variants: Object.assign(CLAIR({ omit: true }), INTRUS({ msg: "ServerHello, Certificate (signé par « CA Intrus »)", desc: "Le SEPP « nominal » présente un certificat au bon nom, mais signé par une autre autorité : un faux SEPP, ou un partenaire dont l'autorité n'a pas été échangée.", params: { "Certificat présenté": { "CN": SEPP_H, "Émetteur": "CA Intrus" } } })) }),
      self("VSEPP", "SEPP visité : vérification du certificat", "La chaîne remonte à l'autorité de l'interconnexion (CA IPX CoreNet) et le nom correspond au SEPP demandé : le partenaire est authentifié. Le SEPP visité envoie à son tour son propre certificat.",
        { id: "n32-verif", params: { "Contrôles": { "Signature par CA IPX CoreNet": "✔", "Nom = SNI demandé": "✔", "Validité": "jusqu'en 2029 ✔" } },
          variants: Object.assign(CLAIR({ omit: true }), INTRUS({ msg: "SEPP visité : certificat REFUSÉ", desc: "L'autorité « CA Intrus » n'est pas dans la liste de confiance du SEPP visité : la connexion est fermée. De son côté, le SEPP nominal refuserait de même un client inconnu.", params: { "Journal v_sepp": "server certificate verification failed. CAfile: /tp-itinerance/pki/ca-ipx.crt", "Journal h_sepp (dans l'autre sens)": "client certificate verify error:num=20:unable to get local issuer certificate", "Suite": "« Retry establishment with Peer SEPP » toutes les 11 s" } })) }),
      st("VSEPP", "HSEPP", "N32-c POST /n32c-handshake/v1/exchange-capability", { id: "n32-c", iface: "N32-c (IPX)", proto: "HTTP2", stack: "HTTP/2 / TLS 1.3 — N32-c", path: ["VSEPP", "IPX", "HSEPP"],
        desc: "Les SEPP échangent leurs capacités et choisissent le mécanisme de protection de N32-f. Open5GS ne connaît que TLS.",
        params: { "SecNegotiateReqData": { "sender": SEPP_V, "supportedSecCapabilityList": "TLS", "plmnIdList": "999-70" }, "SecNegotiateRspData": { "sender": SEPP_H, "selectedSecCapability": "TLS" }, "Journal": "[" + SEPP_H + "] SEPP established" },
        variants: Object.assign(INTRUS({ omit: true }), CLAIR({ stack: "HTTP/2 en clair — N32-c", desc: "La négociation a lieu… et choisit « TLS » : le mécanisme prévu pour N32-f, alors que la connexion elle-même n'est pas chiffrée. Le nom de la capacité ne garantit rien ; seule la capture le montre." })) }),
      nas5("UE", "VAMF", "REGISTRATION REQUEST (SUCI)", { id: "n32-reg",
        desc: "L'abonné allume son téléphone dans le pays visité.", params: { "NAS-5GMM": { "5GS mobile identity": SUCI, "PLMN nominal": "001-01" } } }),
      n32("VAMF", "HAUSF", "POST /nausf-auth/v1/ue-authentications", { id: "n32-auth", path: via("VAMF", "HAUSF"),
        desc: "Première requête vers le réseau nominal : elle passe par N32-f (port 7779), dans la connexion protégée.",
        params: { "AuthenticationInfo": { "supiOrSuci": SUCI, "servingNetworkName": SNN }, "Vu par un observateur de l'IPX": "des enregistrements TLS « Application Data » : ni chemin, ni contenu" },
        variants: Object.assign(INTRUS({ omit: true }), CLAIR({ stack: "HTTP/2 en clair — N32-f", params: { "Vu par un observateur de l'IPX": { "chemin": "/nausf-auth/v1/ue-authentications", "supiOrSuci": SUCI, "servingNetworkName": SNN + " (où se trouve l'abonné)" } } })) }),
      n32("HAUSF", "VAMF", "200 OK 5g-aka-confirmation (SUPI, K_SEAF)", { id: "n32-kseaf", path: via("HAUSF", "VAMF").reverse(),
        desc: "Après la confirmation, le réseau nominal donne au réseau visité l'identité permanente et la clé d'ancrage dont il dérivera les clés NAS.",
        params: { "ConfirmationDataResponse": { "authResult": "AUTHENTICATION_SUCCESS", "supi": "(chiffré par TLS)", "kseaf": "(chiffré par TLS)" }, "Champs lisibles sur l'IPX (TP réel)": "0" },
        variants: Object.assign(INTRUS({ omit: true }), CLAIR({ stack: "HTTP/2 en clair — N32-f", desc: "Tout est lisible : un tiers sur l'interconnexion apprend l'identité de l'abonné, sa position (réseau visité) et la clé qui protège sa signalisation.", params: { "Lu dans la capture du TP réel": { "supi": SUPI, "kseaf": "e60ad518c1ca295d9b78f33423224314…", "ueIpv4Address (plus tard)": "192.168.130.2", "champs lisibles au total": "109" } } })) }),
      self("HAUSF", "Dans le réseau nominal : K_SEAF encore en clair", "N32 protège l'interconnexion, pas l'intérieur des réseaux : entre le SCP et l'AUSF nominaux (HTTP sur le port 80 dans le TP), la même clé reste lisible. Le chiffrement des interfaces internes est l'objet du TP M15.",
        { id: "n32-interne", params: { "TP réel": { "K_SEAF lisible sur N32 (TLS)": "non", "K_SEAF lisible SCP → AUSF nominal": "oui" } }, variants: TLS_SEUL }),
      nas5("VAMF", "UE", "REGISTRATION ACCEPT", { id: "n32-accept", desc: "L'abonné est enregistré en itinérance.", params: { "NAS-5GMM": { "5G-GUTI": "999-70, AMF région 2, set 1" } }, variants: SAUF_INTRUS }),
      self("VAMF", "AMF visitée : réseau nominal injoignable", "L'AMF n'obtient pas de réponse utile : sans N32, aucune requête ne peut partir vers le réseau nominal.",
        { id: "n32-500", params: { "Journal v_amf": "HTTP response error [500]" }, variants: INTRUS_SEUL }),
      nas5("VAMF", "UE", "REGISTRATION REJECT — cause #9 (UE identity cannot be derived by the network)", { id: "n32-rej9",
        desc: "Le refus ne dit rien du certificat : vu de l'abonné, c'est « le réseau ne me reconnaît pas ». Le diagnostic est dans les journaux des SEPP.",
        params: { "NAS-5GMM": { "5GMM cause": "#9" } }, variants: INTRUS_SEUL }),
      self("SONDE", "Supervision : état de N32", "La sonde lit le dernier état de chaque SEPP et teste le port N32-c ; elle publie aussi le chiffrement demandé.",
        { id: "n32-alerte", params: { "itin_n32_etabli": "1 / 1", "itin_n32_chiffre": "2 (TLS mutuel)", "Alertes": "aucune" },
          variants: Object.assign(CLAIR({ params: { "itin_n32_chiffre": "0", "Alerte": "N32EnClair (majeure) : SUPI, adresse IP de l'UE et K_SEAF lisibles sur l'interconnexion" } }),
            INTRUS({ params: { "itin_sepp_joignable": "1 (le port répond)", "itin_n32_etabli": "0", "Alertes": "N32NonEtabli + N32CertificatRefuse (critiques), puis RefusItinerance (cause 9)" } })) }),
    ],
  });

  /* =================================================================
   * 2. HOME ROUTED OU LOCAL BREAKOUT : LE TROMBONE MESURÉ
   * ================================================================= */
  SIM.workflows.push({
    id: "5g-itn-trombone", gen: "5G", topo: "5G-ITN-TP", category: "Itinérance internationale",
    title: "Itinérance 5G — Home Routed ou Local Breakout mesurés : le « trombone » vers un service du pays visité",
    description: "L'abonné en itinérance joint deux services : l'un dans son pays d'origine, l'autre dans le pays où il se trouve. En Home Routed (par défaut), sa session est ancrée chez l'opérateur nominal : tout son trafic traverse l'interconnexion, deux fois pour le service local. En Local Breakout (lboRoamingAllowed dans le profil, décision du réseau nominal), la session sort dans le pays visité. Mesures du TP réel avec 100 ms d'aller-retour entre les opérateurs, puis le piège du profil gardé en cache par l'AMF visitée.",
    nodes: ["UE", "GNB", "VAMF", "VSMF", "VUPF", "VAPP", "VSEPP", "IPX", "HSEPP", "HUDM", "HSMF", "HUPF", "HAPP", "SONDE"],
    steps: [
      n32("VAMF", "HUDM", "GET /nudm-sdm/v2/" + SUPI + "?dataset-names=AM,SMF_SEL", { id: "tr-profil", path: via("VAMF", "HUDM"),
        desc: "À l'enregistrement, l'AMF visitée lit le profil de l'abonné, dont le mode d'itinérance de chaque DNN.",
        params: { "SmfSelectionSubscriptionData": { "dnn": "internet", "lboRoamingAllowed": "false (ou absent)" }, "Base du réseau nominal (MongoDB)": "slice.session.lbo_roaming_allowed" },
        variants: enLBO({ params: { "SmfSelectionSubscriptionData": { "dnn": "internet", "lboRoamingAllowed": "true" }, "Commande du TP": "deployer-itinerance.sh mode lbo" } }) }),
      self("VAMF", "AMF visitée : choix du mode", "lboRoamingAllowed absent : Home Routed. L'AMF choisit un SMF visité (V-SMF) et découvre le SMF nominal (H-SMF) par les NRF des deux réseaux.",
        { id: "tr-choix", params: { "Journal v_amf": "Home-Routed Roaming(VPLMN) … Home-Routed Roaming(HPLMN)", "V-SMF": "smf.5gc.mnc070.mcc999 (.158)", "H-SMF": "smf.5gc.mnc001.mcc001 (.138)" },
          variants: enLBO({ desc: "Local Breakout : un seul SMF, celui du réseau visité, ancre la session.", params: { "Journal v_amf": "LBO[1] … V-SMF not discovered in NON-ROAMING OR LBO", "SMF": "smf.5gc.mnc070.mcc999 (.158)" } }) }),
      n32("VSMF", "HSMF", "POST /nsmf-pdusession/v1/pdu-sessions (N16)", { id: "tr-n16", path: via("VSMF", "HSMF"),
        desc: "Le SMF visité crée la session chez le SMF nominal, qui attribue l'adresse dans son pool et pilote l'UPF nominal.",
        params: { "PduSessionCreatedData": { "ueIpv4Address": "192.168.130.2 (pool nominal)", "hcnTunnelInfo": "UPF nominal 172.22.0.139" } }, variants: HR_SEUL }),
      n32("VSMF", "HUDM", "GET /nudm-sdm/v2/" + SUPI + "/sm-data", { id: "tr-smdata", path: via("VSMF", "HUDM"),
        desc: "En Local Breakout, le SMF visité gère seul la session ; il demande seulement au réseau nominal les données de session de l'abonné.",
        params: { "Adresse attribuée": "192.168.120.2 (pool visité)", "Requêtes N32-f de la capture (enregistrement + session)": "13 (contre 14 en Home Routed, dont nsmf-pdusession)" }, variants: LBO_SEUL }),
      gtpu("UE", "HAPP", "Vers le service du pays d'origine", { id: "tr-nominal", iface: "N3 ↔ N9 (IPX) ↔ N6", path: ["UE", "GNB", "VUPF", "IPX", "HUPF", "HAPP"],
        desc: "Un aller-retour à travers l'interconnexion : normal, le service est dans l'autre pays.",
        params: { "Mesure (TP réel, 100 ms entre opérateurs)": { "aller-retour médian": "148 ms", "pente": "1,1 ms par ms ajoutée entre opérateurs" } },
        variants: enLBO({ iface: "N3 ↔ N6 (visité) ↔ IPX", path: ["UE", "GNB", "VUPF", "IPX", "HAPP"], desc: "Le trafic sort dans le pays visité puis rejoint le service par l'interconnexion : un aller-retour, comme en Home Routed.", params: { "Mesure (TP réel, 100 ms entre opérateurs)": { "aller-retour médian": "148 ms", "pente": "0,9 ms par ms ajoutée" } } }) }),
      gtpu("UE", "VAPP", "Vers le service du pays visité — par le pays d'origine", { id: "tr-visite", iface: "N3 ↔ N9 ↔ N6 (nominal) ↔ IPX", path: ["UE", "GNB", "VUPF", "IPX", "HUPF", "IPX", "VAPP"],
        desc: "Le « trombone » : le paquet part dans le pays d'origine pour sortir par l'UPF nominal, puis revient dans le pays visité. Le service voit arriver le trafic depuis l'UPF nominal.",
        params: { "Mesure (TP réel, 100 ms entre opérateurs)": { "aller-retour médian": "243 ms", "pente": "2,1 ms par ms ajoutée : deux traversées", "500 ko téléchargés": "2,8 s", "UPF de sortie vu par le service": "172.22.0.139 (nominal)" }, "Limite pour la voix (300 ms)": "atteinte dès ≈ 122 ms entre opérateurs" },
        variants: enLBO({ msg: "Vers le service du pays visité — sortie locale", iface: "N3 ↔ N6 (visité)", path: ["UE", "GNB", "VUPF", "VAPP"], desc: "Le trafic sort par l'UPF visité : le service local ne dépend plus de l'interconnexion.", params: { "Mesure (TP réel, 100 ms entre opérateurs)": { "aller-retour médian": "48 ms", "pente": "−0,1 ms par ms ajoutée : aucune traversée", "500 ko téléchargés": "0,8 s", "UPF de sortie vu par le service": "172.22.0.159 (visité)" } } }) }),
      self("SONDE", "Supervision : le détour est détecté", "La sonde constate que le service local est atteint par l'UPF nominal et qu'il coûte nettement plus que le service nominal.",
        { id: "tr-alerte", params: { "itin_sortie_constatee{cible=visite,upf=h_upf}": "1", "Alertes": "DetourParLeReseauNominal (mineure, candidat au Local Breakout pour ce DNN) ; LatenceItineranceHorsBudget à 150 ms entre opérateurs" },
          variants: enLBO({ msg: "Supervision : sortie locale constatée", desc: "La sonde constate que le service local est atteint par l'UPF visité : pas de détour.", params: { "itin_sortie_constatee{cible=visite,upf=v_upf}": "1", "Alertes": "aucune" } }) }),
      self("HUDM", "Plus tard : le réseau nominal repasse l'abonné en Home Routed", "L'opérateur nominal retire le Local Breakout (accord commercial, interception légale…) et modifie la base. Rien n'est envoyé à l'AMF visitée qui a déjà le profil.",
        { id: "tr-cache", params: { "Base": "lbo_roaming_allowed = false", "Notification à l'AMF visitée (Nudm_SDM_Notification)": "aucune (Open5GS)" }, variants: LBO_SEUL }),
      nas5("UE", "VAMF", "REGISTRATION REQUEST, puis nouvelle session", { id: "tr-piege", path: ["UE", "GNB", "VAMF"],
        desc: "L'UE se réenregistre (« known UE by SUCI ») : l'AMF garde le profil reçu la première fois. La session reste en Local Breakout. Dans l'autre sens (Home Routed → Local Breakout), le changement est pris en compte : le piège est asymétrique.",
        params: { "Constaté dans le TP réel": { "Adresse de l'UE": "192.168.120.3 (pool visité : toujours Local Breakout)", "Remède": "relancer l'AMF et le SMF visités (deployer-itinerance.sh mode hr)", "Alerte": "ModeDeclareNonConstate (base HR, session LBO)" } }, variants: LBO_SEUL }),
    ],
  });

  /* =================================================================
   * 3. PANNES DE L'INTERCONNEXION
   * ================================================================= */
  SIM.workflows.push({
    id: "5g-itn-panne", gen: "5G", topo: "5G-ITN-TP", category: "Itinérance internationale",
    title: "Itinérance 5G — pannes de l'interconnexion : lien IPX coupé, SEPP arrêté, accord d'itinérance retiré",
    description: "Trois pannes qui se ressemblent vues de l'abonné (« pas de réseau » ou « plus de données ») mais n'ont ni la même cause, ni les mêmes effets, ni les mêmes remèdes. Le lien IPX coupé emporte N32 et N9 : en Home Routed, l'abonné perd tout. Le SEPP arrêté n'emporte que N32 : les sessions ouvertes continuent, les nouveaux enregistrements échouent. L'accord retiré est une décision du réseau visité : refus immédiat, sans aucun échange avec le réseau nominal.",
    nodes: ["UE", "GNB", "VAMF", "VUPF", "VAPP", "VSEPP", "IPX", "HSEPP", "HAUSF", "HUPF", "HAPP", "SONDE"],
    steps: [
      gtpu("UE", "HAPP", "Session Home Routed en cours", { id: "pa-avant", iface: "N3 ↔ N9 (IPX) ↔ N6", path: ["UE", "GNB", "VUPF", "IPX", "HUPF", "HAPP"],
        desc: "L'abonné (192.168.130.5) échange avec les deux services, 20 paquets par seconde chacun.", params: { "Mesure": { "aller-retour médian": "≈ 45 ms (radio srsRAN, sans distance)", "pertes": "0" } },
        variants: ACCORD({ omit: true }) }),
      self("IPX", "Lien IPX coupé pendant 20 s", "Plus rien ne passe entre les deux opérateurs : ni N32 (SEPP ↔ SEPP), ni N9 (UPF ↔ UPF).",
        { id: "pa-coupure", params: { "Commande du TP": "deployer-itinerance.sh coupure (tc netem loss 100 %), retablir 20 s plus tard", "Horodatage": "donnees/evenements.csv" },
          variants: Object.assign(SEPP_ARRETE({ from: "VSEPP", to: "VSEPP", msg: "SEPP visité arrêté", desc: "Le SEPP visité tombe (docker stop v_sepp). L'IPX, lui, fonctionne.", params: { "Commande du TP": "docker stop v_sepp" } }),
            ACCORD({ from: "VAMF", to: "VAMF", msg: "Accord d'itinérance avec 001-01 retiré", desc: "Le réseau visité retire 001-01 de la liste d'accès de son AMF (fin d'accord, impayé, mesure de sécurité).", params: { "Commande du TP": "deployer-itinerance.sh accord non", "v_amf.yaml": "access_control : default_reject_cause 11, seul 999-70 autorisé" } })) }),
      gtpu("UE", "VAPP", "Session ouverte, vers les deux services", { id: "pa-data", iface: "N3 ↔ N9 (IPX)", path: ["UE", "GNB", "VUPF", "IPX"],
        desc: "En Home Routed, tout le trafic passe par N9 : l'abonné perd les deux services, même celui de son pays de séjour.",
        params: { "Mesure (TP réel, coupure de 20 s)": { "Home Routed, service nominal": "interrompu 22 s", "Home Routed, service visité": "interrompu 22 s", "Local Breakout, service visité": "0 paquet perdu", "Local Breakout, service nominal": "interrompu 22 s" } },
        variants: Object.assign(SEPP_ARRETE({ path: ["UE", "GNB", "VUPF", "IPX", "HUPF", "HAPP"], iface: "N3 ↔ N9 ↔ N6", desc: "N9 ne passe pas par le SEPP : les sessions déjà ouvertes continuent comme si de rien n'était.", params: { "Mesure (TP réel, 25 s dont 15 s SEPP arrêté)": { "paquets perdus": "0 sur 500, vers chaque service" } } }), ACCORD({ omit: true })) }),
      nas5("UE", "VAMF", "REGISTRATION REQUEST (nouvel enregistrement)", { id: "pa-reg",
        desc: "Un autre abonné du même opérateur arrive (ou le téléphone redémarre).", params: { "NAS-5GMM": { "5GS mobile identity": SUCI } } }),
      self("VAMF", "AMF visitée : pas de réponse du réseau nominal", "La requête d'authentification part vers le SEPP visité et n'aboutit pas.",
        { id: "pa-amf", params: { "Effet": "aucune réponse : l'AMF attend" },
          variants: Object.assign(SEPP_ARRETE({ params: { "Journal v_amf": "Cannot receive SBI message (3 fois)", "Réponse à l'UE": "aucune — libération implicite 30 s plus tard (Implicit NG release)" } }),
            ACCORD({ msg: "AMF visitée : PLMN non autorisé", desc: "Le contrôle d'accès est fait par l'AMF visitée elle-même, dès la lecture du SUCI : aucune requête ne part vers le réseau nominal.", params: { "Journal v_amf": "Rejected by PLMN-ID access control", "Requêtes N32": "aucune" } })) }),
      nas5("VAMF", "UE", "REGISTRATION REJECT — cause #11 (PLMN not allowed)", { id: "pa-rej11",
        desc: "L'UE inscrit le réseau 999-70 dans sa liste des PLMN interdits et cherche un autre réseau du pays : c'est le comportement voulu.",
        params: { "NAS-5GMM": { "5GMM cause": "#11" }, "Journal v_amf": "Registration reject [11]" }, variants: { "Lien IPX coupé": { omit: true }, "SEPP visité arrêté": { omit: true } } }),
      self("SONDE", "Supervision : ce qui distingue les trois pannes", "Les alertes ne disent pas seulement « itinérance en panne » : elles nomment la panne.",
        { id: "pa-alertes", params: { "Lien IPX coupé": "InterconnexionCoupee (critique) + ServiceLocalPerduEnHomeRouted (majeure)" },
          variants: Object.assign(SEPP_ARRETE({ params: { "SEPP visité arrêté": "SEPPInjoignable + N32NonEtabli (v_sepp, critiques) ; aucune perte de trafic", "Limite": "le SEPP nominal ne le voit qu'à sa prochaine tentative vers le SEPP visité" } }),
            ACCORD({ params: { "Accord retiré": "RefusItinerance, cause 11 (majeure)", "N32": "négocié : l'interconnexion n'est pas en cause" } })) }),
    ],
  });
})();
