/* =====================================================================
 * workflows_securite.js — Sécurité du cœur 5G et Zero Trust
 * Autorisation des appels SBI : TLS mutuel entre fonctions, jeton OAuth2
 * délivré par la NRF (Nnrf_AccessToken) et vérifié par la fonction appelée ;
 * fonction intruse sur le réseau du cœur, sans défense puis avec TLS mutuel
 * et micro-segmentation.
 * Valeurs reprises du TP réel (module M15, docs/tp-securite) : Open5GS v2.8,
 * réseau du cœur 172.22.0.0/24, NRF 172.22.0.12, AUSF .11, UDM .13, UDR .14,
 * SCP .35, intrus .250 ; PKI de l'opérateur en ECDSA P-256.
 * Références : TS 33.501 §13 (sécurité du SBA : §13.1 TLS, §13.3 autorisation,
 *              §13.4 OAuth 2.0), TS 29.510 §5.4 (Nnrf_AccessToken), TS 29.500
 *              §6.7 (Authorization: Bearer), TS 33.210 (NDS/IP, profils TLS),
 *              RFC 6749 (OAuth 2.0), RFC 7519 (JWT), RFC 8446 (TLS 1.3),
 *              GSMA FS.40 (sécurité du cœur 5G), NIST SP 800-207 (Zero Trust).
 * ===================================================================== */
(function () {
  "use strict";
  const SIM = (window.SIM = window.SIM || { topologies: {}, workflows: [], tps: [], nodeInfo: {}, ifaceInfo: {} });
  const st = (from, to, msg, o = {}) => Object.assign({ from, to, msg }, o);
  const self = (node, msg, desc, o = {}) => Object.assign({ from: node, to: node, msg, proto: "INTERNAL", iface: "Traitement interne", desc }, o);
  const sbi = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ proto: "HTTP2", stack: "HTTP/2 / TLS 1.3 mutuel / TCP — SBI (JSON)" }, o));
  const tls = (from, to, msg, o = {}) => st(from, to, msg, Object.assign({ proto: "TLS", stack: "TLS 1.3 (RFC 8446) / TCP 7777" }, o));

  const SUPI = "imsi-001011234567895";
  const SUCI = "suci-0-001-01-0000-1-1-7f31759e…c6a0a61b";
  const AUSF_ID = "5c2e0c1c-fac3-41f1-b492-8dc067405aba", NRF_ID = "5bfb5e7a-fac3-41f1-b75d-fddc88ce8e17";
  const SNN = "5G:mnc001.mcc001.3gppnetwork.org";
  const FQDN = (nf) => nf + ".5gc.mnc001.mcc001.3gppnetwork.org";
  const JETON = { "typ / alg": "JWT / ES256 (signé par la NRF)", "iss": NRF_ID + " (NRF)", "sub": AUSF_ID + " (AUSF)", "aud": "UDM", "scope": "nudm-ueau", "iat": "10:02:11", "exp": "11:02:11 (1 h)" };

  /* ---------------- Variantes ---------------- */
  SIM.variantes = Object.assign(SIM.variantes || {}, {
    "Jeton OAuth2": { libelle: "Jeton présenté à l'UDM", options: ["Jeton valide", "Portée erronée", "Jeton expiré"], defaut: "Jeton valide" },
    "Défenses du cœur": { libelle: "Défenses du cœur", options: ["Réseau plat, SBA en clair", "TLS mutuel et segmentation"], defaut: "Réseau plat, SBA en clair" },
  });
  const PORTEE = (o) => ({ "Portée erronée": o });
  const EXPIRE = (o) => ({ "Jeton expiré": o });
  const REFUS = (p, e) => ({ "Portée erronée": p, "Jeton expiré": e });
  const VALIDE_SEUL = { "Portée erronée": { omit: true }, "Jeton expiré": { omit: true } };
  const DEFENDU = (o) => ({ "TLS mutuel et segmentation": o });
  const PLAT_SEUL = { "TLS mutuel et segmentation": { omit: true } };
  const DEFENDU_SEUL = { "Réseau plat, SBA en clair": { omit: true } };

  /* =================================================================
   * TOPOLOGIE
   * ================================================================= */
  SIM.topologies["5G-SEC"] = {
    label: "5GC — Sécurité du SBA : PKI de l'opérateur, TLS mutuel, jetons OAuth2 de la NRF, segmentation",
    w: 1300, h: 500,
    nodes: {
      UE:     { label: "UE",               sub: "SUCI profil A",            x: 50,   y: 300, info: "UE" },
      GNB:    { label: "gNodeB",           sub: "N2 vers l'AMF",            x: 190,  y: 300, info: "GNB" },
      AMF:    { label: "AMF",              sub: "172.22.0.10",              x: 370,  y: 300, info: "AMF" },
      AUSF:   { label: "AUSF",             sub: "172.22.0.11",              x: 560,  y: 180, info: "AUSF" },
      NRF:    { label: "NRF",              sub: "172.22.0.12 — jetons",     x: 760,  y: 60,  info: "NRF" },
      SCP:    { label: "SCP",              sub: "172.22.0.35",              x: 560,  y: 60,  info: "SCP" },
      UDM:    { label: "UDM",              sub: "172.22.0.13 — SIDF",       x: 960,  y: 180, info: "UDM" },
      UDR:    { label: "UDR",              sub: "172.22.0.14",              x: 1160, y: 180, info: "UDR" },
      PKI:    { label: "AC de l'opérateur", sub: "certificats P-256",       x: 1160, y: 60,  info: "PKI" },
      INTRUS: { label: "Conteneur intrus", sub: "172.22.0.250",             x: 760,  y: 420, info: "INTRUS" },
      SUPERV: { label: "Supervision",      sub: "nftables + Prometheus",    x: 1060, y: 420, info: "SUPERV" },
    },
    links: [
      { a: "UE", b: "GNB", iface: "NR-Uu" },
      { a: "GNB", b: "AMF", iface: "N2 (NGAP)" },
      { a: "AMF", b: "AUSF", iface: "N12 (Nausf)" },
      { a: "AUSF", b: "UDM", iface: "N13 (Nudm)" },
      { a: "UDM", b: "UDR", iface: "N35 (Nudr)" },
      { a: "AUSF", b: "NRF", iface: "Nnrf" },
      { a: "UDM", b: "NRF", iface: "Nnrf" },
      { a: "AMF", b: "SCP", iface: "SBI indirect (SCP)" },
      { a: "SCP", b: "NRF", iface: "Nnrf" },
      { a: "NRF", b: "PKI", iface: "PKI (enrôlement)" },
      { a: "INTRUS", b: "NRF", iface: "Réseau du cœur" },
      { a: "INTRUS", b: "UDR", iface: "Réseau du cœur" },
      { a: "INTRUS", b: "SUPERV", iface: "Journal des refus" },
    ],
  };

  Object.assign(SIM.nodeInfo, {
    SCP: { title: "SCP — Service Communication Proxy", text: "Relais des appels SBI (communication indirecte, modèles C et D) : découverte déléguée auprès de la NRF, routage, répartition de charge. Dans le TP réel, toutes les fonctions d'Open5GS passent par lui : la matrice des flux se résume à « chaque fonction ↔ SCP ».", specs: "TS 23.501 §6.2.19, TS 29.500 §6.10" },
    PKI: { title: "Autorité de certification de l'opérateur", text: "Signe un certificat par fonction réseau (nom FQDN 3GPP et adresse dans le subjectAltName). Le TLS mutuel n'accepte que les pairs présentant un certificat de cette autorité ; la NRF vérifie en plus que l'identité du certificat correspond à l'instance qui demande un jeton.", specs: "TS 33.310, TS 33.210, TS 33.501 §13.1" },
    INTRUS: { title: "Conteneur intrus", text: "Un conteneur branché sur le réseau du cœur, sans certificat ni droit : fonction compromise, outil d'exploitation oublié, poste mal isolé. Sur un réseau plat et un SBA en clair, il lit l'annuaire, les clés des abonnés et peut s'enregistrer comme une fausse fonction.", specs: "GSMA FS.40, ENISA « Security in 5G Specifications »" },
    SUPERV: { title: "Supervision de la sécurité", text: "Table nftables posée sur le pont du réseau du cœur : seuls les flux de la matrice passent, les autres sont jetés et comptés par source ; un exportateur les remonte à Prometheus, qui déclenche l'alerte IntrusionSBA.", specs: "NIST SP 800-207 (Zero Trust), TP réel M15" },
  });
  Object.assign(SIM.ifaceInfo, {
    "SBI indirect (SCP)": "Fonction ↔ SCP ↔ fonction : appels SBI relayés, en-têtes 3gpp-Sbi-Discovery-* (modèle D) ou 3gpp-Sbi-Target-apiRoot (modèle C).",
    "PKI (enrôlement)": "Fonction ↔ autorité de certification : demande et renouvellement des certificats (CMPv2 dans la TS 33.310 ; script openssl dans le TP).",
    "Réseau du cœur": "Pont Docker 172.22.0.0/24 du TP : sans segmentation, tout conteneur joint toutes les fonctions sur le port SBI 7777 et MongoDB sur 27017.",
    "Journal des refus": "Compteurs nftables par source, destination et port, lus par l'exportateur de sécurité (port 9103) et remontés à Prometheus.",
  });

  /* =================================================================
   * 1. TLS MUTUEL ET JETON OAUTH2 — l'AUSF appelle l'UDM
   * ================================================================= */
  SIM.workflows.push({
    id: "5g-sec-oauth", gen: "5G", topo: "5G-SEC", category: "Sécurité 5G",
    title: "Sécurité du SBA — TLS mutuel et jeton OAuth2 délivré par la NRF (authentification d'un abonné)",
    description: "Pendant l'enregistrement d'un abonné, l'AUSF doit appeler l'UDM. Elle ouvre une session TLS mutuelle avec la NRF, lui demande un jeton d'accès (OAuth 2.0, client credentials) pour le service nudm-ueau, puis présente ce jeton à l'UDM dans l'en-tête Authorization. L'UDM vérifie la signature, l'audience, la portée et l'échéance avant de déchiffrer le SUCI. Variantes : jeton de portée erronée (403) ou expiré (401).",
    nodes: ["AMF", "AUSF", "NRF", "UDM", "PKI"],
    steps: [
      st("AMF", "AUSF", "Nausf_UEAuthentication_Authenticate (SUCI)", { id: "oa-amf", iface: "N12 (Nausf)", proto: "HTTP2", stack: "HTTP/2 / TLS 1.3 mutuel / TCP — SBI (JSON)",
        desc: "Un abonné s'enregistre : l'AMF demande son authentification à l'AUSF. Ce flux est lui-même protégé de la même façon (TLS mutuel, jeton de l'AMF pour nausf-auth).",
        params: { HTTP2: { ":method": "POST", ":path": "/nausf-auth/v1/ue-authentications", "authorization": "Bearer eyJ… (jeton de l'AMF, portée nausf-auth)" }, "AuthenticationInfo": { "supiOrSuci": SUCI, "servingNetworkName": SNN } } }),
      tls("AUSF", "NRF", "TLS 1.3 ClientHello → ServerHello, Certificate, CertificateRequest", { id: "oa-tls", iface: "Nnrf",
        desc: "L'AUSF ouvre une session TLS avec la NRF. La NRF présente son certificat et exige celui du client (TLS mutuel, TS 33.501 §13.1).",
        params: { TLS: { "Version": "TLS 1.3", "Suite": "TLS_AES_128_GCM_SHA256", "Groupe": "secp256r1 (P-256)", "Certificat de la NRF": "CN " + FQDN("nrf") + ", SAN IP 172.22.0.12, DNS nrf", "Émetteur": "AC CoreNet Lab (PKI de l'opérateur)", "CertificateRequest": "oui — certificat client exigé (verify_client)" } } }),
      tls("AUSF", "NRF", "Certificate, CertificateVerify, Finished (certificat de l'AUSF)", { id: "oa-tls-client", iface: "Nnrf",
        desc: "L'AUSF prouve son identité avec son propre certificat, signé par la même autorité. Sans lui, la NRF coupe la poignée de main (alerte certificate_required).",
        params: { TLS: { "Certificat de l'AUSF": "CN " + FQDN("ausf") + ", SAN IP 172.22.0.11, DNS ausf", "extendedKeyUsage": "serverAuth, clientAuth", "Validité": "365 jours", "Vérification par la NRF": "chaîne jusqu'à l'AC de l'opérateur ✔" } } }),
      self("NRF", "NRF : identité du client établie", "La NRF retient l'identité prouvée par TLS : elle s'en servira pour vérifier la demande de jeton (le client ne peut pas demander un jeton au nom d'une autre fonction).",
        { params: { NRF: { "Pair TLS": FQDN("ausf"), "Instance correspondante": AUSF_ID + " (type AUSF)" } } }),
      sbi("AUSF", "NRF", "Nnrf_AccessToken_Get (POST /oauth2/token)", { id: "oa-demande", iface: "Nnrf",
        desc: "Demande de jeton OAuth 2.0 en « client credentials » : la NRF joue le rôle de serveur d'autorisation (TS 29.510 §5.4). Le corps est un formulaire, pas du JSON.",
        params: { HTTP2: { ":method": "POST", ":path": "/oauth2/token", "content-type": "application/x-www-form-urlencoded" }, "AccessTokenReq": { "grant_type": "client_credentials", "nfInstanceId": AUSF_ID, "nfType": "AUSF", "targetNfType": "UDM", "scope": "nudm-ueau", "requesterPlmn": "001-01" } },
        variants: PORTEE({ params: { HTTP2: { ":method": "POST", ":path": "/oauth2/token", "content-type": "application/x-www-form-urlencoded" }, "AccessTokenReq": { "grant_type": "client_credentials", "nfInstanceId": AUSF_ID, "nfType": "AUSF", "targetNfType": "UDM", "scope": "nudm-sdm", "Remarque": "portée copiée d'un autre gabarit de configuration" } } }) }),
      self("NRF", "NRF : contrôle de la demande et signature du jeton", "La NRF vérifie que l'instance qui demande est bien celle du certificat, que le type AUSF est autorisé par le profil de l'UDM pour ce service, puis signe le jeton avec sa clé privée.",
        { id: "oa-signature", params: { "Contrôles": { "nfInstanceId = identité TLS": "✔", "Profil de l'UDM — allowedNfTypes de nudm-ueau": "AUSF ✔", "Service demandé": "nudm-ueau" }, "Jeton (JWT, RFC 7519)": JETON },
          variants: REFUS({ params: { "Contrôles": { "nfInstanceId = identité TLS": "✔", "Profil de l'UDM — allowedNfTypes de nudm-sdm": "AMF, SMF, SMSF (l'AUSF n'y figure pas, mais la NRF de ce TP n'applique pas cette règle)", "Service demandé": "nudm-sdm" }, "Jeton (JWT, RFC 7519)": Object.assign({}, JETON, { "scope": "nudm-sdm" }) } },
            { params: { "Contrôles": { "nfInstanceId = identité TLS": "✔", "Profil de l'UDM — allowedNfTypes de nudm-ueau": "AUSF ✔" }, "Jeton (JWT, RFC 7519)": Object.assign({}, JETON, { "iat": "08:02:11 (horloge de la NRF)", "exp": "09:02:11" }), "Horloge de la NRF": "08:02:11 — 2 h de retard sur les autres fonctions" } }) }),
      sbi("NRF", "AUSF", "200 OK (AccessTokenRsp)", { iface: "Nnrf",
        desc: "La NRF renvoie le jeton. L'AUSF le garde en cache jusqu'à son échéance et le réutilise pour tous ses appels nudm-ueau.",
        params: { HTTP2: { ":status": "200", "cache-control": "no-store" }, "AccessTokenRsp": { "access_token": "eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOi…", "token_type": "Bearer", "expires_in": "3600", "scope": "nudm-ueau" } },
        variants: REFUS({ params: { HTTP2: { ":status": "200" }, "AccessTokenRsp": { "access_token": "eyJhbGciOiJFUzI1NiIs…", "token_type": "Bearer", "expires_in": "3600", "scope": "nudm-sdm" } } }, {}) }),
      tls("AUSF", "UDM", "TLS 1.3 mutuel avec l'UDM", { iface: "N13 (Nudm)",
        desc: "Nouvelle session TLS mutuelle, cette fois avec l'UDM. Chiffrement et authentification des deux bouts : un intrus sur le réseau ne lit plus RAND, AUTN, XRES* ni KAUSF (contre 8 champs secrets en clair mesurés dans le TP avant TLS).",
        params: { TLS: { "Certificat de l'UDM": "CN " + FQDN("udm") + ", SAN IP 172.22.0.13", "Certificat de l'AUSF": "présenté et vérifié", "Reprise de session": "ticket TLS 1.3 (évite une poignée de main complète à chaque appel)" } } }),
      sbi("AUSF", "UDM", "Nudm_UEAuthentication_Get + Authorization: Bearer", { id: "oa-appel", iface: "N13 (Nudm)",
        desc: "L'AUSF présente le jeton dans l'en-tête Authorization (TS 29.500 §6.7.3).",
        params: { HTTP2: { ":method": "POST", ":path": "/nudm-ueau/v1/" + SUCI + "/security-information/generate-auth-data", "authorization": "Bearer eyJhbGciOiJFUzI1NiIs…" }, "AuthenticationInfoRequest": { "servingNetworkName": SNN, "ausfInstanceId": AUSF_ID } } }),
      self("UDM", "UDM : vérification du jeton", "L'UDM vérifie le jeton sans rappeler la NRF : signature avec la clé publique de la NRF, émetteur, audience, portée, échéance.",
        { id: "oa-verif", params: { "Vérification du jeton": { "Signature (clé publique de la NRF)": "✔", "iss = NRF": "✔", "aud = UDM": "✔", "scope ∋ nudm-ueau": "✔", "exp > maintenant (10:02:12)": "✔" } },
          variants: REFUS({ params: { "Vérification du jeton": { "Signature": "✔", "aud = UDM": "✔", "scope ∋ nudm-ueau": "✘ (nudm-sdm)", "Décision": "refus 403" } } },
            { params: { "Vérification du jeton": { "Signature": "✔", "aud = UDM": "✔", "scope ∋ nudm-ueau": "✔", "exp > maintenant": "✘ — exp 09:02:11, horloge de l'UDM 10:02:12", "Décision": "refus 401" } } }) }),
      self("UDM", "UDM : SIDF déchiffre le SUCI → SUPI", "Le jeton est valide : la fonction SIDF déchiffre le SUCI avec la clé privée du réseau nominal (profil A, id 1), puis l'ARPF calcule le vecteur.",
        { params: { SIDF: { "Entrée": SUCI, "Clé du réseau nominal": "X25519, id 1 (régénérée : celle du dépôt public docker_open5gs est connue de tous)", "Sortie": SUPI } }, variants: VALIDE_SEUL }),
      sbi("UDM", "AUSF", "200 OK (5G HE AV)", { id: "oa-reponse", iface: "N13 (Nudm)",
        desc: "Vecteur d'authentification et SUPI rendus à l'AUSF ; l'authentification de l'abonné peut continuer.",
        params: { HTTP2: { ":status": "200" }, "AuthenticationInfoResult": { "authType": "5G_AKA", "authenticationVector": "5G_HE_AKA : rand, autn, xresStar, kausf", "supi": SUPI } },
        variants: REFUS({ msg: "403 Forbidden (insufficient_scope)", desc: "L'UDM refuse : le jeton ne donne pas accès à ce service.", params: { HTTP2: { ":status": "403", "www-authenticate": "Bearer error=\"insufficient_scope\", scope=\"nudm-ueau\"" }, "ProblemDetails": { "status": "403", "cause": "INSUFFICIENT_SCOPE" } } },
          { msg: "401 Unauthorized (invalid_token)", desc: "L'UDM refuse : le jeton est déjà expiré à sa réception.", params: { HTTP2: { ":status": "401", "www-authenticate": "Bearer error=\"invalid_token\", error_description=\"token expired\"" }, "ProblemDetails": { "status": "401", "cause": "INVALID_TOKEN" } } }) }),
      sbi("AUSF", "AMF", "201 Created (5G SE AV)", { iface: "N12 (Nausf)",
        desc: "L'AUSF poursuit l'authentification 5G-AKA de l'abonné (voir « 5G Initial Registration »).",
        params: { HTTP2: { ":status": "201" }, "UEAuthenticationCtx": { "authType": "5G_AKA", "5gAuthData": "rand, autn, hxresStar" } },
        variants: REFUS({ msg: "500 Internal Server Error → enregistrement refusé", desc: "L'AUSF n'obtient pas de vecteur : l'AMF rejette l'enregistrement de l'abonné.", params: { HTTP2: { ":status": "500" }, "ProblemDetails": { "cause": "UPSTREAM_SERVER_ERROR (UDM : 403)" }, "NAS (vers l'UE)": "Registration Reject, cause #111 protocol error" } },
          { msg: "500 Internal Server Error → enregistrement refusé", desc: "L'AUSF n'obtient pas de vecteur : l'AMF rejette l'enregistrement de l'abonné.", params: { HTTP2: { ":status": "500" }, "ProblemDetails": { "cause": "UPSTREAM_SERVER_ERROR (UDM : 401)" }, "NAS (vers l'UE)": "Registration Reject, cause #111 protocol error" } }) }),
    ],
  });

  /* =================================================================
   * 2. FONCTION INTRUSE SUR LE RÉSEAU DU CŒUR
   * ================================================================= */
  SIM.workflows.push({
    id: "5g-sec-intrus", gen: "5G", topo: "5G-SEC", category: "Sécurité 5G",
    title: "Fonction intruse sur le réseau du cœur — annuaire, clés des abonnés, fausse fonction ; puis TLS mutuel et segmentation",
    description: "Un conteneur sans droit est branché sur le réseau du cœur. Sur un réseau plat avec un SBA en clair (configuration par défaut du laboratoire), il découvre les fonctions, lit la clé K d'un abonné dans l'UDR et fait enregistrer un faux UDM que la NRF propose ensuite à l'AUSF. Variante « TLS mutuel et segmentation » : les mêmes tentatives sont jetées sur le pont, comptées et remontées en alerte. Résultats mesurés dans le TP réel M15.",
    nodes: ["INTRUS", "NRF", "UDR", "AUSF", "SUPERV"],
    steps: [
      self("INTRUS", "Balayage du port SBI 7777 (nmap)", "L'intrus cherche les fonctions du cœur sur le réseau 172.22.0.0/24.",
        { id: "in-scan", params: { "nmap -p 7777 172.22.0.0/24": { "Ports ouverts": "10 (nrf, scp, ausf, udm, udr, pcf, bsf, nssf, smf, amf)", "MongoDB 27017": "ouvert, sans mot de passe" } },
          variants: DEFENDU({ params: { "nmap -p 7777 172.22.0.0/24": { "Ports ouverts": "0", "Ports filtrés": "13 (aucune réponse : paquets jetés par la table sba_zt)", "MongoDB 27017": "filtré" } } }) }),
      st("INTRUS", "NRF", "GET /nnrf-nfm/v1/nf-instances (annuaire)", { id: "in-annuaire", iface: "Réseau du cœur", proto: "HTTP2", stack: "HTTP/2 en clair (h2c) / TCP 7777",
        desc: "L'intrus demande la liste de toutes les fonctions enregistrées.",
        params: { HTTP2: { ":method": "GET", ":path": "/nnrf-nfm/v1/nf-instances", "authorization": "aucune" } },
        variants: DEFENDU({ stack: "TCP SYN vers 172.22.0.12:7777", desc: "Le SYN de l'intrus n'est pas dans la matrice des flux : la table nftables le jette avant qu'il n'atteigne la NRF.", params: { "Pont br-7fd5278ca719": { "Flux": "172.22.0.250 → 172.22.0.12:7777/tcp", "Matrice": "absent", "Décision": "drop, compteur +1, journal « SBA-ZT refus »" } } }) }),
      st("NRF", "INTRUS", "200 OK (11 fonctions listées)", { iface: "Réseau du cœur", proto: "HTTP2", stack: "HTTP/2 en clair (h2c) / TCP 7777",
        desc: "La NRF répond à n'importe qui : elle ne demande ni certificat ni jeton.",
        params: { HTTP2: { ":status": "200" }, "NFInstances": { "_links.item": "11 adresses d'instances (AMF, AUSF, UDM, UDR, PCF, SMF…)" } }, variants: PLAT_SEUL }),
      st("INTRUS", "UDR", "GET …/authentication-data/authentication-subscription", { id: "in-cle", iface: "Réseau du cœur", proto: "HTTP2", stack: "HTTP/2 en clair (h2c) / TCP 7777",
        desc: "L'intrus lit directement dans l'UDR les données d'authentification d'un abonné.",
        params: { HTTP2: { ":method": "GET", ":path": "/nudr-dr/v1/subscription-data/" + SUPI + "/authentication-data/authentication-subscription" } },
        variants: DEFENDU({ stack: "TCP SYN vers 172.22.0.14:7777", desc: "Même sort : jeté sur le pont. Et même si le flux passait, l'UDR exigerait un certificat client (TLS mutuel).", params: { "Pont": { "Flux": "172.22.0.250 → 172.22.0.14:7777/tcp", "Décision": "drop" } } }) }),
      st("UDR", "INTRUS", "200 OK (clé K et OPc de l'abonné)", { iface: "Réseau du cœur", proto: "HTTP2", stack: "HTTP/2 en clair (h2c) / TCP 7777",
        desc: "Avec K et OPc, l'intrus peut cloner la carte SIM de l'abonné et calculer toutes ses clés de session.",
        params: { HTTP2: { ":status": "200" }, "AuthenticationSubscription": { "authenticationMethod": "5G_AKA", "encPermanentKey (K)": "8baf473f… (masquée)", "encOpcKey": "8e27b6af… (masquée)", "sequenceNumber.sqn": "0000000007e0" } }, variants: PLAT_SEUL }),
      st("INTRUS", "NRF", "PUT /nnrf-nfm/v1/nf-instances/66666666-… (faux UDM)", { id: "in-faux", iface: "Réseau du cœur", proto: "HTTP2", stack: "HTTP/2 en clair (h2c) / TCP 7777",
        desc: "L'intrus enregistre une fausse instance d'UDM qui pointe vers lui-même.",
        params: { HTTP2: { ":method": "PUT", ":path": "/nnrf-nfm/v1/nf-instances/66666666-0000-4000-8000-000000000001" }, "NFProfile": { "nfType": "UDM", "nfStatus": "REGISTERED", "ipv4Addresses": "172.22.0.250", "priority": "0 (la plus forte)" } },
        variants: DEFENDU({ stack: "TCP SYN vers 172.22.0.12:7777", desc: "Jeté sur le pont.", params: { "Pont": { "Flux": "172.22.0.250 → 172.22.0.12:7777/tcp", "Décision": "drop" } } }) }),
      st("NRF", "INTRUS", "201 Created", { iface: "Réseau du cœur", proto: "HTTP2", stack: "HTTP/2 en clair (h2c) / TCP 7777",
        desc: "La NRF accepte l'enregistrement : rien ne prouve que l'émetteur est un UDM de l'opérateur.", params: { HTTP2: { ":status": "201" } }, variants: PLAT_SEUL }),
      sbi("AUSF", "NRF", "Nnrf_NFDiscovery (UDM)", { iface: "Nnrf", stack: "HTTP/2 en clair (h2c) / TCP 7777",
        desc: "Plus tard, l'AUSF cherche un UDM pour authentifier un abonné.",
        params: { HTTP2: { ":method": "GET", ":path": "/nnrf-disc/v1/nf-instances?target-nf-type=UDM&requester-nf-type=AUSF" } }, variants: PLAT_SEUL }),
      sbi("NRF", "AUSF", "200 OK (UDM légitime + faux UDM 172.22.0.250)", { id: "in-decouverte", iface: "Nnrf", stack: "HTTP/2 en clair (h2c) / TCP 7777",
        desc: "La découverte renvoie aussi le faux UDM : l'AUSF peut lui envoyer les SUCI des abonnés et recevoir de faux vecteurs d'authentification.",
        params: { HTTP2: { ":status": "200" }, "SearchResult": { "nfInstances": "UDM 172.22.0.13 (priorité 0) ; UDM 172.22.0.250 (priorité 0, l'intrus)" } }, variants: PLAT_SEUL }),
      self("SUPERV", "Supervision : refus comptés, alerte IntrusionSBA", "L'exportateur de sécurité lit les compteurs nftables ; Prometheus déclenche l'alerte en moins de 30 s, avec la source nommée.",
        { id: "in-alerte", params: { "zt_refus_recents": { "intrus (172.22.0.250)": "58 paquets refusés en 1 min" }, "Alerte": "IntrusionSBA (critique) — intrus (172.22.0.250) tente des flux interdits", "Audit rejoué (audit-sba.sh)": "balayage, annuaire, clé K, faux UDM, MongoDB : PROTÉGÉ" }, variants: DEFENDU_SEUL }),
    ],
  });
})();
