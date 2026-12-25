/* =====================================================================
 * CoreNet Lab — tps.js
 * Auteur : Hassami COMPAORE
 * TP de dépannage : catalogue (pannes intégrées aux traces, questions SANS
 * réponses) et moteur sans DOM (testable sous Node) :
 *   CNLTP.construire(tp, steps)  → trace avec la panne appliquée
 *   CNLTP.ordre(n, graine)       → ordre d'affichage mélangé et reproductible
 *   CNLTP.rapport(…)             → rapport de l'élève (objet JSON)
 *   CNLTP.rapportHTML(…)         → rapport imprimable (HTML autonome)
 *   CNLTP.noter(…)               → notation : réservée à l'enseignant
 * Les réponses et les causes racines sont dans corriges.js (version enseignant).
 * Règle pédagogique : une panne cachée n'est JAMAIS nommée à l'élève ; la trace
 * ne montre que des symptômes (messages et paramètres observables).
 * ===================================================================== */
(function (global) {
  'use strict';
  const SIM = global.SIM;
  const ID = (SIM && SIM.ID) || { IMSI: '001010123456789' };
  const IMS = 'ims.mnc001.mcc001.3gppnetwork.org';
  const IMPI = '001010123456789@' + IMS;

  // TP intégrés : traces déjà construites (paquet élève)
  const TPS = [
 {
  "id": "tp-01-cfu",
  "workflowId": "2g-cfu",
  "level": "Intermédiaire",
  "title": "TP 01 — Échec de renvoi d'appel CFU",
  "mission": "Ticket client : « J'ai activé mon renvoi vers mon fixe, le code est accepté, mais les appelants entendent un message d'erreur au lieu d'être renvoyés. » Rejouez la trace, identifiez l'étape en échec, la cause et l'élément responsable.",
  "questions": [
   {
    "type": "step",
    "q": "À quelle étape le workflow échoue-t-il ?",
    "points": 25
   },
   {
    "q": "Quelle est la cause de l'échec ?",
    "options": [
     "MAP error : Unknown subscriber",
     "ISUP REL #17 User busy",
     "ISUP REL #1 Unallocated (unassigned) number",
     "MAP error : Call barred (BAIC)"
    ],
    "points": 25
   },
   {
    "q": "Quel élément ou quelle donnée est à l'origine du problème ?",
    "options": [
     "Le VLR, qui n'a pas alloué de MSRN",
     "Le format du FTN enregistré au HLR (Type of Number Unknown)",
     "Le BSC (pas de TCH disponible)",
     "La SIM de l'abonné (Ki incorrect)"
    ],
    "points": 25
   },
   {
    "q": "Quelle action corrective proposez-vous ?",
    "options": [
     "Augmenter le nombre de circuits ISUP vers le réseau tiers",
     "Réinitialiser les vecteurs d'authentification de l'abonné",
     "Désactiver le chiffrement A5/1",
     "Normaliser et valider le FTN au RegisterSS (E.164), puis ré-enregistrer le renvoi"
    ],
    "points": 25
   }
  ],
  "hints": [
   "Comparez le forwardedToNumber du REGISTER avec celui du SRI ack.",
   "Regardez la Nature of Address de l'IAM renvoyé."
  ],
  "integre": true,
  "steps": [
   {
    "id": "e1",
    "from": "MS",
    "to": "MS",
    "msg": "Phase 1 — MMI **21*99971445566#",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "L'abonné compose le code MMI d'enregistrement du renvoi inconditionnel (CFU) vers le numéro FTN.",
    "params": {
     "MMI": {
      "Code": "**21*+99971445566#",
      "Service": "CFU (ss-Code 0x21)",
      "Opération": "Registration"
     }
    }
   },
   {
    "id": "e2",
    "from": "MS",
    "to": "BSC",
    "msg": "CHANNEL REQUEST",
    "iface": "Um (RACH)",
    "proto": "RR",
    "stack": "RACH / RR (TS 44.018)",
    "desc": "Accès aléatoire sur le RACH pour obtenir un canal dédié de signalisation (SDCCH).",
    "params": {
     "RR": {
      "Establishment Cause": "Other services (SS)",
      "Random Reference": "0x0B"
     }
    }
   },
   {
    "id": "e3",
    "from": "BSC",
    "to": "MS",
    "msg": "IMMEDIATE ASSIGNMENT",
    "iface": "Um (AGCH)",
    "proto": "RR",
    "stack": "AGCH / RR",
    "desc": "Le BSC alloue un SDCCH et le notifie sur l'AGCH.",
    "params": {
     "RR": {
      "Channel Description": "SDCCH/8, TS 0, sous-canal 2, ARFCN 62",
      "Request Reference": "RA=0x0B, T1'=12",
      "Timing Advance": "3 (≈ 1,6 km)"
     }
    }
   },
   {
    "id": "e4",
    "from": "MS",
    "to": "BSC",
    "msg": "CM SERVICE REQUEST",
    "iface": "Um (SDCCH)",
    "proto": "MM",
    "stack": "LAPDm SABM / MM (TS 24.008)",
    "desc": "Premier message NAS, transporté dans la trame SABM d'établissement LAPDm.",
    "params": {
     "MM": {
      "CM Service Type": "Supplementary service activation (1000)",
      "Ciphering Key Sequence Number": "0",
      "Mobile Identity": "TMSI 0x4F2A19C3"
     }
    }
   },
   {
    "id": "e5",
    "from": "BSC",
    "to": "MSC",
    "msg": "COMPLETE LAYER 3 INFORMATION",
    "iface": "A",
    "proto": "BSSMAP",
    "stack": "SCCP CR / BSSAP-BSSMAP (TS 48.008)",
    "desc": "Le BSC ouvre une connexion SCCP vers le MSC et encapsule le message NAS initial, avec l'identité de cellule.",
    "params": {
     "SCCP": {
      "Message Type": "CR (Connection Request)",
      "Source Local Ref": "0x00A1F3"
     },
     "BSSMAP": {
      "Cell Identifier": "CGI 001-01-0100-1201",
      "Layer 3 Information": "CM SERVICE REQUEST"
     }
    }
   },
   {
    "id": "e6",
    "from": "MSC",
    "to": "BSC",
    "msg": "CIPHER MODE COMMAND",
    "iface": "A",
    "proto": "BSSMAP",
    "stack": "BSSMAP",
    "desc": "Le MSC transmet la clé Kc et la liste des algorithmes autorisés au BSC.",
    "params": {
     "BSSMAP": {
      "Encryption Information": "A5/1, A5/3 permis",
      "Kc": "3F A2 81 0C 5D 9B E4 17",
      "Cipher Response Mode": "IMEISV requis"
     }
    }
   },
   {
    "id": "e7",
    "from": "BSC",
    "to": "MS",
    "msg": "CIPHERING MODE COMMAND",
    "iface": "Um",
    "proto": "RR",
    "stack": "RR",
    "desc": "Ordre de démarrage du chiffrement radio.",
    "params": {
     "RR": {
      "Cipher Mode Setting": "Start ciphering, algorithme A5/1",
      "Cipher Response": "IMEISV inclus"
     }
    }
   },
   {
    "id": "e8",
    "from": "MS",
    "to": "BSC",
    "msg": "CIPHERING MODE COMPLETE",
    "iface": "Um",
    "proto": "RR",
    "stack": "RR (chiffré)",
    "desc": "Première trame chiffrée envoyée par le mobile.",
    "params": {
     "RR": {
      "Mobile Identity": "IMEISV 35 209900 176148 23"
     }
    }
   },
   {
    "id": "e9",
    "from": "BSC",
    "to": "MSC",
    "msg": "CIPHER MODE COMPLETE",
    "iface": "A",
    "proto": "BSSMAP",
    "stack": "BSSMAP",
    "desc": "Le BSC confirme l'algorithme choisi.",
    "params": {
     "BSSMAP": {
      "Chosen Encryption Algorithm": "A5/1 (0x02)"
     }
    }
   },
   {
    "id": "e10",
    "from": "MS",
    "to": "MSC",
    "msg": "REGISTER (Facility: registerSS)",
    "iface": "Um / Abis / A (DTAP)",
    "proto": "SS",
    "stack": "DTAP / SS (TS 24.080)",
    "desc": "Le mobile envoie l'opération registerSS dans l'IE Facility.",
    "params": {
     "SS": {
      "Component": "Invoke (InvokeID 1)",
      "Operation": "registerSS (opCode 10)",
      "ss-Code": "cfu (0x21)",
      "basicService": "TS11 Téléphonie",
      "forwardedToNumber": {
       "Type of Number": "Unknown (000)",
       "Digits": "71 44 55 66"
      }
     }
    }
   },
   {
    "id": "e11",
    "from": "MSC",
    "to": "HLR",
    "msg": "MAP REGISTER SS",
    "iface": "D (MAP)",
    "proto": "MAP",
    "stack": "TCAP Begin / MAP",
    "desc": "Le VLR relaie la demande d'enregistrement au HLR (les SS sont gérés par le HLR).",
    "params": {
     "MAP": {
      "Operation": "registerSS (opCode 10)",
      "IMSI": "001010123456789",
      "ss-Code": "cfu (0x21)",
      "basicService": "TS11",
      "forwardedToNumber": "NoA Unknown – 71445566"
     }
    }
   },
   {
    "id": "e12",
    "from": "HLR",
    "to": "HLR",
    "msg": "HLR : contrôles FTN & interactions",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Le HLR valide le FTN (format, numéros interdits, non-boucle vers le MSISDN), contrôle les interactions (BAOC/ODB), puis active CFU.",
    "params": {
     "HLR": {
      "Format FTN": "E.164 international ✔",
      "Interaction BAOC": "Non",
      "ss-Status avant": "Provisionné (P)",
      "ss-Status après": "A+R+P (Actif, Enregistré, Provisionné)"
     }
    }
   },
   {
    "id": "e13",
    "from": "HLR",
    "to": "MSC",
    "msg": "MAP REGISTER SS ack",
    "iface": "D (MAP)",
    "proto": "MAP",
    "stack": "TCAP End / MAP",
    "desc": "Le HLR confirme l'enregistrement.",
    "params": {
     "MAP": {
      "forwardingInfo.ss-Code": "cfu (0x21)",
      "ss-Status": "0x07 (A+R+P)",
      "forwardedToNumber": "999 71 44 55 66"
     }
    }
   },
   {
    "id": "e14",
    "from": "MSC",
    "to": "MS",
    "msg": "RELEASE COMPLETE (Facility: returnResult)",
    "iface": "A (DTAP) / Abis / Um",
    "proto": "SS",
    "stack": "DTAP / SS",
    "desc": "Le mobile affiche « Renvoi activé ».",
    "params": {
     "SS": {
      "Component": "ReturnResult (InvokeID 1)",
      "ss-Status": "Actif"
     }
    }
   },
   {
    "id": "e15",
    "from": "MSC",
    "to": "BSC",
    "msg": "CLEAR COMMAND",
    "iface": "A",
    "proto": "BSSMAP",
    "stack": "BSSMAP",
    "desc": "Le MSC demande la libération des ressources radio.",
    "params": {
     "BSSMAP": {
      "Cause": "Call control (0x09)"
     }
    }
   },
   {
    "id": "e16",
    "from": "BSC",
    "to": "MS",
    "msg": "CHANNEL RELEASE",
    "iface": "Um",
    "proto": "RR",
    "stack": "RR",
    "desc": "Libération du canal dédié (SDCCH / TCH).",
    "params": {
     "RR": {
      "RR Cause": "Normal event (0x00)"
     }
    }
   },
   {
    "id": "e17",
    "from": "BSC",
    "to": "MSC",
    "msg": "CLEAR COMPLETE",
    "iface": "A",
    "proto": "BSSMAP",
    "stack": "BSSMAP / SCCP RLSD",
    "desc": "Ressources libérées, la connexion SCCP est relâchée.",
    "params": {
     "BSSMAP": {
      "Message": "Clear Complete"
     },
     "SCCP": {
      "Message": "RLSD / RLC"
     }
    }
   },
   {
    "id": "e18",
    "from": "PSTN",
    "to": "PSTN",
    "msg": "Phase 2 — Appel entrant vers 999 70 11 22 33",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Un abonné fixe appelle l'abonné mobile ayant activé CFU.",
    "params": {
     "Scénario": {
      "Appelant": "999 25 30 00 00",
      "Appelé": "999 70 11 22 33"
     }
    }
   },
   {
    "id": "e19",
    "from": "PSTN",
    "to": "GMSC",
    "msg": "ISUP IAM",
    "iface": "ISUP",
    "proto": "ISUP",
    "stack": "ISUP",
    "desc": "L'appel arrive au GMSC.",
    "params": {
     "ISUP": {
      "CIC": "412",
      "Called Party Number": "999 70 11 22 33",
      "Calling Party Number": "999 25 30 00 00"
     }
    }
   },
   {
    "id": "e20",
    "from": "GMSC",
    "to": "HLR",
    "msg": "MAP SEND ROUTING INFORMATION",
    "iface": "C (MAP)",
    "proto": "MAP",
    "stack": "TCAP Begin / MAP v3",
    "desc": "Interrogation du HLR.",
    "params": {
     "MAP": {
      "Operation": "sendRoutingInfo (opCode 22)",
      "msisdn": "999 70 11 22 33",
      "interrogationType": "basicCall",
      "gmsc-Address": "999 70 00 03 01",
      "numberOfForwarding": "0"
     }
    }
   },
   {
    "id": "e21",
    "from": "HLR",
    "to": "HLR",
    "msg": "HLR : CFU actif → pas de PRN",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Le renvoi inconditionnel est actif : le HLR ne contacte pas le VLR (pas de MSRN), il renvoie directement les données de renvoi.",
    "params": {
     "HLR": {
      "CFU": "A+R+P",
      "FTN": "999 71 44 55 66",
      "Décision": "Forwarding data dans la réponse SRI"
     }
    }
   },
   {
    "id": "e22",
    "from": "HLR",
    "to": "GMSC",
    "msg": "MAP SEND ROUTING INFORMATION ack",
    "iface": "C (MAP)",
    "proto": "MAP",
    "stack": "TCAP End / MAP",
    "desc": "Le HLR retourne le numéro de renvoi (FTN) au lieu d'un MSRN.",
    "params": {
     "MAP": {
      "IMSI": "001010123456789",
      "extendedRoutingInfo": {
       "forwardingData": {
        "forwardedToNumber": "NoA Unknown – 71445566",
        "forwardingOptions": "notificationToCallingParty: non, forwardingReason: unconditional (11)"
       }
      }
     }
    }
   },
   {
    "id": "e23",
    "from": "GMSC",
    "to": "GMSC",
    "msg": "GMSC : analyse du FTN",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Le GMSC analyse le FTN, incrémente le compteur de redirection et sélectionne la route sortante.",
    "params": {
     "GMSC": {
      "FTN": "999 71 44 55 66",
      "Redirection counter": "1 (max 5)",
      "Route": "Faisceau vers réseau tiers"
     }
    }
   },
   {
    "id": "e24",
    "from": "GMSC",
    "to": "EXT",
    "msg": "ISUP IAM (renvoyé)",
    "iface": "ISUP",
    "proto": "ISUP",
    "stack": "ISUP",
    "desc": "L'IAM vers le FTN transporte les informations de redirection.",
    "params": {
     "ISUP": {
      "CIC": "530",
      "Called Party Number": "NoA Unknown/Subscriber – 71445566",
      "Calling Party Number": "999 25 30 00 00",
      "Redirecting Number": "999 70 11 22 33",
      "Original Called Number": "999 70 11 22 33",
      "Redirection Information": {
       "Redirecting Indicator": "Call diverted (011)",
       "Original Redirection Reason": "Unconditional",
       "Redirection Counter": "1",
       "Redirecting Reason": "Unconditional (0011)"
      }
     }
    }
   },
   {
    "id": "e25",
    "from": "EXT",
    "to": "GMSC",
    "msg": "ISUP REL",
    "iface": "ISUP",
    "proto": "ISUP",
    "stack": "ISUP",
    "desc": "Le réseau destinataire libère l'appel renvoyé.",
    "params": {
     "ISUP": {
      "CIC": "530",
      "Cause Indicators": {
       "Location": "Public network serving remote user (0100)",
       "Coding Standard": "ITU-T",
       "Cause Value": "#1 Unallocated (unassigned) number"
      }
     }
    }
   },
   {
    "id": "e26",
    "from": "GMSC",
    "to": "EXT",
    "msg": "ISUP RLC",
    "iface": "ISUP",
    "proto": "ISUP",
    "stack": "ISUP",
    "desc": "Release Complete.",
    "params": {
     "ISUP": {
      "CIC": "530"
     }
    }
   },
   {
    "id": "e27",
    "from": "GMSC",
    "to": "PSTN",
    "msg": "ISUP REL",
    "iface": "ISUP",
    "proto": "ISUP",
    "stack": "ISUP",
    "desc": "Libération vers l'appelant (annonce du réseau).",
    "params": {
     "ISUP": {
      "CIC": "412",
      "Cause Value": "#1 Unallocated (unassigned) number"
     }
    }
   },
   {
    "id": "e28",
    "from": "PSTN",
    "to": "GMSC",
    "msg": "ISUP RLC",
    "iface": "ISUP",
    "proto": "ISUP",
    "stack": "ISUP",
    "desc": "Fin de l'appel.",
    "params": {
     "ISUP": {
      "CIC": "412"
     }
    }
   }
  ]
 },
 {
  "id": "tp-02-pdp",
  "workflowId": "2g-gprs-pdp",
  "level": "Intermédiaire",
  "title": "TP 02 — Rejet d'activation de contexte PDP",
  "mission": "Plusieurs clients migrés ne peuvent plus naviguer : le GPRS Attach réussit, mais l'activation de la session data échoue. Analysez la trace et proposez un diagnostic.",
  "questions": [
   {
    "type": "step",
    "q": "À quelle étape l'échec apparaît-il ?",
    "points": 25
   },
   {
    "q": "Quelle cause est retournée par le GGSN ?",
    "options": [
     "GTP Cause 199 – No resources available",
     "GTP Cause 219 – Missing or unknown APN",
     "GTP Cause 211 – All dynamic PDP addresses occupied",
     "GTP Cause 209 – User authentication failed"
    ],
    "points": 25
   },
   {
    "q": "Quelle donnée est à l'origine de l'échec ?",
    "options": [
     "QoS demandée supérieure à la QoS souscrite",
     "Pool d'adresses IP du GGSN épuisé",
     "APN « web » configuré dans le terminal, inconnu du GGSN",
     "Triplets d'authentification invalides"
    ],
    "points": 25
   },
   {
    "q": "Quelle action corrective prioritaire proposez-vous ?",
    "options": [
     "Reprovisionner l'APN « internet » sur les terminaux (OTA) ou créer un alias d'APN sur le GGSN",
     "Augmenter le pool IP du GGSN",
     "Passer le chiffrement en GEA/1",
     "Redémarrer le SGSN"
    ],
    "points": 25
   }
  ],
  "hints": [
   "Quel APN est demandé par le mobile ?",
   "Pourquoi le SGSN n'a-t-il pas rejeté lui-même la demande ?"
  ],
  "integre": true,
  "steps": [
   {
    "id": "e1",
    "from": "MS",
    "to": "SGSN",
    "msg": "ATTACH REQUEST",
    "iface": "Um / Gb (LLC)",
    "proto": "GMM",
    "stack": "RLC/MAC / LLC / GMM (TS 24.008)",
    "desc": "Le mobile s'attache au domaine PS. Le message traverse le PCU (BSSGP UL-UNITDATA) jusqu'au SGSN.",
    "params": {
     "GMM": {
      "Attach Type": "GPRS attach (001)",
      "MS Network Capability": "GEA/1, GEA/2, GEA/3",
      "DRX Parameter": "Split PG cycle 9",
      "Mobile Identity": "IMSI 001010123456789",
      "Old RAI": "001-01-0100-RAC 01"
     },
     "BSSGP": {
      "PDU": "UL-UNITDATA",
      "TLLI": "0x7B12A0F4 (local/aléatoire)",
      "Cell Identifier": "001-01-0100-1201"
     }
    }
   },
   {
    "id": "e2",
    "from": "SGSN",
    "to": "HLR",
    "msg": "MAP SEND AUTHENTICATION INFO",
    "iface": "Gr (MAP)",
    "proto": "MAP",
    "stack": "TCAP Begin / MAP",
    "desc": "Le SGSN demande des triplets au HLR/AuC.",
    "params": {
     "MAP": {
      "Operation": "sendAuthenticationInfo (56)",
      "IMSI": "001010123456789",
      "requestingNodeType": "sgsn",
      "numberOfRequestedVectors": "5"
     }
    }
   },
   {
    "id": "e3",
    "from": "HLR",
    "to": "SGSN",
    "msg": "MAP SEND AUTHENTICATION INFO ack",
    "iface": "Gr (MAP)",
    "proto": "MAP",
    "stack": "TCAP End / MAP",
    "desc": "Triplets RAND/SRES/Kc.",
    "params": {
     "MAP": {
      "Triplet[0].RAND": "11 2C 84 F0 9A 3B 6E 71 D5 08 C3 4A 92 BE 07 6D",
      "Triplet[0].SRES": "5D 21 A9 03",
      "Triplet[0].Kc": "A0 4F 19 77 C2 3E 58 D1"
     }
    }
   },
   {
    "id": "e4",
    "from": "SGSN",
    "to": "MS",
    "msg": "AUTHENTICATION AND CIPHERING REQUEST",
    "iface": "Gb / Um",
    "proto": "GMM",
    "stack": "LLC / GMM",
    "desc": "En GPRS le chiffrement (GEA) est réalisé au niveau LLC par le SGSN, et non par la BTS.",
    "params": {
     "GMM": {
      "Ciphering Algorithm": "GEA/3",
      "RAND": "11 2C 84 F0 9A 3B 6E 71 D5 08 C3 4A 92 BE 07 6D",
      "CKSN": "0",
      "IMEISV Request": "Oui"
     }
    }
   },
   {
    "id": "e5",
    "from": "MS",
    "to": "SGSN",
    "msg": "AUTHENTICATION AND CIPHERING RESPONSE",
    "iface": "Um / Gb",
    "proto": "GMM",
    "stack": "LLC / GMM",
    "desc": "SRES calculé par la SIM.",
    "params": {
     "GMM": {
      "SRES": "5D 21 A9 03",
      "IMEISV": "35 209900 176148 23"
     }
    }
   },
   {
    "id": "e6",
    "from": "SGSN",
    "to": "HLR",
    "msg": "MAP UPDATE GPRS LOCATION",
    "iface": "Gr (MAP)",
    "proto": "MAP",
    "stack": "TCAP Begin / MAP",
    "desc": "Le SGSN s'enregistre auprès du HLR.",
    "params": {
     "MAP": {
      "Operation": "updateGprsLocation (opCode 23)",
      "IMSI": "001010123456789",
      "sgsn-Number": "999 70 00 04 01",
      "sgsn-Address": "10.10.4.1"
     }
    }
   },
   {
    "id": "e7",
    "from": "HLR",
    "to": "SGSN",
    "msg": "MAP INSERT SUBSCRIBER DATA",
    "iface": "Gr (MAP)",
    "proto": "MAP",
    "stack": "TCAP Continue / MAP",
    "desc": "Téléchargement du profil GPRS (contextes PDP souscrits).",
    "params": {
     "MAP": {
      "MSISDN": "999 70 11 22 33",
      "gprsSubscriptionData": {
       "pdp-ContextId 1": "APN « * » (wildcard), PDP type IPv4, QoS-Subscribed : Interactive THP 3",
       "pdp-ContextId 2": "APN « mms », IPv4"
      }
     }
    }
   },
   {
    "id": "e8",
    "from": "SGSN",
    "to": "HLR",
    "msg": "MAP INSERT SUBSCRIBER DATA ack",
    "iface": "Gr (MAP)",
    "proto": "MAP",
    "stack": "TCAP Continue / MAP",
    "desc": "Profil stocké au SGSN.",
    "params": {
     "MAP": {
      "Result": "OK"
     }
    }
   },
   {
    "id": "e9",
    "from": "HLR",
    "to": "SGSN",
    "msg": "MAP UPDATE GPRS LOCATION ack",
    "iface": "Gr (MAP)",
    "proto": "MAP",
    "stack": "TCAP End / MAP",
    "desc": "Enregistrement terminé.",
    "params": {
     "MAP": {
      "hlr-Number": "999 70 00 02 01"
     }
    }
   },
   {
    "id": "e10",
    "from": "SGSN",
    "to": "MS",
    "msg": "ATTACH ACCEPT",
    "iface": "Gb / Um",
    "proto": "GMM",
    "stack": "LLC / GMM (chiffré GEA/3)",
    "desc": "Attachement accepté, allocation d'un P-TMSI.",
    "params": {
     "GMM": {
      "Attach Result": "GPRS only attached",
      "Periodic RA Update Timer": "54 min",
      "RAI": "001-01-0100-RAC 01",
      "Allocated P-TMSI": "0xC0FFEE21"
     }
    }
   },
   {
    "id": "e11",
    "from": "MS",
    "to": "SGSN",
    "msg": "ATTACH COMPLETE",
    "iface": "Um / Gb",
    "proto": "GMM",
    "stack": "LLC / GMM",
    "desc": "Le mobile confirme la prise en compte du P-TMSI (TLLI local dérivé).",
    "params": {
     "GMM": {
      "Message": "Attach Complete"
     }
    }
   },
   {
    "id": "e12",
    "from": "MS",
    "to": "SGSN",
    "msg": "ACTIVATE PDP CONTEXT REQUEST",
    "iface": "Um / Gb",
    "proto": "SM",
    "stack": "LLC SAPI 1 / SM (TS 24.008)",
    "desc": "Le mobile demande l'ouverture d'une session de données vers l'APN.",
    "params": {
     "SM": {
      "NSAPI": "5",
      "LLC SAPI": "3",
      "Requested QoS": "Interactive, THP 3, MBR DL 2048 kbit/s",
      "Requested PDP Address": "IPv4 dynamique (0.0.0.0)",
      "Access Point Name": "web",
      "PCO": "IPCP: DNS Server Request"
     }
    }
   },
   {
    "id": "e13",
    "from": "SGSN",
    "to": "SGSN",
    "msg": "SGSN : contrôle abonnement + DNS APN",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Le SGSN vérifie l'APN dans le profil souscrit puis résout l'APN FQDN via le DNS GPRS pour sélectionner le GGSN.",
    "params": {
     "SGSN": {
      "APN souscrit": "* (wildcard) ✔",
      "Requête DNS": "web.mnc001.mcc001.gprs (A)",
      "Réponse DNS": "10.20.0.10 (enregistrement wildcard *.mnc001.mcc001.gprs)"
     }
    }
   },
   {
    "id": "e14",
    "from": "SGSN",
    "to": "GGSN",
    "msg": "GTP CREATE PDP CONTEXT REQUEST",
    "iface": "Gn (GTP)",
    "proto": "GTPC",
    "stack": "UDP 2123 / GTPv1-C (TS 29.060)",
    "desc": "Le SGSN demande au GGSN de créer le contexte et le tunnel GTP.",
    "params": {
     "GTPv1": {
      "Message Type": "16 (Create PDP Context Request)",
      "TEID (en-tête)": "0x00000000",
      "IMSI": "001010123456789",
      "Recovery": "7",
      "Selection Mode": "MS provided APN, subscription not verified",
      "TEID Data I": "0x0A010005",
      "TEID Control Plane": "0x0A01C005",
      "NSAPI": "5",
      "End User Address": "IETF IPv4, dynamique",
      "Access Point Name": "web",
      "SGSN Address (C / U)": "10.10.4.1 / 10.10.4.2",
      "MSISDN": "999 70 11 22 33",
      "QoS Profile": "Interactive THP 3, MBR 2048/384",
      "RAT Type": "GERAN (2)"
     }
    }
   },
   {
    "id": "e15",
    "from": "GGSN",
    "to": "GGSN",
    "msg": "GGSN : allocation IP + contexte",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Le GGSN vérifie que l'APN est configuré, alloue une adresse dans le pool, génère un Charging ID et crée le contexte.",
    "params": {
     "GGSN": {
      "APN « internet »": "Configuré ✔",
      "Pool": "10.45.0.0/16",
      "IP allouée": "10.45.12.34",
      "Charging ID": "0x5A3F0011"
     }
    }
   },
   {
    "id": "e16",
    "from": "GGSN",
    "to": "SGSN",
    "msg": "GTP CREATE PDP CONTEXT RESPONSE",
    "iface": "Gn (GTP)",
    "proto": "GTPC",
    "stack": "UDP 2123 / GTPv1-C",
    "desc": "Réponse du GGSN à la création du contexte.",
    "params": {
     "GTPv1": {
      "Message Type": "17 (Create PDP Context Response)",
      "TEID (en-tête)": "0x0A01C005",
      "Cause": "219 – Missing or unknown APN",
      "Recovery": "12"
     }
    }
   },
   {
    "id": "e17",
    "from": "SGSN",
    "to": "MS",
    "msg": "ACTIVATE PDP CONTEXT REJECT",
    "iface": "Gb / Um",
    "proto": "SM",
    "stack": "LLC / SM",
    "desc": "Le SGSN rejette la demande du mobile.",
    "params": {
     "SM": {
      "SM Cause": "#27 Missing or unknown APN"
     }
    }
   }
  ]
 },
 {
  "id": "tp-03-csfb",
  "workflowId": "4g-csfb-mt",
  "level": "Avancé",
  "title": "TP 03 — Échec CSFB sur appel entrant",
  "mission": "Depuis une intervention de nuit sur la MME, les abonnés LTE d'une zone ne reçoivent plus d'appels (l'appelant entend « abonné injoignable »). Les appels sortants CSFB et les données fonctionnent. Analysez la trace d'un appel entrant.",
  "questions": [
   {
    "type": "step",
    "q": "À quelle étape le workflow échoue-t-il ?",
    "points": 25
   },
   {
    "q": "Quel message, avec quelle cause, signe l'échec ?",
    "options": [
     "S1AP Paging sans réponse (timer T3413)",
     "EMM Service Reject #39 CS service temporarily not available",
     "MAP SRI error : Absent subscriber",
     "SGsAP-PAGING-REJECT, cause « IMSI detached for non-EPS services »"
    ],
    "points": 25
   },
   {
    "q": "Quelle est l'origine du problème ?",
    "options": [
     "Couverture UTRAN insuffisante (redirection impossible)",
     "Correspondance TAI→LAI manquante sur la MME → attach « EPS only », association SGs-NULL",
     "MSRN épuisés dans le VLR",
     "Bearer par défaut QCI 9 non établi"
    ],
    "points": 25
   },
   {
    "q": "Quelle action corrective proposez-vous ?",
    "options": [
     "Augmenter la plage de MSRN du VLR",
     "Activer le PS Handover vers l'UTRAN",
     "Restaurer la table TAI-LAI sur la MME, puis forcer un TAU ou un attach combiné",
     "Ajouter un bearer dédié QCI 1"
    ],
    "points": 25
   }
  ],
  "hints": [
   "Lisez l'état initial : quel est le résultat du dernier attach ?",
   "Qui répond au SGsAP-PAGING-REQUEST, et pourquoi pas le UE ?"
  ],
  "integre": true,
  "steps": [
   {
    "id": "e1",
    "from": "UE",
    "to": "UE",
    "msg": "Contexte : UE attaché combiné, en veille LTE",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Le UE a réalisé un attach combiné EPS/IMSI : l'association SGs est établie (SGs-ASSOCIATED), il est en ECM-IDLE sous LTE.",
    "params": {
     "État initial": {
      "EPS Attach Result": "EPS only (dernier attach après l'intervention sur la MME)",
      "SGs association (MME)": "SGs-NULL",
      "ECM": "ECM-IDLE",
      "LAI mappée": "MCC 001 / MNC 01 / LAC 0x0100",
      "EMM Cause reçue": "#18 CS domain not available",
      "Table TAI→LAI (TAC 0x1A2B)": "Absente",
      "Enregistrement VLR": "Ancien enregistrement SGs conservé (pas d'IMSI detach)"
     }
    }
   },
   {
    "id": "e2",
    "from": "PSTN",
    "to": "GMSC",
    "msg": "ISUP IAM",
    "iface": "ISUP",
    "proto": "ISUP",
    "stack": "ISUP",
    "desc": "Appel entrant vers le MSISDN.",
    "params": {
     "ISUP": {
      "CIC": "502",
      "Called Party Number": "999 70 11 22 33",
      "Calling Party Number": "999 25 30 00 00"
     }
    }
   },
   {
    "id": "e3",
    "from": "GMSC",
    "to": "HLR",
    "msg": "MAP SEND ROUTING INFORMATION",
    "iface": "C (MAP)",
    "proto": "MAP",
    "stack": "TCAP / MAP",
    "desc": "Interrogation du HLR.",
    "params": {
     "MAP": {
      "Operation": "sendRoutingInfo (22)",
      "msisdn": "999 70 11 22 33"
     }
    }
   },
   {
    "id": "e4",
    "from": "HLR",
    "to": "MSC",
    "msg": "MAP PROVIDE ROAMING NUMBER",
    "iface": "D (MAP)",
    "proto": "MAP",
    "stack": "TCAP / MAP",
    "desc": "Le HLR contacte le VLR enregistré via SGs.",
    "params": {
     "MAP": {
      "Operation": "provideRoamingNumber (4)",
      "IMSI": "001010123456789"
     }
    }
   },
   {
    "id": "e5",
    "from": "MSC",
    "to": "HLR",
    "msg": "MAP PROVIDE ROAMING NUMBER ack",
    "iface": "D (MAP)",
    "proto": "MAP",
    "stack": "TCAP / MAP",
    "desc": "MSRN alloué.",
    "params": {
     "MAP": {
      "roamingNumber": "999 70 90 00 17"
     }
    }
   },
   {
    "id": "e6",
    "from": "HLR",
    "to": "GMSC",
    "msg": "MAP SEND ROUTING INFORMATION ack",
    "iface": "C (MAP)",
    "proto": "MAP",
    "stack": "TCAP / MAP",
    "desc": "MSRN vers GMSC.",
    "params": {
     "MAP": {
      "roamingNumber": "999 70 90 00 17"
     }
    }
   },
   {
    "id": "e7",
    "from": "GMSC",
    "to": "MSC",
    "msg": "ISUP IAM (MSRN)",
    "iface": "ISUP",
    "proto": "ISUP",
    "stack": "ISUP",
    "desc": "Routage vers le MSC servant.",
    "params": {
     "ISUP": {
      "CIC": "63",
      "Called Party Number": "999 70 90 00 17",
      "Calling Party Number": "999 25 30 00 00"
     }
    }
   },
   {
    "id": "e8",
    "from": "MSC",
    "to": "MME",
    "msg": "SGsAP-PAGING-REQUEST",
    "iface": "SGs",
    "proto": "SGSAP",
    "stack": "SCTP / SGsAP (TS 29.118)",
    "desc": "Le VLR sait que le UE est joignable via SGs : il demande à la MME de le paginer.",
    "params": {
     "SGsAP": {
      "Message Type": "0x01",
      "IMSI": "001010123456789",
      "VLR Name": "msc01.vlr.mnc001.mcc001.3gppnetwork.org",
      "Service Indicator": "CS call indicator (1)",
      "TMSI": "0x4F2A19C3",
      "CLI": "999 25 30 00 00",
      "LAI": "MCC 001 / MNC 01 / LAC 0x0100"
     }
    }
   },
   {
    "id": "e9",
    "from": "MME",
    "to": "MSC",
    "msg": "SGsAP-PAGING-REJECT",
    "iface": "SGs",
    "proto": "SGSAP",
    "stack": "SGsAP",
    "desc": "Réponse de la MME à la demande de paging.",
    "params": {
     "SGsAP": {
      "Message Type": "0x02",
      "IMSI": "001010123456789",
      "SGs Cause": "IMSI detached for non-EPS services (0x04)"
     }
    }
   },
   {
    "id": "e10",
    "from": "MSC",
    "to": "MSC",
    "msg": "VLR : paging échoué → abonné injoignable",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Le VLR marque l'abonné comme non joignable pour le CS et libère l'appel.",
    "params": {
     "VLR": {
      "Résultat": "Absent subscriber",
      "Action": "Release call"
     }
    }
   },
   {
    "id": "e11",
    "from": "MSC",
    "to": "GMSC",
    "msg": "ISUP REL",
    "iface": "ISUP",
    "proto": "ISUP",
    "stack": "ISUP",
    "desc": "Libération de l'appel.",
    "params": {
     "ISUP": {
      "CIC": "63",
      "Cause Value": "#20 Subscriber absent"
     }
    }
   },
   {
    "id": "e12",
    "from": "GMSC",
    "to": "PSTN",
    "msg": "ISUP REL",
    "iface": "ISUP",
    "proto": "ISUP",
    "stack": "ISUP",
    "desc": "Annonce « abonné injoignable ».",
    "params": {
     "ISUP": {
      "CIC": "502",
      "Cause Value": "#20 Subscriber absent"
     }
    }
   }
  ]
 },
 {
  "id": "tp-04-aka",
  "workflowId": "3g-lu",
  "level": "Intermédiaire",
  "title": "TP 04 — « Pas de service » après un changement de carte SIM",
  "mission": "Une cliente a fait remplacer sa carte SIM en agence (même numéro, même IMSI). Depuis, son téléphone affiche « Pas de service » en 3G. Les autres abonnés de la zone n'ont aucun problème. Analysez la trace du Location Update.",
  "questions": [
   {
    "type": "step",
    "q": "À quelle étape le workflow échoue-t-il ?",
    "points": 25
   },
   {
    "q": "Quel message signe l'échec ?",
    "options": [
     "AUTHENTICATION FAILURE, cause #21 Synch failure",
     "LOCATION UPDATING REJECT #13 Roaming not allowed in this LA",
     "AUTHENTICATION FAILURE, cause #20 MAC failure",
     "MAP UPDATE LOCATION error : Unknown subscriber"
    ],
    "points": 25
   },
   {
    "q": "Quelle est l'origine du problème ?",
    "options": [
     "L'AuC calcule les vecteurs avec la clé (Ki / OPc) de l'ancienne carte, et non celle de la nouvelle",
     "Une désynchronisation du numéro de séquence SQN entre la USIM et l'AuC",
     "Une fausse station de base qui intercepte le UE",
     "Le VLR, qui n'a pas reçu de quintuplets"
    ],
    "points": 25
   },
   {
    "q": "Quelle action corrective proposez-vous ?",
    "options": [
     "Forcer une resynchronisation SQN (AUTS)",
     "Charger dans l'AuC le profil de la nouvelle carte (Ki / OPc du lot 2026-C), corriger le lien IMSI → carte, puis redémarrer le terminal",
     "Désactiver l'authentification sur le VLR",
     "Remplacer à nouveau la carte par une carte du lot 2019-A"
    ],
    "points": 25
   }
  ],
  "hints": [
   "Comparez la carte utilisée par l'AuC et celle qui se trouve dans le terminal.",
   "Qui refuse l'authentification : le réseau ou la USIM ?"
  ],
  "integre": true,
  "steps": [
   {
    "id": "e1",
    "from": "UE",
    "to": "RNC",
    "msg": "RRC CONNECTION REQUEST",
    "iface": "Uu (RACH/CCCH)",
    "proto": "RRC",
    "stack": "RRC (TS 25.331)",
    "desc": "Demande d'établissement d'une connexion RRC.",
    "params": {
     "RRC": {
      "Initial UE Identity": "TMSI-and-LAI 0x4F2A19C3",
      "Establishment Cause": "registration",
      "Protocol Error Indicator": "false"
     }
    }
   },
   {
    "id": "e2",
    "from": "RNC",
    "to": "UE",
    "msg": "RRC CONNECTION SETUP",
    "iface": "Uu (FACH)",
    "proto": "RRC",
    "stack": "RRC",
    "desc": "Le RNC alloue un U-RNTI et une configuration de radio bearers de signalisation (SRB1-3).",
    "params": {
     "RRC": {
      "U-RNTI": "SRNC 12 / S-RNTI 0x0A13F",
      "RRC State Indicator": "CELL_DCH",
      "SRB": "SRB1-SRB3 (DCCH)"
     }
    }
   },
   {
    "id": "e3",
    "from": "UE",
    "to": "RNC",
    "msg": "RRC CONNECTION SETUP COMPLETE",
    "iface": "Uu (DCH)",
    "proto": "RRC",
    "stack": "RRC",
    "desc": "Le UE transmet ses capacités radio et les valeurs START (initialisation du chiffrement).",
    "params": {
     "RRC": {
      "START CS / PS": "0x0003A / 0x0001F",
      "UE Radio Access Capability": "R7, HSDPA cat. 14, HSUPA cat. 6",
      "Integrity": "UIA1, UIA2",
      "Ciphering": "UEA0, UEA1, UEA2"
     }
    }
   },
   {
    "id": "e4",
    "from": "UE",
    "to": "RNC",
    "msg": "INITIAL DIRECT TRANSFER [LOCATION UPDATING REQUEST]",
    "iface": "Uu",
    "proto": "RRC",
    "stack": "RRC / NAS",
    "desc": "Le message NAS initial est encapsulé dans RRC.",
    "params": {
     "RRC": {
      "CN Domain Identity": "CS domain",
      "Intra Domain NAS Node Selector": "TMSI-based"
     },
     "MM": {
      "Location Updating Type": "Normal location updating (00)",
      "Ciphering Key Sequence Number": "7 (aucune clé)",
      "LAI (ancien)": "001-01-LAC 0x0090",
      "Mobile Identity": "IMSI 001010123456789",
      "MS Classmark 3": "UMTS FDD, GSM 900/1800"
     }
    }
   },
   {
    "id": "e5",
    "from": "RNC",
    "to": "MSCS",
    "msg": "RANAP INITIAL UE MESSAGE [LOCATION UPDATING REQUEST]",
    "iface": "Iu-CS (CP)",
    "proto": "RANAP",
    "stack": "SCCP CR / RANAP (TS 25.413)",
    "desc": "Le RNC ouvre la connexion de signalisation Iu (SCCP) vers le cœur et relaie le message NAS.",
    "params": {
     "RANAP": {
      "Procedure Code": "19 (InitialUE-Message)",
      "CN-DomainIndicator": "cs-domain",
      "LAI": "MCC 001 / MNC 01 / LAC 0x0100",
      "SAI": "001-01-0100-SAC 0x2201",
      "IuSigConId": "0x00A3F1",
      "NAS-PDU": "LOCATION UPDATING REQUEST"
     }
    }
   },
   {
    "id": "e6",
    "from": "MSCS",
    "to": "HLR",
    "msg": "MAP SEND AUTHENTICATION INFO",
    "iface": "D (MAP)",
    "proto": "MAP",
    "stack": "TCAP Begin / MAP v3",
    "desc": "Demande de quintuplets (vecteurs d'authentification UMTS) au HLR/AuC.",
    "params": {
     "MAP": {
      "Operation": "sendAuthenticationInfo (56)",
      "IMSI": "001010123456789",
      "numberOfRequestedVectors": "5",
      "requestingNodeType": "vlr"
     }
    }
   },
   {
    "id": "e7",
    "from": "HLR",
    "to": "MSCS",
    "msg": "MAP SEND AUTHENTICATION INFO ack",
    "iface": "D (MAP)",
    "proto": "MAP",
    "stack": "TCAP End / MAP",
    "desc": "L'AuC génère les quintuplets : RAND, XRES = f2(K,RAND), CK = f3, IK = f4, AUTN = SQN⊕AK ‖ AMF ‖ MAC (f1).",
    "params": {
     "MAP": {
      "authenticationSetList": "quintupletList (5 vecteurs)",
      "Q[0].RAND": "3C 9A 51 E2 07 B4 6D 18 F2 C0 A9 44 7E 13 85 D6",
      "Q[0].XRES": "B1 7E 02 4C 9D 31 A8 66",
      "Q[0].CK": "16 octets",
      "Q[0].IK": "16 octets",
      "Q[0].AUTN": "SQN⊕AK 6 o. ‖ AMF 0x8000 ‖ MAC 8 o."
     },
     "AuC": {
      "Profil carte utilisé": "ICCID 8922 6012 1903 2201 884 (lot 2019-A)",
      "Algorithme": "MILENAGE, OPc du lot 2019-A"
     }
    }
   },
   {
    "id": "e8",
    "from": "MSCS",
    "to": "UE",
    "msg": "AUTHENTICATION REQUEST",
    "iface": "Iu-CS / Uu",
    "proto": "MM",
    "stack": "RANAP Direct Transfer / RRC DL Direct Transfer / NAS",
    "desc": "Le réseau envoie RAND et AUTN.",
    "params": {
     "NAS": {
      "Ciphering Key Sequence Number / KSI": "1",
      "RAND": "3C 9A 51 E2 07 B4 6D 18 F2 C0 A9 44 7E 13 85 D6",
      "AUTN": "8E 0F 6A 21 D3 47 80 00 5B C2 91 0A 77 E4 3F 1D"
     }
    }
   },
   {
    "id": "e9",
    "from": "UE",
    "to": "UE",
    "msg": "USIM : vérification AUTN (MAC, SQN)",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "La USIM calcule XMAC à partir de RAND et de sa clé, puis le compare au MAC reçu dans l'AUTN.",
    "params": {
     "USIM": {
      "Carte": "ICCID 8922 6012 6031 0045 117 (lot 2026-C)",
      "XMAC calculé": "4A 91 0C 7E 22 D8 F1 03",
      "MAC reçu (AUTN)": "77 1B E0 59 C4 2A 8D 6F",
      "XMAC = MAC": "✘ non",
      "SQN": "Non vérifié"
     }
    }
   },
   {
    "id": "e10",
    "from": "UE",
    "to": "MSCS",
    "msg": "AUTHENTICATION FAILURE",
    "iface": "Uu / Iu-CS",
    "proto": "MM",
    "stack": "RRC UL Direct Transfer / RANAP / MM",
    "desc": "Le UE refuse l'authentification du réseau.",
    "params": {
     "MM": {
      "Message": "Authentication Failure",
      "Reject Cause": "#20 MAC failure"
     }
    }
   },
   {
    "id": "e11",
    "from": "MSCS",
    "to": "MSCS",
    "msg": "VLR : échec signalé par le UE",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Le VLR ne poursuit pas avec un autre vecteur : il signale l'échec au HLR.",
    "params": {
     "VLR": {
      "Cause reçue": "MAC failure",
      "Décision": "Rapport au HLR, rejet de l'authentification"
     }
    }
   },
   {
    "id": "e12",
    "from": "MSCS",
    "to": "HLR",
    "msg": "MAP AUTHENTICATION FAILURE REPORT",
    "iface": "D (MAP)",
    "proto": "MAP",
    "stack": "TCAP Begin / MAP v3",
    "desc": "Rapport d'échec d'authentification.",
    "params": {
     "MAP": {
      "Operation": "authenticationFailureReport (15)",
      "IMSI": "001010123456789",
      "failureCause": "wrongNetworkSignature (1)",
      "accessType": "locationUpdating",
      "re-attempt": "false"
     }
    }
   },
   {
    "id": "e13",
    "from": "HLR",
    "to": "MSCS",
    "msg": "MAP AUTHENTICATION FAILURE REPORT ack",
    "iface": "D (MAP)",
    "proto": "MAP",
    "stack": "TCAP End / MAP",
    "desc": "Accusé.",
    "params": {
     "MAP": {
      "Result": "OK"
     }
    }
   },
   {
    "id": "e14",
    "from": "MSCS",
    "to": "UE",
    "msg": "AUTHENTICATION REJECT",
    "iface": "Iu-CS / Uu",
    "proto": "MM",
    "stack": "RANAP / RRC / MM",
    "desc": "Le UE considère sa USIM invalide pour les services CS jusqu'à sa remise sous tension.",
    "params": {
     "MM": {
      "Message": "Authentication Reject"
     }
    }
   },
   {
    "id": "e15",
    "from": "MSCS",
    "to": "RNC",
    "msg": "RANAP IU RELEASE COMMAND / COMPLETE",
    "iface": "Iu-CS (CP)",
    "proto": "RANAP",
    "stack": "RANAP",
    "desc": "Libération de la connexion.",
    "params": {
     "RANAP": {
      "Cause": "nAS : normal-release"
     }
    }
   }
  ]
 },
 {
  "id": "tp-05-volte-qci1",
  "workflowId": "4g-volte-mo",
  "level": "Avancé",
  "title": "TP 05 — Appels VoLTE en échec après une mise à jour des eNodeB",
  "mission": "Depuis la mise à jour logicielle de la nuit sur les eNodeB d'un quartier, les appels VoLTE échouent : l'appelant entend une tonalité d'échec au bout d'une seconde. La navigation Internet et l'enregistrement IMS fonctionnent. Analysez la trace d'un appel sortant.",
  "questions": [
   {
    "type": "step",
    "q": "À quelle étape le workflow échoue-t-il ?",
    "points": 25
   },
   {
    "q": "Quel message, avec quelle cause, signe l'échec ?",
    "options": [
     "SIP 403 Forbidden du S-CSCF",
     "S1AP E-RAB SETUP RESPONSE : E-RAB 7 en échec, « not-supported-QCI-value »",
     "Diameter AAA (Rx) : 5065 REQUESTED_SERVICE_NOT_AUTHORIZED",
     "ISUP REL #34 No circuit available"
    ],
    "points": 25
   },
   {
    "q": "Quelle est l'origine du problème ?",
    "options": [
     "Le PCRF n'autorise pas le média audio",
     "Le pool d'adresses IP de l'APN ims est épuisé",
     "Le MGCF n'a plus de circuits vers le PSTN",
     "Le profil QCI 1 (configuration du DRB voix) a disparu des eNodeB lors de la mise à jour"
    ],
    "points": 25
   },
   {
    "q": "Quelle action corrective proposez-vous ?",
    "options": [
     "Augmenter le débit garanti demandé par le P-CSCF",
     "Désactiver les préconditions dans le profil MMTel",
     "Réappliquer le profil QCI 1 (RLC UM, ROHC, priorité, admission GBR) sur les eNodeB mis à jour, puis tester un appel VoLTE",
     "Basculer définitivement tous les abonnés en CSFB"
    ],
    "points": 25
   }
  ],
  "hints": [
   "La règle PCC voix a-t-elle été acceptée par le PCRF et le P-GW ?",
   "Quel équipement refuse le bearer dédié, et avec quelle cause ?"
  ],
  "integre": true,
  "steps": [
   {
    "id": "e1",
    "from": "UE",
    "to": "UE",
    "msg": "Contexte : UE enregistré IMS, en connexion",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Bearers par défaut actifs : EBI 5 (internet, QCI 9) et EBI 6 (ims, QCI 5). L'usager compose le 999 25 30 00 00.",
    "params": {
     "UE": {
      "IMS": "Enregistré (sip:+99970112233@ims.mnc001.mcc001.3gppnetwork.org)",
      "ECM": "ECM-CONNECTED",
      "Bearers": "EBI 5 QCI 9, EBI 6 QCI 5"
     }
    }
   },
   {
    "id": "e2",
    "from": "UE",
    "to": "PCSCF",
    "msg": "SIP INVITE",
    "iface": "Gm (SIP)",
    "proto": "SIP",
    "stack": "SIP / IPsec ESP / UDP / IP — bearer IMS QCI 5",
    "path": [
     "UE",
     "ENB",
     "SGW",
     "PGW",
     "PCSCF"
    ],
    "desc": "Offre SDP AMR-WB / AMR : aucune ressource n'est encore réservée (préconditions « curr:qos none »).",
    "params": {
     "SIP": {
      "Request-Line": "INVITE tel:+99925300000 SIP/2.0",
      "From": "<sip:+99970112233@ims.mnc001.mcc001.3gppnetwork.org>",
      "P-Preferred-Service": "urn:urn-7:3gpp-service.ims.icsi.mmtel",
      "Supported": "100rel, precondition, timer",
      "Accept-Contact": "*;+g.3gpp.icsi-ref=\"urn%3Aurn-7%3A3gpp-service.ims.icsi.mmtel\""
     },
     "SDP": {
      "c=": "IN IP4 10.46.0.9",
      "m=": "audio 49152 RTP/AVP 116 118 100",
      "a=rtpmap": "116 AMR-WB/16000 · 118 AMR/8000 · 100 telephone-event/16000",
      "b=": "AS:49",
      "Préconditions": "a=curr:qos local none · a=curr:qos remote none · a=des:qos mandatory local sendrecv · a=des:qos optional remote sendrecv"
     }
    }
   },
   {
    "id": "e3",
    "from": "PCSCF",
    "to": "UE",
    "msg": "SIP 100 Trying",
    "iface": "Gm (SIP)",
    "proto": "SIP",
    "stack": "SIP / IPsec ESP / UDP / IP — bearer IMS QCI 5",
    "path": [
     "PCSCF",
     "PGW",
     "SGW",
     "ENB",
     "UE"
    ],
    "desc": "Le P-CSCF prend en charge la requête.",
    "params": {
     "SIP": {
      "Status-Line": "SIP/2.0 100 Trying"
     }
    }
   },
   {
    "id": "e4",
    "from": "PCSCF",
    "to": "SCSCF",
    "msg": "SIP INVITE",
    "iface": "Mw",
    "proto": "SIP",
    "stack": "SIP",
    "desc": "Le P-CSCF affirme l'identité de l'appelant et suit la Service-Route.",
    "params": {
     "SIP": {
      "Route": "<sip:orig@scscf01.ims.mnc001.mcc001.3gppnetwork.org;lr>",
      "P-Asserted-Identity": "<sip:+99970112233@ims.mnc001.mcc001.3gppnetwork.org>, <tel:+99970112233>",
      "P-Asserted-Service": "urn:urn-7:3gpp-service.ims.icsi.mmtel",
      "P-Charging-Vector": "icid-value=BX07A1"
     }
    }
   },
   {
    "id": "e5",
    "from": "SCSCF",
    "to": "TAS",
    "msg": "SIP INVITE (iFC originating)",
    "iface": "ISC",
    "proto": "SIP",
    "stack": "SIP",
    "desc": "L'iFC 2 (INVITE, sessionCase originating) envoie la requête au TAS.",
    "params": {
     "SIP": {
      "Route": "<sip:tas01.ims.mnc001.mcc001.3gppnetwork.org;lr>, <sip:scscf01.ims.mnc001.mcc001.3gppnetwork.org;lr;orig>"
     }
    }
   },
   {
    "id": "e6",
    "from": "TAS",
    "to": "SCSCF",
    "msg": "SIP INVITE",
    "iface": "ISC",
    "proto": "SIP",
    "stack": "SIP",
    "desc": "Services originating appliqués (OIP/OIR, restrictions d'appels sortants), la requête revient au S-CSCF.",
    "params": {
     "TAS": {
      "OIR": "Non souscrit (identité présentée)",
      "Barring": "Aucun"
     }
    }
   },
   {
    "id": "e7",
    "from": "SCSCF",
    "to": "SCSCF",
    "msg": "S-CSCF / BGCF : tel URI sans correspondance ENUM → sortie CS",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Le numéro n'appartient à aucun abonné IMS : le BGCF choisit le MGCF de sortie vers le PSTN.",
    "params": {
     "S-CSCF": {
      "ENUM": "Pas de NAPTR (abonné non IMS)",
      "BGCF": "Sortie locale → mgcf01"
     }
    }
   },
   {
    "id": "e8",
    "from": "SCSCF",
    "to": "MGCF",
    "msg": "SIP INVITE",
    "iface": "Mg / Mj (SIP)",
    "proto": "SIP",
    "stack": "SIP",
    "desc": "La requête atteint le MGCF.",
    "params": {
     "SIP": {
      "Request-Line": "INVITE tel:+99925300000 SIP/2.0"
     }
    }
   },
   {
    "id": "e9",
    "from": "MGCF",
    "to": "PSTN",
    "msg": "ISUP IAM (test de continuité demandé)",
    "iface": "ISUP",
    "proto": "ISUP",
    "stack": "MTP3 / ISUP",
    "desc": "Les préconditions ne sont pas encore remplies : le MGCF émet l'IAM en annonçant un COT à venir, ce qui retient la sonnerie chez l'appelé.",
    "params": {
     "ISUP": {
      "CIC": "830",
      "Called Party Number": "999 25 30 00 00",
      "Calling Party Number": "999 70 11 22 33 (depuis P-Asserted-Identity)",
      "Nature of Connection Indicators": "Continuity check performed on previous circuit",
      "Transmission Medium Requirement": "3,1 kHz audio"
     },
     "IM-MGW (H.248 Mn)": {
      "Contexte": "RTP AMR-WB ↔ TDM G.711 (transcodage)"
     }
    }
   },
   {
    "id": "e10",
    "from": "MGCF",
    "to": "SCSCF",
    "msg": "SIP 183 Session Progress",
    "iface": "Mg / Mj (SIP)",
    "proto": "SIP",
    "stack": "SIP",
    "desc": "Réponse SDP du MGCF (port de l'IM-MGW). Le côté MGCF a déjà ses ressources ; il demande confirmation de celles du UE.",
    "params": {
     "SIP": {
      "Require": "100rel, precondition",
      "RSeq": "1"
     },
     "SDP": {
      "c=": "IN IP4 10.80.1.5",
      "m=": "audio 30000 RTP/AVP 116 100",
      "Préconditions": "a=curr:qos local sendrecv · a=curr:qos remote none · a=des:qos mandatory local sendrecv · a=des:qos mandatory remote sendrecv · a=conf:qos remote sendrecv"
     }
    }
   },
   {
    "id": "e11",
    "from": "SCSCF",
    "to": "PCSCF",
    "msg": "SIP 183 Session Progress",
    "iface": "Mw",
    "proto": "SIP",
    "stack": "SIP",
    "desc": "Remonte par le TAS puis le S-CSCF jusqu'au P-CSCF, qui connaît maintenant l'offre et la réponse SDP.",
    "params": {
     "SIP": {
      "Status-Line": "SIP/2.0 183 Session Progress"
     }
    }
   },
   {
    "id": "e12",
    "from": "PCSCF",
    "to": "PCRF",
    "msg": "DIAMETER AAR (Rx)",
    "iface": "Rx",
    "proto": "DIAMETER",
    "stack": "Diameter Rx (TS 29.214)",
    "desc": "L'offre et la réponse SDP sont connues : le P-CSCF décrit le flux média au PCRF pour obtenir les ressources.",
    "params": {
     "Diameter": {
      "Command-Code": "265 (AAR)",
      "Application-Id": "16777236 (Rx)",
      "AF-Application-Identifier": "IMS Services",
      "Framed-IP-Address": "10.46.0.9",
      "Media-Component-Description": {
       "Media-Type": "AUDIO (0)",
       "Max-Requested-Bandwidth-UL / DL": "49 000 / 49 000 bit/s",
       "Codec-Data": "AMR-WB 12,65 kbit/s, ptime 20",
       "Flow-Description": "permit out 17 from 10.80.1.5 30000 to 10.46.0.9 49152 · permit out 17 from 10.46.0.9 49152 to 10.80.1.5 30000",
       "Flow-Status": "ENABLED (2)"
      },
      "Specific-Action": "INDICATION_OF_LOSS_OF_BEARER, INDICATION_OF_RELEASE_OF_BEARER"
     }
    }
   },
   {
    "id": "e13",
    "from": "PCRF",
    "to": "PCSCF",
    "msg": "DIAMETER AAA (Rx)",
    "iface": "Rx",
    "proto": "DIAMETER",
    "stack": "Diameter Rx",
    "desc": "Demande acceptée par le PCRF.",
    "params": {
     "Diameter": {
      "Command-Code": "265 (AAA)",
      "Result-Code": "2001 DIAMETER_SUCCESS"
     }
    }
   },
   {
    "id": "e14",
    "from": "PCRF",
    "to": "PGW",
    "msg": "DIAMETER RAR (Gx) — Charging-Rule-Install",
    "iface": "Gx",
    "proto": "DIAMETER",
    "stack": "Diameter Gx (TS 29.212)",
    "desc": "Le PCRF traduit la description média en règle PCC : bearer garanti QCI 1.",
    "params": {
     "Diameter": {
      "Command-Code": "258 (RAR)",
      "Charging-Rule-Install": {
       "Charging-Rule-Name": "volte-audio-1",
       "QoS-Class-Identifier": "1",
       "Guaranteed-Bitrate-UL / DL": "49 000 / 49 000 bit/s",
       "ARP": "Priority 2, pre-emption capability enabled, vulnerability disabled",
       "Flow-Information": "permit out 17 from 10.80.1.5 30000 to 10.46.0.9 49152 · permit out 17 from 10.46.0.9 49152 to 10.80.1.5 30000"
      }
     }
    }
   },
   {
    "id": "e15",
    "from": "PGW",
    "to": "PCRF",
    "msg": "DIAMETER RAA (Gx)",
    "iface": "Gx",
    "proto": "DIAMETER",
    "stack": "Diameter Gx",
    "desc": "Règle installée dans le PCEF.",
    "params": {
     "Diameter": {
      "Result-Code": "2001 DIAMETER_SUCCESS"
     }
    }
   },
   {
    "id": "e16",
    "from": "PGW",
    "to": "SGW",
    "msg": "GTPv2 CREATE BEARER REQUEST",
    "iface": "S5/S8",
    "proto": "GTPC",
    "stack": "GTPv2-C (TS 29.274)",
    "desc": "Le P-GW crée le bearer dédié rattaché à la connexion PDN ims.",
    "params": {
     "GTPv2": {
      "Message Type": "95",
      "Linked EPS Bearer ID": "6 (bearer par défaut ims, QCI 5)",
      "Bearer Context": {
       "EBI": "0 (à allouer par la MME)",
       "Bearer QoS": "QCI 1, GBR / MBR 49 kbit/s",
       "TFT": "2 filtres paquets (RTP montant et descendant)",
       "S5/S8-U PGW F-TEID": "0x0000C177 @ 10.60.0.2"
      }
     }
    }
   },
   {
    "id": "e17",
    "from": "SGW",
    "to": "MME",
    "msg": "GTPv2 CREATE BEARER REQUEST",
    "iface": "S11",
    "proto": "GTPC",
    "stack": "GTPv2-C",
    "desc": "Relais vers la MME avec le F-TEID S1-U du S-GW.",
    "params": {
     "GTPv2": {
      "Message Type": "95",
      "Bearer Context": "QCI 1, S1-U SGW F-TEID 0x0000B577 @ 10.50.0.2"
     }
    }
   },
   {
    "id": "e18",
    "from": "MME",
    "to": "ENB",
    "msg": "S1AP E-RAB SETUP REQUEST [Activate Dedicated EPS Bearer Context Request]",
    "iface": "S1-MME",
    "proto": "S1AP",
    "stack": "S1AP / NAS ESM",
    "desc": "La MME alloue l'EBI 7 et demande à l'eNodeB de créer l'E-RAB garanti.",
    "params": {
     "S1AP": {
      "Procedure Code": "5 (E-RABSetup)",
      "E-RAB ID": "7",
      "QCI": "1",
      "GBR UL / DL": "49 / 49 kbit/s",
      "Transport Layer Address": "10.50.0.2",
      "GTP-TEID": "0x0000B577"
     },
     "NAS-ESM": {
      "Message": "Activate Dedicated EPS Bearer Context Request",
      "EBI": "7",
      "Linked EBI": "6",
      "EPS QoS": "QCI 1, GBR 49 kbit/s",
      "TFT": "RTP 10.46.0.9:49152 ↔ 10.80.1.5 30000"
     }
    }
   },
   {
    "id": "e19",
    "from": "ENB",
    "to": "MME",
    "msg": "S1AP E-RAB SETUP RESPONSE",
    "iface": "S1-MME",
    "proto": "S1AP",
    "stack": "S1AP",
    "desc": "Réponse de l'eNodeB à la demande d'E-RAB.",
    "params": {
     "S1AP": {
      "E-RAB Setup List": "(vide)",
      "E-RAB Failed to Setup List": {
       "E-RAB ID": "7",
       "Cause": "radioNetwork : not-supported-QCI-value"
      }
     }
    }
   },
   {
    "id": "e20",
    "from": "MME",
    "to": "SGW",
    "msg": "GTPv2 CREATE BEARER RESPONSE",
    "iface": "S11",
    "proto": "GTPC",
    "stack": "GTPv2-C",
    "desc": "La MME répond au S-GW.",
    "params": {
     "GTPv2": {
      "Message Type": "96",
      "Cause": "73 – No resources available",
      "Bearer Context": "EBI 0, cause 73"
     }
    }
   },
   {
    "id": "e21",
    "from": "SGW",
    "to": "PGW",
    "msg": "GTPv2 CREATE BEARER RESPONSE",
    "iface": "S5/S8",
    "proto": "GTPC",
    "stack": "GTPv2-C",
    "desc": "Relais vers le P-GW.",
    "params": {
     "GTPv2": {
      "Message Type": "96",
      "Cause": "73 – No resources available"
     }
    }
   },
   {
    "id": "e22",
    "from": "PGW",
    "to": "PCRF",
    "msg": "DIAMETER CCR-U (Gx) — Charging-Rule-Report",
    "iface": "Gx",
    "proto": "DIAMETER",
    "stack": "Diameter Gx",
    "desc": "Le PCEF rend compte de l'état de la règle voix.",
    "params": {
     "Diameter": {
      "CC-Request-Type": "UPDATE_REQUEST (2)",
      "Charging-Rule-Report": {
       "Charging-Rule-Name": "volte-audio-1",
       "PCC-Rule-Status": "INACTIVE (1)",
       "Rule-Failure-Code": "RESOURCE_ALLOCATION_FAILURE (10)"
      }
     }
    }
   },
   {
    "id": "e23",
    "from": "PCRF",
    "to": "PGW",
    "msg": "DIAMETER CCA-U (Gx)",
    "iface": "Gx",
    "proto": "DIAMETER",
    "stack": "Diameter Gx",
    "desc": "Accusé.",
    "params": {
     "Diameter": {
      "Result-Code": "2001 DIAMETER_SUCCESS"
     }
    }
   },
   {
    "id": "e24",
    "from": "PCRF",
    "to": "PCSCF",
    "msg": "DIAMETER RAR (Rx)",
    "iface": "Rx",
    "proto": "DIAMETER",
    "stack": "Diameter Rx",
    "desc": "Le PCRF notifie le P-CSCF.",
    "params": {
     "Diameter": {
      "Command-Code": "258 (RAR)",
      "Specific-Action": "INDICATION_OF_FAILED_RESOURCES_ALLOCATION (9)",
      "Flows": "Média 1 (audio)"
     }
    }
   },
   {
    "id": "e25",
    "from": "PCSCF",
    "to": "PCRF",
    "msg": "DIAMETER RAA (Rx)",
    "iface": "Rx",
    "proto": "DIAMETER",
    "stack": "Diameter Rx",
    "desc": "Accusé.",
    "params": {
     "Diameter": {
      "Result-Code": "2001 DIAMETER_SUCCESS"
     }
    }
   },
   {
    "id": "e26",
    "from": "PCSCF",
    "to": "MGCF",
    "msg": "SIP CANCEL",
    "iface": "Mw / Mg",
    "proto": "SIP",
    "stack": "SIP",
    "path": [
     "PCSCF",
     "SCSCF",
     "MGCF"
    ],
    "desc": "Le P-CSCF termine la branche vers l'appelé.",
    "params": {
     "SIP": {
      "Method": "CANCEL",
      "Reason": "SIP;cause=580;text=\"Precondition failure\""
     }
    }
   },
   {
    "id": "e27",
    "from": "MGCF",
    "to": "PSTN",
    "msg": "ISUP REL",
    "iface": "ISUP",
    "proto": "ISUP",
    "stack": "ISUP",
    "desc": "Libération côté réseau fixe.",
    "params": {
     "ISUP": {
      "CIC": "830",
      "Cause Value": "#47 Resource unavailable, unspecified"
     }
    }
   },
   {
    "id": "e28",
    "from": "PCSCF",
    "to": "UE",
    "msg": "SIP 580 Precondition Failure",
    "iface": "Gm (SIP)",
    "proto": "SIP",
    "stack": "SIP / IPsec",
    "path": [
     "PCSCF",
     "PGW",
     "SGW",
     "ENB",
     "UE"
    ],
    "desc": "Réponse finale à l'INVITE de l'appelant.",
    "params": {
     "SIP": {
      "Status-Line": "SIP/2.0 580 Precondition Failure"
     }
    }
   }
  ]
 },
 {
  "id": "tp-06-ims-reg",
  "workflowId": "4g-volte-reg",
  "level": "Avancé",
  "title": "TP 06 — VoLTE indisponible après un changement de numéro",
  "mission": "Une cliente a changé de numéro la semaine dernière (nouveau numéro : 999 70 11 22 33 ; ancien : 999 70 33 44 55). Depuis, son téléphone n'affiche plus « VoLTE » : ses appels passent en 3G (CSFB). Internet en 4G fonctionne. Analysez la trace d'enregistrement IMS.",
  "questions": [
   {
    "type": "step",
    "q": "À quelle étape le workflow échoue-t-il ?",
    "points": 25
   },
   {
    "q": "Quel message signe l'échec ?",
    "options": [
     "SIP 401 Unauthorized en boucle",
     "Diameter UAA 5002 DIAMETER_ERROR_IDENTITIES_DONT_MATCH, puis SIP 403 Forbidden",
     "Diameter MAA 5001 DIAMETER_ERROR_USER_UNKNOWN",
     "Rejet de la connexion PDN ims (ESM #27)"
    ],
    "points": 25
   },
   {
    "q": "Quelle est l'origine du problème ?",
    "options": [
     "L'identité privée (IMPI) est inconnue du HSS",
     "L'adresse du P-CSCF est absente des PCO",
     "L'identité publique présentée (ancien numéro, inscrit dans l'ISIM) n'est plus associée à l'IMPI dans le HSS",
     "Les SA IPsec n'ont pas pu être négociées"
    ],
    "points": 25
   },
   {
    "q": "Quelle action corrective proposez-vous ?",
    "options": [
     "Mettre à jour l'IMPU de l'ISIM par OTA (ou remplacer la carte) et corriger la procédure de changement de numéro",
     "Réinitialiser le compteur SQN de l'ISIM",
     "Ajouter une deuxième adresse de P-CSCF",
     "Augmenter la durée d'enregistrement (Expires)"
    ],
    "points": 25
   }
  ],
  "hints": [
   "Quelle identité publique le terminal présente-t-il dans le REGISTER ?",
   "À quelle question le HSS répond-il dans un UAR ?"
  ],
  "integre": true,
  "steps": [
   {
    "id": "e1",
    "from": "UE",
    "to": "UE",
    "msg": "Contexte : attaché EPS (APN internet), capable VoLTE",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Le UE a reçu dans l'Attach Accept l'indication « IMS voice over PS session supported » : il ouvre une seconde connexion PDN vers l'APN ims.",
    "params": {
     "NAS-EMM": {
      "EPS Network Feature Support": "IMS VoPS = 1"
     },
     "UE": {
      "Bearer actif": "EBI 5 (internet, QCI 9)"
     }
    }
   },
   {
    "id": "e2",
    "from": "UE",
    "to": "MME",
    "msg": "PDN CONNECTIVITY REQUEST",
    "iface": "LTE-Uu / S1-MME",
    "proto": "NAS-ESM",
    "stack": "S1AP UL NAS Transport / ESM",
    "desc": "Demande d'une connexion PDN vers l'APN ims.",
    "params": {
     "NAS-ESM": {
      "PTI": "2",
      "Request Type": "Initial request",
      "PDN Type": "IPv4",
      "APN": "ims",
      "Protocol Configuration Options": "P-CSCF IPv4 Address Request, DNS Server Request"
     }
    }
   },
   {
    "id": "e3",
    "from": "MME",
    "to": "SGW",
    "msg": "GTPv2 CREATE SESSION REQUEST",
    "iface": "S11",
    "proto": "GTPC",
    "stack": "GTPv2-C",
    "desc": "Création de la session PDN ims (EBI 6).",
    "params": {
     "GTPv2": {
      "Message Type": "32",
      "APN": "ims",
      "Bearer Context": "EBI 6, QCI 5, ARP 1",
      "PCO": "P-CSCF Address Request"
     }
    }
   },
   {
    "id": "e4",
    "from": "SGW",
    "to": "PGW",
    "msg": "GTPv2 CREATE SESSION REQUEST",
    "iface": "S5/S8",
    "proto": "GTPC",
    "stack": "GTPv2-C",
    "desc": "Relais vers le P-GW de l'APN ims.",
    "params": {
     "GTPv2": {
      "Message Type": "32",
      "APN": "ims"
     }
    }
   },
   {
    "id": "e5",
    "from": "PGW",
    "to": "PCRF",
    "msg": "DIAMETER CCR-I (Gx)",
    "iface": "Gx",
    "proto": "DIAMETER",
    "stack": "Diameter Gx",
    "desc": "Ouverture de la session IP-CAN ims.",
    "params": {
     "Diameter": {
      "CC-Request-Type": "INITIAL_REQUEST (1)",
      "Called-Station-Id": "ims",
      "Framed-IP-Address": "10.46.0.9"
     }
    }
   },
   {
    "id": "e6",
    "from": "PCRF",
    "to": "PGW",
    "msg": "DIAMETER CCA-I (Gx)",
    "iface": "Gx",
    "proto": "DIAMETER",
    "stack": "Diameter Gx",
    "desc": "QoS du bearer par défaut ims : QCI 5 (signalisation IMS).",
    "params": {
     "Diameter": {
      "Result-Code": "2001 DIAMETER_SUCCESS",
      "Default-EPS-Bearer-QoS": "QCI 5, ARP 1",
      "APN-AMBR": "256 / 256 kbit/s"
     }
    }
   },
   {
    "id": "e7",
    "from": "PGW",
    "to": "SGW",
    "msg": "GTPv2 CREATE SESSION RESPONSE",
    "iface": "S5/S8",
    "proto": "GTPC",
    "stack": "GTPv2-C",
    "desc": "Adresse IP et adresse du P-CSCF allouées.",
    "params": {
     "GTPv2": {
      "Message Type": "33",
      "Cause": "16 – Request accepted",
      "PAA": "10.46.0.9",
      "PCO": "P-CSCF 10.70.0.10, DNS 10.70.0.53"
     }
    }
   },
   {
    "id": "e8",
    "from": "SGW",
    "to": "MME",
    "msg": "GTPv2 CREATE SESSION RESPONSE",
    "iface": "S11",
    "proto": "GTPC",
    "stack": "GTPv2-C",
    "desc": "F-TEID S1-U du S-GW pour l'EBI 6.",
    "params": {
     "GTPv2": {
      "Message Type": "33",
      "Bearer Context": "EBI 6, S1-U 0x0000B506 @ 10.50.0.2"
     }
    }
   },
   {
    "id": "e9",
    "from": "MME",
    "to": "ENB",
    "msg": "S1AP E-RAB SETUP REQUEST [Activate Default EPS Bearer Context Request]",
    "iface": "S1-MME",
    "proto": "S1AP",
    "stack": "S1AP / NAS ESM",
    "desc": "Création de l'E-RAB 6 (QCI 5).",
    "params": {
     "S1AP": {
      "E-RAB ID": "6",
      "QCI": "5",
      "ARP": "1"
     },
     "NAS-ESM": {
      "Message": "Activate Default EPS Bearer Context Request",
      "EBI": "6",
      "APN": "ims",
      "PDN Address": "10.46.0.9",
      "PCO": "P-CSCF 10.70.0.10"
     }
    }
   },
   {
    "id": "e10",
    "from": "ENB",
    "to": "UE",
    "msg": "RRC CONNECTION RECONFIGURATION",
    "iface": "LTE-Uu",
    "proto": "RRC",
    "stack": "RRC",
    "desc": "DRB de signalisation IMS (RLC AM).",
    "params": {
     "RRC": {
      "drb-ToAddModList": "DRB 2 (EPS bearer 6), RLC AM"
     }
    }
   },
   {
    "id": "e11",
    "from": "UE",
    "to": "ENB",
    "msg": "RRC CONNECTION RECONFIGURATION COMPLETE",
    "iface": "LTE-Uu",
    "proto": "RRC",
    "stack": "RRC",
    "desc": "DRB configuré.",
    "params": {
     "RRC": {
      "rrc-TransactionIdentifier": "1"
     }
    }
   },
   {
    "id": "e12",
    "from": "ENB",
    "to": "MME",
    "msg": "S1AP E-RAB SETUP RESPONSE",
    "iface": "S1-MME",
    "proto": "S1AP",
    "stack": "S1AP",
    "desc": "F-TEID S1-U de l'eNodeB.",
    "params": {
     "S1AP": {
      "E-RAB Setup List": "E-RAB 6, 10.30.5.17 TEID 0x00A60006"
     }
    }
   },
   {
    "id": "e13",
    "from": "UE",
    "to": "MME",
    "msg": "ACTIVATE DEFAULT EPS BEARER CONTEXT ACCEPT",
    "iface": "LTE-Uu / S1-MME",
    "proto": "NAS-ESM",
    "stack": "ESM",
    "desc": "Bearer ims accepté.",
    "params": {
     "NAS-ESM": {
      "EBI": "6"
     }
    }
   },
   {
    "id": "e14",
    "from": "MME",
    "to": "SGW",
    "msg": "GTPv2 MODIFY BEARER REQUEST / RESPONSE",
    "iface": "S11",
    "proto": "GTPC",
    "stack": "GTPv2-C",
    "desc": "Le chemin descendant du bearer ims est complet.",
    "params": {
     "GTPv2": {
      "Bearer Context": "EBI 6, S1-U eNB F-TEID 0x00A60006",
      "Cause": "16 – Request accepted"
     }
    }
   },
   {
    "id": "e15",
    "from": "UE",
    "to": "PCSCF",
    "msg": "SIP REGISTER (1)",
    "iface": "Gm (SIP)",
    "proto": "SIP",
    "stack": "SIP / IPsec ESP / UDP / IP — bearer IMS QCI 5",
    "path": [
     "UE",
     "ENB",
     "SGW",
     "PGW",
     "PCSCF"
    ],
    "desc": "Premier REGISTER, non protégé (port 5060) : le UE propose ses paramètres IPsec (Security-Client).",
    "params": {
     "SIP": {
      "Request-Line": "REGISTER sip:ims.mnc001.mcc001.3gppnetwork.org SIP/2.0",
      "From / To": "<sip:+99970334455@ims.mnc001.mcc001.3gppnetwork.org>",
      "Contact": "<sip:[10.46.0.9]:5060>;+sip.instance=\"<urn:gsma:imei:35209900-176148-0>\";+g.3gpp.icsi-ref=\"urn%3Aurn-7%3A3gpp-service.ims.icsi.mmtel\"",
      "Authorization": "Digest username=\"001010123456789@ims.mnc001.mcc001.3gppnetwork.org\", realm=\"ims.mnc001.mcc001.3gppnetwork.org\", nonce=\"\", response=\"\"",
      "Security-Client": "ipsec-3gpp; alg=hmac-sha-1-96; ealg=null; spi-c=11111; spi-s=22222; port-c=5062; port-s=5064",
      "Require / Supported": "sec-agree / path, sec-agree",
      "Expires": "600000"
     }
    }
   },
   {
    "id": "e16",
    "from": "PCSCF",
    "to": "SCSCF",
    "msg": "SIP REGISTER (1)",
    "iface": "Mw",
    "proto": "SIP",
    "stack": "SIP",
    "desc": "Le P-CSCF ajoute son Path et l'identifiant de taxation, puis transmet à l'I-CSCF (fonction intégrée au nœud I/S-CSCF).",
    "params": {
     "SIP": {
      "Path": "<sip:term@pcscf01.ims.mnc001.mcc001.3gppnetwork.org;lr>",
      "P-Visited-Network-ID": "\"ims.mnc001.mcc001.3gppnetwork.org\"",
      "P-Charging-Vector": "icid-value=AX01F3"
     }
    }
   },
   {
    "id": "e17",
    "from": "SCSCF",
    "to": "HSS",
    "msg": "DIAMETER UAR (User-Authorization-Request)",
    "iface": "Cx",
    "proto": "DIAMETER",
    "stack": "Diameter Cx (TS 29.229)",
    "desc": "L'I-CSCF demande quel S-CSCF doit servir l'abonné.",
    "params": {
     "Diameter": {
      "Command-Code": "300 (UAR)",
      "Application-Id": "16777216 (Cx)",
      "User-Name": "001010123456789@ims.mnc001.mcc001.3gppnetwork.org",
      "Public-Identity": "sip:+99970334455@ims.mnc001.mcc001.3gppnetwork.org",
      "User-Authorization-Type": "REGISTRATION (0)"
     }
    }
   },
   {
    "id": "e18",
    "from": "HSS",
    "to": "SCSCF",
    "msg": "DIAMETER UAA (User-Authorization-Answer)",
    "iface": "Cx",
    "proto": "DIAMETER",
    "stack": "Diameter Cx",
    "desc": "Réponse du HSS à la demande d'autorisation.",
    "params": {
     "Diameter": {
      "Command-Code": "300 (UAA)",
      "User-Name": "001010123456789@ims.mnc001.mcc001.3gppnetwork.org",
      "Experimental-Result-Code": "5002 DIAMETER_ERROR_IDENTITIES_DONT_MATCH"
     }
    }
   },
   {
    "id": "e19",
    "from": "SCSCF",
    "to": "PCSCF",
    "msg": "SIP 403 Forbidden",
    "iface": "Mw",
    "proto": "SIP",
    "stack": "SIP",
    "desc": "L'I-CSCF refuse l'enregistrement.",
    "params": {
     "SIP": {
      "Status-Line": "SIP/2.0 403 Forbidden"
     }
    }
   },
   {
    "id": "e20",
    "from": "PCSCF",
    "to": "UE",
    "msg": "SIP 403 Forbidden",
    "iface": "Gm (SIP)",
    "proto": "SIP",
    "stack": "SIP / IP — bearer IMS QCI 5",
    "path": [
     "PCSCF",
     "PGW",
     "SGW",
     "ENB",
     "UE"
    ],
    "desc": "Réponse finale au REGISTER.",
    "params": {
     "SIP": {
      "Status-Line": "SIP/2.0 403 Forbidden"
     }
    }
   },
   {
    "id": "e21",
    "from": "UE",
    "to": "UE",
    "msg": "UE : enregistrement IMS refusé",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Sans enregistrement IMS, le terminal utilise le CSFB pour la voix.",
    "params": {
     "UE": {
      "VoLTE": "Indisponible",
      "Appels": "Repli CSFB (domaine CS)",
      "Nouvel essai": "Après temporisation"
     }
    }
   }
  ]
 },
 {
  "id": "tp-07-pfcp",
  "workflowId": "5g-pdu",
  "level": "Avancé",
  "title": "TP 07 — Pas de données 5G après le redémarrage d'un UPF",
  "mission": "Cette nuit, l'UPF d'un site a redémarré après une coupure électrique. Depuis, les abonnés qui allument leur téléphone n'ont pas d'accès Internet en 5G (« Pas de connexion de données ») ; les sessions servies par un autre UPF fonctionnent. Analysez la trace d'établissement d'une PDU Session.",
  "questions": [
   {
    "type": "step",
    "q": "À quelle étape le workflow échoue-t-il ?",
    "points": 25
   },
   {
    "q": "Quel message signe l'échec ?",
    "options": [
     "NGAP PDU SESSION RESOURCE SETUP FAILURE (radio)",
     "Nudm_SDM_Get : 404 DATA_NOT_FOUND (DNN non souscrit)",
     "PFCP SESSION ESTABLISHMENT RESPONSE, cause 72 « No established PFCP Association »",
     "Npcf_SMPolicyControl_Create : 403 Forbidden"
    ],
    "points": 25
   },
   {
    "q": "Quelle est l'origine du problème ?",
    "options": [
     "L'abonné n'a pas souscrit au DNN internet",
     "Le gNodeB ne supporte pas le 5QI 9",
     "La tranche SST 1 est absente de l'Allowed NSSAI",
     "Le SMF n'a pas détecté le redémarrage de l'UPF (Recovery Time Stamp changé) et n'a pas rétabli l'association PFCP"
    ],
    "points": 25
   },
   {
    "q": "Quelle action corrective proposez-vous ?",
    "options": [
     "Ajouter le DNN internet au profil des abonnés",
     "Rétablir l'association PFCP, activer la détection de redémarrage (Recovery Time Stamp) et déclarer un UPF de secours pour le DNN",
     "Redémarrer tous les gNodeB du site",
     "Augmenter le back-off timer T3396"
    ],
    "points": 25
   }
  ],
  "hints": [
   "Comparez les deux Recovery Time Stamp connus du SMF.",
   "Que signifie la cause PFCP retournée par l'UPF ?"
  ],
  "integre": true,
  "steps": [
   {
    "id": "e1",
    "from": "UE",
    "to": "AMF",
    "msg": "UL NAS TRANSPORT [PDU SESSION ESTABLISHMENT REQUEST]",
    "iface": "NR-Uu / N2",
    "proto": "NAS-5GSM",
    "stack": "RRC / NGAP Uplink NAS Transport / 5GMM (UL NAS Transport) / 5GSM",
    "desc": "Le message 5GSM est encapsulé dans un message 5GMM ; l'AMF ne lit que l'enveloppe (DNN, S-NSSAI, ID de session).",
    "params": {
     "NAS-5GMM": {
      "Message": "UL NAS Transport",
      "Payload container type": "N1 SM information",
      "PDU session ID": "1",
      "Request type": "Initial request",
      "S-NSSAI": "SST 1",
      "DNN": "internet"
     },
     "NAS-5GSM": {
      "Message": "PDU Session Establishment Request",
      "PTI": "1",
      "PDU session type": "IPv4",
      "SSC mode": "1",
      "Integrity protection maximum data rate": "Full data rate"
     }
    }
   },
   {
    "id": "e2",
    "from": "AMF",
    "to": "NRF",
    "msg": "Nnrf_NFDiscovery (SMF)",
    "iface": "Nnrf",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TLS / TCP — SBI (JSON)",
    "desc": "Recherche d'un SMF pour le DNN et la tranche.",
    "params": {
     "HTTP2": {
      ":method": "GET",
      ":path": "/nnrf-disc/v1/nf-instances?target-nf-type=SMF&requester-nf-type=AMF&dnn=internet&snssais=[{\"sst\":1}]"
     }
    }
   },
   {
    "id": "e3",
    "from": "NRF",
    "to": "AMF",
    "msg": "200 OK (smf01)",
    "iface": "Nnrf",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TLS / TCP — SBI (JSON)",
    "desc": "SMF sélectionné.",
    "params": {
     "SearchResult": {
      "nfInstances": "smf01 — 10.100.0.31"
     }
    }
   },
   {
    "id": "e4",
    "from": "AMF",
    "to": "SMF",
    "msg": "Nsmf_PDUSession_CreateSMContext",
    "iface": "N11 (Nsmf)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TLS / TCP — SBI (JSON)",
    "desc": "Création du contexte de session dans le SMF, avec le message N1 du UE.",
    "params": {
     "HTTP2": {
      ":method": "POST",
      ":path": "/nsmf-pdusession/v1/sm-contexts",
      "Content-Type": "multipart/related (JSON + N1 SM)"
     },
     "SmContextCreateData": {
      "supi": "imsi-001010123456789",
      "pei": "imeisv-3520990017614823",
      "gpsi": "msisdn-99970112233",
      "pduSessionId": "1",
      "dnn": "internet",
      "sNssai": "SST 1",
      "servingNfId": "amf01",
      "anType": "3GPP_ACCESS",
      "ratType": "NR",
      "n1SmMsg": "PDU Session Establishment Request"
     }
    }
   },
   {
    "id": "e5",
    "from": "SMF",
    "to": "UDM",
    "msg": "Nudm_SDM_Get (sm-data)",
    "iface": "N10 (Nudm)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TLS / TCP — SBI (JSON)",
    "desc": "Données de session souscrites pour ce DNN.",
    "params": {
     "HTTP2": {
      ":method": "GET",
      ":path": "/nudm-sdm/v2/imsi-001010123456789/sm-data?dnn=internet&single-nssai={\"sst\":1}"
     }
    }
   },
   {
    "id": "e6",
    "from": "UDM",
    "to": "SMF",
    "msg": "200 OK (sm-data)",
    "iface": "N10 (Nudm)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TLS / TCP — SBI (JSON)",
    "desc": "Profil de session.",
    "params": {
     "SessionManagementSubscriptionData": {
      "dnnConfigurations.internet": {
       "pduSessionTypes": "IPV4 (défaut)",
       "sscModes": "SSC_MODE_1",
       "5gQosProfile": "5QI 9, ARP 8",
       "sessionAmbr": "100 Mbps / 200 Mbps"
      }
     }
    }
   },
   {
    "id": "e7",
    "from": "SMF",
    "to": "AMF",
    "msg": "201 Created (smContextRef)",
    "iface": "N11 (Nsmf)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TLS / TCP — SBI (JSON)",
    "desc": "Contexte créé ; la suite se fait de façon asynchrone.",
    "params": {
     "HTTP2": {
      ":status": "201",
      "location": "/nsmf-pdusession/v1/sm-contexts/smc-0001"
     }
    }
   },
   {
    "id": "e8",
    "from": "SMF",
    "to": "PCF",
    "msg": "Npcf_SMPolicyControl_Create",
    "iface": "N7 (Npcf)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TLS / TCP — SBI (JSON)",
    "desc": "Demande de la politique de session.",
    "params": {
     "HTTP2": {
      ":method": "POST",
      ":path": "/npcf-smpolicycontrol/v1/sm-policies"
     },
     "SmPolicyContextData": {
      "supi": "imsi-001010123456789",
      "pduSessionId": "1",
      "dnn": "internet",
      "ipv4Address": "10.47.0.5",
      "subsSessAmbr": "100 / 200 Mbps",
      "subsDefQos": "5QI 9, ARP 8"
     }
    }
   },
   {
    "id": "e9",
    "from": "PCF",
    "to": "SMF",
    "msg": "201 Created (SmPolicyDecision)",
    "iface": "N7 (Npcf)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TLS / TCP — SBI (JSON)",
    "desc": "Règles de session autorisées.",
    "params": {
     "SmPolicyDecision": {
      "sessRules": "authSessAmbr 100 / 200 Mbps, authDefQos 5QI 9 ARP 8",
      "pccRules": "default : flowInfos permit out ip from any to any, 5QI 9",
      "chgDecs": "online : non, offline : oui"
     }
    }
   },
   {
    "id": "e10",
    "from": "SMF",
    "to": "SMF",
    "msg": "SMF : sélection de l'UPF, adresse IP",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "UPF choisi selon le DNN et la localisation ; adresse IPv4 allouée dans le pool internet.",
    "params": {
     "SMF": {
      "UPF": "upf01 (N4 10.110.0.1)",
      "Adresse UE": "10.47.0.5",
      "QoS Flow": "QFI 1 → 5QI 9 (non garanti)",
      "Association PFCP (vue du SMF)": "Établie le 03/12 à 08:14",
      "Recovery Time Stamp mémorisé": "2026-12-03 08:14:05",
      "Dernier PFCP Heartbeat Response reçu": "Recovery Time Stamp 2026-12-08 02:47:31"
     }
    }
   },
   {
    "id": "e11",
    "from": "SMF",
    "to": "UPF",
    "msg": "PFCP SESSION ESTABLISHMENT REQUEST",
    "iface": "N4 (PFCP)",
    "proto": "PFCP",
    "stack": "UDP 8805 / PFCP (TS 29.244)",
    "desc": "Création des règles de détection et d'acheminement. Le tunnel descendant est encore inconnu.",
    "params": {
     "PFCP": {
      "Message Type": "50",
      "CP F-SEID": "0x0000000000000A01 @ 10.100.0.31",
      "Create PDR 1 (UL)": "Source interface Access, F-TEID CHOOSE (allocation par l'UPF), QFI 1 → FAR 1",
      "Create PDR 2 (DL)": "Source interface Core, UE IP 10.47.0.5 → FAR 2",
      "Create FAR 1": "FORW → Core (N6)",
      "Create FAR 2": "BUFF (en attente du tunnel gNodeB)",
      "Create QER": "QFI 1, Session-AMBR 100 / 200 Mbit/s",
      "Create URR": "Volume, rapport toutes les 60 min"
     }
    }
   },
   {
    "id": "e12",
    "from": "UPF",
    "to": "SMF",
    "msg": "PFCP SESSION ESTABLISHMENT RESPONSE",
    "iface": "N4 (PFCP)",
    "proto": "PFCP",
    "stack": "UDP 8805 / PFCP",
    "desc": "Réponse de l'UPF à la demande de création de session.",
    "params": {
     "PFCP": {
      "Message Type": "51",
      "Node ID": "upf01 (10.110.0.1)",
      "Cause": "72 – No established PFCP Association"
     }
    }
   },
   {
    "id": "e13",
    "from": "SMF",
    "to": "SMF",
    "msg": "SMF : échec de la création de session N4",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Le SMF ne dispose d'aucun autre UPF pour ce DNN.",
    "params": {
     "SMF": {
      "UPF de repli": "Aucun configuré pour le DNN internet",
      "Décision": "Rejeter la PDU Session"
     }
    }
   },
   {
    "id": "e14",
    "from": "SMF",
    "to": "PCF",
    "msg": "Npcf_SMPolicyControl_Delete",
    "iface": "N7 (Npcf)",
    "proto": "HTTP2",
    "stack": "HTTP/2 — SBI",
    "desc": "Suppression de l'association de politique.",
    "params": {
     "HTTP2": {
      ":method": "POST",
      ":path": "/npcf-smpolicycontrol/v1/sm-policies/smp-01/delete"
     }
    }
   },
   {
    "id": "e15",
    "from": "SMF",
    "to": "AMF",
    "msg": "Namf_Communication_N1N2MessageTransfer",
    "iface": "N11",
    "proto": "HTTP2",
    "stack": "HTTP/2 — SBI",
    "desc": "Le SMF transmet le rejet au UE.",
    "params": {
     "N1 (5GSM)": "PDU Session Establishment Reject, cause #26 Insufficient resources, back-off timer 12 min"
    }
   },
   {
    "id": "e16",
    "from": "AMF",
    "to": "UE",
    "msg": "DL NAS TRANSPORT [PDU SESSION ESTABLISHMENT REJECT]",
    "iface": "N2 / NR-Uu",
    "proto": "NAS-5GSM",
    "stack": "NGAP Downlink NAS Transport / RRC / 5GSM",
    "path": [
     "AMF",
     "GNB",
     "UE"
    ],
    "desc": "Le UE n'obtient pas de session de données.",
    "params": {
     "NAS-5GSM": {
      "PDU session ID": "1",
      "5GSM cause": "#26 Insufficient resources",
      "Back-off timer value (T3396)": "12 min"
     }
    }
   }
  ]
 },
 {
  "id": "tp-08-sr",
  "workflowId": "5g-sr",
  "level": "Avancé",
  "title": "TP 08 — Notifications perdues quand le téléphone est en veille",
  "mission": "Depuis la mise en service d'un nouvel ensemble d'AMF pour la zone nord, des abonnés qui viennent du centre-ville ne reçoivent plus de messages ni d'appels WhatsApp quand leur téléphone est en veille. Dès qu'ils ouvrent une application, tout refonctionne. Les abonnés qui restent au centre-ville ne sont pas touchés. Analysez la trace d'un paquet descendant vers un de ces abonnés en veille.",
  "questions": [
   {
    "type": "step",
    "q": "À quelle étape le workflow échoue-t-il ?",
    "points": 25
   },
   {
    "q": "Quel constat explique l'échec ?",
    "options": [
     "L'UPF ne signale pas l'arrivée des données (pas de PFCP Session Report)",
     "Le SMF adresse sa demande à l'ancienne AMF (amf01), qui n'a plus le contexte du UE : 404 CONTEXT_NOT_FOUND",
     "Le gNodeB ne transmet pas le paging (RRC PAGING absent)",
     "Le UE refuse le Service Request (5GMM cause #9)"
    ],
    "points": 25
   },
   {
    "q": "Quelle est l'origine du problème ?",
    "options": [
     "L'UPF a été redémarré et a perdu les sessions",
     "Le UE n'est plus enregistré au réseau",
     "Lors de la mise à jour d'enregistrement avec changement d'AMF, la nouvelle AMF n'a pas informé le SMF (pas de Nsmf_PDUSession_UpdateSMContext) : le SMF connaît toujours amf01 comme AMF servante",
     "La zone de paging (TAI list) est trop petite"
    ],
    "points": 25
   },
   {
    "q": "Quelle action corrective proposez-vous ?",
    "options": [
     "Configurer la nouvelle AMF pour mettre à jour les contextes SM des sessions transférées (UpdateSMContext), puis vérifier les SMF des abonnés concernés",
     "Augmenter la durée de mémorisation des paquets dans l'UPF",
     "Agrandir la TAI list attribuée aux UE",
     "Désactiver la veille (CM-IDLE) sur les terminaux"
    ],
    "points": 25
   }
  ],
  "hints": [
   "Quelle AMF sert réellement le UE ? Quelle AMF le SMF interroge-t-il ?",
   "Que se passe-t-il pour le SMF lors d'une mise à jour d'enregistrement avec changement d'AMF ?"
  ],
  "integre": true,
  "steps": [
   {
    "id": "e1",
    "from": "DN",
    "to": "UPF",
    "msg": "Paquet IP descendant (vers 10.47.0.5)",
    "iface": "N6",
    "proto": "GTPU",
    "stack": "IP",
    "path": [
     "DN",
     "UPF"
    ],
    "desc": "Un serveur envoie un paquet au UE. Le FAR descendant de la session est en mode BUFF (UE en veille) : l'UPF le garde en mémoire.",
    "params": {
     "UPF": {
      "PDR": "PDR 2 (DL) : UE IP 10.47.0.5",
      "FAR 2": "Apply Action BUFF + NOCP (notifier le CP)",
      "Paquet": "TCP 443 → 10.47.0.5"
     }
    }
   },
   {
    "id": "e2",
    "from": "UPF",
    "to": "SMF",
    "msg": "PFCP SESSION REPORT REQUEST",
    "iface": "N4 (PFCP)",
    "proto": "PFCP",
    "stack": "UDP 8805 / PFCP (TS 29.244)",
    "desc": "Downlink Data Report : l'UPF signale au SMF l'arrivée de données pour une session dont le tunnel est désactivé.",
    "params": {
     "PFCP": {
      "Message Type": "56",
      "SEID": "0x0000000000000A01",
      "Report Type": "DLDR (Downlink Data Report)",
      "Downlink Data Report": "PDR 2, QFI 1"
     }
    }
   },
   {
    "id": "e3",
    "from": "SMF",
    "to": "UPF",
    "msg": "PFCP SESSION REPORT RESPONSE",
    "iface": "N4 (PFCP)",
    "proto": "PFCP",
    "stack": "UDP 8805 / PFCP (TS 29.244)",
    "desc": "Le SMF accuse réception ; l'UPF continue de mémoriser les paquets.",
    "params": {
     "PFCP": {
      "Message Type": "57",
      "Cause": "1 – Request accepted"
     }
    }
   },
   {
    "id": "e4",
    "from": "SMF",
    "to": "AMF_OLD",
    "msg": "Namf_Communication_N1N2MessageTransfer",
    "iface": "N11 (Nsmf)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TLS / TCP — SBI (JSON)",
    "desc": "Le SMF demande à l'AMF servante, telle qu'elle figure dans son contexte de session, de joindre le UE.",
    "params": {
     "HTTP2": {
      ":method": "POST",
      ":authority": "amf01.5gc",
      ":path": "/namf-comm/v1/ue-contexts/imsi-001010123456789/n1-n2-messages"
     },
     "Contexte SM (SMF)": {
      "servingNfId": "amf01",
      "guami": "001-01-01-001-00",
      "Dernière mise à jour par une AMF": "03/12 08:20"
     },
     "N1N2MessageTransferReqData": {
      "pduSessionId": "1",
      "n2InfoContainer": "PDU Session Resource Setup Request Transfer (QFI 1, 5QI 9)"
     }
    }
   },
   {
    "id": "e5",
    "from": "AMF_OLD",
    "to": "SMF",
    "msg": "404 Not Found (CONTEXT_NOT_FOUND)",
    "iface": "N11 (Nsmf)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TLS / TCP — SBI (JSON)",
    "desc": "Réponse de l'AMF interrogée.",
    "params": {
     "HTTP2": {
      ":status": "404"
     },
     "ProblemDetails": {
      "status": "404",
      "cause": "CONTEXT_NOT_FOUND",
      "detail": "UE context transferred (MOBI_REG) on 08/12 09:12"
     }
    }
   },
   {
    "id": "e6",
    "from": "SMF",
    "to": "SMF",
    "msg": "SMF : UE injoignable",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Le SMF considère que le UE ne peut pas être joint.",
    "params": {
     "SMF": {
      "Résultat du N1N2MessageTransfer": "Échec",
      "Données mémorisées": "À supprimer"
     }
    }
   },
   {
    "id": "e7",
    "from": "SMF",
    "to": "UPF",
    "msg": "PFCP SESSION MODIFICATION REQUEST",
    "iface": "N4 (PFCP)",
    "proto": "PFCP",
    "stack": "UDP 8805 / PFCP (TS 29.244)",
    "desc": "Le SMF fait jeter les paquets descendants.",
    "params": {
     "PFCP": {
      "Message Type": "52",
      "Update FAR 2": "Apply Action DROP"
     }
    }
   },
   {
    "id": "e8",
    "from": "UPF",
    "to": "SMF",
    "msg": "PFCP SESSION MODIFICATION RESPONSE",
    "iface": "N4 (PFCP)",
    "proto": "PFCP",
    "stack": "UDP 8805 / PFCP (TS 29.244)",
    "desc": "Les paquets mémorisés sont supprimés.",
    "params": {
     "PFCP": {
      "Message Type": "53",
      "Cause": "1 – Request accepted"
     }
    }
   },
   {
    "id": "e9",
    "from": "UE",
    "to": "UE",
    "msg": "UE : aucune sollicitation",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Le téléphone reste en veille : aucun paging ne lui parvient.",
    "params": {
     "UE": {
      "État": "5GMM-REGISTERED, CM-IDLE",
      "AMF servante": "amf02 (5G-GUTI AMF Set 0x002)",
      "Paging reçu": "aucun"
     }
    }
   }
  ]
 },
 {
  "id": "tp-09-xn",
  "workflowId": "5g-ho-xn",
  "level": "Avancé",
  "title": "TP 09 — Coupure des données en passant sur le nouveau site",
  "mission": "Un nouveau site 5G (gNodeB de la gare) a été mis en service hier. Depuis, les clients en communication de données qui passent d'un site voisin à ce nouveau site perdent leur connexion pendant plusieurs secondes : le téléchargement s'arrête, puis la session de données est rétablie. Les clients qui démarrent leur session sur le nouveau site n'ont pas de problème. Analysez la trace d'un handover vers ce site.",
  "questions": [
   {
    "type": "step",
    "q": "À quelle étape le workflow échoue-t-il ?",
    "points": 25
   },
   {
    "q": "Quel message, avec quelle cause, signe l'échec ?",
    "options": [
     "XnAP HANDOVER PREPARATION FAILURE : pas de ressources radio",
     "PFCP SESSION MODIFICATION RESPONSE, cause 73 « Rule creation/modification Failure » (Network Instance)",
     "NGAP HANDOVER FAILURE : cause transport",
     "RRC REESTABLISHMENT REQUEST : échec du handover radio"
    ],
    "points": 25
   },
   {
    "q": "Quelle est l'origine du problème ?",
    "options": [
     "Le réseau de transport N3 du nouveau site (Network Instance « n3-gare ») n'est pas déclaré sur l'UPF",
     "Le gNodeB cible n'a pas de lien Xn avec le gNodeB source",
     "La clé de sécurité KgNB* est invalide",
     "L'AMF ne connaît pas le TAI du nouveau site"
    ],
    "points": 25
   },
   {
    "q": "Quelle action corrective proposez-vous ?",
    "options": [
     "Remplacer le handover Xn par un handover N2",
     "Augmenter le temporisateur t304 du UE",
     "Déclarer la Network Instance « n3-gare » (interface, routage vers 10.120.0.0/24) sur l'UPF et ajouter un test de handover entrant à la recette des nouveaux sites",
     "Désactiver le transfert des données (Xn-U) pendant le handover"
    ],
    "points": 25
   }
  ],
  "hints": [
   "La préparation et l'exécution radio du handover ont-elles réussi ?",
   "Comparez la Network Instance demandée par le SMF à celles que connaît l'UPF."
  ],
  "integre": true,
  "steps": [
   {
    "id": "e1",
    "from": "UE",
    "to": "DN",
    "msg": "Trafic en cours via le gNodeB source",
    "iface": "NR-Uu ↔ N3 ↔ N6",
    "proto": "GTPU",
    "stack": "SDAP / PDCP — GTP-U (QFI 1)",
    "path": [
     "UE",
     "GNB",
     "UPF",
     "DN"
    ],
    "desc": "Le UE (CM-CONNECTED) échange des données ; le tunnel N3 descendant aboutit au gNodeB source.",
    "params": {
     "GTP-U": {
      "DL": "10.120.0.5, TEID 0x00B00001",
      "UL": "10.110.0.2, TEID 0x0000E001"
     }
    }
   },
   {
    "id": "e2",
    "from": "UE",
    "to": "GNB",
    "msg": "RRC MEASUREMENT REPORT",
    "iface": "NR-Uu",
    "proto": "RRC",
    "stack": "PDCP / RRC (TS 38.331)",
    "desc": "Le signal de la cellule voisine devient meilleur que celui de la cellule servante (événement A3).",
    "params": {
     "RRC": {
      "measId": "1 (A3, offset 3 dB)",
      "Cellule servante": "PCI 101, RSRP −108 dBm",
      "Cellule voisine": "PCI 214, RSRP −96 dBm"
     }
    }
   },
   {
    "id": "e3",
    "from": "GNB",
    "to": "GNB",
    "msg": "gNodeB source : décision de handover",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Le voisin PCI 214 est joignable par Xn : handover Xn choisi (pas de passage par l'AMF pour la préparation).",
    "params": {
     "gNodeB": {
      "Cible": "gNB 0x000B2C (PCI 214)",
      "Type": "Handover Xn intra-AMF",
      "Raison": "Handover desirable for radio reasons"
     }
    }
   },
   {
    "id": "e4",
    "from": "GNB",
    "to": "GNB_T",
    "msg": "XnAP HANDOVER REQUEST",
    "iface": "Xn (XnAP)",
    "proto": "XNAP",
    "stack": "SCTP / XnAP (TS 38.423)",
    "desc": "Le gNodeB source transmet au gNodeB cible le contexte du UE : sécurité, session et QoS, tunnel montant de l'UPF.",
    "params": {
     "XnAP": {
      "Source NG-RAN node UE XnAP ID": "33",
      "Cause": "radioNetwork : handover-desirable-for-radio-reasons",
      "Target Cell Global ID": "NR CGI 001-01-0x000B2C001",
      "GUAMI": "001-01-01-001-00",
      "UE Security Information": "KgNB* (NCC 2)",
      "PDU Session Resources To Be Setup": "PDU session 1 : UL 10.110.0.2, TEID 0x0000E001, QFI 1 (5QI 9)",
      "RRC Context": "configuration radio du UE"
     }
    }
   },
   {
    "id": "e5",
    "from": "GNB_T",
    "to": "GNB_T",
    "msg": "gNodeB cible : contrôle d'admission",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Ressources radio disponibles : le QoS Flow est accepté, un DRB est réservé et un tunnel de transfert est ouvert.",
    "params": {
     "gNodeB": {
      "QoS Flow QFI 1": "admis",
      "Tunnel de transfert DL (Xn-U)": "10.120.0.9, TEID 0x00C0F001"
     }
    }
   },
   {
    "id": "e6",
    "from": "GNB_T",
    "to": "GNB",
    "msg": "XnAP HANDOVER REQUEST ACKNOWLEDGE",
    "iface": "Xn (XnAP)",
    "proto": "XNAP",
    "stack": "SCTP / XnAP (TS 38.423)",
    "desc": "Le gNodeB cible accepte et fournit la configuration radio que le UE devra appliquer.",
    "params": {
     "XnAP": {
      "Target NG-RAN node UE XnAP ID": "58",
      "PDU Session Resources Admitted": "PDU session 1, QFI 1, DL forwarding 10.120.0.9 / 0x00C0F001",
      "Target NG-RAN node To Source NG-RAN node Transparent Container": "RRCReconfiguration (reconfigurationWithSync)"
     }
    }
   },
   {
    "id": "e7",
    "from": "GNB",
    "to": "UE",
    "msg": "RRC RECONFIGURATION (reconfigurationWithSync)",
    "iface": "NR-Uu",
    "proto": "RRC",
    "stack": "PDCP / RRC (TS 38.331)",
    "desc": "Ordre de handover : le UE quitte la cellule source et se synchronise sur la cellule cible.",
    "params": {
     "RRC": {
      "reconfigurationWithSync": "PCI 214, newUE-Identity C-RNTI 0x4A21, t304 ms100",
      "rach-ConfigDedicated": "préambule dédié 52",
      "Sécurité": "KgNB* (NCC 2)"
     }
    }
   },
   {
    "id": "e8",
    "from": "GNB",
    "to": "GNB_T",
    "msg": "XnAP SN STATUS TRANSFER",
    "iface": "Xn (XnAP)",
    "proto": "XNAP",
    "stack": "SCTP / XnAP (TS 38.423)",
    "desc": "Numéros de séquence PDCP en cours : la cible poursuit sans perte ni doublon.",
    "params": {
     "XnAP": {
      "DRB 1": "UL PDCP SN 1204 (COUNT), DL PDCP SN 3311"
     }
    }
   },
   {
    "id": "e9",
    "from": "GNB",
    "to": "GNB_T",
    "msg": "Transfert des données en transit",
    "iface": "Xn-U (GTP-U)",
    "proto": "GTPU",
    "stack": "GTP-U UDP 2152",
    "desc": "Les paquets descendants que le gNodeB source n'a pas pu remettre sont transférés au gNodeB cible, qui les garde jusqu'à l'arrivée du UE.",
    "params": {
     "GTP-U": {
      "Tunnel": "TEID 0x00C0F001 @ 10.120.0.9"
     }
    }
   },
   {
    "id": "e10",
    "from": "UE",
    "to": "GNB_T",
    "msg": "RACH + RRC RECONFIGURATION COMPLETE",
    "iface": "NR-Uu",
    "proto": "RRC",
    "stack": "PDCP / RRC (TS 38.331)",
    "desc": "Accès aléatoire avec le préambule dédié, puis confirmation : le UE est servi par la cellule cible.",
    "params": {
     "RRC": {
      "Préambule": "52 (sans contention)",
      "C-RNTI": "0x4A21",
      "rrc-TransactionIdentifier": "2"
     }
    }
   },
   {
    "id": "e11",
    "from": "GNB_T",
    "to": "AMF",
    "msg": "NGAP PATH SWITCH REQUEST",
    "iface": "N2 (NGAP)",
    "proto": "NGAP",
    "stack": "SCTP / NGAP (TS 38.413)",
    "desc": "Le gNodeB cible demande au cœur de réseau de lui envoyer désormais le trafic descendant.",
    "params": {
     "NGAP": {
      "Procedure Code": "25 (PathSwitchRequest)",
      "RAN UE NGAP ID": "58",
      "Source AMF UE NGAP ID": "4096",
      "User Location Information": "NR CGI 0x000B2C001, TAI 0x000101",
      "PDU Session Resource To Be Switched in DL List": "PDU session 1 : DL 10.120.0.9, TEID 0x00C00001, QFI 1 accepté"
     }
    }
   },
   {
    "id": "e12",
    "from": "AMF",
    "to": "SMF",
    "msg": "Nsmf_PDUSession_UpdateSMContext (PATH_SWITCH_REQ)",
    "iface": "N11 (Nsmf)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TLS / TCP — SBI (JSON)",
    "desc": "L'AMF transmet au SMF le nouveau tunnel descendant.",
    "params": {
     "HTTP2": {
      ":method": "POST",
      ":path": "/nsmf-pdusession/v1/sm-contexts/smc-0001/modify"
     },
     "SmContextUpdateData": {
      "n2SmInfoType": "PATH_SWITCH_REQ",
      "n2SmInfo": "DL 10.120.0.9, TEID 0x00C00001",
      "ueLocation": "NR CGI 0x000B2C001"
     }
    }
   },
   {
    "id": "e13",
    "from": "SMF",
    "to": "UPF",
    "msg": "PFCP SESSION MODIFICATION REQUEST",
    "iface": "N4 (PFCP)",
    "proto": "PFCP",
    "stack": "UDP 8805 / PFCP (TS 29.244)",
    "desc": "Le FAR descendant pointe vers le gNodeB cible ; l'UPF envoie un « end marker » sur l'ancien chemin.",
    "params": {
     "PFCP": {
      "Message Type": "52",
      "Update FAR 2": "FORW, Network Instance « n3-gare », Outer Header Creation GTP-U, TEID 0x00C00001 @ 10.120.0.9",
      "Send End Marker Packets": "1 (ancien tunnel 0x00B00001)"
     }
    }
   },
   {
    "id": "e14",
    "from": "UPF",
    "to": "SMF",
    "msg": "PFCP SESSION MODIFICATION RESPONSE",
    "iface": "N4 (PFCP)",
    "proto": "PFCP",
    "stack": "UDP 8805 / PFCP (TS 29.244)",
    "desc": "Réponse de l'UPF à la mise à jour du FAR descendant.",
    "params": {
     "PFCP": {
      "Message Type": "53",
      "Cause": "73 – Rule creation/modification Failure",
      "Offending IE": "Network Instance (Forwarding Parameters du FAR 2)",
      "Failed Rule ID": "FAR 2"
     }
    }
   },
   {
    "id": "e15",
    "from": "SMF",
    "to": "AMF",
    "msg": "200 OK (PATH_SWITCH_SETUP_FAIL)",
    "iface": "N11 (Nsmf)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TLS / TCP — SBI (JSON)",
    "desc": "Le SMF ne peut pas basculer le chemin de la session.",
    "params": {
     "HTTP2": {
      ":status": "200"
     },
     "n2SmInfoType": "PATH_SWITCH_SETUP_FAIL",
     "n2SmInfo": "Path Switch Request Setup Failed Transfer, cause misc : unspecified"
    }
   },
   {
    "id": "e16",
    "from": "AMF",
    "to": "GNB_T",
    "msg": "NGAP PATH SWITCH REQUEST FAILURE",
    "iface": "N2 (NGAP)",
    "proto": "NGAP",
    "stack": "SCTP / NGAP (TS 38.413)",
    "desc": "Aucune session n'a pu être basculée.",
    "params": {
     "NGAP": {
      "Procedure Code": "25 (PathSwitchRequest)",
      "PDU Session Resource Released List": "PDU session 1, cause misc : unspecified"
     }
    }
   },
   {
    "id": "e17",
    "from": "GNB_T",
    "to": "UE",
    "msg": "RRC RELEASE",
    "iface": "NR-Uu",
    "proto": "RRC",
    "stack": "PDCP / RRC (TS 38.331)",
    "desc": "Le gNodeB cible libère le UE.",
    "params": {
     "RRC": {
      "Cause": "other"
     }
    }
   },
   {
    "id": "e18",
    "from": "SMF",
    "to": "SMF",
    "msg": "SMF : libération de la PDU Session 1",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "La session ne peut pas suivre le UE : elle est libérée.",
    "params": {
     "SMF": {
      "PDU session 1": "Libérée",
      "Cause 5GSM transmise au UE": "#36 Regular deactivation"
     }
    }
   },
   {
    "id": "e19",
    "from": "UE",
    "to": "UE",
    "msg": "UE : nouvelle session de données",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Quelques secondes plus tard, le UE rétablit une connexion et demande une nouvelle PDU Session (nouvelle adresse IP).",
    "params": {
     "UE": {
      "Coupure": "environ 4 s",
      "Adresse IP": "nouvelle (10.47.0.88)"
     }
    }
   }
  ]
 },
 {
  "id": "tp-10-sms",
  "workflowId": "5g-sms",
  "level": "Intermédiaire",
  "title": "TP 10 — SMS sortants en échec en 5G",
  "mission": "Depuis la mise en service d'une nouvelle SMSF lundi, les clients 5G voient « Message non envoyé » quand ils envoient un SMS. Ils reçoivent les SMS normalement, et le même client envoie ses SMS sans problème quand il est en 4G. Analysez la trace d'enregistrement puis d'envoi d'un SMS.",
  "questions": [
   {
    "type": "step",
    "q": "À quelle étape le workflow échoue-t-il ?",
    "points": 25
   },
   {
    "q": "Quel message signe l'échec ?",
    "options": [
     "Registration Accept sans « SMS over NAS allowed »",
     "Nudm_SDM_Get : moSmsSubscribed = false",
     "Nsmsf_SMService_Activate : 403 Forbidden",
     "SCCP UDTS, cause 0 « No translation for an address of such nature », puis RP-ERROR #38"
    ],
    "points": 25
   },
   {
    "q": "Quelle est l'origine du problème ?",
    "options": [
     "La traduction du Global Title du centre de messages (+99970000100) n'est pas configurée sur le chemin sémaphore de la nouvelle SMSF (STP-2)",
     "L'abonné n'a pas souscrit au SMS sortant",
     "L'AMF ne sait pas relayer les SMS",
     "Le numéro du destinataire est mal formé"
    ],
    "points": 25
   },
   {
    "q": "Quelle action corrective proposez-vous ?",
    "options": [
     "Activer le SMS sortant dans le profil des abonnés (UDM)",
     "Ajouter la règle de traduction du GT +99970000100 (et du préfixe des centres de messages) sur STP-2, puis tester un MO-SMS depuis la nouvelle SMSF",
     "Forcer les clients à envoyer leurs SMS en 4G",
     "Remplacer le RP-Destination Address dans les terminaux"
    ],
    "points": 25
   }
  ],
  "hints": [
   "L'activation de la SMSF et les droits SMS de l'abonné sont-ils corrects ?",
   "Qui renvoie le message MAP, et pourquoi ne parvient-il pas au centre de messages ?"
  ],
  "integre": true,
  "steps": [
   {
    "id": "e1",
    "from": "UE",
    "to": "AMF",
    "msg": "REGISTRATION REQUEST (SMS demandé)",
    "iface": "NR-Uu / N2",
    "proto": "NAS-5GMM",
    "stack": "RRC ULInformationTransfer / NGAP Uplink NAS Transport / 5GMM (TS 24.501)",
    "desc": "Mise à jour d'enregistrement en demandant le service SMS over NAS.",
    "params": {
     "NAS-5GMM": {
      "5GS registration type": "Mobility registration updating (2)",
      "5GS mobile identity": "5G-GUTI 001-01 / AMF Region 0x01 / Set 0x001 / Pointer 0 / 5G-TMSI 0xC0A80117",
      "5GS update type": "SMS over NAS requested = 1"
     }
    }
   },
   {
    "id": "e2",
    "from": "AMF",
    "to": "UDM",
    "msg": "Nudm_SDM_Get (smsf-select-data)",
    "iface": "N8 (Nudm)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TLS / TCP — SBI (JSON)",
    "desc": "L'AMF vérifie que l'abonné a droit au SMS et lit les critères de sélection de la SMSF.",
    "params": {
     "HTTP2": {
      ":method": "GET",
      ":path": "/nudm-sdm/v2/imsi-001010123456789/smsf-select-data"
     }
    }
   },
   {
    "id": "e3",
    "from": "UDM",
    "to": "AMF",
    "msg": "200 OK (SmsfSelectionData)",
    "iface": "N8 (Nudm)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TLS / TCP — SBI (JSON)",
    "desc": "SMS souscrit ; pas de SMSF imposée.",
    "params": {
     "SmsfSelectionData": {
      "subscribedSmsfSupport": "true",
      "smsfInfo": "—"
     }
    }
   },
   {
    "id": "e4",
    "from": "AMF",
    "to": "NRF",
    "msg": "Nnrf_NFDiscovery (SMSF)",
    "iface": "Nnrf",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TLS / TCP — SBI (JSON)",
    "desc": "Recherche d'une SMSF.",
    "params": {
     "HTTP2": {
      ":method": "GET",
      ":path": "/nnrf-disc/v1/nf-instances?target-nf-type=SMSF&requester-nf-type=AMF"
     }
    }
   },
   {
    "id": "e5",
    "from": "NRF",
    "to": "AMF",
    "msg": "200 OK (smsf01)",
    "iface": "Nnrf",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TLS / TCP — SBI (JSON)",
    "desc": "SMSF sélectionnée.",
    "params": {
     "SearchResult": {
      "nfInstances": "smsf01 — 10.100.0.61"
     }
    }
   },
   {
    "id": "e6",
    "from": "AMF",
    "to": "SMSF",
    "msg": "Nsmsf_SMService_Activate",
    "iface": "N20 (Nsmsf)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TLS / TCP — SBI (JSON)",
    "desc": "L'AMF crée le contexte SMS du UE dans la SMSF.",
    "params": {
     "HTTP2": {
      ":method": "PUT",
      ":path": "/nsmsf-sms/v2/ue-contexts/imsi-001010123456789"
     },
     "UeSmsContextData": {
      "supi": "imsi-001010123456789",
      "gpsi": "msisdn-99970112233",
      "amfId": "amf01",
      "accessType": "3GPP_ACCESS",
      "ueLocation": "NR CGI 0x000A1B001"
     }
    }
   },
   {
    "id": "e7",
    "from": "SMSF",
    "to": "UDM",
    "msg": "Nudm_UECM_Registration (smsf-3gpp-access)",
    "iface": "N21 (Nudm)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TLS / TCP — SBI (JSON)",
    "desc": "La SMSF s'enregistre comme SMSF servante : les SMS entrants lui seront routés.",
    "params": {
     "HTTP2": {
      ":method": "PUT",
      ":path": "/nudm-uecm/v1/imsi-001010123456789/registrations/smsf-3gpp-access"
     },
     "SmsfRegistration": {
      "smsfInstanceId": "smsf01",
      "plmnId": "001-01",
      "smsfMAPAddress": "+99970000061"
     }
    }
   },
   {
    "id": "e8",
    "from": "UDM",
    "to": "SMSF",
    "msg": "201 Created",
    "iface": "N21 (Nudm)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TLS / TCP — SBI (JSON)",
    "desc": "SMSF enregistrée.",
    "params": {
     "HTTP2": {
      ":status": "201"
     }
    }
   },
   {
    "id": "e9",
    "from": "SMSF",
    "to": "UDM",
    "msg": "Nudm_SDM_Get (sms-mng-data)",
    "iface": "N21 (Nudm)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TLS / TCP — SBI (JSON)",
    "desc": "Lecture des droits SMS de l'abonné.",
    "params": {
     "HTTP2": {
      ":method": "GET",
      ":path": "/nudm-sdm/v2/imsi-001010123456789/sms-mng-data"
     }
    }
   },
   {
    "id": "e10",
    "from": "UDM",
    "to": "SMSF",
    "msg": "200 OK (SmsManagementSubscriptionData)",
    "iface": "N21 (Nudm)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TLS / TCP — SBI (JSON)",
    "desc": "SMS sortants et entrants autorisés.",
    "params": {
     "SmsManagementSubscriptionData": {
      "moSmsSubscribed": "true",
      "mtSmsSubscribed": "true",
      "moSmsBarringAll": "false",
      "mtSmsBarringAll": "false"
     }
    }
   },
   {
    "id": "e11",
    "from": "SMSF",
    "to": "AMF",
    "msg": "201 Created (UeSmsContext)",
    "iface": "N20 (Nsmsf)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TLS / TCP — SBI (JSON)",
    "desc": "Service SMS actif pour ce UE.",
    "params": {
     "HTTP2": {
      ":status": "201",
      "location": "/nsmsf-sms/v2/ue-contexts/imsi-001010123456789"
     }
    }
   },
   {
    "id": "e12",
    "from": "AMF",
    "to": "UE",
    "msg": "REGISTRATION ACCEPT (SMS over NAS allowed)",
    "iface": "N2 / NR-Uu",
    "proto": "NAS-5GMM",
    "stack": "NGAP Downlink NAS Transport / RRC DLInformationTransfer / 5GMM (TS 24.501)",
    "desc": "Le UE sait qu'il peut envoyer et recevoir des SMS par le NAS.",
    "params": {
     "NAS-5GMM": {
      "5GS registration result": "3GPP access, SMS over NAS allowed = 1",
      "5G-GUTI": "001-01 / AMF Region 0x01 / Set 0x001 / Pointer 0 / 5G-TMSI 0xC0A80117",
      "TAI list": "001-01-0x000101, 0x000102"
     }
    }
   },
   {
    "id": "e13",
    "from": "UE",
    "to": "AMF",
    "msg": "REGISTRATION COMPLETE",
    "iface": "NR-Uu / N2",
    "proto": "NAS-5GMM",
    "stack": "RRC ULInformationTransfer / NGAP Uplink NAS Transport / 5GMM (TS 24.501)",
    "desc": "Enregistrement terminé.",
    "params": {
     "NAS-5GMM": {
      "Message": "Registration Complete"
     }
    }
   },
   {
    "id": "e14",
    "from": "UE",
    "to": "AMF",
    "msg": "UL NAS TRANSPORT [CP-DATA (RP-DATA, SMS-SUBMIT)]",
    "iface": "NR-Uu / N2",
    "proto": "NAS-5GMM",
    "stack": "RRC ULInformationTransfer / NGAP Uplink NAS Transport / 5GMM (TS 24.501)",
    "desc": "L'usager envoie un SMS : le message CP (TS 24.011) contient le RP-DATA, qui contient la TPDU SMS-SUBMIT (TS 23.040).",
    "params": {
     "NAS-5GMM": {
      "Message": "UL NAS Transport",
      "Payload container type": "SMS (0x02)"
     },
     "CP": {
      "Message type": "CP-DATA",
      "Transaction identifier": "0"
     },
     "RP": {
      "RP-Message Type": "RP-DATA (MS → réseau)",
      "RP-Message Reference": "0x21",
      "RP-Destination Address": "+99970000100 (centre de messages)"
     },
     "TPDU": {
      "TP-MTI": "SMS-SUBMIT",
      "TP-MR": "0x0C",
      "TP-DA": "+99925300000",
      "TP-PID": "0x00",
      "TP-DCS": "GSM 7 bits",
      "TP-VP": "relatif, 24 h",
      "TP-UD": "« RDV 14h au labo »"
     }
    }
   },
   {
    "id": "e15",
    "from": "AMF",
    "to": "SMSF",
    "msg": "Nsmsf_SMService_UplinkSMS",
    "iface": "N20 (Nsmsf)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TLS / TCP — SBI (JSON)",
    "desc": "L'AMF transmet le contenu SMS à la SMSF sans l'interpréter.",
    "params": {
     "HTTP2": {
      ":method": "POST",
      ":path": "/nsmsf-sms/v2/ue-contexts/imsi-001010123456789/sendsms",
      "Content-Type": "multipart/related (JSON + vnd.3gpp.sms)"
     },
     "SmsRecordData": {
      "smsRecordId": "smsr-0091",
      "smsPayload": "CP-DATA (RP-DATA, SMS-SUBMIT)",
      "gpsi": "msisdn-99970112233"
     }
    }
   },
   {
    "id": "e16",
    "from": "SMSF",
    "to": "AMF",
    "msg": "200 OK (SmsRecordDeliveryData)",
    "iface": "N20 (Nsmsf)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TLS / TCP — SBI (JSON)",
    "desc": "Contenu reçu.",
    "params": {
     "HTTP2": {
      ":status": "200"
     },
     "SmsRecordDeliveryData": {
      "smsRecordId": "smsr-0091",
      "deliveryStatus": "SMS_DELIVERY_SMSF_ACCEPTED"
     }
    }
   },
   {
    "id": "e17",
    "from": "SMSF",
    "to": "SMSF",
    "msg": "SMSF : contrôle et accusé CP",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Droits vérifiés (moSmsSubscribed) ; la SMSF accuse réception de la couche CP.",
    "params": {
     "SMSF": {
      "SMS sortant": "autorisé",
      "Centre de messages": "+99970000100",
      "Instance": "smsf01 (mise en service le 07/12)",
      "Liaison sémaphore": "via STP-2"
     }
    }
   },
   {
    "id": "e18",
    "from": "SMSF",
    "to": "AMF",
    "msg": "Namf_Communication_N1N2MessageTransfer (CP-ACK)",
    "iface": "N20 (Nsmsf)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TLS / TCP — SBI (JSON)",
    "desc": "La SMSF renvoie l'accusé CP-ACK au UE via l'AMF.",
    "params": {
     "HTTP2": {
      ":method": "POST",
      ":path": "/namf-comm/v1/ue-contexts/imsi-001010123456789/n1-n2-messages"
     },
     "N1N2MessageTransferReqData": {
      "n1MessageClass": "SMS",
      "n1MessageContent": "CP-ACK"
     }
    }
   },
   {
    "id": "e19",
    "from": "AMF",
    "to": "UE",
    "msg": "DL NAS TRANSPORT [CP-ACK]",
    "iface": "N2 / NR-Uu",
    "proto": "NAS-5GMM",
    "stack": "NGAP Downlink NAS Transport / RRC DLInformationTransfer / 5GMM (TS 24.501)",
    "desc": "Le UE sait que la SMSF a reçu le message.",
    "params": {
     "NAS-5GMM": {
      "Message": "DL NAS Transport",
      "Payload container type": "SMS (0x02)"
     },
     "CP": {
      "Message type": "CP-ACK"
     }
    }
   },
   {
    "id": "e20",
    "from": "SMSF",
    "to": "SMSC",
    "msg": "MAP MO-FORWARD-SHORT-MESSAGE",
    "iface": "E (MAP) / SGd",
    "proto": "MAP",
    "stack": "SCCP / TCAP / MAP (TS 29.002)",
    "desc": "La SMSF remet le SMS à la passerelle SMS-IWMSC, qui le transmet au centre de messages.",
    "params": {
     "MAP": {
      "Opération": "mo-forwardSM (46)",
      "sm-RP-DA": "serviceCentreAddressDA +99970000100",
      "sm-RP-OA": "msisdn +99970112233",
      "sm-RP-UI": "TPDU SMS-SUBMIT (TP-DA +99925300000)"
     },
     "SCCP": {
      "Called Party Address": "GT +99970000100 (adresse du centre de messages)",
      "Calling Party Address": "GT +99970000061 (SMSF)",
      "Point de transfert": "STP-2"
     }
    }
   },
   {
    "id": "e21",
    "from": "SMSC",
    "to": "SMSF",
    "msg": "SCCP UDTS (retour du MO-ForwardSM)",
    "iface": "E (MAP) / SGd",
    "proto": "MAP",
    "stack": "SCCP (Q.714)",
    "desc": "Le message MAP revient à la SMSF, renvoyé par le point de transfert sémaphore (STP).",
    "params": {
     "SCCP": {
      "Message Type": "UDTS (Unitdata Service)",
      "Return Cause": "0 – No translation for an address of such nature",
      "Called Party Address": "GT +99970000100, TT 0, NP E.164, NAI international",
      "Calling Party Address": "GT +99970000061 (SMSF)"
     }
    }
   },
   {
    "id": "e22",
    "from": "SMSF",
    "to": "AMF",
    "msg": "Namf_Communication_N1N2MessageTransfer (CP-DATA [RP-ERROR])",
    "iface": "N20 (Nsmsf)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TLS / TCP — SBI (JSON)",
    "desc": "La SMSF signale l'échec au UE.",
    "params": {
     "N1N2MessageTransferReqData": {
      "n1MessageClass": "SMS",
      "n1MessageContent": "CP-DATA (RP-ERROR, référence 0x21)"
     }
    }
   },
   {
    "id": "e23",
    "from": "AMF",
    "to": "UE",
    "msg": "DL NAS TRANSPORT [CP-DATA (RP-ERROR)]",
    "iface": "N2 / NR-Uu",
    "proto": "NAS-5GMM",
    "stack": "NGAP Downlink NAS Transport / RRC DLInformationTransfer / 5GMM (TS 24.501)",
    "path": [
     "AMF",
     "GNB",
     "UE"
    ],
    "desc": "Réponse de bout en bout à l'envoi du SMS.",
    "params": {
     "NAS-5GMM": {
      "Message": "DL NAS Transport",
      "Payload container type": "SMS (0x02)"
     },
     "RP": {
      "RP-Message Type": "RP-ERROR (réseau → MS)",
      "RP-Message Reference": "0x21",
      "RP-Cause": "#38 Network out of order"
     }
    }
   },
   {
    "id": "e24",
    "from": "UE",
    "to": "AMF",
    "msg": "UL NAS TRANSPORT [CP-ACK]",
    "iface": "NR-Uu / N2",
    "proto": "NAS-5GMM",
    "stack": "RRC ULInformationTransfer / NGAP Uplink NAS Transport / 5GMM (TS 24.501)",
    "path": [
     "UE",
     "GNB",
     "AMF"
    ],
    "desc": "Accusé de la couche CP.",
    "params": {
     "NAS-5GMM": {
      "Message": "UL NAS Transport",
      "Payload container type": "SMS (0x02)"
     },
     "CP": {
      "Message type": "CP-ACK"
     }
    }
   },
   {
    "id": "e25",
    "from": "UE",
    "to": "UE",
    "msg": "UE : « Message non envoyé »",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Le téléphone affiche l'échec de l'envoi.",
    "params": {
     "UE": {
      "Affichage": "Message non envoyé — Réessayer"
     }
    }
   }
  ]
 },
 {
  "id": "tp-11-itn-lu",
  "workflowId": "2g-itn-lu",
  "level": "Intermédiaire",
  "title": "TP 11 — Pas de réseau chez le nouveau partenaire d'itinérance",
  "mission": "L'opérateur a signé le 1er décembre un accord d'itinérance avec le réseau 002-05 du pays voisin, annoncé aux clients. Pourtant, les clients qui s'y rendent voient « Urgence seulement » sur ce réseau ; leur téléphone finit par se connecter à un autre réseau du pays, plus cher. L'opérateur 002-05 affirme que tout est prêt de son côté. Analysez la trace d'enregistrement d'un client sur le réseau 002-05.",
  "questions": [
   {
    "type": "step",
    "q": "À quelle étape le workflow échoue-t-il ?",
    "points": 25
   },
   {
    "q": "Quel message, avec quelle erreur, signe l'échec ?",
    "options": [
     "MAP SEND AUTHENTICATION INFO : unknownSubscriber",
     "Authentification GSM : SRES différent de XRES",
     "MAP UPDATE LOCATION : erreur roamingNotAllowed (plmnRoamingNotAllowed), puis Location Updating Reject #11",
     "SCCP UDTS : pas de traduction pour le GT du HLR"
    ],
    "points": 25
   },
   {
    "q": "Quelle est l'origine du problème ?",
    "options": [
     "Le réseau 002-05 n'a pas été ajouté à la liste des réseaux autorisés dans le HLR nominal",
     "Le transit SS7 international ne connaît pas le GT du HLR",
     "La SIM des clients est défectueuse",
     "Le VLR visité n'a pas activé l'accord"
    ],
    "points": 25
   },
   {
    "q": "Quelle action corrective proposez-vous ?",
    "options": [
     "Remplacer les SIM des clients concernés",
     "Ajouter 002-05 aux réseaux autorisés du HLR (profils d'itinérance), vérifier par un test d'itinérance, puis inviter les clients à redémarrer (liste des réseaux interdits)",
     "Demander à 002-05 de réactiver l'accord",
     "Augmenter le nombre de triplets demandés"
    ],
    "points": 25
   }
  ],
  "hints": [
   "L'authentification a-t-elle réussi ?",
   "Quel équipement prend la décision d'accepter ou non un abonné en itinérance ?"
  ],
  "integre": true,
  "steps": [
   {
    "id": "e1",
    "from": "MS",
    "to": "MS",
    "msg": "MS : sélection d'un réseau étranger",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Le réseau nominal n'est pas disponible ; la SIM classe les réseaux partenaires (liste « Operator controlled PLMN »).",
    "params": {
     "SIM": {
      "HPLMN": "001-01 (absent)",
      "OPLMN préféré": "002-05",
      "Réseau choisi": "002-05 (accord d'itinérance)"
     }
    }
   },
   {
    "id": "e2",
    "from": "MS",
    "to": "BSC",
    "msg": "RR CHANNEL REQUEST / IMMEDIATE ASSIGNMENT",
    "iface": "Um / Abis",
    "proto": "RR",
    "stack": "RR (TS 44.018)",
    "desc": "Accès radio : un canal de signalisation (SDCCH) est attribué.",
    "params": {
     "RR": {
      "Establishment cause": "Location updating",
      "Canal": "SDCCH/8"
     }
    }
   },
   {
    "id": "e3",
    "from": "MS",
    "to": "VMSC",
    "msg": "MM LOCATION UPDATING REQUEST",
    "iface": "Um / A",
    "proto": "MM",
    "stack": "MM (TS 24.008) / BSSAP",
    "desc": "Le mobile présente son ancien TMSI et l'ancienne zone, qui appartiennent au réseau nominal.",
    "params": {
     "MM": {
      "Location updating type": "Normal",
      "Mobile identity": "TMSI 0x4F2A19C3",
      "Old LAI": "MCC 001 / MNC 01 / LAC 0x0100 (autre PLMN)",
      "Mobile Station Classmark 1": "A5/1, A5/3"
     }
    }
   },
   {
    "id": "e4",
    "from": "VMSC",
    "to": "VMSC",
    "msg": "VLR : ancien LAI d'un autre réseau",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Le VLR ne peut pas demander l'identité à l'ancien VLR (Send Identification) : il appartient à un autre opérateur, dans un autre pays.",
    "params": {
     "VLR": {
      "Old LAI": "001-01 ≠ PLMN visité 002-05",
      "Décision": "Identity Request (IMSI)"
     }
    }
   },
   {
    "id": "e5",
    "from": "VMSC",
    "to": "MS",
    "msg": "MM IDENTITY REQUEST / RESPONSE",
    "iface": "A / Um",
    "proto": "MM",
    "stack": "MM",
    "desc": "Le mobile transmet son IMSI en clair (une seule fois, avant le chiffrement).",
    "params": {
     "MM": {
      "Identity type": "IMSI",
      "IMSI": "001010123456789"
     }
    }
   },
   {
    "id": "e6",
    "from": "VMSC",
    "to": "VMSC",
    "msg": "VLR : analyse de l'IMSI et routage",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "MCC 001 / MNC 01 : abonné étranger. Le VLR vérifie qu'un accord d'itinérance existe et construit le Mobile Global Title du HLR (E.214).",
    "params": {
     "VLR": {
      "HPLMN de l'abonné": "001-01",
      "Accord d'itinérance": "oui (accord bilatéral 002-05 ↔ 001-01)",
      "Adresse SCCP du HLR": "999 70 0123456789 (E.214 : indicatif et NDC du réseau nominal + MSIN)",
      "Accord d'itinérance (côté réseau visité)": "oui, actif depuis le 01/12"
     }
    }
   },
   {
    "id": "e7",
    "from": "VMSC",
    "to": "HLR",
    "msg": "MAP SEND AUTHENTICATION INFO",
    "iface": "SCCP international (GT)",
    "proto": "MAP",
    "stack": "MTP3 / SCCP (routage GT) / TCAP / MAP (TS 29.002)",
    "desc": "Demande de triplets au HLR / AuC du pays d'origine, par Global Title à travers le transit international.",
    "params": {
     "SCCP": {
      "Called Party Address": "GT 999 70 0123456789 (E.214 : indicatif et NDC du réseau nominal + MSIN), NP E.214, SSN 6 (HLR)",
      "Calling Party Address": "GT 998 50 00 01 02"
     },
     "MAP": {
      "Operation": "sendAuthenticationInfo (opCode 56)",
      "IMSI": "001010123456789",
      "numberOfRequestedVectors": "5"
     }
    }
   },
   {
    "id": "e8",
    "from": "HLR",
    "to": "VMSC",
    "msg": "MAP SEND AUTHENTICATION INFO ack",
    "iface": "SCCP international (GT)",
    "proto": "MAP",
    "stack": "MTP3 / SCCP (routage GT) / TCAP / MAP (TS 29.002)",
    "desc": "L'AuC calcule les triplets ; le VLR visité les garde pour les prochaines authentifications.",
    "params": {
     "SCCP": {
      "Called Party Address": "GT 998 50 00 01 02, NP E.164, SSN selon le destinataire",
      "Calling Party Address": "GT 999 70 00 02 01"
     },
     "MAP": {
      "authenticationSetList": "5 triplets (RAND, SRES, Kc)"
     }
    }
   },
   {
    "id": "e9",
    "from": "VMSC",
    "to": "MS",
    "msg": "MM AUTHENTICATION REQUEST / RESPONSE",
    "iface": "A / Um",
    "proto": "MM",
    "stack": "MM",
    "desc": "Le VLR visité authentifie l'abonné avec un triplet du réseau nominal (SRES = XRES).",
    "params": {
     "MM": {
      "RAND": "0x6C1F…",
      "SRES": "0x8D2A61E0 (conforme)"
     }
    }
   },
   {
    "id": "e10",
    "from": "VMSC",
    "to": "MS",
    "msg": "BSSMAP CIPHER MODE COMMAND / COMPLETE",
    "iface": "A / Um",
    "proto": "BSSMAP",
    "stack": "BSSMAP / RR",
    "desc": "Chiffrement radio avec Kc.",
    "params": {
     "BSSMAP": {
      "Encryption": "A5/3",
      "Kc": "issu du triplet"
     }
    }
   },
   {
    "id": "e11",
    "from": "VMSC",
    "to": "HLR",
    "msg": "MAP UPDATE LOCATION",
    "iface": "SCCP international (GT)",
    "proto": "MAP",
    "stack": "MTP3 / SCCP (routage GT) / TCAP / MAP (TS 29.002)",
    "desc": "Le VLR visité s'enregistre auprès du HLR nominal comme VLR servant.",
    "params": {
     "SCCP": {
      "Called Party Address": "GT 999 70 0123456789 (E.214 : indicatif et NDC du réseau nominal + MSIN), NP E.214, SSN 6 (HLR)",
      "Calling Party Address": "GT 998 50 00 01 02"
     },
     "MAP": {
      "Operation": "updateLocation (opCode 2)",
      "IMSI": "001010123456789",
      "msc-Number": "998 50 00 01 01",
      "vlr-Number": "998 50 00 01 02",
      "vlr-Capability": "supportedCamelPhases 1, 2"
     }
    }
   },
   {
    "id": "e12",
    "from": "HLR",
    "to": "VMSC",
    "msg": "MAP UPDATE LOCATION (erreur)",
    "iface": "SCCP international (GT)",
    "proto": "MAP",
    "stack": "MTP3 / SCCP (routage GT) / TCAP / MAP (TS 29.002)",
    "desc": "Réponse du HLR nominal à la demande d'enregistrement du VLR visité.",
    "params": {
     "SCCP": {
      "Called Party Address": "GT 998 50 00 01 02",
      "Calling Party Address": "GT 999 70 00 02 01"
     },
     "MAP": {
      "TCAP": "Return Error",
      "Error code": "roamingNotAllowed (8)",
      "roamingNotAllowedCause": "plmnRoamingNotAllowed (0)"
     }
    }
   },
   {
    "id": "e13",
    "from": "VMSC",
    "to": "MS",
    "msg": "MM LOCATION UPDATING REJECT",
    "iface": "A / Um",
    "proto": "MM",
    "stack": "MM (TS 24.008)",
    "desc": "Le VLR visité refuse l'enregistrement.",
    "params": {
     "MM": {
      "Reject cause": "#11 PLMN not allowed"
     }
    }
   },
   {
    "id": "e14",
    "from": "MS",
    "to": "MS",
    "msg": "MS : réseau interdit",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Le mobile range ce réseau dans la liste des réseaux interdits de la SIM et en cherche un autre.",
    "params": {
     "SIM": {
      "Forbidden PLMN list": "002-05 ajouté",
      "Affichage": "Urgence seulement",
      "Réseau suivant essayé": "002-07"
     }
    }
   }
  ]
 },
 {
  "id": "tp-12-itn-camel",
  "workflowId": "3g-itn-camel",
  "level": "Avancé",
  "title": "TP 12 — Appels prépayés impossibles à l'étranger",
  "mission": "Depuis la migration de la plate-forme prépayée vers un nouveau serveur la semaine dernière, les clients prépayés en itinérance ne peuvent plus appeler : l'appel échoue au bout d'une dizaine de secondes, sans sonnerie. Dans le pays d'origine, les clients prépayés appellent normalement, et les clients postpayés en itinérance aussi. Analysez la trace d'un appel prépayé passé depuis l'étranger.",
  "questions": [
   {
    "type": "step",
    "q": "À quelle étape le workflow échoue-t-il ?",
    "points": 25
   },
   {
    "q": "Quel constat explique l'échec ?",
    "options": [
     "Le gsmSCF répond Release Call : crédit épuisé",
     "L'InitialDP vers le nouveau gsmSCF reste sans réponse ; à l'expiration de Tssf, le traitement par défaut (releaseCall) libère l'appel",
     "Le correspondant est occupé (ISUP REL #17)",
     "Le profil de l'abonné ne contient pas d'O-CSI"
    ],
    "points": 25
   },
   {
    "q": "Quelle est l'origine du problème ?",
    "options": [
     "Le solde des clients prépayés a été remis à zéro par la migration",
     "Le réseau visité ne supporte pas CAMEL phase 2",
     "Les MSC du pays d'origine ne connaissent pas le nouveau gsmSCF",
     "Le nouveau GT du gsmSCF n'est pas joignable depuis l'international : la passerelle SS7 du pays d'origine ne l'autorise ou ne le traduit pas pour le trafic venant des réseaux étrangers"
    ],
    "points": 25
   },
   {
    "q": "Quelle action corrective proposez-vous ?",
    "options": [
     "Ouvrir le GT du nouveau gsmSCF sur la passerelle SS7 internationale (traduction et filtrage), puis tester un appel prépayé depuis un réseau partenaire",
     "Passer defaultCallHandling à continueCall",
     "Supprimer l'O-CSI des clients prépayés",
     "Recharger le compte des clients concernés"
    ],
    "points": 25
   }
  ],
  "hints": [
   "Le MSC visité reçoit-il une réponse du gsmSCF ?",
   "Quelle différence de chemin y a-t-il entre un appel dans le pays d'origine et un appel depuis l'étranger ?"
  ],
  "integre": true,
  "steps": [
   {
    "id": "e1",
    "from": "UE",
    "to": "VMSC",
    "msg": "MM CM SERVICE REQUEST",
    "iface": "Uu / Iu-CS",
    "proto": "MM",
    "stack": "RRC / RANAP Initial UE Message / MM",
    "desc": "L'abonné compose un numéro du pays d'origine.",
    "params": {
     "MM": {
      "CM service type": "Mobile originating call",
      "Mobile identity": "TMSI 0x91D07B22 (réseau visité)"
     }
    }
   },
   {
    "id": "e2",
    "from": "VMSC",
    "to": "UE",
    "msg": "Authentification AKA et Security Mode",
    "iface": "Iu-CS / Uu",
    "proto": "RANAP",
    "stack": "MM / RANAP Security Mode",
    "desc": "Authentification avec un quintuplet du réseau nominal (gardé par le VLR) et chiffrement.",
    "params": {
     "RANAP": {
      "Integrity": "UIA2",
      "Encryption": "UEA2"
     }
    }
   },
   {
    "id": "e3",
    "from": "UE",
    "to": "VMSC",
    "msg": "CC SETUP",
    "iface": "Uu / Iu-CS",
    "proto": "CC",
    "stack": "CC (TS 24.008)",
    "desc": "Numéro au format international.",
    "params": {
     "CC": {
      "Called party BCD number": "+999 25 30 00 00",
      "Bearer capability": "speech"
     }
    }
   },
   {
    "id": "e4",
    "from": "VMSC",
    "to": "VMSC",
    "msg": "VLR : O-CSI de l'abonné",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Le profil reçu à l'enregistrement contient un O-CSI : l'appel est suspendu et le contrôle passe au gsmSCF du réseau nominal.",
    "params": {
     "VLR": {
      "O-CSI": "gsmSCF 999 70 00 07 05, serviceKey 10, DP Collected_Info",
      "Phase CAMEL": "2 (acceptée par le réseau visité)",
      "defaultCallHandling": "releaseCall"
     }
    }
   },
   {
    "id": "e5",
    "from": "VMSC",
    "to": "GSMSCF",
    "msg": "CAP INITIAL DP",
    "iface": "SCCP international (GT)",
    "proto": "CAP",
    "stack": "MTP3 / SCCP (routage GT) / TCAP / CAP phase 2 (TS 29.078)",
    "desc": "Le MSC visité (gsmSSF) interroge le service prépayé du pays d'origine.",
    "params": {
     "SCCP": {
      "Called Party Address": "GT 999 70 00 07 05 (nouveau gsmSCF), NP E.164, SSN 146 (gsmSCF)",
      "Calling Party Address": "GT 998 50 00 01 01"
     },
     "CAP": {
      "Operation": "initialDP (0)",
      "serviceKey": "10",
      "callingPartyNumber": "+99970112233",
      "calledPartyBCDNumber": "+999 25 30 00 00",
      "eventTypeBCSM": "collectedInfo",
      "IMSI": "001010123456789",
      "locationInformation": "VLR 998 50 00 01 02, CGI 002-05-0A10-3301",
      "mscAddress": "998 50 00 01 01"
     }
    }
   },
   {
    "id": "e6",
    "from": "GSMSCF",
    "to": "GSMSCF",
    "msg": "gsmSCF : contrôle du crédit",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Tarif de l'itinérance (zone 2, appel vers le pays d'origine) appliqué au solde.",
    "params": {
     "gsmSCF": {
      "Solde": "4,20 €",
      "Tarif": "0,95 €/min",
      "Durée autorisée": "265 s"
     }
    }
   },
   {
    "id": "e7",
    "from": "VMSC",
    "to": "VMSC",
    "msg": "gsmSSF : temporisation Tssf expirée",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Le MSC visité attend la réponse du gsmSCF à l'InitialDP.",
    "params": {
     "gsmSSF": {
      "Dialogue TCAP": "aucune réponse reçue",
      "Tssf": "10 s, expirée",
      "Action": "traitement par défaut de l'O-CSI"
     }
    }
   },
   {
    "id": "e8",
    "from": "VMSC",
    "to": "VMSC",
    "msg": "MSC visité : Default Call Handling",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "L'O-CSI précise ce que fait le réseau visité quand le gsmSCF ne répond pas.",
    "params": {
     "gsmSSF": {
      "defaultCallHandling": "releaseCall",
      "Ticket": "appel non établi"
     }
    }
   },
   {
    "id": "e9",
    "from": "VMSC",
    "to": "UE",
    "msg": "CC DISCONNECT",
    "iface": "Iu-CS / Uu",
    "proto": "CC",
    "stack": "CC (TS 24.008)",
    "desc": "L'appel est libéré par le réseau.",
    "params": {
     "CC": {
      "Cause": "#41 Temporary failure"
     }
    }
   },
   {
    "id": "e10",
    "from": "UE",
    "to": "VMSC",
    "msg": "CC RELEASE / RELEASE COMPLETE",
    "iface": "Uu / Iu-CS",
    "proto": "CC",
    "stack": "CC",
    "desc": "Libération terminée ; le téléphone affiche « Échec de l'appel ».",
    "params": {
     "CC": {
      "Message": "Release Complete"
     }
    }
   }
  ]
 },
 {
  "id": "tp-13-itn-dea",
  "workflowId": "4g-itn-attach",
  "level": "Avancé",
  "title": "TP 13 — Pas de 4G en itinérance après un changement de fournisseur IPX",
  "mission": "Le partenaire 002-05 a changé de fournisseur IPX et de DEA le week-end dernier. Depuis, nos clients qui voyagent sur son réseau n'ont plus la 4G : leur téléphone reste en 3G, où la voix et les données fonctionnent. Les clients des autres opérateurs étrangers ont toujours la 4G sur ce réseau. Analysez la trace d'attachement d'un de nos clients.",
  "questions": [
   {
    "type": "step",
    "q": "À quelle étape le workflow échoue-t-il ?",
    "points": 25
   },
   {
    "q": "Quel message, avec quel code, signe l'échec ?",
    "options": [
     "ULA 5004 DIAMETER_ERROR_ROAMING_NOT_ALLOWED du HSS",
     "AIA 3002 DIAMETER_UNABLE_TO_DELIVER, produite par le DEA du réseau visité",
     "AIA 5001 DIAMETER_ERROR_USER_UNKNOWN",
     "GTPv2 Create Session Response, cause 73"
    ],
    "points": 25
   },
   {
    "q": "Quelle est l'origine du problème ?",
    "options": [
     "Le nouveau DEA du réseau visité n'a pas de route vers le realm de notre réseau (epc.mnc001.mcc001…)",
     "Notre HSS n'autorise pas l'itinérance 4G chez 002-05",
     "Les vecteurs EPS ne sont pas liés au bon réseau visité",
     "L'eNodeB du réseau visité rejette nos clients"
    ],
    "points": 25
   },
   {
    "q": "Quelle action corrective proposez-vous ?",
    "options": [
     "Ajouter 002-05 aux réseaux autorisés dans notre HSS",
     "Remplacer les SIM pour forcer la 4G",
     "Demander au partenaire et à son fournisseur IPX d'ajouter la route (realm) vers notre réseau dans le nouveau DEA, puis tester un attachement",
     "Désactiver la 4G en itinérance pour tous les clients"
    ],
    "points": 25
   }
  ],
  "hints": [
   "Quel équipement a produit la réponse ? Regardez Origin-Host et Error-Reporting-Host.",
   "La requête est-elle arrivée jusqu'à notre HSS ?"
  ],
  "integre": true,
  "steps": [
   {
    "id": "e1",
    "from": "UE",
    "to": "VMME",
    "msg": "ATTACH REQUEST + PDN CONNECTIVITY REQUEST",
    "iface": "LTE-Uu / S1-MME",
    "proto": "NAS-EMM",
    "stack": "RRC / S1AP / NAS EMM (TS 24.301)",
    "desc": "Le terminal présente son GUTI du réseau nominal.",
    "params": {
     "NAS-EMM": {
      "EPS attach type": "EPS attach",
      "EPS mobile identity": "GUTI 001-01 / MMEGI 0x8001 / M-TMSI 0xD4C3B2A1",
      "Last visited TAI": "001-01 / 0x1A2B"
     },
     "NAS-ESM": {
      "PDN type": "IPv4",
      "APN": "(défaut)"
     }
    }
   },
   {
    "id": "e2",
    "from": "VMME",
    "to": "VMME",
    "msg": "MME visitée : GUTI d'un autre réseau",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "L'ancienne MME est dans un autre pays : pas de Context Request sur S10. L'IMSI est demandé au terminal.",
    "params": {
     "MME": {
      "GUTI": "PLMN 001-01 ≠ 002-05",
      "Décision": "Identity Request"
     }
    }
   },
   {
    "id": "e3",
    "from": "VMME",
    "to": "UE",
    "msg": "IDENTITY REQUEST / RESPONSE",
    "iface": "S1-MME / LTE-Uu",
    "proto": "NAS-EMM",
    "stack": "RRC / S1AP / NAS EMM (TS 24.301)",
    "desc": "Le terminal donne son IMSI.",
    "params": {
     "NAS-EMM": {
      "Identity type": "IMSI",
      "IMSI": "001010123456789"
     }
    }
   },
   {
    "id": "e4",
    "from": "VMME",
    "to": "HSS",
    "msg": "DIAMETER AIR (Authentication-Information-Request)",
    "iface": "S6a (via DEA et IPX)",
    "proto": "DIAMETER",
    "stack": "SCTP / Diameter S6a (TS 29.272) — routage par Destination-Realm",
    "path": [
     "VMME",
     "DEA_V",
     "IPX",
     "DEA_H",
     "HSS"
    ],
    "desc": "Demande de vecteurs EPS. Le DEA visité route d'après le Destination-Realm vers l'IPX, puis le DEA nominal vers le HSS.",
    "params": {
     "Diameter": {
      "Command-Code": "318 (AIR)",
      "Origin-Realm": "epc.mnc005.mcc002.3gppnetwork.org",
      "Destination-Realm": "epc.mnc001.mcc001.3gppnetwork.org",
      "User-Name": "001010123456789",
      "Visited-PLMN-Id": "002-05",
      "Requested-EUTRAN-Authentication-Info": "1 vecteur"
     }
    }
   },
   {
    "id": "e5",
    "from": "DEA_V",
    "to": "VMME",
    "msg": "DIAMETER AIA (Authentication-Information-Answer)",
    "iface": "S6a",
    "proto": "DIAMETER",
    "stack": "SCTP / Diameter S6a (TS 29.272)",
    "desc": "Réponse à la demande de vecteurs d'authentification.",
    "params": {
     "Diameter": {
      "Command-Code": "318 (AIA)",
      "Result-Code": "3002 DIAMETER_UNABLE_TO_DELIVER",
      "Origin-Host": "dea02.epc.mnc005.mcc002.3gppnetwork.org",
      "Error-Reporting-Host": "dea02.epc.mnc005.mcc002.3gppnetwork.org",
      "Error-Message": "no route for Destination-Realm epc.mnc001.mcc001.3gppnetwork.org"
     }
    }
   },
   {
    "id": "e6",
    "from": "VMME",
    "to": "UE",
    "msg": "ATTACH REJECT",
    "iface": "S1-MME / LTE-Uu",
    "proto": "NAS-EMM",
    "stack": "RRC / S1AP / NAS EMM (TS 24.301)",
    "desc": "La MME visitée ne peut pas authentifier l'abonné.",
    "params": {
     "NAS-EMM": {
      "EMM cause": "#17 Network failure",
      "ESM message container": "PDN Connectivity Reject"
     }
    }
   },
   {
    "id": "e7",
    "from": "UE",
    "to": "UE",
    "msg": "UE : repli en 3G",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Après plusieurs essais, le téléphone se replie sur la 3G du même réseau.",
    "params": {
     "UE": {
      "Tentatives d'attachement 4G": "5 (T3411, puis T3402 12 min)",
      "Accès utilisé": "UMTS (SS7 et Gp : fonctionnent)"
     }
    }
   }
  ]
 },
 {
  "id": "tp-14-itn-sepp",
  "workflowId": "5g-itn-reg",
  "level": "Avancé",
  "title": "TP 14 — Pas de 5G en itinérance depuis hier",
  "mission": "Depuis hier matin, nos clients en itinérance sur le réseau 002-05 ne s'enregistrent plus en 5G ; ils restent en 4G, qui fonctionne. Côté équipes, l'intervention de la veille au soir a porté sur le renouvellement des certificats de nos équipements de bordure. Analysez la trace d'enregistrement 5G d'un client.",
  "questions": [
   {
    "type": "step",
    "q": "À quelle étape le workflow échoue-t-il ?",
    "points": 25
   },
   {
    "q": "Quel constat explique l'échec ?",
    "options": [
     "L'AUSF nominale refuse RES* : AUTHENTICATION_FAILURE",
     "Le NRF visité ne connaît pas le type AUTHENTICATION",
     "Le SEPP visité répond 504 TARGET_NF_NOT_REACHABLE : aucune connexion N32 n'est établie avec le réseau 001-01",
     "L'UDM ne peut pas déchiffrer le SUCI"
    ],
    "points": 25
   },
   {
    "q": "Quelle est l'origine du problème ?",
    "options": [
     "Le SUCI est chiffré avec une clé publique périmée",
     "Notre nouveau certificat de SEPP est signé par une autorité que le partenaire ne reconnaît pas : la négociation N32-c (TLS) échoue",
     "L'accord d'itinérance 5G a expiré",
     "L'AMF visitée est surchargée"
    ],
    "points": 25
   },
   {
    "q": "Quelle action corrective proposez-vous ?",
    "options": [
     "Transmettre au partenaire le certificat de la nouvelle autorité (ou revenir à l'ancien certificat) pour rétablir le N32, puis prévoir l'échange des certificats avant chaque renouvellement",
     "Désactiver le chiffrement du SUCI",
     "Augmenter la temporisation T3346",
     "Ajouter une deuxième AUSF dans le réseau nominal"
    ],
    "points": 25
   }
  ],
  "hints": [
   "La requête vers le réseau nominal a-t-elle quitté le réseau visité ?",
   "Que montre la négociation N32-c entre les deux SEPP ?"
  ],
  "integre": true,
  "steps": [
   {
    "id": "e1",
    "from": "VSEPP",
    "to": "HSEPP",
    "msg": "N32-c Exchange Capability (négociation entre SEPP)",
    "iface": "N32 (IPX)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TLS — N32-c (TS 29.573)",
    "path": [
     "VSEPP",
     "IPX",
     "HSEPP"
    ],
    "desc": "Négociation N32-c entre le SEPP visité et le SEPP nominal (tentatives répétées).",
    "params": {
     "HTTP2": {
      ":method": "POST",
      ":path": "/n32c-handshake/v1/exchange-capability"
     },
     "SecNegotiateReqData": {
      "sender": "sepp01.5gc.mnc005.mcc002.3gppnetwork.org",
      "supportedSecCapabilityList": "TLS, PRINS",
      "Résultat": "échec : connexion TLS refusée par le SEPP visité",
      "Détail TLS": "certificat du SEPP nominal signé par une nouvelle autorité (AC 2026) inconnue du partenaire",
      "Nouvelle tentative": "toutes les 5 min"
     },
     "TP réel (M18, Open5GS v2.8)": {
      "Négociation capturée": "POST /n32c-handshake/v1/exchange-capability, port 7778",
      "Mécanisme retenu": "TLS (Open5GS ne propose pas PRINS)",
      "N32 en TLS mutuel": "TLS 1.3, TLS_AES_256_GCM_SHA384, SNI = nom 3GPP du SEPP"
     }
    }
   },
   {
    "id": "e2",
    "from": "UE",
    "to": "VAMF",
    "msg": "REGISTRATION REQUEST (SUCI)",
    "iface": "NR-Uu / N2",
    "proto": "NAS-5GMM",
    "stack": "RRC / NGAP / 5GMM (TS 24.501)",
    "desc": "Identité chiffrée avec la clé publique du réseau nominal : le réseau visité ne voit pas le SUPI.",
    "params": {
     "NAS-5GMM": {
      "5GS registration type": "Initial registration",
      "5GS mobile identity": "SUCI : MCC 001, MNC 01, routing indicator 0000, profil A, MSIN chiffré",
      "Requested NSSAI": "SST 1"
     }
    }
   },
   {
    "id": "e3",
    "from": "VAMF",
    "to": "VAMF",
    "msg": "AMF visitée : abonné d'un autre réseau",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Le SUCI désigne le réseau nominal 001-01 : l'authentification sera faite par son AUSF.",
    "params": {
     "AMF": {
      "PLMN nominal": "001-01",
      "Accord d'itinérance 5G": "oui"
     }
    }
   },
   {
    "id": "e4",
    "from": "VAMF",
    "to": "VNRF",
    "msg": "Nnrf_NFDiscovery (AUSF, réseau 001-01)",
    "iface": "Nnrf",
    "proto": "HTTP2",
    "stack": "HTTP/2 — SBI",
    "desc": "L'AMF cherche une AUSF du réseau nominal.",
    "params": {
     "HTTP2": {
      ":method": "GET",
      ":path": "/nnrf-disc/v1/nf-instances?target-nf-type=AUSF&requester-nf-type=AMF&target-plmn-list=[{\"mcc\":\"001\",\"mnc\":\"01\"}]&requester-plmn-list=[{\"mcc\":\"002\",\"mnc\":\"05\"}]"
     }
    }
   },
   {
    "id": "e5",
    "from": "VSEPP",
    "to": "VNRF",
    "msg": "504 Gateway Timeout (TARGET_NF_NOT_REACHABLE)",
    "iface": "SBI → SEPP",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TLS — SBI (JSON)",
    "desc": "Réponse du SEPP visité à la requête destinée au NRF nominal.",
    "params": {
     "HTTP2": {
      ":status": "504"
     },
     "ProblemDetails": {
      "status": "504",
      "cause": "TARGET_NF_NOT_REACHABLE",
      "detail": "no N32 connection with PLMN 001-01"
     }
    }
   },
   {
    "id": "e6",
    "from": "VNRF",
    "to": "VAMF",
    "msg": "504 Gateway Timeout",
    "iface": "Nnrf",
    "proto": "HTTP2",
    "stack": "HTTP/2 — SBI",
    "desc": "Le NRF visité ne peut pas fournir d'AUSF du réseau nominal.",
    "params": {
     "HTTP2": {
      ":status": "504"
     },
     "ProblemDetails": {
      "cause": "TARGET_NF_NOT_REACHABLE"
     }
    }
   },
   {
    "id": "e7",
    "from": "VAMF",
    "to": "VAMF",
    "msg": "AMF visitée : authentification impossible",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Sans AUSF nominale, l'AMF ne peut pas authentifier l'abonné.",
    "params": {
     "AMF": {
      "AUSF du réseau 001-01": "injoignable",
      "Décision": "rejet temporaire"
     }
    }
   },
   {
    "id": "e8",
    "from": "VAMF",
    "to": "UE",
    "msg": "REGISTRATION REJECT",
    "iface": "N2 / NR-Uu",
    "proto": "NAS-5GMM",
    "stack": "RRC / NGAP / 5GMM (TS 24.501)",
    "path": [
     "VAMF",
     "GNB",
     "UE"
    ],
    "desc": "Le UE n'est pas enregistré en 5G ; il utilise la 4G.",
    "params": {
     "NAS-5GMM": {
      "5GMM cause": "#22 Congestion",
      "T3346": "15 min"
     }
    }
   }
  ]
 },
 {
  "id": "tp-15-slice-nssf",
  "workflowId": "5g-slice-reg",
  "level": "Avancé",
  "title": "TP 15 — Tranche URLLC refusée dans le nouveau hall",
  "mission": "L'usine a ouvert un second hall de production la semaine dernière ; une nouvelle cellule 5G le couvre (nouvelle zone de suivi 0x000102), et la configuration des fonctions réseau a été mise à jour hier soir. Depuis, les robots du hall B n'obtiennent plus la tranche URLLC et restent à l'arrêt ; ceux du hall A fonctionnent. Analysez la trace d'enregistrement d'un robot du hall B.",
  "questions": [
   {
    "type": "step",
    "q": "À quelle étape le workflow échoue-t-il ?",
    "points": 25
   },
   {
    "q": "Quel constat explique le refus de la tranche URLLC ?",
    "options": [
     "L'UDM ne renvoie pas URLLC parmi les tranches souscrites",
     "La NSSF place URLLC dans les tranches indisponibles de cette zone (rejectedNssaiInTa) ; le UE reçoit la cause 1 (non disponible dans la zone d'enregistrement)",
     "L'AMF ne sert pas URLLC et la réallocation échoue",
     "Le UE ne demande pas la tranche URLLC"
    ],
    "points": 25
   },
   {
    "q": "Quelle est l'origine du problème ?",
    "options": [
     "L'abonnement des robots du hall B n'inclut pas URLLC",
     "La cellule du hall B ne supporte pas la 5G",
     "La disponibilité de la tranche URLLC n'a pas été déclarée pour la nouvelle zone de suivi 0x000102 dans la NSSF",
     "Le quota de la tranche URLLC est atteint"
    ],
    "points": 25
   },
   {
    "q": "Quelle action corrective proposez-vous ?",
    "options": [
     "Déclarer URLLC disponible dans la TA 0x000102 (configuration de la NSSF, et des AMF et du gNodeB si nécessaire), puis refaire l'enregistrement d'un robot du hall B",
     "Ajouter SST 3 à l'abonnement des robots",
     "Passer la tranche URLLC en tranche par défaut",
     "Remplacer les modules 5G des robots"
    ],
    "points": 25
   }
  ],
  "hints": [
   "Comparez l'enregistrement d'un robot du hall A et celui d'un robot du hall B : qu'est-ce qui change dans la demande ?",
   "Quelle fonction décide des tranches autorisées dans une zone donnée ?"
  ],
  "integre": true,
  "steps": [
   {
    "id": "e1",
    "from": "UE",
    "to": "AMF",
    "msg": "RRC SETUP COMPLETE → NGAP INITIAL UE MESSAGE [Registration Request]",
    "iface": "NR-Uu / N2",
    "proto": "NGAP",
    "stack": "RRC / NGAP / 5GMM (TS 24.501)",
    "path": [
     "UE",
     "GNB",
     "AMF"
    ],
    "desc": "Le UE annonce les tranches qu'il souhaite (Requested NSSAI). Le gNodeB s'en sert aussi pour choisir une AMF.",
    "params": {
     "RRC": {
      "s-NSSAI-List": "SST 1 ; SST 2/000010 ; SST 3"
     },
     "NAS-5GMM": {
      "5GS registration type": "initial registration",
      "5GS mobile identity": "SUCI",
      "Requested NSSAI": {
       "1": "SST 1 (eMBB)",
       "2": "SST 2, SD 000010 (URLLC)",
       "3": "SST 3 (MIoT)"
      }
     },
     "NGAP": {
      "AMF choisie par le gNodeB": "jeu d'AMF 1 (configuration de la cellule)",
      "User Location Information": "NR-CGI 001-01-0x000B2201, TAI 001-01-0x000102 (hall B)"
     }
    }
   },
   {
    "id": "e2",
    "from": "AMF",
    "to": "AUSF",
    "msg": "Authentification 5G-AKA + sécurité NAS (résumé)",
    "iface": "N12 (Nausf)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TLS / TCP — SBI (JSON)",
    "path": [
     "AMF",
     "AUSF",
     "UDM"
    ],
    "desc": "Authentification de l'abonné par l'opérateur, comme pour tout enregistrement (voir le workflow « 5G Initial Registration »).",
    "params": {
     "Résultat": {
      "authResult": "AUTHENTICATION_SUCCESS",
      "SUPI": "imsi-001010123456789",
      "Sécurité NAS": "NEA2 / NIA2"
     }
    }
   },
   {
    "id": "e3",
    "from": "AMF",
    "to": "UDM",
    "msg": "Nudm_SDM_Get (nssai)",
    "iface": "N8 (Nudm)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TLS / TCP — SBI (JSON)",
    "desc": "L'AMF lit les tranches souscrites de l'abonné.",
    "params": {
     "HTTP2": {
      ":method": "GET",
      ":path": "/nudm-sdm/v2/imsi-001010123456789/nssai"
     }
    }
   },
   {
    "id": "e4",
    "from": "UDM",
    "to": "AMF",
    "msg": "200 OK (Nssai)",
    "iface": "N8 (Nudm)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TLS / TCP — SBI (JSON)",
    "desc": "L'abonné a souscrit eMBB (tranche par défaut) et URLLC, pas MIoT.",
    "params": {
     "HTTP2": {
      ":status": "200"
     },
     "Nssai": {
      "defaultSingleNssais": "SST 1",
      "singleNssais": "SST 2, SD 000010"
     }
    }
   },
   {
    "id": "e5",
    "from": "AMF",
    "to": "AMF",
    "msg": "AMF : tranches demandées, souscrites et servies",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "MIoT est demandée mais pas souscrite. L'AMF consulte la NSSF pour savoir quelles tranches autoriser dans cette zone et si elle peut les servir.",
    "params": {
     "AMF": {
      "Demandées et souscrites": "SST 1 ; SST 2, SD 000010",
      "Demandée, non souscrite": "SST 3",
      "Tranches servies par cette AMF": "SST 1, SST 2, SD 000010, SST 3"
     }
    }
   },
   {
    "id": "e6",
    "from": "AMF",
    "to": "NSSF",
    "msg": "Nnssf_NSSelection_Get (enregistrement)",
    "iface": "N22 (Nnssf)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TLS / TCP — SBI (JSON)",
    "desc": "Demande de sélection des tranches pour cet enregistrement.",
    "params": {
     "HTTP2": {
      ":method": "GET",
      ":path": "/nnssf-nsselection/v2/network-slice-information?nf-type=AMF&nf-id=amf-set1-01"
     },
     "sliceInfoRequestForRegistration": {
      "subscribedNssai": "SST 1 (défaut) ; SST 2, SD 000010",
      "requestedNssai": "SST 1 ; SST 2, SD 000010 ; SST 3",
      "tai": "001-01-0x000101"
     }
    }
   },
   {
    "id": "e7",
    "from": "NSSF",
    "to": "AMF",
    "msg": "200 OK (AuthorizedNetworkSliceInfo)",
    "iface": "N22 (Nnssf)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TLS / TCP — SBI (JSON)",
    "desc": "Réponse de la NSSF à la demande de sélection des tranches.",
    "params": {
     "HTTP2": {
      ":status": "200"
     },
     "AuthorizedNetworkSliceInfo": {
      "allowedNssaiList": "SST 1",
      "rejectedNssaiInTa": "SST 2, SD 000010",
      "configuredNssai": "SST 1 ; SST 2, SD 000010"
     }
    }
   },
   {
    "id": "e8",
    "from": "AMF",
    "to": "UDM",
    "msg": "Nudm_UECM_Registration (amf-3gpp-access)",
    "iface": "N8 (Nudm)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TLS / TCP — SBI (JSON)",
    "desc": "L'AMF s'enregistre auprès de l'UDM.",
    "params": {
     "Amf3GppAccessRegistration": {
      "amfInstanceId": "amf-set1-01"
     }
    }
   },
   {
    "id": "e9",
    "from": "AMF",
    "to": "UE",
    "msg": "REGISTRATION ACCEPT",
    "iface": "N2 / NR-Uu",
    "proto": "NAS-5GMM",
    "stack": "NGAP Downlink NAS Transport / RRC / 5GMM (TS 24.501)",
    "path": [
     "AMF",
     "GNB",
     "UE"
    ],
    "desc": "Tranches autorisées et rejetées.",
    "params": {
     "NAS-5GMM": {
      "Allowed NSSAI": "SST 1",
      "Rejected NSSAI": "SST 3 — cause 0 : S-NSSAI not available in the current PLMN ; SST 2, SD 000010 — cause 1 : S-NSSAI not available in the current registration area",
      "Configured NSSAI": "SST 1 ; SST 2, SD 000010"
     }
    }
   },
   {
    "id": "e10",
    "from": "UE",
    "to": "UE",
    "msg": "UE : application des robots bloquée",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "La règle URSP impose la tranche URLLC, qui n'est pas autorisée ici : l'application ne peut pas ouvrir sa session.",
    "params": {
     "URSP": {
      "Pilotage des robots": "SST 2, SD 000010 : rejetée dans cette zone",
      "Repli autorisé": "non (règle sans tranche de secours)"
     }
    }
   }
  ]
 },
 {
  "id": "tp-16-slice-nssaa",
  "workflowId": "5g-slice-nssaa",
  "level": "Avancé",
  "title": "TP 16 — Tranche de l'entreprise rejetée pour tous ses équipements",
  "mission": "Depuis lundi, aucun équipement de l'entreprise Usine-Nord n'obtient sa tranche privée : tous restent sur la tranche eMBB. L'entreprise indique avoir migré son serveur d'authentification vers un nouvel hébergement ce week-end « sans rien changer aux certificats ». Analysez la trace d'un robot qui s'enregistre.",
  "questions": [
   {
    "type": "step",
    "q": "À quelle étape le workflow échoue-t-il ?",
    "points": 25
   },
   {
    "q": "Quel constat explique l'échec ?",
    "options": [
     "Le serveur AAA répond EAP-Failure : certificat révoqué",
     "La NSSAAF n'obtient aucune réponse du serveur AAA configuré et renvoie 504 à l'AMF",
     "L'UDM n'indique pas que la tranche est soumise à NSSAA",
     "Le UE ne répond pas à la demande d'identité EAP"
    ],
    "points": 25
   },
   {
    "q": "Quelle est l'origine du problème ?",
    "options": [
     "Les certificats des robots ont expiré",
     "Le quota de la tranche de l'entreprise est atteint",
     "L'opérateur a retiré la tranche de l'abonnement de l'entreprise",
     "La NSSAAF envoie toujours les requêtes à l'ancienne adresse du serveur AAA : la migration de l'entreprise n'a pas été répercutée dans sa configuration"
    ],
    "points": 25
   },
   {
    "q": "Quelle action corrective proposez-vous ?",
    "options": [
     "Mettre à jour dans la NSSAAF l'adresse (et le secret partagé) du nouveau serveur AAA de l'entreprise, vérifier les filtrages réseau, puis relancer l'authentification de tranche des équipements",
     "Supprimer l'authentification de tranche pour cette entreprise",
     "Réémettre les certificats de tous les robots",
     "Demander aux robots de redemander la tranche toutes les minutes"
    ],
    "points": 25
   }
  ],
  "hints": [
   "Le serveur de l'entreprise a-t-il répondu, même par un refus ?",
   "Qu'est-ce qui a changé ce week-end, et qui doit en être informé ?"
  ],
  "integre": true,
  "steps": [
   {
    "id": "e1",
    "from": "UE",
    "to": "AMF",
    "msg": "Registration Request (Requested NSSAI) + authentification de l'abonné (résumé)",
    "iface": "NR-Uu / N2 / N12",
    "proto": "NAS-5GMM",
    "stack": "RRC / NGAP / 5GMM",
    "path": [
     "UE",
     "GNB",
     "AMF"
    ],
    "desc": "Enregistrement habituel : l'opérateur authentifie l'abonné (5G-AKA) et active la sécurité NAS.",
    "params": {
     "NAS-5GMM": {
      "Requested NSSAI": "SST 1 ; SST 1, SD 00E001 (tranche de l'entreprise Usine-Nord)",
      "Résultat 5G-AKA": "succès"
     }
    }
   },
   {
    "id": "e2",
    "from": "UDM",
    "to": "AMF",
    "msg": "200 OK (Nssai) — tranche soumise à NSSAA",
    "iface": "N8 (Nudm)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TLS / TCP — SBI (JSON)",
    "path": [
     "UDM",
     "AMF"
    ],
    "desc": "Le profil indique que la tranche de l'entreprise exige une authentification par l'entreprise.",
    "params": {
     "Nssai": {
      "defaultSingleNssais": "SST 1",
      "singleNssais": "SST 1, SD 00E001"
     },
     "Indication": {
      "Subject to NSSAA": "SST 1, SD 00E001"
     }
    }
   },
   {
    "id": "e3",
    "from": "AMF",
    "to": "UE",
    "msg": "REGISTRATION ACCEPT",
    "iface": "N2 / NR-Uu",
    "proto": "NAS-5GMM",
    "stack": "NGAP Downlink NAS Transport / RRC / 5GMM (TS 24.501)",
    "path": [
     "AMF",
     "GNB",
     "UE"
    ],
    "desc": "eMBB est autorisée tout de suite ; la tranche de l'entreprise est en attente.",
    "params": {
     "NAS-5GMM": {
      "Allowed NSSAI": "SST 1",
      "Pending NSSAI": "SST 1, SD 00E001 (authentification de tranche en cours)"
     }
    }
   },
   {
    "id": "e4",
    "from": "UE",
    "to": "AMF",
    "msg": "REGISTRATION COMPLETE",
    "iface": "NR-Uu / N2",
    "proto": "NAS-5GMM",
    "stack": "RRC / NGAP Uplink NAS Transport / 5GMM (TS 24.501)",
    "path": [
     "UE",
     "GNB",
     "AMF"
    ],
    "desc": "Enregistrement terminé ; l'authentification de tranche commence.",
    "params": {
     "NAS-5GMM": {
      "Message": "Registration Complete"
     }
    }
   },
   {
    "id": "e5",
    "from": "AMF",
    "to": "UE",
    "msg": "NETWORK SLICE-SPECIFIC AUTHENTICATION COMMAND [EAP-Request/Identity]",
    "iface": "N2 / NR-Uu",
    "proto": "NAS-5GMM",
    "stack": "NGAP Downlink NAS Transport / RRC / 5GMM (TS 24.501)",
    "path": [
     "AMF",
     "GNB",
     "UE"
    ],
    "desc": "L'AMF demande l'identité EAP de l'équipement pour cette tranche.",
    "params": {
     "NAS-5GMM": {
      "S-NSSAI": "SST 1, SD 00E001",
      "EAP message": "EAP-Request / Identity"
     }
    }
   },
   {
    "id": "e6",
    "from": "UE",
    "to": "AMF",
    "msg": "NETWORK SLICE-SPECIFIC AUTHENTICATION COMPLETE [EAP-Response/Identity]",
    "iface": "NR-Uu / N2",
    "proto": "NAS-5GMM",
    "stack": "RRC / NGAP Uplink NAS Transport / 5GMM (TS 24.501)",
    "path": [
     "UE",
     "GNB",
     "AMF"
    ],
    "desc": "Identité de l'équipement dans le domaine de l'entreprise (indépendante du SUPI).",
    "params": {
     "NAS-5GMM": {
      "S-NSSAI": "SST 1, SD 00E001",
      "EAP message": "EAP-Response / Identity : robot-17@usine-nord.example"
     }
    }
   },
   {
    "id": "e7",
    "from": "AMF",
    "to": "NSSAAF",
    "msg": "Nnssaaf_NSSAA_Authenticate",
    "iface": "N58 (Nnssaaf)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TLS / TCP — SBI (JSON)",
    "desc": "L'AMF transmet le message EAP à la NSSAAF, avec le GPSI (jamais le SUPI vers le tiers).",
    "params": {
     "HTTP2": {
      ":method": "POST",
      ":path": "/nnssaaf-nssaa/v1/slice-authentications"
     },
     "SliceAuthInfo": {
      "gpsi": "msisdn-99970112233",
      "snssai": "SST 1, SD 00E001",
      "eapIdRsp": "robot-17@usine-nord.example"
     }
    }
   },
   {
    "id": "e8",
    "from": "NSSAAF",
    "to": "NSSAAF",
    "msg": "NSSAAF : aucune réponse du serveur AAA",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "La NSSAAF envoie la requête EAP au serveur AAA configuré pour le domaine de l'entreprise.",
    "params": {
     "NSSAAF": {
      "Domaine": "usine-nord.example",
      "Serveur AAA configuré": "192.0.2.10 (aaa1.usine-nord.example)",
      "DER envoyée": "3 tentatives",
      "Réponse": "aucune (temporisation 5 s expirée à chaque tentative)"
     }
    }
   },
   {
    "id": "e9",
    "from": "NSSAAF",
    "to": "AMF",
    "msg": "504 Gateway Timeout",
    "iface": "N58 (Nnssaaf)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TLS / TCP — SBI (JSON)",
    "desc": "La NSSAAF ne peut pas joindre le serveur de l'entreprise.",
    "params": {
     "HTTP2": {
      ":status": "504"
     },
     "ProblemDetails": {
      "status": "504",
      "detail": "AAA server not reachable"
     }
    }
   },
   {
    "id": "e10",
    "from": "AMF",
    "to": "AMF",
    "msg": "AMF : authentification de tranche impossible",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Sans résultat d'authentification, la tranche ne peut pas être autorisée.",
    "params": {
     "AMF": {
      "S-NSSAI": "SST 1, SD 00E001",
      "Décision": "rejeter la tranche pour ce UE"
     }
    }
   },
   {
    "id": "e11",
    "from": "AMF",
    "to": "UE",
    "msg": "CONFIGURATION UPDATE COMMAND",
    "iface": "N2 / NR-Uu",
    "proto": "NAS-5GMM",
    "stack": "NGAP Downlink NAS Transport / RRC / 5GMM (TS 24.501)",
    "path": [
     "AMF",
     "GNB",
     "UE"
    ],
    "desc": "Mise à jour des tranches autorisées du UE.",
    "params": {
     "NAS-5GMM": {
      "Allowed NSSAI": "SST 1",
      "Rejected NSSAI": "SST 1, SD 00E001 — cause 2 : S-NSSAI not available due to the failed or revoked NSSAA"
     }
    }
   }
  ]
 },
 {
  "id": "tp-17-nat-msrn",
  "workflowId": "2g-nat-mtc",
  "level": "Intermédiaire",
  "title": "TP 17 — Appels entrants perdus en itinérance nationale",
  "mission": "Depuis lundi, environ la moitié des appels vers nos clients en itinérance nationale sur le réseau B échouent : l'appelant entend « votre correspondant ne peut être joint » sans sonnerie. Leurs appels sortants fonctionnent. L'opérateur B nous a informés la semaine dernière qu'il avait agrandi son stock de numéros de routage. Analysez la trace d'un appel qui échoue.",
  "questions": [
   {
    "type": "step",
    "q": "À quelle étape le workflow échoue-t-il ?",
    "points": 25
   },
   {
    "q": "Quel constat explique l'échec ?",
    "options": [
     "Le HLR de A ne sait pas où se trouve l'abonné",
     "Le VLR de B refuse de fournir un numéro de routage",
     "Le GMSC de A ne trouve pas de route pour le MSRN 999 75 91 00 07 et libère l'appel (cause #3)",
     "Le mobile ne répond pas au paging"
    ],
    "points": 25
   },
   {
    "q": "Quelle est l'origine du problème ?",
    "options": [
     "La nouvelle plage de numéros de routage de B (999 75 91) n'a pas été ajoutée dans les tables d'acheminement du GMSC de A",
     "Le point d'interconnexion avec B est saturé",
     "L'accord d'itinérance nationale a expiré",
     "Les MSRN de B sont mal formés"
    ],
    "points": 25
   },
   {
    "q": "Quelle action corrective proposez-vous ?",
    "options": [
     "Demander à B de supprimer sa nouvelle plage",
     "Ajouter la plage 999 75 91 vers le faisceau POI-B dans l'analyse du GMSC de A, puis tester un appel vers un abonné en itinérance nationale",
     "Désactiver l'itinérance nationale",
     "Activer un renvoi vers la messagerie pour les abonnés concernés"
    ],
    "points": 25
   }
  ],
  "hints": [
   "Pourquoi seulement la moitié des appels ? Comparez le numéro de routage d'un appel qui réussit et d'un appel qui échoue.",
   "Qu'a changé l'opérateur B la semaine dernière ?"
  ],
  "integre": true,
  "steps": [
   {
    "id": "e1",
    "from": "PSTN",
    "to": "MSC_A",
    "msg": "ISUP IAM",
    "iface": "ISUP",
    "proto": "ISUP",
    "stack": "ISUP",
    "desc": "Le correspondant appelle le numéro de l'abonné de A.",
    "params": {
     "ISUP": {
      "Called Party Number": "999 70 11 22 33",
      "Calling Party Number": "999 25 30 00 00"
     }
    }
   },
   {
    "id": "e2",
    "from": "MSC_A",
    "to": "HLR_A",
    "msg": "MAP SEND ROUTING INFORMATION",
    "iface": "C (MAP)",
    "proto": "MAP",
    "stack": "TCAP / MAP",
    "desc": "Le GMSC de A demande où joindre son abonné.",
    "params": {
     "MAP": {
      "msisdn": "999 70 11 22 33",
      "interrogationType": "basicCall",
      "gmsc-Address": "999 70 00 03 01"
     }
    }
   },
   {
    "id": "e3",
    "from": "HLR_A",
    "to": "HLR_A",
    "msg": "HLR A : abonné en itinérance nationale",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "L'abonné est enregistré dans le VLR de B : le HLR lui demande un numéro de routage.",
    "params": {
     "HLR": {
      "VLR": "999 75 00 01 02 (opérateur B)",
      "État": "joignable (pas de renvoi actif)"
     }
    }
   },
   {
    "id": "e4",
    "from": "HLR_A",
    "to": "MSC_B",
    "msg": "MAP PROVIDE ROAMING NUMBER",
    "iface": "Interconnexion SS7 (MAP / CAP)",
    "proto": "MAP",
    "stack": "MTP3 / SCCP (GT) / TCAP / MAP (TS 29.002)",
    "path": [
     "HLR_A",
     "STPN",
     "MSC_B"
    ],
    "desc": "Demande d'un MSRN au VLR de B.",
    "params": {
     "SCCP": {
      "Called Party Address": "GT 999 75 00 01 02, SSN 7 (VLR)",
      "Calling Party Address": "GT 999 70 00 02 01"
     },
     "MAP": {
      "IMSI": "001010123456789",
      "msc-Number": "999 75 00 01 01",
      "gmsc-Address": "999 70 00 03 01",
      "callReferenceNumber": "0x3E11"
     }
    }
   },
   {
    "id": "e5",
    "from": "MSC_B",
    "to": "HLR_A",
    "msg": "MAP PROVIDE ROAMING NUMBER ack",
    "iface": "Interconnexion SS7 (MAP / CAP)",
    "proto": "MAP",
    "stack": "MTP3 / SCCP (GT) / TCAP / MAP (TS 29.002)",
    "path": [
     "MSC_B",
     "STPN",
     "HLR_A"
    ],
    "desc": "Le VLR de B attribue un numéro de routage de sa plage.",
    "params": {
     "MAP": {
      "roamingNumber": "999 75 91 00 07 (nouvelle plage de B)"
     }
    }
   },
   {
    "id": "e6",
    "from": "HLR_A",
    "to": "MSC_A",
    "msg": "MAP SEND ROUTING INFORMATION ack",
    "iface": "C (MAP)",
    "proto": "MAP",
    "stack": "TCAP / MAP",
    "desc": "Le GMSC reçoit le MSRN.",
    "params": {
     "MAP": {
      "roamingNumber": "999 75 91 00 07"
     }
    }
   },
   {
    "id": "e7",
    "from": "MSC_A",
    "to": "MSC_A",
    "msg": "GMSC A : analyse du numéro de routage",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Le GMSC cherche une route pour le MSRN reçu.",
    "params": {
     "GMSC": {
      "Numéro analysé": "999 75 91 00 07",
      "Table « itinérance nationale vers B »": "999 75 90 → faisceau POI-B",
      "Résultat": "aucune route pour 999 75 91"
     }
    }
   },
   {
    "id": "e8",
    "from": "MSC_A",
    "to": "PSTN",
    "msg": "ISUP REL",
    "iface": "ISUP",
    "proto": "ISUP",
    "stack": "ISUP",
    "desc": "L'appel est libéré vers l'appelant.",
    "params": {
     "ISUP": {
      "Cause": "#3 No route to destination",
      "Location": "public network serving the local user"
     }
    }
   },
   {
    "id": "e9",
    "from": "PSTN",
    "to": "MSC_A",
    "msg": "ISUP RLC",
    "iface": "ISUP",
    "proto": "ISUP",
    "stack": "ISUP",
    "desc": "Libération terminée.",
    "params": {
     "ISUP": {
      "Message": "Release Complete"
     }
    }
   }
  ]
 },
 {
  "id": "tp-28-iwk-mme",
  "workflowId": "5g-iwk-ho-5g4g",
  "level": "Avancé",
  "title": "TP 28 — Coupures en quittant la 5G près de la nouvelle zone LTE",
  "mission": "Des cellules LTE ont été rattachées hier à une nouvelle zone de suivi. Depuis, les clients qui passent de la 5G à la 4G dans ce secteur subissent une coupure de plusieurs secondes ; ailleurs, le passage se fait sans interruption. Les clients déjà en 4G dans le secteur n'ont aucun problème, et les équipes ont vérifié que l'interface N26 est active. Analysez la trace d'un client en téléchargement.",
  "questions": [
   {
    "type": "step",
    "q": "À quelle étape le workflow échoue-t-il ?",
    "points": 25
   },
   {
    "q": "Quel constat explique l'échec du handover ?",
    "options": [
     "L'eNodeB cible refuse d'admettre le UE, faute de ressources",
     "La MME ne répond pas au Forward Relocation Request sur N26",
     "Le SMF n'a pas attribué d'EBI à la PDU Session",
     "Pour la zone de la cellule cible, le DNS ne renvoie que des S-GW : l'AMF ne trouve aucune MME"
    ],
    "points": 25
   },
   {
    "q": "Quelle est l'origine du problème ?",
    "options": [
     "L'interface N26 n'est pas déployée dans ce réseau",
     "L'enregistrement DNS de la nouvelle zone (TAC 0x1A2B) a été créé sans les entrées de la MME",
     "L'abonné n'a pas droit à la 4G",
     "La relation de voisinage vers la cellule LTE manque dans le gNodeB"
    ],
    "points": 25
   },
   {
    "q": "Quelle action corrective proposez-vous ?",
    "options": [
     "Désactiver N26 pour forcer la redirection vers le LTE",
     "Augmenter la puissance d'émission de la cellule NR",
     "Ajouter dans le DNS les enregistrements x-3gpp-mme de ce TAC, vérifier la réponse depuis l'AMF, puis refaire un passage 5G → 4G",
     "Redémarrer la MME"
    ],
    "points": 25
   }
  ],
  "hints": [
   "Le message de préparation du handover a-t-il atteint le réseau 4G ?",
   "Quelles fonctions la réponse DNS désigne-t-elle, et laquelle l'AMF cherche-t-elle ?"
  ],
  "integre": true,
  "steps": [
   {
    "id": "e1",
    "from": "UE",
    "to": "UE",
    "msg": "Contexte : téléchargement en 5G, interfonctionnement annoncé",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Le UE est enregistré en 5GS. À l'établissement, le SMF+PGW-C a attribué à la PDU Session un EBI (identifiant de bearer EPS) et s'est enregistré à l'UDM avec son FQDN de PGW-C : ces deux informations servent au passage en EPS.",
    "params": {
     "UE": {
      "PDU Session": "PSI 1, DNN internet, S-NSSAI SST 1, IPv4 10.45.0.12",
      "EBI attribué": "5 (QFI 1 → bearer par défaut QCI 9)",
      "Mode": "single-registration"
     },
     "Registration Accept (rappel)": {
      "5GS network feature support": "IWK N26 = 1 (interfonctionnement avec N26)"
     },
     "UDM": {
      "UeContextInSmfData": "PDU Session 1, DNN internet, SMF smf01.5gc.mnc001.mcc001.3gppnetwork.org, PGW-C FQDN pgw01"
     }
    }
   },
   {
    "id": "e2",
    "from": "GNB",
    "to": "GNB",
    "msg": "gNodeB : couverture NR insuffisante",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Les mesures du UE (événement B2 : NR sous un seuil, LTE au-dessus d'un autre) montrent qu'une cellule LTE voisine est meilleure. Avec N26, le gNodeB peut faire un vrai handover inter-système.",
    "params": {
     "gNodeB": {
      "Mesure NR (RSRP)": "−118 dBm",
      "Mesure LTE (RSRP)": "−95 dBm, eNodeB 0x01A2B, PCI 211",
      "Décision": "Handover vers l'E-UTRAN"
     }
    }
   },
   {
    "id": "e3",
    "from": "GNB",
    "to": "AMF",
    "msg": "NGAP HANDOVER REQUIRED",
    "iface": "N2 (NGAP)",
    "proto": "NGAP",
    "stack": "SCTP / NGAP (TS 38.413)",
    "desc": "Le gNodeB demande un handover vers le LTE.",
    "params": {
     "NGAP": {
      "Procedure Code": "12 (HandoverPreparation)",
      "Handover Type": "fivegs-to-eps",
      "Cause": "radioNetwork : handover-desirable-for-radio-reasons",
      "Target ID": "Global eNB ID 0x01A2B, TAI 001-01-0x1A2B",
      "Source to Target Transparent Container": "conteneur E-UTRAN (capacités radio du UE)"
     }
    }
   },
   {
    "id": "e4",
    "from": "AMF",
    "to": "AMF",
    "msg": "AMF : cible E-UTRAN → recherche de la MME",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "La cible est une cellule LTE : l'AMF interroge le DNS pour trouver la MME qui sert ce TAI.",
    "params": {
     "AMF": {
      "Requête DNS": "tac-lb2B.tac-hb1A.tac.epc.mnc001.mcc001.3gppnetwork.org (S-NAPTR)",
      "Réponse DNS": "2 enregistrements : x-3gpp-sgw:x-s5-gtp, x-3gpp-sgw:x-s11",
      "Service recherché": "x-3gpp-mme",
      "MME choisie": "aucune"
     }
    }
   },
   {
    "id": "e5",
    "from": "AMF",
    "to": "GNB",
    "msg": "NGAP HANDOVER PREPARATION FAILURE",
    "iface": "N2 (NGAP)",
    "proto": "NGAP",
    "stack": "SCTP / NGAP (TS 38.413)",
    "desc": "L'AMF répond au gNodeB.",
    "params": {
     "NGAP": {
      "Procedure Code": "12 (HandoverPreparation)",
      "Cause": "radioNetwork : unknown-targetID"
     }
    }
   },
   {
    "id": "e6",
    "from": "GNB",
    "to": "GNB",
    "msg": "gNodeB : le UE reste sur la cellule NR",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Le gNodeB renouvelle sa demande ; le signal NR continue de baisser.",
    "params": {
     "gNodeB": {
      "Tentatives": "3, même réponse",
      "Mesure NR (RSRP)": "−126 dBm"
     }
    },
    "dt": 4000
   },
   {
    "id": "e7",
    "from": "UE",
    "to": "UE",
    "msg": "UE : liaison radio NR perdue, reprise en LTE",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Le UE perd la cellule NR, cherche une cellule LTE, puis fait une mise à jour de zone (TAU).",
    "params": {
     "UE": {
      "Événement": "Radio Link Failure",
      "Téléchargement": "interrompu environ 8 s",
      "Adresse IP": "conservée après la reprise"
     }
    },
    "dt": 4000
   }
  ]
 },
 {
  "id": "tp-29-itn-sor",
  "workflowId": "4g-sor",
  "level": "Avancé",
  "title": "TP 29 — Clients en itinérance sans service dans une région",
  "mission": "Depuis la mise à jour de la plateforme de Steering of Roaming, nos clients en voyage dans le nord du pays 002 n'ont plus aucun réseau, même après plusieurs heures. Dans la capitale du même pays, tout fonctionne après une courte attente. L'opérateur du réseau A (002-05), seul présent dans le nord, affirme que le refus vient de chez nous. L'accord d'itinérance avec lui est toujours en vigueur. Analysez la trace d'un client dans le nord.",
  "questions": [
   {
    "type": "step",
    "q": "À quelle étape le comportement devient-il anormal (les premiers refus sont normaux) ?",
    "points": 25
   },
   {
    "q": "Quel constat explique l'absence de service ?",
    "options": [
     "La MME du réseau A n'obtient pas de vecteurs d'authentification",
     "La plateforme refuse encore l'ULR à la sixième tentative, alors que le réseau A est le seul disponible",
     "Le réseau A est inscrit dans la liste des réseaux interdits de la SIM",
     "Le HSS répond que l'abonné n'a pas droit à l'itinérance"
    ],
    "points": 25
   },
   {
    "q": "Quelle est l'origine du problème ?",
    "options": [
     "Le nombre maximal de refus n'est plus limité dans la configuration de la plateforme SoR",
     "L'accord d'itinérance avec le réseau A a expiré",
     "Le DEA du réseau A n'a pas de route vers notre realm",
     "La temporisation T3402 du terminal est trop longue"
    ],
    "points": 25
   },
   {
    "q": "Quelle action corrective proposez-vous ?",
    "options": [
     "Demander au réseau A d'ignorer nos réponses Diameter",
     "Répondre DIAMETER_ERROR_ROAMING_NOT_ALLOWED pour que les terminaux changent plus vite de réseau",
     "Demander aux clients de choisir le réseau B à la main",
     "Rétablir une limite de refus (idéalement inférieure à cinq) et exempter du SoR les zones sans partenaire préféré, puis vérifier un enregistrement dans le nord"
    ],
    "points": 25
   }
  ],
  "hints": [
   "Comparez avec la capitale : quel réseau y est disponible en plus ?",
   "Que devrait faire la plateforme quand un client revient toujours sur le même réseau ?"
  ],
  "integre": true,
  "steps": [
   {
    "id": "e1",
    "from": "UE",
    "to": "UE",
    "msg": "Contexte : arrivée dans le pays visité",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Le terminal est allumé à l'arrivée. Seul le réseau A (002-05) couvre la zone : le partenaire préféré B n'a pas d'antenne ici.",
    "params": {
     "UE": {
      "Réseaux visibles": "002-05 (RSRP −88 dBm) seulement",
      "Choix": "002-05"
     }
    }
   },
   {
    "id": "e2",
    "from": "UE",
    "to": "VMME_A",
    "msg": "ATTACH REQUEST",
    "iface": "LTE-Uu / S1-MME",
    "proto": "NAS-EMM",
    "stack": "RRC / S1AP / NAS EMM (TS 24.301)",
    "path": [
     "UE",
     "ENB_A",
     "VMME_A"
    ],
    "desc": "Premier Attach sur le réseau A.",
    "params": {
     "NAS-EMM": {
      "EPS attach type": "EPS attach",
      "EPS mobile identity": "IMSI 001010123456789",
      "Last visited TAI": "001-01 (réseau nominal)"
     }
    }
   },
   {
    "id": "e3",
    "from": "VMME_A",
    "to": "HSS",
    "msg": "DIAMETER AIR / AIA + authentification EPS-AKA",
    "iface": "S6a (via DEA et IPX)",
    "proto": "DIAMETER",
    "stack": "SCTP / Diameter S6a (TS 29.272) — routage par Destination-Realm",
    "path": [
     "VMME_A",
     "DEA_A",
     "IPX",
     "DEA_H",
     "HSS"
    ],
    "desc": "Les demandes de vecteurs ne sont pas orientées : le HSS les sert normalement, puis la MME authentifie le terminal (Authentication, Security Mode Command).",
    "params": {
     "Diameter": {
      "Command-Code": "318 (AIR / AIA)",
      "Origin-Realm": "epc.mnc005.mcc002.3gppnetwork.org",
      "Destination-Realm": "epc.mnc001.mcc001.3gppnetwork.org",
      "Result-Code": "2001 DIAMETER_SUCCESS"
     }
    }
   },
   {
    "id": "e4",
    "from": "VMME_A",
    "to": "SOR",
    "msg": "DIAMETER ULR (Update-Location-Request)",
    "iface": "S6a (via DEA et IPX)",
    "proto": "DIAMETER",
    "stack": "SCTP / Diameter S6a (TS 29.272) — routage par Destination-Realm",
    "path": [
     "VMME_A",
     "DEA_A",
     "IPX",
     "DEA_H",
     "SOR"
    ],
    "desc": "Le DEA nominal oriente les ULR des abonnés en itinérance vers la plateforme SoR.",
    "params": {
     "Diameter": {
      "Command-Code": "316 (ULR)",
      "Origin-Host": "mme01.epc.mnc005.mcc002.3gppnetwork.org",
      "Origin-Realm": "epc.mnc005.mcc002.3gppnetwork.org",
      "User-Name": "001010123456789",
      "Visited-PLMN-Id": "002-05",
      "RAT-Type": "EUTRAN"
     },
     "DEA nominal": {
      "Règle": "ULR d'itinérance → plateforme SoR"
     }
    }
   },
   {
    "id": "e5",
    "from": "SOR",
    "to": "SOR",
    "msg": "Plateforme SoR : réseau non préféré → refus",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "La plateforme compare le réseau demandé à la liste des partenaires préférés.",
    "params": {
     "SoR": {
      "Pays visité": "002",
      "Partenaire préféré": "002-07",
      "Réseau demandé": "002-05 (non préféré)",
      "Tentatives pour cet IMSI": "1",
      "Décision": "refus temporaire"
     }
    }
   },
   {
    "id": "e6",
    "from": "SOR",
    "to": "VMME_A",
    "msg": "DIAMETER ULA — DIAMETER_UNABLE_TO_COMPLY",
    "iface": "S6a (via DEA et IPX)",
    "proto": "DIAMETER",
    "stack": "SCTP / Diameter S6a (TS 29.272) — routage par Destination-Realm",
    "path": [
     "SOR",
     "DEA_H",
     "IPX",
     "DEA_A",
     "VMME_A"
    ],
    "desc": "Code générique, choisi à dessein : la MME le traduira par une cause qui n'interdit pas le réseau. Un refus « roaming not allowed » (cause #11) inscrirait le réseau A dans la liste des réseaux interdits de la SIM, et il y resterait même après un redémarrage.",
    "params": {
     "Diameter": {
      "Result-Code": "5012 DIAMETER_UNABLE_TO_COMPLY",
      "Origin-Realm": "epc.mnc001.mcc001.3gppnetwork.org",
      "Remarque": "ni Experimental-Result 5004 (ROAMING_NOT_ALLOWED), ni Error-Diagnostic"
     }
    }
   },
   {
    "id": "e7",
    "from": "VMME_A",
    "to": "UE",
    "msg": "ATTACH REJECT — cause #17 Network failure",
    "iface": "LTE-Uu / S1-MME",
    "proto": "NAS-EMM",
    "stack": "RRC / S1AP / NAS EMM (TS 24.301)",
    "path": [
     "VMME_A",
     "ENB_A",
     "UE"
    ],
    "desc": "La MME traduit l'échec Diameter en cause EMM (TS 29.272, annexe A). La cause #17 n'interdit pas le réseau : le terminal incrémente son compteur de tentatives et réessaie.",
    "params": {
     "NAS-EMM": {
      "Message": "Attach Reject",
      "EMM cause": "#17 Network failure"
     },
     "UE": {
      "Compteur de tentatives": "1",
      "Nouvel essai": "après T3411 (10 s)"
     }
    }
   },
   {
    "id": "e8",
    "from": "SOR",
    "to": "SOR",
    "msg": "Tentatives 2 à 5 refusées de la même façon",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Le terminal réessaie sur le réseau A ; à chaque ULR, la plateforme incrémente le compteur de l'abonné et refuse.",
    "params": {
     "SoR": {
      "Tentatives": "2, 3, 4, 5 → refus (5012)"
     },
     "UE": {
      "Compteur de tentatives": "5 → T3402 (12 min) et nouvelle sélection de réseau"
     }
    },
    "dt": 40000
   },
   {
    "id": "e9",
    "from": "UE",
    "to": "UE",
    "msg": "UE : aucun autre réseau → attente de T3402",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "La recherche ne trouve que le réseau A. Le terminal reste sans service jusqu'à l'expiration de T3402 (12 minutes par défaut), puis remet son compteur à zéro et réessaie sur A.",
    "params": {
     "UE": {
      "Réseaux trouvés": "002-05 seulement",
      "T3402": "12 min (valeur par défaut)",
      "Compteur de tentatives": "remis à 0 à l'expiration"
     }
    },
    "dt": 720000
   },
   {
    "id": "e10",
    "from": "SOR",
    "to": "SOR",
    "msg": "Plateforme SoR : nouvelle demande de l'abonné",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Après l'attente, le terminal s'est présenté de nouveau sur le réseau A ; la plateforme examine l'ULR.",
    "params": {
     "SoR": {
      "Réseau demandé": "002-05",
      "Partenaire préféré": "002-07",
      "Tentatives pour cet IMSI": "6",
      "Nombre maximal de refus": "0 (illimité)",
      "Décision": "refus temporaire"
     }
    }
   },
   {
    "id": "e11",
    "from": "SOR",
    "to": "VMME_A",
    "msg": "DIAMETER ULA — DIAMETER_UNABLE_TO_COMPLY",
    "iface": "S6a (via DEA et IPX)",
    "proto": "DIAMETER",
    "stack": "SCTP / Diameter S6a (TS 29.272) — routage par Destination-Realm",
    "path": [
     "SOR",
     "DEA_H",
     "IPX",
     "DEA_A",
     "VMME_A"
    ],
    "desc": "Réponse à la MME du réseau A.",
    "params": {
     "Diameter": {
      "Result-Code": "5012 DIAMETER_UNABLE_TO_COMPLY"
     }
    }
   },
   {
    "id": "e12",
    "from": "VMME_A",
    "to": "UE",
    "msg": "ATTACH REJECT — cause #17 Network failure",
    "iface": "LTE-Uu / S1-MME",
    "proto": "NAS-EMM",
    "stack": "RRC / S1AP / NAS EMM (TS 24.301)",
    "path": [
     "VMME_A",
     "ENB_A",
     "UE"
    ],
    "desc": "Le terminal est de nouveau rejeté.",
    "params": {
     "NAS-EMM": {
      "Message": "Attach Reject",
      "EMM cause": "#17 Network failure"
     }
    }
   },
   {
    "id": "e13",
    "from": "UE",
    "to": "UE",
    "msg": "UE : toujours sans service",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Le terminal recommence le même cycle : cinq tentatives, puis douze minutes d'attente.",
    "params": {
     "UE": {
      "Réseaux trouvés": "002-05 seulement",
      "Affichage": "Aucun service"
     }
    },
    "dt": 720000
   }
  ]
 },
 {
  "id": "tp-30-itn-vonr",
  "workflowId": "5g-itn-vonr",
  "level": "Avancé",
  "title": "TP 30 — Appels 5G impossibles chez un seul partenaire",
  "mission": "Depuis lundi, date à laquelle nous avons activé la voix haute définition EVS sur notre IMS, les clients en itinérance chez le partenaire 002-05 ne peuvent plus passer d'appel en 5G : l'échec est immédiat. Ils sont pourtant enregistrés à l'IMS et leurs données fonctionnent. Les appels aboutissent dans notre réseau et chez les autres partenaires. Le filtre « erreurs HTTP » de l'outil de supervision ne montre rien. Analysez la trace.",
  "questions": [
   {
    "type": "step",
    "q": "À quelle étape le workflow échoue-t-il ?",
    "points": 25
   },
   {
    "q": "Quel constat explique l'échec ?",
    "options": [
     "Le P-CSCF ne reçoit pas l'INVITE du terminal",
     "Le gNodeB visité n'a plus de ressources radio pour la voix",
     "Le SMF visité répond 200 OK sur N16, mais place le flux voix dans la liste des flux qu'il a refusés",
     "Le SEPP nominal bloque la requête N16"
    ],
    "points": 25
   },
   {
    "q": "Quelle est l'origine du problème ?",
    "options": [
     "L'accord d'itinérance n'autorise pas le 5QI 1",
     "Avec EVS, notre réseau demande un débit garanti de 88 kbit/s, supérieur aux 64 kbit/s autorisés par flux chez ce partenaire",
     "Le terminal ne prend pas en charge le codec EVS",
     "La passerelle média n'accepte pas l'offre SDP"
    ],
    "points": 25
   },
   {
    "q": "Quelle action corrective proposez-vous ?",
    "options": [
     "Limiter le débit de la voix pour ce partenaire (politique du PCF, négociation du codec) ou faire relever la limite de l'accord, puis tester un appel",
     "Passer la voix sur le 5QI 9 chez ce partenaire",
     "Désactiver l'enregistrement IMS en itinérance",
     "Ouvrir un second lien N32 avec le partenaire"
    ],
    "points": 25
   }
  ],
  "hints": [
   "Un code 200 signifie-t-il que tout ce qui était demandé a été accepté ?",
   "Comparez le débit demandé sur N16 et la politique appliquée par le réseau visité. Qu'est-ce qui a changé lundi ?"
  ],
  "integre": true,
  "steps": [
   {
    "id": "e1",
    "from": "UE",
    "to": "UE",
    "msg": "Contexte : enregistré en 5G et à l'IMS nominal",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "L'abonné est enregistré dans le réseau visité. Sa PDU Session ims est en Home Routed : adresse IP, P-CSCF et IMS du pays d'origine. Le réseau visité a annoncé la voix IMS dans le Registration Accept. L'abonné appelle un fixe de son pays.",
    "params": {
     "UE": {
      "PDU Session ims": "ID 2, Home Routed, QFI 1 (5QI 5)",
      "Adresse IP": "10.48.0.9 (pool nominal)",
      "P-CSCF": "10.48.0.20 (réseau nominal)",
      "IMS VoPS (Registration Accept)": "voix IMS prise en charge sur l'accès 3GPP"
     }
    }
   },
   {
    "id": "e2",
    "from": "UE",
    "to": "PCSCF",
    "msg": "SIP INVITE",
    "iface": "Gm (SIP) sur la PDU Session ims",
    "proto": "SIP",
    "stack": "SIP / IPsec / IP — QoS Flow 5QI 5, GTP-U sur N3 et N9",
    "path": [
     "UE",
     "GNB",
     "VUPF",
     "IPX",
     "HUPF",
     "PCSCF"
    ],
    "desc": "La signalisation SIP traverse le réseau visité dans le plan usager : il ne voit que des paquets IP sur un QoS Flow 5QI 5. Le terminal indique la cellule visitée.",
    "params": {
     "SIP": {
      "Request-Line": "INVITE tel:+99925300000 SIP/2.0",
      "P-Access-Network-Info": "3GPP-NR-FDD; utran-cell-id-3gpp=00205001A010002B0C01",
      "P-Preferred-Service": "urn:urn-7:3gpp-service.ims.icsi.mmtel",
      "Supported": "100rel, precondition"
     },
     "SDP": {
      "c=": "IN IP4 10.48.0.9",
      "m=": "audio 49152 RTP/AVP 127 116 118 100",
      "a=rtpmap": "127 EVS/16000 · 116 AMR-WB/16000 · 118 AMR/8000",
      "Préconditions": "a=curr:qos local none · a=des:qos mandatory local sendrecv"
     }
    }
   },
   {
    "id": "e3",
    "from": "PCSCF",
    "to": "MGCF",
    "msg": "SIP INVITE",
    "iface": "Mw / Mg",
    "proto": "SIP",
    "stack": "SIP",
    "path": [
     "PCSCF",
     "SCSCF",
     "MGCF"
    ],
    "desc": "Le S-CSCF nominal applique les services de l'abonné, puis sort vers le réseau fixe.",
    "params": {
     "SIP": {
      "P-Asserted-Identity": "<sip:+99970112233@ims.mnc001.mcc001.3gppnetwork.org>",
      "P-Visited-Network-ID": "reçu à l'enregistrement : mnc005.mcc002.3gppnetwork.org"
     }
    }
   },
   {
    "id": "e4",
    "from": "MGCF",
    "to": "PSTN",
    "msg": "ISUP IAM (test de continuité demandé)",
    "iface": "ISUP",
    "proto": "ISUP",
    "stack": "ISUP",
    "desc": "Appel national dans le pays d'origine ; la sonnerie attend la réservation des ressources.",
    "params": {
     "ISUP": {
      "CIC": "840",
      "Called Party Number": "25 30 00 00",
      "Nature of Connection Indicators": "Continuity check performed on previous circuit"
     }
    }
   },
   {
    "id": "e5",
    "from": "MGCF",
    "to": "PCSCF",
    "msg": "SIP 183 Session Progress (SDP)",
    "iface": "Mg / Mw",
    "proto": "SIP",
    "stack": "SIP",
    "path": [
     "MGCF",
     "SCSCF",
     "PCSCF"
    ],
    "desc": "Réponse média de la passerelle : le P-CSCF connaît maintenant les deux extrémités du flux voix.",
    "params": {
     "SDP": {
      "c=": "IN IP4 10.80.1.5",
      "m=": "audio 30020 RTP/AVP 127 100"
     }
    }
   },
   {
    "id": "e6",
    "from": "PCSCF",
    "to": "HPCF",
    "msg": "Npcf_PolicyAuthorization_Create",
    "iface": "N5 (Npcf)",
    "proto": "HTTP2",
    "stack": "HTTP/2 — SBI (JSON)",
    "desc": "Le P-CSCF demande la QoS de la voix au PCF de son propre réseau : le réseau visité n'intervient pas encore.",
    "params": {
     "HTTP2": {
      ":method": "POST",
      ":path": "/npcf-policyauthorization/v1/app-sessions"
     },
     "AppSessionContextReqData": {
      "ueIpv4": "10.48.0.9",
      "medComponents": "AUDIO, EVS, 88 Kbps par sens",
      "evSubsc": "FAILED_RESOURCES_ALLOCATION, PLMN_CHG"
     }
    }
   },
   {
    "id": "e7",
    "from": "HPCF",
    "to": "HSMF",
    "msg": "Npcf_SMPolicyControl_UpdateNotify",
    "iface": "N7 (Npcf)",
    "proto": "HTTP2",
    "stack": "HTTP/2 — SBI (JSON)",
    "desc": "Règle PCC de la voix pour la PDU Session ims.",
    "params": {
     "SmPolicyDecision": {
      "pccRules": "voice-1 (flux RTP)",
      "qosDecs": {
       "5qi": "1",
       "gbrUl / gbrDl": "88 Kbps",
       "arp": "priorityLevel 2"
      }
     }
    }
   },
   {
    "id": "e8",
    "from": "HSMF",
    "to": "VSMF",
    "msg": "Nsmf_PDUSession_Update (N16) — ajout du QoS Flow 5QI 1",
    "iface": "N32 (IPX)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TLS — SBI (JSON) ; N32-f entre SEPP",
    "path": [
     "HSMF",
     "HSEPP",
     "IPX",
     "VSEPP",
     "VSMF"
    ],
    "desc": "Le SMF nominal demande au SMF visité d'ajouter le flux voix. C'est l'équivalent du Create Bearer Request sur S8 en 4G.",
    "params": {
     "HTTP2": {
      ":method": "POST",
      ":path": "{vsmfPduSessionUri}/modify"
     },
     "VsmfUpdateData": {
      "requestIndication": "NW_REQ_PDU_SES_MOD",
      "qosFlowsAddModRequestList": "QFI 2, 5QI 1, GFBR / MFBR 88 kbit/s, ARP 2",
      "n1SmInfoToUe": "règle QoS QRI 2 (filtres RTP)"
     }
    }
   },
   {
    "id": "e9",
    "from": "VSMF",
    "to": "VSMF",
    "msg": "SMF visité : contrôle de l'accord d'itinérance",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Le SMF visité compare la demande à la politique prévue pour les abonnés 001-01.",
    "params": {
     "Politique d'itinérance (001-01)": {
      "5QI autorisés": "1, 5, 9",
      "GFBR maximal par flux": "64 kbit/s",
      "Décision": "QFI 2 non conforme"
     }
    }
   },
   {
    "id": "e10",
    "from": "VSMF",
    "to": "HSMF",
    "msg": "200 OK (VsmfUpdatedData)",
    "iface": "N32 (IPX)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TLS — SBI (JSON) ; N32-f entre SEPP",
    "path": [
     "VSMF",
     "VSEPP",
     "IPX",
     "HSEPP",
     "HSMF"
    ],
    "desc": "Réponse du SMF visité à la demande de modification de la PDU Session ims.",
    "params": {
     "HTTP2": {
      ":status": "200"
     },
     "VsmfUpdatedData": {
      "qosFlowsAddModList": "—",
      "qosFlowsVsmfRejectedAddModList": "QFI 2"
     }
    }
   },
   {
    "id": "e11",
    "from": "HSMF",
    "to": "HPCF",
    "msg": "Npcf_SMPolicyControl_Update",
    "iface": "N7 (Npcf)",
    "proto": "HTTP2",
    "stack": "HTTP/2 — SBI (JSON)",
    "desc": "Compte rendu de la règle PCC.",
    "params": {
     "ruleReports": {
      "pccRuleIds": "voice-1",
      "ruleStatus": "INACTIVE",
      "failureCode": "RES_ALLO_FAIL"
     }
    }
   },
   {
    "id": "e12",
    "from": "HPCF",
    "to": "PCSCF",
    "msg": "Npcf_PolicyAuthorization_Notify",
    "iface": "N5 (Npcf)",
    "proto": "HTTP2",
    "stack": "HTTP/2 — SBI (JSON)",
    "desc": "Notification au P-CSCF.",
    "params": {
     "EventsNotification": {
      "evNotifs": "FAILED_RESOURCES_ALLOCATION"
     }
    }
   },
   {
    "id": "e13",
    "from": "PCSCF",
    "to": "MGCF",
    "msg": "SIP CANCEL / 487 Request Terminated",
    "iface": "Mw / Mg",
    "proto": "SIP",
    "stack": "SIP",
    "path": [
     "PCSCF",
     "SCSCF",
     "MGCF"
    ],
    "desc": "L'appel est annulé vers l'aval.",
    "params": {
     "SIP": {
      "Method": "CANCEL"
     }
    }
   },
   {
    "id": "e14",
    "from": "MGCF",
    "to": "PSTN",
    "msg": "ISUP REL",
    "iface": "ISUP",
    "proto": "ISUP",
    "stack": "ISUP",
    "desc": "Libération du circuit.",
    "params": {
     "ISUP": {
      "CIC": "840",
      "Cause": "31 (normal, unspecified)"
     }
    }
   },
   {
    "id": "e15",
    "from": "PCSCF",
    "to": "UE",
    "msg": "SIP 503 Service Unavailable",
    "iface": "Gm (SIP) sur la PDU Session ims",
    "proto": "SIP",
    "stack": "SIP / IPsec / IP — QoS Flow 5QI 5, GTP-U sur N3 et N9",
    "path": [
     "PCSCF",
     "HUPF",
     "IPX",
     "VUPF",
     "GNB",
     "UE"
    ],
    "desc": "Le terminal affiche « Échec de l'appel ».",
    "params": {
     "SIP": {
      "Status-Line": "SIP/2.0 503 Service Unavailable"
     }
    }
   }
  ]
 },
 {
  "id": "tp-31-itn-sms",
  "workflowId": "5g-itn-sms",
  "level": "Avancé",
  "title": "TP 31 — SMS envoyés mais jamais reçus à l'étranger",
  "mission": "Le partenaire 002-05 a mis en service sa SMSF 5G la semaine dernière. Depuis, nos clients présents chez lui en 5G envoient des SMS sans difficulté, mais n'en reçoivent aucun, y compris les codes de validation bancaire. Ceux qui restent en 4G les reçoivent. Le partenaire indique que les SMS entrants n'arrivent jamais jusqu'à sa SMSF. Analysez la trace : enregistrement, SMS envoyé, puis SMS à recevoir.",
  "questions": [
   {
    "type": "step",
    "q": "À quelle étape la remise du SMS échoue-t-elle ?",
    "points": 25
   },
   {
    "q": "Quel constat explique l'échec ?",
    "options": [
     "Le SMS est retourné au SMSC : aucune traduction n'existe pour l'adresse 999 50 00 06 01",
     "Le terminal ne répond pas au paging",
     "L'UDM répond que la réception de SMS est interdite en itinérance",
     "La SMSF visitée rejette le SMS, faute de contexte pour l'abonné"
    ],
    "points": 25
   },
   {
    "q": "Quelle est l'origine du problème ?",
    "options": [
     "Le transit SS7 ne connaît pas l'indicatif +998",
     "Le centre de messages inscrit dans la SIM est incorrect",
     "La SMSF visitée s'enregistre à l'UDM avec une adresse MAP erronée (indicatif 999 au lieu de 998)",
     "L'abonné n'a pas souscrit à la réception de SMS"
    ],
    "points": 25
   },
   {
    "q": "Quelle action corrective proposez-vous ?",
    "options": [
     "Ajouter sur nos STP une traduction pour 999 50 00 06 01",
     "Faire corriger par le partenaire l'adresse MAP de sa SMSF (998 50 00 06 01), renouveler l'enregistrement des abonnés concernés, puis tester un SMS entrant",
     "Prolonger la validité des SMS dans le SMSC",
     "Changer le numéro du SMSC dans les SIM"
    ],
    "points": 25
   }
  ],
  "hints": [
   "Quelle est l'adresse de la SMSF visitée quand elle envoie un SMS ?",
   "D'où vient l'adresse que le SMSC utilise pour remettre le message ?"
  ],
  "integre": true,
  "steps": [
   {
    "id": "e1",
    "from": "UE",
    "to": "VAMF",
    "msg": "REGISTRATION REQUEST (SMS demandé)",
    "iface": "NR-Uu / N2",
    "proto": "NAS-5GMM",
    "stack": "RRC / NGAP / 5GMM (TS 24.501)",
    "path": [
     "UE",
     "GNB",
     "VAMF"
    ],
    "desc": "Le terminal demande le service SMS over NAS. L'authentification et l'enregistrement de l'AMF à l'UDM nominal sont détaillés dans le workflow « enregistrement en itinérance ».",
    "params": {
     "NAS-5GMM": {
      "5GS registration type": "initial registration",
      "5GS mobile identity": "SUCI 001-01",
      "5GS update type": "SMS over NAS requested = 1"
     }
    }
   },
   {
    "id": "e2",
    "from": "VAMF",
    "to": "HUDM",
    "msg": "Nudm_SDM_Get (smsf-select-data)",
    "iface": "N32 (IPX)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TLS — SBI (JSON) ; N32-f entre SEPP",
    "path": [
     "VAMF",
     "VSEPP",
     "IPX",
     "HSEPP",
     "HUDM"
    ],
    "desc": "L'AMF visitée vérifie auprès de l'UDM nominal que l'abonné a droit au SMS over NAS.",
    "params": {
     "HTTP2": {
      ":method": "GET",
      ":path": "/nudm-sdm/v2/imsi-001010123456789/smsf-select-data"
     },
     "Réponse": {
      ":status": "200",
      "subscribedSmsfSupport": "true"
     }
    }
   },
   {
    "id": "e3",
    "from": "VAMF",
    "to": "VNRF",
    "msg": "Nnrf_NFDiscovery (SMSF) / 200 OK",
    "iface": "Nnrf",
    "proto": "HTTP2",
    "stack": "HTTP/2 — SBI (JSON)",
    "desc": "La SMSF est choisie dans le réseau visité, pas dans le réseau nominal.",
    "params": {
     "HTTP2": {
      ":method": "GET",
      ":path": "/nnrf-disc/v1/nf-instances?target-nf-type=SMSF&requester-nf-type=AMF"
     },
     "SearchResult": {
      "nfInstances": "smsf-v01 (002-05)"
     }
    }
   },
   {
    "id": "e4",
    "from": "VAMF",
    "to": "VSMSF",
    "msg": "Nsmsf_SMService_Activate",
    "iface": "N20 (Nsmsf)",
    "proto": "HTTP2",
    "stack": "HTTP/2 — SBI (JSON)",
    "desc": "Création du contexte SMS de l'abonné.",
    "params": {
     "HTTP2": {
      ":method": "PUT",
      ":path": "/nsmsf-sms/v2/ue-contexts/imsi-001010123456789"
     },
     "UeSmsContextData": {
      "supi": "imsi-001010123456789",
      "gpsi": "msisdn-99970112233",
      "amfId": "amf-v01",
      "accessType": "3GPP_ACCESS"
     }
    }
   },
   {
    "id": "e5",
    "from": "VSMSF",
    "to": "HUDM",
    "msg": "Nudm_UECM_Registration (smsf-3gpp-access)",
    "iface": "N32 (IPX)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TLS — SBI (JSON) ; N32-f entre SEPP",
    "path": [
     "VSMSF",
     "VSEPP",
     "IPX",
     "HSEPP",
     "HUDM"
    ],
    "desc": "La SMSF visitée s'enregistre auprès de l'UDM nominal, qui l'accepte.",
    "params": {
     "HTTP2": {
      ":method": "PUT",
      ":path": "/nudm-uecm/v1/imsi-001010123456789/registrations/smsf-3gpp-access",
      ":status": "201"
     },
     "SmsfRegistration": {
      "smsfInstanceId": "smsf-v01",
      "plmnId": "002-05",
      "smsfMAPAddress": "99950000601"
     }
    }
   },
   {
    "id": "e6",
    "from": "VSMSF",
    "to": "HUDM",
    "msg": "Nudm_SDM_Get (sms-mng-data)",
    "iface": "N32 (IPX)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TLS — SBI (JSON) ; N32-f entre SEPP",
    "path": [
     "VSMSF",
     "VSEPP",
     "IPX",
     "HSEPP",
     "HUDM"
    ],
    "desc": "Droits SMS de l'abonné, avec les interdictions propres à l'itinérance.",
    "params": {
     "HTTP2": {
      ":method": "GET",
      ":path": "/nudm-sdm/v2/imsi-001010123456789/sms-mng-data"
     },
     "SmsManagementSubscriptionData": {
      "moSmsSubscribed": "true",
      "mtSmsSubscribed": "true",
      "moSmsBarringRoaming": "false",
      "mtSmsBarringRoaming": "false"
     }
    }
   },
   {
    "id": "e7",
    "from": "VSMSF",
    "to": "VAMF",
    "msg": "201 Created (UeSmsContext)",
    "iface": "N20 (Nsmsf)",
    "proto": "HTTP2",
    "stack": "HTTP/2 — SBI (JSON)",
    "desc": "Service SMS actif.",
    "params": {
     "HTTP2": {
      ":status": "201",
      "location": "/nsmsf-sms/v2/ue-contexts/imsi-001010123456789"
     }
    }
   },
   {
    "id": "e8",
    "from": "VAMF",
    "to": "UE",
    "msg": "REGISTRATION ACCEPT (SMS over NAS allowed)",
    "iface": "N2 / NR-Uu",
    "proto": "NAS-5GMM",
    "stack": "RRC / NGAP / 5GMM (TS 24.501)",
    "path": [
     "VAMF",
     "GNB",
     "UE"
    ],
    "desc": "Le terminal peut envoyer et recevoir des SMS.",
    "params": {
     "NAS-5GMM": {
      "5GS registration result": "3GPP access, SMS over NAS allowed = 1"
     }
    }
   },
   {
    "id": "e9",
    "from": "UE",
    "to": "VAMF",
    "msg": "UL NAS TRANSPORT [CP-DATA (RP-DATA, SMS-SUBMIT)]",
    "iface": "NR-Uu / N2",
    "proto": "NAS-5GMM",
    "stack": "RRC / NGAP / 5GMM (TS 24.501)",
    "path": [
     "UE",
     "GNB",
     "VAMF"
    ],
    "desc": "L'abonné envoie un SMS. Le centre de messages inscrit dans la SIM est celui du pays d'origine.",
    "params": {
     "NAS-5GMM": {
      "Payload container type": "SMS"
     },
     "RP": {
      "RP-Message Type": "RP-DATA (MS → réseau)",
      "RP-Destination Address": "+999 70 00 01 00 (SMSC nominal)"
     },
     "TPDU": {
      "TP-MTI": "SMS-SUBMIT",
      "TP-DA": "+99925300000",
      "TP-UD": "« Bien arrivé »"
     }
    }
   },
   {
    "id": "e10",
    "from": "VAMF",
    "to": "VSMSF",
    "msg": "Nsmsf_SMService_UplinkSMS",
    "iface": "N20 (Nsmsf)",
    "proto": "HTTP2",
    "stack": "HTTP/2 — SBI (JSON)",
    "desc": "L'AMF transmet le contenu sans l'interpréter ; la SMSF contrôle les droits et renvoie un CP-ACK au terminal.",
    "params": {
     "HTTP2": {
      ":method": "POST",
      ":path": "/nsmsf-sms/v2/ue-contexts/imsi-001010123456789/sendsms"
     },
     "SmsRecordData": {
      "smsRecordId": "smsr-0214",
      "smsPayload": "CP-DATA (RP-DATA, SMS-SUBMIT)"
     }
    }
   },
   {
    "id": "e11",
    "from": "VSMSF",
    "to": "SMSC",
    "msg": "MAP MO-FORWARD-SHORT-MESSAGE",
    "iface": "SCCP international (GT)",
    "proto": "MAP",
    "stack": "MTP3 / SCCP (routage GT) / TCAP / MAP (TS 29.002)",
    "path": [
     "VSMSF",
     "SIGI",
     "SMSC"
    ],
    "desc": "La SMSF visitée adresse le SMS au Global Title du SMSC nominal, à travers le transit SS7 international, comme un MSC en 2G.",
    "params": {
     "SCCP": {
      "Called Party Address": "GT 999 70 00 01 00, NP E.164",
      "Calling Party Address": "GT 998 50 00 06 01"
     },
     "MAP": {
      "Opération": "mo-forwardSM (46)",
      "sm-RP-DA": "serviceCentreAddressDA +999 70 00 01 00",
      "sm-RP-OA": "msisdn +99970112233",
      "sm-RP-UI": "SMS-SUBMIT"
     }
    }
   },
   {
    "id": "e12",
    "from": "SMSC",
    "to": "VSMSF",
    "msg": "MAP MO-FORWARD-SHORT-MESSAGE (résultat)",
    "iface": "SCCP international (GT)",
    "proto": "MAP",
    "stack": "MTP3 / SCCP (routage GT) / TCAP / MAP (TS 29.002)",
    "path": [
     "SMSC",
     "SIGI",
     "VSMSF"
    ],
    "desc": "Le SMSC nominal accepte le message : il le remettra au destinataire et taxera l'abonné.",
    "params": {
     "MAP": {
      "Résultat": "succès"
     }
    }
   },
   {
    "id": "e13",
    "from": "VSMSF",
    "to": "UE",
    "msg": "N1N2MessageTransfer → DL NAS TRANSPORT [CP-DATA (RP-ACK)]",
    "iface": "N20 / N2 / NR-Uu",
    "proto": "NAS-5GMM",
    "stack": "SBI (N20), puis NGAP / 5GMM",
    "path": [
     "VSMSF",
     "VAMF",
     "GNB",
     "UE"
    ],
    "desc": "Le téléphone affiche « Message envoyé ».",
    "params": {
     "NAS-5GMM": {
      "Payload container type": "SMS"
     },
     "RP": {
      "RP-Message Type": "RP-ACK (réseau → MS)"
     }
    }
   },
   {
    "id": "e14",
    "from": "SMSC",
    "to": "SMSC",
    "msg": "SMSC nominal : SMS reçu pour l'abonné",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Un correspondant répond quelques minutes plus tard. Le SMSC ne sait pas que l'abonné est à l'étranger : il doit demander où il se trouve.",
    "params": {
     "SMSC": {
      "Destinataire": "+99970112233",
      "Action": "demande d'acheminement à l'UDM / HLR"
     }
    },
    "dt": 300000
   },
   {
    "id": "e15",
    "from": "SMSC",
    "to": "HUDM",
    "msg": "MAP SEND-ROUTING-INFO-FOR-SM / résultat",
    "iface": "C (MAP)",
    "proto": "MAP",
    "stack": "SCCP / TCAP / MAP (TS 29.002)",
    "desc": "Interrogation dans le réseau nominal : où remettre le SMS ?",
    "params": {
     "MAP": {
      "Opération": "sendRoutingInfoForSM (45)",
      "msisdn": "+99970112233",
      "Adresse de l'UDM / HLR": "999 70 00 02 01"
     },
     "Résultat": {
      "imsi": "001010123456789",
      "Nœud servant (SMSF, accès 3GPP)": "999 50 00 06 01"
     }
    }
   },
   {
    "id": "e16",
    "from": "SIGI",
    "to": "SMSC",
    "msg": "SCCP UDTS (retour du MT-ForwardSM)",
    "iface": "SCCP international (GT)",
    "proto": "MAP",
    "stack": "MTP3 / SCCP (Q.714)",
    "desc": "Le SMSC a envoyé le SMS à l'adresse obtenue à l'étape précédente ; le message lui revient.",
    "params": {
     "SCCP": {
      "Message Type": "UDTS (Unitdata Service)",
      "Return Cause": "1 – No translation for this specific address",
      "Called Party Address": "GT 999 50 00 06 01, NP E.164",
      "Calling Party Address": "GT 999 70 00 01 00 (SMSC)"
     },
     "MAP (contenu retourné)": {
      "Opération": "mt-forwardSM (44)"
     }
    }
   },
   {
    "id": "e17",
    "from": "SMSC",
    "to": "SMSC",
    "msg": "SMSC nominal : message remis en file d'attente",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Le SMS n'est pas remis ; le SMSC réessaiera plus tard.",
    "params": {
     "SMSC": {
      "État": "en attente",
      "Nouvel essai": "dans 5 min",
      "Validité du message": "24 h"
     }
    }
   }
  ]
 },
 {
  "id": "tp-32-oran-e2",
  "workflowId": "5g-oran-e2setup",
  "level": "Avancé",
  "title": "TP 32 — Le RIC ne voit plus la cellule après une intervention",
  "mission": "Cette nuit, un technicien a remplacé la configuration du journal du DU du site Campus, puis l'a redémarré « très vite, pour ne pas couper les clients ». Ce matin, le tableau de bord de l'xApp de supervision est vide pour ce site et l'xApp de quotas ne reçoit plus d'acquittement. Les clients, eux, n'ont rien remarqué. Rejouez la reconnexion du DU au RIC, identifiez l'étape en échec, la cause et l'action à mener.",
  "questions": [
   {
    "type": "step",
    "q": "À quelle étape la reconnexion au RIC échoue-t-elle ?",
    "points": 25
   },
   {
    "q": "Quel constat explique le tableau de bord vide ?",
    "options": [
     "Le DU n'a pas pu ouvrir d'association SCTP vers le RIC",
     "Le RIC a refusé l'E2 Setup du DU (E2 Setup Failure, Time To Wait 60 s) et le DU n'a pas réessayé : il n'a plus de lien E2",
     "L'xApp de supervision s'est désabonnée",
     "La cellule est hors service"
    ],
    "points": 25
   },
   {
    "q": "Quelle est l'origine du problème ?",
    "options": [
     "Le DU déclare des fonctions RAN que le RIC ne connaît pas",
     "La nouvelle configuration du journal a désactivé l'agent E2",
     "Le DU a été tué puis relancé 4 s plus tard : le RIC n'avait pas encore libéré l'ancienne connexion du même nœud et a refusé la nouvelle",
     "Le RIC a perdu sa base de nœuds pendant la nuit"
    ],
    "points": 25
   },
   {
    "q": "Quelle action corrective proposez-vous ?",
    "options": [
     "Arrêter le DU, attendre au moins le délai indiqué (60 s) que le RIC libère le nœud, relancer le DU ; à l'avenir, arrêter proprement et respecter ce délai (procédure ou script)",
     "Redémarrer tout le near-RT RIC",
     "Changer l'identifiant gNB du DU pour qu'il soit vu comme un nouveau nœud",
     "Réinstaller les xApps"
    ],
    "points": 25
   }
  ],
  "hints": [
   "Les clients n'ont rien remarqué : qu'est-ce qui fonctionne encore, et qu'est-ce qui ne fonctionne plus ?",
   "Comparez les heures du journal système et du journal du DU avec le contenu de la réponse du RIC."
  ],
  "integre": true,
  "steps": [
   {
    "id": "e1",
    "from": "ODU",
    "to": "ODU",
    "msg": "DU : agent E2, association SCTP vers le RIC",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Au redémarrage du DU, l'agent E2 se connecte au RIC.",
    "params": {
     "Agent E2": {
      "Adresse locale": "10.30.0.1 (réseau du RIC)",
      "E2 Termination": "10.30.0.10 : 36421 (SCTP)",
      "Modèles de service": "E2SM-KPM, E2SM-RC",
      "Arrêt du DU (journal système)": "02:14:05 — srsdu terminé par SIGKILL",
      "Démarrage du DU": "02:14:09",
      "Association SCTP E2": "établie à 02:14:09"
     }
    }
   },
   {
    "id": "e2",
    "from": "ODU",
    "to": "E2T",
    "msg": "E2AP E2 SETUP REQUEST",
    "iface": "E2 (E2AP)",
    "proto": "E2AP",
    "stack": "SCTP 36421 / E2AP (O-RAN.WG3.E2AP)",
    "desc": "Le DU se présente et déclare ses fonctions RAN.",
    "params": {
     "E2AP": {
      "Procedure Code": "1 (E2setup)",
      "Transaction ID": "0",
      "Global E2 Node ID": "gNB-DU : PLMN 001-01, gNB ID 411 (0x19B), gNB-DU ID 0",
      "RAN Functions Added": {
       "1": "2 — E2SM-KPM v3 (OID 1.3.6.1.4.1.53148.1.2.2.2) : mesures DRB.UEThpDl / Ul, RRU.PrbUsedDl / Ul… ; styles de rapport 1 à 5",
       "2": "3 — E2SM-RC v1 (OID 1.3.6.1.4.1.53148.1.1.2.3) : Control Style 2 (Radio Resource Allocation), action 6 (Slice-level PRB quota)"
      },
      "E2 Node Component Configuration": "F1 : gNB-DU 0 (F1 Setup Request / Response)"
     }
    }
   },
   {
    "id": "e3",
    "from": "E2T",
    "to": "ODU",
    "msg": "E2AP E2 SETUP FAILURE",
    "iface": "E2 (E2AP)",
    "proto": "E2AP",
    "stack": "SCTP 36421 / E2AP (O-RAN.WG3.E2AP)",
    "desc": "Réponse du RIC à l'E2 Setup Request du DU.",
    "params": {
     "E2AP": {
      "Transaction ID": "0",
      "Cause": "misc : unspecified",
      "Time To Wait": "v60s"
     }
    }
   },
   {
    "id": "e4",
    "from": "E2T",
    "to": "E2T",
    "msg": "E2 Manager : état des nœuds",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Interrogation de l'E2 Manager (GET /v1/nodeb/states) à 02:14:20.",
    "params": {
     "E2 Manager": {
      "inventoryName": "gnbd_001_001_00019b_0",
      "connectionStatus": "DISCONNECTED",
      "Dernier changement d'état": "02:14:06 → CONNECTED_SETUP_FAILED, puis DISCONNECTED"
     }
    }
   },
   {
    "id": "e5",
    "from": "ODU",
    "to": "ODU",
    "msg": "DU : journal",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Extrait du journal du DU après le redémarrage.",
    "params": {
     "Journal du DU (/tmp/du.log)": {
      "02:14:09": "E2AP: unsuccessfulOutcome.E2setupFailure",
      "02:14:09 ": "E2 Setup procedure failed",
      "02:14:10": "Cell pci=1 started (F1 Setup OK)",
      "Après 02:14:10": "aucune nouvelle tentative E2"
     }
    }
   }
  ]
 },
 {
  "id": "tp-33-oran-kpm",
  "workflowId": "5g-oran-kpm",
  "level": "Avancé",
  "title": "TP 33 — L'xApp de supervision ne reçoit aucune mesure",
  "mission": "Une nouvelle version de l'xApp de supervision a été déployée hier : elle ajoute le suivi de la consommation électrique de la cellule. Depuis, son tableau de bord reste vide. Le DU est bien connecté au RIC et l'ancienne version fonctionnait. Rejouez l'abonnement, identifiez l'étape en échec, la cause et la correction.",
  "questions": [
   {
    "type": "step",
    "q": "À quelle étape l'abonnement échoue-t-il ?",
    "points": 25
   },
   {
    "q": "Quel constat explique le tableau de bord vide ?",
    "options": [
     "Le DU n'est pas connecté au RIC",
     "Le DU refuse l'abonnement : l'action demandée n'est pas prise en charge (action-not-supported) ; aucune RIC Indication n'est envoyée",
     "Les RIC Indication arrivent mais l'xApp ne sait pas les décoder",
     "Le Subscription Manager n'a pas transmis la demande au DU"
    ],
    "points": 25
   },
   {
    "q": "Quelle est l'origine du problème ?",
    "options": [
     "La période de rapport de 1000 ms est trop courte",
     "L'xApp demande la mesure PEE.AvgPower, que le DU n'a pas déclarée dans sa fonction RAN E2SM-KPM : toute l'action est refusée",
     "La fonction RAN 2 n'existe pas sur ce DU",
     "Le port HTTP de l'xApp est déjà pris"
    ],
    "points": 25
   },
   {
    "q": "Quelle action corrective proposez-vous ?",
    "options": [
     "Augmenter la période de rapport à 10 s",
     "Relancer le DU",
     "Ne demander que des mesures déclarées par le nœud (retirer PEE.AvgPower ou la demander dans un abonnement séparé), et faire vérifier par l'xApp la liste des mesures avant de s'abonner",
     "Changer de nœud E2"
    ],
    "points": 25
   }
  ],
  "hints": [
   "Que répond le DU à la demande d'abonnement, et que contenait cette demande ?",
   "Comparez les mesures demandées avec celles que le nœud a déclarées."
  ],
  "integre": true,
  "steps": [
   {
    "id": "e1",
    "from": "XKPM",
    "to": "E2T",
    "msg": "Lecture des fonctions RAN du nœud (E2 Manager)",
    "iface": "API REST du RIC",
    "proto": "REST",
    "stack": "HTTP / TCP — JSON",
    "path": [
     "XKPM",
     "SUBMGR",
     "E2T"
    ],
    "desc": "L'xApp vérifie que le nœud offre E2SM-KPM et quelles mesures il sait produire (déclarées à l'E2 Setup).",
    "params": {
     "HTTP": {
      "Requête": "GET /v1/nodeb/gnbd_001_001_00019b_0",
      "connectionStatus": "CONNECTED"
     },
     "Fonction RAN 2 (E2SM-KPM)": {
      "Mesures déclarées": "DRB.UEThpDl, DRB.UEThpUl, RRU.PrbUsedDl, RRU.PrbUsedUl, DRB.RlcSduDelayDl, CQI…",
      "Styles de rapport": "1 (nœud), 2 à 5 (UE)"
     }
    }
   },
   {
    "id": "e2",
    "from": "XKPM",
    "to": "SUBMGR",
    "msg": "POST /ric/v1/subscriptions",
    "iface": "API REST du RIC",
    "proto": "REST",
    "stack": "HTTP / TCP — JSON",
    "desc": "L'xApp demande un abonnement de style 1 (mesures du nœud), avec une période de 1 s.",
    "params": {
     "HTTP": {
      "Méthode": "POST",
      "Chemin": "/ric/v1/subscriptions",
      "ClientEndpoint": "python_xapp_runner : HTTP 8092, RMR 4562"
     },
     "Abonnement": {
      "Meid": "gnbd_001_001_00019b_0",
      "RANFunctionID": "2",
      "Mesures": "DRB.UEThpDl, RRU.PrbUsedDl",
      "Style de rapport": "1",
      "Période": "1000 ms"
     }
    }
   },
   {
    "id": "e3",
    "from": "SUBMGR",
    "to": "ODU",
    "msg": "E2AP RIC SUBSCRIPTION REQUEST",
    "iface": "E2 (E2AP) / RMR",
    "proto": "E2AP",
    "stack": "SCTP 36421 / E2AP ⇄ RMR 12010 RIC_SUB_REQ (E2 Termination)",
    "path": [
     "SUBMGR",
     "E2T",
     "ODU"
    ],
    "desc": "Le Subscription Manager construit l'abonnement E2 ; l'E2 Termination l'envoie au DU.",
    "params": {
     "E2AP": {
      "Procedure Code": "8 (RICsubscription)",
      "RIC Request ID": "Requestor 1, Instance 1",
      "RAN Function ID": "2 (E2SM-KPM)",
      "RIC Event Trigger Definition": "format 1 : période de rapport 1000 ms"
     },
     "RIC Action": {
      "Action ID": "1",
      "Action Type": "report",
      "Action Definition": "format 1 — mesures DRB.UEThpDl, RRU.PrbUsedDl, PEE.AvgPower ; granulPeriod 1000 ms"
     }
    }
   },
   {
    "id": "e4",
    "from": "ODU",
    "to": "SUBMGR",
    "msg": "E2AP RIC SUBSCRIPTION FAILURE",
    "iface": "E2 (E2AP) / RMR",
    "proto": "E2AP",
    "stack": "SCTP 36421 / E2AP ⇄ RMR 12012 RIC_SUB_FAILURE (E2 Termination)",
    "path": [
     "ODU",
     "E2T",
     "SUBMGR"
    ],
    "desc": "Réponse du DU à la demande d'abonnement.",
    "params": {
     "E2AP": {
      "Procedure Code": "8 (RICsubscription)",
      "RIC Request ID": "Requestor 1, Instance 1",
      "RAN Function ID": "2",
      "Cause": "ricRequest : action-not-supported",
      "RIC Actions Not Admitted": "1"
     }
    }
   },
   {
    "id": "e5",
    "from": "SUBMGR",
    "to": "XKPM",
    "msg": "Notification d'abonnement (échec)",
    "iface": "API REST du RIC",
    "proto": "REST",
    "stack": "HTTP / TCP — JSON",
    "desc": "Le Subscription Manager informe l'xApp.",
    "params": {
     "HTTP": {
      "SubscriptionId": "7QxBm…",
      "ErrorCause": "RICSubscriptionFailure",
      "ErrorSource": "RAN"
     }
    }
   },
   {
    "id": "e6",
    "from": "XKPM",
    "to": "XKPM",
    "msg": "xApp KPM : en attente d'indications",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "L'xApp ne traite pas l'échec : elle attend des mesures qui n'arrivent pas.",
    "params": {
     "Sortie de l'xApp": {
      "Ligne 1": "Subscribe to E2 node gnbd_001_001_00019b_0, RAN func 2",
      "Suite": "aucune ligne « RIC Indication Received »"
     }
    }
   }
  ]
 },
 {
  "id": "tp-34-oran-rc",
  "workflowId": "5g-oran-rc",
  "level": "Avancé",
  "title": "TP 34 — Un UE attaché sans aucune donnée",
  "mission": "L'équipe RIC a mis en service ce matin une xApp qui « réduit la part des PRB des gros consommateurs ». Depuis, l'UE de test du site Campus affiche toujours le réseau, reste attaché et répond aux appels de signalisation, mais plus aucune donnée ne passe. Rejouez la séquence, identifiez l'étape en défaut, la cause et la correction.",
  "questions": [
   {
    "type": "step",
    "q": "À quelle étape se trouve l'origine du défaut ?",
    "points": 25
   },
   {
    "q": "Quel constat explique la coupure des données ?",
    "options": [
     "Le DU a refusé la commande de l'xApp",
     "Le DU a accepté une commande qui ne laisse à l'UE aucun PRB : l'ordonnanceur ne lui donne plus rien (0 PRB, 0 kbit/s)",
     "L'UE a perdu la cellule",
     "Le tunnel N3 vers l'UPF a été supprimé"
    ],
    "points": 25
   },
   {
    "q": "Quelle est l'origine du problème ?",
    "options": [
     "L'xApp envoie un quota maximal de 0 % au lieu d'une réduction : la signalisation passe par les ressources communes, mais les données de l'UE n'ont plus de PRB",
     "Le DU ne prend pas en charge E2SM-RC",
     "Le near-RT RIC est arrêté",
     "La tranche SST 1 n'est pas autorisée pour l'UE"
    ],
    "points": 25
   },
   {
    "q": "Quelle action corrective proposez-vous ?",
    "options": [
     "Redémarrer l'UE",
     "Rétablir un quota de 100 % pour l'UE (nouvelle commande RC), corriger la règle de l'xApp et lui imposer un minimum non nul (garde-fou)",
     "Supprimer la tranche SST 1",
     "Redémarrer l'UPF"
    ],
    "points": 25
   }
  ],
  "hints": [
   "L'UE reste attaché : quelles ressources radio la signalisation utilise-t-elle, et lesquelles les données ?",
   "Lisez le contenu de la commande, pas seulement son acquittement."
  ],
  "integre": true,
  "steps": [
   {
    "id": "e1",
    "from": "ODU",
    "to": "XKPM",
    "msg": "E2AP RIC INDICATION (avant la commande)",
    "iface": "E2 (E2AP) / RMR",
    "proto": "E2AP",
    "stack": "SCTP 36421 / E2AP ⇄ RMR 12050 RIC_INDICATION (E2 Termination)",
    "path": [
     "ODU",
     "E2T",
     "XKPM"
    ],
    "desc": "L'xApp KPM est abonnée (voir « Surveillance E2SM-KPM ») : la cellule est chargée par l'UE.",
    "params": {
     "E2AP": {
      "RIC Indication SN": "31",
      "RIC Indication Type": "report"
     },
     "E2SM-KPM": {
      "DRB.UEThpDl": "28 841 kbit/s",
      "RRU.PrbUsedDl": "44 (sur 52)"
     }
    }
   },
   {
    "id": "e2",
    "from": "XRC",
    "to": "XRC",
    "msg": "xApp quota PRB : démarrage",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "L'xApp est lancée avec le nœud, l'UE et le quota voulus ; elle charge le modèle E2SM-RC (10 à 20 s de démarrage).",
    "params": {
     "Ligne de commande": {
      "Commande": "python3 quota_prb_xapp.py --max_prb 20",
      "--e2_node_id": "gnbd_001_001_00019b_0",
      "--ran_func_id": "3",
      "--ue_id": "0",
      "Ports": "HTTP 8090, RMR 4560"
     }
    }
   },
   {
    "id": "e3",
    "from": "XRC",
    "to": "ODU",
    "msg": "E2AP RIC CONTROL REQUEST",
    "iface": "E2 (E2AP) / RMR",
    "proto": "E2AP",
    "stack": "SCTP 36421 / E2AP ⇄ RMR 12040 RIC_CONTROL_REQ (E2 Termination)",
    "path": [
     "XRC",
     "E2T",
     "ODU"
    ],
    "desc": "Commande envoyée par l'xApp au DU.",
    "params": {
     "E2AP": {
      "Procedure Code": "4 (RICcontrol)",
      "RIC Request ID": "Requestor 2, Instance 1",
      "RAN Function ID": "3 (E2SM-RC)",
      "RIC Control Ack Request": "ack"
     },
     "E2SM-RC Control Header": {
      "format": "1",
      "UE ID": "gNB-DU UE ID : gNB-CU UE F1AP ID 0",
      "RIC Style Type": "2 (Radio Resource Allocation Control)",
      "Control Action ID": "6 (Slice-level PRB quota)"
     },
     "E2SM-RC Control Message": {
      "RRM Policy Member": "PLMN 001-01, S-NSSAI SST 1",
      "Min PRB Policy Ratio": "0 %",
      "Max PRB Policy Ratio": "0 %",
      "Dedicated PRB Policy Ratio": "100 %"
     }
    }
   },
   {
    "id": "e4",
    "from": "ODU",
    "to": "XRC",
    "msg": "E2AP RIC CONTROL ACKNOWLEDGE",
    "iface": "E2 (E2AP) / RMR",
    "proto": "E2AP",
    "stack": "SCTP 36421 / E2AP ⇄ RMR 12041 RIC_CONTROL_ACK (E2 Termination)",
    "path": [
     "ODU",
     "E2T",
     "XRC"
    ],
    "desc": "Le DU acquitte la commande.",
    "params": {
     "E2AP": {
      "RAN Function ID": "3",
      "RIC Control Outcome": "succès"
     }
    }
   },
   {
    "id": "e5",
    "from": "ODU",
    "to": "XKPM",
    "msg": "E2AP RIC INDICATION",
    "iface": "E2 (E2AP) / RMR",
    "proto": "E2AP",
    "stack": "SCTP 36421 / E2AP ⇄ RMR 12050 RIC_INDICATION (E2 Termination)",
    "path": [
     "ODU",
     "E2T",
     "XKPM"
    ],
    "desc": "Mesures de la seconde suivante.",
    "params": {
     "E2AP": {
      "RIC Indication SN": "36",
      "RIC Indication Type": "report"
     },
     "E2SM-KPM": {
      "DRB.UEThpDl": "0 kbit/s",
      "RRU.PrbUsedDl": "0 (sur 52)"
     }
    }
   },
   {
    "id": "e6",
    "from": "DN",
    "to": "UE",
    "msg": "Plan usager : ping et iperf",
    "iface": "NR-Uu ↔ F1-U ↔ N3 ↔ N6",
    "proto": "GTPU",
    "stack": "IP / GTP-U / UDP",
    "path": [
     "DN",
     "UPF",
     "CUUP",
     "ODU",
     "UE"
    ],
    "desc": "Tests depuis l'UE.",
    "params": {
     "Résultats": {
      "ping 192.168.100.1": "100 % de perte",
      "iperf": "0 bit/s",
      "État RRC de l'UE": "RRC_CONNECTED, cellule PCI 1, signal fort"
     }
    }
   }
  ]
 },
 {
  "id": "tp-35-oran-reveil",
  "workflowId": "5g-oran-es-reveil",
  "level": "Avancé",
  "title": "TP 35 — Chaque matin, la cellule de capacité se réveille trop tard",
  "mission": "Depuis lundi, les abonnés du site Campus se plaignent chaque matin entre 6 h et 6 h 30 : le débit s'effondre. La nuit, la cellule de capacité est mise en veille par la rApp d'économie d'énergie, comme depuis des mois. Vendredi, l'équipe énergie a branché l'automate du site sur l'alimentation des radios « pour gagner encore quelques watts la nuit ». À 6 h 30, le technicien de permanence relance la cellule à la main et tout rentre dans l'ordre. Rejouez le réveil de ce matin, identifiez l'étape en défaut, la cause et la correction.",
  "questions": [
   {
    "type": "step",
    "q": "À quelle étape le réveil échoue-t-il ?",
    "points": 25
   },
   {
    "q": "Quel constat explique les plaintes de 6 h à 6 h 30 ?",
    "options": [
     "La rApp n'a pas envoyé la demande de réveil",
     "Le DU n'a pas pu réactiver la cellule (Cells Failed to be Activated, cell-not-available) : elle est restée éteinte et la cellule de couverture a porté seule la reprise du trafic, saturée",
     "La cellule voisine a refusé de transférer ses UE",
     "Le CU a perdu le lien F1 avec le DU"
    ],
    "points": 25
   },
   {
    "q": "Quelle est l'origine du problème ?",
    "options": [
     "Depuis que l'automate coupe l'alimentation de l'O-RU, le réveil prend près de 5 min (démarrage et calibration) ; la rApp réveille toujours 1 min avant la reprise, ne vérifie pas le résultat et ne réessaie pas",
     "L'automate a déréglé la fréquence de la cellule",
     "La rApp a endormi la cellule alors que des UE y étaient connectés",
     "Le modèle de prévision de la rApp a mal appris la reprise de 6 h"
    ],
    "points": 25
   },
   {
    "q": "Quelle action corrective proposez-vous ?",
    "options": [
     "Supprimer la mise en veille de nuit",
     "Augmenter le seuil d'activation de la cellule de couverture",
     "Mesurer le temps de réveil réel de chaque profondeur de sommeil et programmer le réveil avec ce temps plus une marge ; faire vérifier par la rApp l'état de la cellule (energySavingState, Cells Status) et réessayer ; coordonner l'automate du site avec la rApp",
     "Remplacer l'O-RU"
    ],
    "points": 25
   }
  ],
  "hints": [
   "La demande de réveil a-t-elle été envoyée à temps ? Qu'a répondu le DU ?",
   "Comparez l'heure du réveil, le temps de réveil retenu par la rApp et le temps réel de démarrage de la radio."
  ],
  "integre": true,
  "steps": [
   {
    "id": "e1",
    "from": "SMO",
    "to": "SMO",
    "msg": "rApp énergie : réveil programmé",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "05:45 : la prévision annonce la reprise à 06:00 ; la rApp réveille la cellule avec la marge prévue.",
    "params": {
     "rApp économie d'énergie": {
      "Reprise prévue": "06:00",
      "Temps de réveil mesuré": "4 min (amplificateur, puis cellule)",
      "Heure de réveil": "05:59",
      "Temps de réveil retenu": "1 min (mesuré en mars, amplificateur seul)"
     }
    }
   },
   {
    "id": "e2",
    "from": "SMO",
    "to": "CUCP",
    "msg": "O1 NETCONF <edit-config> energySavingControl = toBeNotEnergySaving",
    "iface": "O1 (NETCONF / VES)",
    "proto": "O1",
    "stack": "NETCONF sur SSH (YANG 3GPP TS 28.541) — notifications VES (HTTP / JSON)",
    "desc": "La rApp demande la fin de l'économie d'énergie.",
    "params": {
     "NETCONF": {
      "Opération": "edit-config",
      "Objet géré": "NRCellCU=1",
      "CESManagementFunction.energySavingControl": "toBeNotEnergySaving"
     }
    }
   },
   {
    "id": "e3",
    "from": "CUCP",
    "to": "ODU",
    "msg": "F1AP GNB-CU CONFIGURATION UPDATE (Cells to be Activated)",
    "iface": "F1-C (F1AP)",
    "proto": "F1AP",
    "stack": "SCTP 38472 / F1AP (TS 38.473)",
    "desc": "Le CU demande au DU de remettre la cellule en service.",
    "params": {
     "F1AP": {
      "Procedure Code": "20 (gNBCUConfigurationUpdate)",
      "Transaction ID": "18",
      "Cells to be Activated List": {
       "NR CGI": "001-01 / 0x00066C000 (gNB 411 = 0x19B sur 22 bits, cellule 0)",
       "NR PCI": "1"
      }
     }
    }
   },
   {
    "id": "e4",
    "from": "ODU",
    "to": "ODU",
    "msg": "DU : réveil de la radio",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Le DU tente de rallumer la radio.",
    "params": {
     "O-DU / O-RU": {
      "Amplificateur": "rallumé, stable après 3 min 40 s",
      "SSB, SIB1": "non émis à 05:59:10",
      "Puissance (modèle EARTH)": "≈ 225 W → ≈ 390 W à vide",
      "Alimentation de l'O-RU": "coupée par l'automate du site à 01:35 (sommeil profond), rétablie à 05:59:02",
      "Démarrage de l'O-RU": "chargement du logiciel et calibration : prêt à 06:03:50"
     }
    }
   },
   {
    "id": "e5",
    "from": "ODU",
    "to": "CUCP",
    "msg": "F1AP GNB-CU CONFIGURATION UPDATE ACKNOWLEDGE",
    "iface": "F1-C (F1AP)",
    "proto": "F1AP",
    "stack": "SCTP 38472 / F1AP (TS 38.473)",
    "desc": "Réponse du DU à la demande de réactivation.",
    "params": {
     "F1AP": {
      "Transaction ID": "18",
      "Cells Failed to be Activated List": {
       "NR CGI": "001-01 / 0x00066C000",
       "Cause": "radioNetwork : cell-not-available"
      }
     }
    }
   },
   {
    "id": "e6",
    "from": "CUCP",
    "to": "SMO",
    "msg": "O1 VES : notifyAttributeValueChanges energySavingState = isEnergySaving",
    "iface": "O1 (NETCONF / VES)",
    "proto": "O1",
    "stack": "NETCONF sur SSH (YANG 3GPP TS 28.541) — notifications VES (HTTP / JSON)",
    "desc": "Le CU remonte l'état de la cellule au SMO.",
    "params": {
     "VES": {
      "domain": "notification",
      "changeIdentifier": "NRCellCU=1",
      "energySavingState": "isEnergySaving",
      "eventTime": "05:59:12"
     }
    }
   },
   {
    "id": "e7",
    "from": "SMO",
    "to": "SMO",
    "msg": "rApp énergie : journal",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Journal de la rApp ce matin.",
    "params": {
     "Journal de la rApp": {
      "05:59:00": "réveil programmé de NRCellCU=1 (reprise prévue 06:00)",
      "05:59:12": "état reçu : isEnergySaving (ignoré : seul le succès de l'écriture NETCONF est vérifié)",
      "Nouvelle tentative": "aucune"
     }
    }
   },
   {
    "id": "e8",
    "from": "GNBCV",
    "to": "GNBCV",
    "msg": "Cellule de couverture : charge",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Compteurs de la cellule voisine entre 6 h et 6 h 30.",
    "params": {
     "gNB 424, PCI 7": {
      "PRB occupés": "97 à 100 %",
      "UE en RRC_CONNECTED": "58",
      "Cell Activation Request vers PCI 1": "refusée (cellule non disponible)"
     }
    }
   }
  ]
 },
 {
  "id": "tp-36-sba-jeton",
  "workflowId": "5g-sec-oauth",
  "level": "Avancé",
  "title": "TP 36 — Plus aucun abonné ne s'enregistre depuis le changement de disque de la NRF",
  "mission": "Mardi, l'équipe sécurité a posé la micro-segmentation du cœur : la matrice des flux a été apprise pendant deux minutes, relue, puis appliquée ; tout fonctionnait. Hier à 22 h, le serveur dédié de la NRF a été arrêté pour changer un disque, puis redémarré. Depuis ce matin, aucun abonné ne parvient à s'enregistrer (Registration Reject, cause #111) ; ceux qui étaient déjà enregistrés gardent leur service. Les journaux de la NRF ne montrent aucune erreur et l'audit de sécurité est entièrement « PROTÉGÉ ». Rejouez l'authentification d'un abonné, identifiez l'étape en défaut, la cause et la correction.",
  "questions": [
   {
    "type": "step",
    "q": "À quelle étape l'authentification échoue-t-elle ?",
    "points": 25
   },
   {
    "q": "Quel constat explique les refus ?",
    "options": [
     "La NRF refuse de délivrer un jeton à l'AUSF",
     "Le certificat de l'AUSF a expiré : la session TLS avec l'UDM est refusée",
     "L'UDM rejette le jeton de l'AUSF parce qu'il est déjà expiré à sa réception (401 invalid_token) : la NRF l'a daté d'une heure trop tôt",
     "La portée du jeton ne comprend pas nudm-ueau"
    ],
    "points": 25
   },
   {
    "q": "Quelle est l'origine du problème ?",
    "options": [
     "Redémarrée, la NRF a pris l'heure de son horloge matérielle réglée en heure locale (1 h d'écart) ; NTP ne l'a pas corrigée : la segmentation bloque UDP 123, absent de la matrice apprise en 2 min, et l'alerte de refus a été mise en silence",
     "Le changement de disque a effacé la clé de signature des jetons",
     "L'UDM n'a plus la clé publique de la NRF",
     "Un intrus a remplacé la NRF"
    ],
    "points": 25
   },
   {
    "q": "Quelle action corrective proposez-vous ?",
    "options": [
     "Allonger la durée de vie des jetons à 24 h",
     "Désactiver la vérification des jetons dans l'UDM jusqu'à nouvel ordre",
     "Retirer la micro-segmentation",
     "Ajouter à la matrice, après relecture, les flux rares mais nécessaires (NTP, DNS, sauvegardes, certificats) ; régler l'horloge matérielle en UTC ; superviser le décalage d'horloge des fonctions ; traiter les alertes de refus au lieu de les taire"
    ],
    "points": 25
   }
  ],
  "hints": [
   "Quelle fonction refuse, et avec quel code d'erreur ? Que dit l'en-tête www-authenticate ?",
   "Comparez l'heure d'émission du jeton, son échéance et l'heure de l'UDM. Pourquoi l'horloge de la NRF n'a-t-elle pas été corrigée ?"
  ],
  "integre": true,
  "steps": [
   {
    "id": "e1",
    "from": "AMF",
    "to": "AUSF",
    "msg": "Nausf_UEAuthentication_Authenticate (SUCI)",
    "iface": "N12 (Nausf)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TLS 1.3 mutuel / TCP — SBI (JSON)",
    "desc": "Un abonné s'enregistre : l'AMF demande son authentification à l'AUSF. Ce flux est lui-même protégé de la même façon (TLS mutuel, jeton de l'AMF pour nausf-auth).",
    "params": {
     "HTTP2": {
      ":method": "POST",
      ":path": "/nausf-auth/v1/ue-authentications",
      "authorization": "Bearer eyJ… (jeton de l'AMF, portée nausf-auth)"
     },
     "AuthenticationInfo": {
      "supiOrSuci": "suci-0-001-01-0000-1-1-7f31759e…c6a0a61b",
      "servingNetworkName": "5G:mnc001.mcc001.3gppnetwork.org"
     }
    }
   },
   {
    "id": "e2",
    "from": "AUSF",
    "to": "NRF",
    "msg": "TLS 1.3 ClientHello → ServerHello, Certificate, CertificateRequest",
    "iface": "Nnrf",
    "proto": "TLS",
    "stack": "TLS 1.3 (RFC 8446) / TCP 7777",
    "desc": "L'AUSF ouvre une session TLS avec la NRF. La NRF présente son certificat et exige celui du client (TLS mutuel, TS 33.501 §13.1).",
    "params": {
     "TLS": {
      "Version": "TLS 1.3",
      "Suite": "TLS_AES_128_GCM_SHA256",
      "Groupe": "secp256r1 (P-256)",
      "Certificat de la NRF": "CN nrf.5gc.mnc001.mcc001.3gppnetwork.org, SAN IP 172.22.0.12, DNS nrf",
      "Émetteur": "AC CoreNet Lab (PKI de l'opérateur)",
      "CertificateRequest": "oui — certificat client exigé (verify_client)"
     }
    }
   },
   {
    "id": "e3",
    "from": "AUSF",
    "to": "NRF",
    "msg": "Certificate, CertificateVerify, Finished (certificat de l'AUSF)",
    "iface": "Nnrf",
    "proto": "TLS",
    "stack": "TLS 1.3 (RFC 8446) / TCP 7777",
    "desc": "L'AUSF prouve son identité avec son propre certificat, signé par la même autorité. Sans lui, la NRF coupe la poignée de main (alerte certificate_required).",
    "params": {
     "TLS": {
      "Certificat de l'AUSF": "CN ausf.5gc.mnc001.mcc001.3gppnetwork.org, SAN IP 172.22.0.11, DNS ausf",
      "extendedKeyUsage": "serverAuth, clientAuth",
      "Validité": "365 jours",
      "Vérification par la NRF": "chaîne jusqu'à l'AC de l'opérateur ✔"
     }
    }
   },
   {
    "id": "e4",
    "from": "NRF",
    "to": "NRF",
    "msg": "NRF : identité du client établie",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "La NRF retient l'identité prouvée par TLS : elle s'en servira pour vérifier la demande de jeton (le client ne peut pas demander un jeton au nom d'une autre fonction).",
    "params": {
     "NRF": {
      "Pair TLS": "ausf.5gc.mnc001.mcc001.3gppnetwork.org",
      "Instance correspondante": "5c2e0c1c-fac3-41f1-b492-8dc067405aba (type AUSF)"
     }
    }
   },
   {
    "id": "e5",
    "from": "AUSF",
    "to": "NRF",
    "msg": "Nnrf_AccessToken_Get (POST /oauth2/token)",
    "iface": "Nnrf",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TLS 1.3 mutuel / TCP — SBI (JSON)",
    "desc": "Demande de jeton OAuth 2.0 en « client credentials » : la NRF joue le rôle de serveur d'autorisation (TS 29.510 §5.4). Le corps est un formulaire, pas du JSON.",
    "params": {
     "HTTP2": {
      ":method": "POST",
      ":path": "/oauth2/token",
      "content-type": "application/x-www-form-urlencoded"
     },
     "AccessTokenReq": {
      "grant_type": "client_credentials",
      "nfInstanceId": "5c2e0c1c-fac3-41f1-b492-8dc067405aba",
      "nfType": "AUSF",
      "targetNfType": "UDM",
      "scope": "nudm-ueau",
      "requesterPlmn": "001-01"
     }
    }
   },
   {
    "id": "e6",
    "from": "NRF",
    "to": "NRF",
    "msg": "NRF : contrôle de la demande et signature du jeton",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "La NRF vérifie que l'instance qui demande est bien celle du certificat, que le type AUSF est autorisé par le profil de l'UDM pour ce service, puis signe le jeton avec sa clé privée.",
    "params": {
     "Contrôles": {
      "nfInstanceId = identité TLS": "✔",
      "Profil de l'UDM — allowedNfTypes de nudm-ueau": "AUSF ✔",
      "Service demandé": "nudm-ueau"
     },
     "Jeton (JWT, RFC 7519)": {
      "typ / alg": "JWT / ES256 (signé par la NRF)",
      "iss": "5bfb5e7a-fac3-41f1-b75d-fddc88ce8e17 (NRF)",
      "sub": "5c2e0c1c-fac3-41f1-b492-8dc067405aba (AUSF)",
      "aud": "UDM",
      "scope": "nudm-ueau",
      "iat": "08:59:40 (horloge de la NRF)",
      "exp": "09:59:40"
     }
    }
   },
   {
    "id": "e7",
    "from": "NRF",
    "to": "AUSF",
    "msg": "200 OK (AccessTokenRsp)",
    "iface": "Nnrf",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TLS 1.3 mutuel / TCP — SBI (JSON)",
    "desc": "La NRF renvoie le jeton. L'AUSF le garde en cache jusqu'à son échéance et le réutilise pour tous ses appels nudm-ueau.",
    "params": {
     "HTTP2": {
      ":status": "200",
      "cache-control": "no-store"
     },
     "AccessTokenRsp": {
      "access_token": "eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOi…",
      "token_type": "Bearer",
      "expires_in": "3600",
      "scope": "nudm-ueau"
     }
    }
   },
   {
    "id": "e8",
    "from": "AUSF",
    "to": "UDM",
    "msg": "TLS 1.3 mutuel avec l'UDM",
    "iface": "N13 (Nudm)",
    "proto": "TLS",
    "stack": "TLS 1.3 (RFC 8446) / TCP 7777",
    "desc": "Nouvelle session TLS mutuelle, cette fois avec l'UDM. Chiffrement et authentification des deux bouts : un intrus sur le réseau ne lit plus RAND, AUTN, XRES* ni KAUSF (contre 8 champs secrets en clair mesurés dans le TP avant TLS).",
    "params": {
     "TLS": {
      "Certificat de l'UDM": "CN udm.5gc.mnc001.mcc001.3gppnetwork.org, SAN IP 172.22.0.13",
      "Certificat de l'AUSF": "présenté et vérifié",
      "Reprise de session": "ticket TLS 1.3 (évite une poignée de main complète à chaque appel)"
     }
    }
   },
   {
    "id": "e9",
    "from": "AUSF",
    "to": "UDM",
    "msg": "Nudm_UEAuthentication_Get + Authorization: Bearer",
    "iface": "N13 (Nudm)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TLS 1.3 mutuel / TCP — SBI (JSON)",
    "desc": "L'AUSF présente le jeton dans l'en-tête Authorization (TS 29.500 §6.7.3).",
    "params": {
     "HTTP2": {
      ":method": "POST",
      ":path": "/nudm-ueau/v1/suci-0-001-01-0000-1-1-7f31759e…c6a0a61b/security-information/generate-auth-data",
      "authorization": "Bearer eyJhbGciOiJFUzI1NiIs…"
     },
     "AuthenticationInfoRequest": {
      "servingNetworkName": "5G:mnc001.mcc001.3gppnetwork.org",
      "ausfInstanceId": "5c2e0c1c-fac3-41f1-b492-8dc067405aba"
     }
    }
   },
   {
    "id": "e10",
    "from": "UDM",
    "to": "UDM",
    "msg": "UDM : vérification du jeton",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "L'UDM vérifie le jeton sans rappeler la NRF : signature avec la clé publique de la NRF, émetteur, audience, portée, échéance.",
    "params": {
     "Vérification du jeton": {
      "Signature (clé publique de la NRF)": "✔",
      "iss = NRF": "✔",
      "aud = UDM": "✔",
      "scope ∋ nudm-ueau": "✔",
      "exp > maintenant (10:02:12)": "✘ — exp 09:59:40"
     }
    }
   },
   {
    "id": "e11",
    "from": "UDM",
    "to": "UDM",
    "msg": "UDM : SIDF déchiffre le SUCI → SUPI",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Le jeton est valide : la fonction SIDF déchiffre le SUCI avec la clé privée du réseau nominal (profil A, id 1), puis l'ARPF calcule le vecteur.",
    "params": {
     "SIDF": {
      "Entrée": "suci-0-001-01-0000-1-1-7f31759e…c6a0a61b",
      "Clé du réseau nominal": "X25519, id 1 (régénérée : celle du dépôt public docker_open5gs est connue de tous)",
      "Sortie": "imsi-001011234567895"
     }
    }
   },
   {
    "id": "e12",
    "from": "UDM",
    "to": "AUSF",
    "msg": "401 Unauthorized",
    "iface": "N13 (Nudm)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TLS 1.3 mutuel / TCP — SBI (JSON)",
    "desc": "Réponse de l'UDM à la demande de vecteur d'authentification.",
    "params": {
     "HTTP2": {
      ":status": "401",
      "www-authenticate": "Bearer error=\"invalid_token\", error_description=\"token expired\""
     },
     "ProblemDetails": {
      "status": "401",
      "cause": "INVALID_TOKEN"
     }
    }
   },
   {
    "id": "e13",
    "from": "AUSF",
    "to": "AMF",
    "msg": "500 Internal Server Error",
    "iface": "N12 (Nausf)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TLS 1.3 mutuel / TCP — SBI (JSON)",
    "desc": "L'AUSF n'obtient pas de vecteur ; l'AMF rejette l'enregistrement.",
    "params": {
     "HTTP2": {
      ":status": "500"
     },
     "ProblemDetails": {
      "cause": "UPSTREAM_SERVER_ERROR"
     },
     "NAS (vers l'UE)": "Registration Reject, cause #111 protocol error"
    }
   },
   {
    "id": "e14",
    "from": "NRF",
    "to": "NRF",
    "msg": "Serveur de la NRF : état du système",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Relevé fait par l'exploitant sur le serveur de la NRF.",
    "params": {
     "timedatectl": {
      "Heure locale": "08:59:41",
      "RTC in local TZ": "yes",
      "System clock synchronized": "no",
      "NTP service": "active"
     },
     "chronyc sources": {
      "ntp1.coeur (172.22.0.40)": "? — injoignable depuis mardi 16:12",
      "Dernière synchronisation réussie": "mardi 15:58"
     }
    }
   },
   {
    "id": "e15",
    "from": "SUPERV",
    "to": "SUPERV",
    "msg": "Supervision : refus de la segmentation",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Compteurs de la table sba_zt et état des alertes.",
    "params": {
     "Refus par flux (depuis mardi)": {
      "nrf (172.22.0.12) → ntp1 (172.22.0.40) udp/123": "412 paquets",
      "udm (172.22.0.13) → ntp1 (172.22.0.40) udp/123": "398 paquets",
      "intrus": "aucun"
     },
     "Alerte IntrusionSBA": "mise en silence mardi 16:30 par l'astreinte (« la NRF n'est pas un intrus : faux positif »)"
    }
   }
  ]
 },
 {
  "id": "tp-37-edge-filtre",
  "workflowId": "5g-mec-ulcl",
  "level": "Avancé",
  "title": "TP 37 — Depuis la maintenance de samedi, les robots de la ligne 3 s'arrêtent en défaut de communication",
  "mission": "L'usine pilote ses robots depuis une application de contrôle installée sur le site : une consigne toutes les 10 ms, et un robot s'arrête en sécurité s'il attend une réponse plus de 10 ms (chien de garde). Grâce à l'ULCL posé l'an dernier, la boucle tenait en 4 ms. Samedi, l'équipe informatique de l'usine a redéployé l'application sur un nouveau serveur du site ; le réseau 5G n'a pas été touché. Depuis lundi, les robots de la ligne 3 s'arrêtent sans cesse. Rejouez la mise en place de la sortie locale telle qu'elle est configurée aujourd'hui, trouvez où le trafic part et pourquoi.",
  "questions": [
   {
    "type": "step",
    "q": "À quelle étape le défaut se manifeste-t-il ?",
    "points": 25
   },
   {
    "q": "Quel constat explique les arrêts des robots ?",
    "options": [
     "La radio du site est saturée : les consignes attendent leur créneau",
     "Les consignes ne sortent plus localement : le classificateur du site les envoie au cœur central par N9 (PDR 2), d'où un aller-retour de 47 ms",
     "L'UPF du site est en panne : les sessions sont ancrées au cœur",
     "Le PCF a refusé la demande d'influence de trafic de l'AF"
    ],
    "points": 25
   },
   {
    "q": "Quelle est l'origine du problème ?",
    "options": [
     "La demande d'influence de trafic filtre toujours l'ancienne adresse de l'application (172.22.0.71) : depuis son redéploiement sur 172.22.0.61, plus aucune consigne ne correspond au PDR 1",
     "Le lien entre l'usine et le cœur central s'est dégradé samedi",
     "Le certificat de la plateforme MEC a expiré : la NEF refuse ses demandes",
     "La DNAI de l'usine a été renommée par l'opérateur"
    ],
    "points": 25
   },
   {
    "q": "Quelle action corrective proposez-vous ?",
    "options": [
     "Porter le chien de garde des robots à 60 ms",
     "Retirer l'ULCL et ancrer toute la session sur l'UPF du site",
     "Mettre à jour la souscription d'influence (nouvelle adresse, ou un nom plutôt qu'une adresse), l'inscrire dans la procédure de redéploiement et superviser la part du trafic sortant localement (compteurs du PDR 1)",
     "Redémarrer le SMF pour qu'il recalcule les règles"
    ],
    "points": 25
   }
  ],
  "hints": [
   "Par où passent les consignes ? Quelle règle du classificateur leur est appliquée ?",
   "Comparez l'adresse filtrée dans la demande de l'AF avec l'adresse actuelle de l'application."
  ],
  "integre": true,
  "steps": [
   {
    "id": "e1",
    "from": "UE",
    "to": "APP_C",
    "msg": "Boucle de commande — par le cœur central",
    "iface": "NR-Uu ↔ N3 ↔ N6",
    "proto": "GTPU",
    "stack": "IP / GTP-U / UDP 2152",
    "path": [
     "UE",
     "GNB",
     "UPF_E",
     "WAN",
     "UPF_C",
     "APP_C"
    ],
    "desc": "Avant : la seule ancre de la session est l'UPF central. Chaque consigne fait l'aller-retour jusqu'au cœur.",
    "params": {
     "Session": {
      "SUPI": "imsi-001011234567895",
      "DNN": "internet",
      "Adresse de l'UE": "192.168.100.2",
      "Ancre (PSA)": "UPF central 172.22.0.8"
     },
     "Mesure (TP réel, lien de 20 ms)": {
      "aller-retour médian": "23,5 ms",
      "99e centile": "30 ms",
      "consignes hors budget (10 ms)": "100 %"
     }
    }
   },
   {
    "id": "e2",
    "from": "AF",
    "to": "NEF",
    "msg": "Nnef_TrafficInfluence_Create",
    "iface": "N33 (Nnef)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TCP — SBI (JSON)",
    "desc": "La plateforme MEC demande que le trafic des automates vers son application sorte au point d'accès local de l'usine (DNAI). Elle s'abonne aussi aux changements de chemin.",
    "params": {
     "HTTP2": {
      ":method": "POST",
      ":path": "/3gpp-traffic-influence/v1/mec-usine/subscriptions",
      "authorization": "Bearer eyJ… (jeton OAuth 2.0 de l'AF)"
     },
     "TrafficInfluSub (TS 29.522)": {
      "afAppId": "controle-robots",
      "dnn": "internet",
      "snssai": "SST 1",
      "anyUeInd": "true (tous les automates de l'usine)",
      "trafficFilters": "flowId 1 : permit out ip from 172.22.0.71 to any",
      "trafficRoutes": "dnai usine-nord — routeInfo 172.22.0.61",
      "subscribedEvents": "UP_PATH_CHANGE",
      "notificationDestination": "https://mec.usine/notifications"
     }
    }
   },
   {
    "id": "e3",
    "from": "NEF",
    "to": "UDR",
    "msg": "Nudr_DM_Create (application-data/influenceData)",
    "iface": "N37 (Nudr)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TCP — SBI (JSON)",
    "desc": "La NEF a authentifié l'AF et vérifié qu'elle a le droit d'agir sur ce DNN et cette tranche. Elle range la demande dans l'UDR (anyUeInd : la demande vaut pour tous les abonnés concernés).",
    "params": {
     "HTTP2": {
      ":method": "PUT",
      ":path": "/nudr-dr/v1/application-data/influenceData/controle-robots-1"
     },
     "TrafficInfluData (TS 29.519)": {
      "dnn": "internet",
      "snssai": "SST 1",
      "trafficFilters": "permit out ip from 172.22.0.61 to any",
      "trafficRoutes": "dnai usine-nord",
      "upPathChgNotifUri": "NEF → AF"
     }
    }
   },
   {
    "id": "e4",
    "from": "NEF",
    "to": "AF",
    "msg": "201 Created",
    "iface": "N33 (Nnef)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TCP — SBI (JSON)",
    "desc": "La demande est enregistrée.",
    "params": {
     "HTTP2": {
      ":status": "201",
      "location": "/3gpp-traffic-influence/v1/mec-usine/subscriptions/1"
     }
    }
   },
   {
    "id": "e5",
    "from": "UDR",
    "to": "PCF",
    "msg": "Nudr_DM_Notify (influenceData)",
    "iface": "N36 (Nudr)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TCP — SBI (JSON)",
    "desc": "Le PCF s'était abonné aux données d'influence de ce DNN : l'UDR le prévient.",
    "params": {
     "DataChangeNotify": {
      "resUri": "/application-data/influenceData/controle-robots-1",
      "trafficRoutes": "dnai usine-nord"
     }
    }
   },
   {
    "id": "e6",
    "from": "PCF",
    "to": "PCF",
    "msg": "PCF : règle de routage du trafic",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Le PCF traduit la demande en règle PCC : un filtre de flux et une décision de routage vers la DNAI du site, pour chaque session concernée.",
    "params": {
     "Règle PCC": {
      "pccRuleId": "edge-controle-robots",
      "flowInfos": "permit out ip from 172.22.0.71 to any",
      "precedence": "50"
     },
     "trafficControlDecs": {
      "routeToLocs": "dnai usine-nord (routeInfo 172.22.0.61)",
      "upPathChgEvent": "notifier l'AF (early et late)"
     }
    }
   },
   {
    "id": "e7",
    "from": "PCF",
    "to": "SMF",
    "msg": "Npcf_SMPolicyControl_UpdateNotify",
    "iface": "N7 (Npcf)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TCP — SBI (JSON)",
    "desc": "Le PCF pousse la nouvelle règle à la session de l'automate.",
    "params": {
     "HTTP2": {
      ":method": "POST",
      ":path": "/nsmf-policy/v1/sm-policies/1/update"
     },
     "SmPolicyDecision": {
      "pccRules": "edge-controle-robots",
      "traffContDecs": "routeToLocs [usine-nord]"
     }
    }
   },
   {
    "id": "e8",
    "from": "SMF",
    "to": "SMF",
    "msg": "SMF : choix d'un ULCL et d'une ancre locale",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Pour sortir à la DNAI demandée, le SMF choisit un UPF qui la sert. Il l'insère dans la session comme classificateur montant (ULCL) et seconde ancre (PSA2) ; l'UPF central reste l'ancre principale.",
    "params": {
     "SMF": {
      "DNAI demandée": "usine-nord",
      "UPF qui la sert": "upf-site 172.22.0.60",
      "Rôles": "ULCL + PSA2 (même UPF)",
      "Ancre principale (PSA1)": "UPF central 172.22.0.8 — inchangée : l'adresse de l'UE ne change pas"
     }
    }
   },
   {
    "id": "e9",
    "from": "SMF",
    "to": "UPF_E",
    "msg": "PFCP SESSION ESTABLISHMENT REQUEST (ULCL + PSA2)",
    "iface": "N4 (PFCP)",
    "proto": "PFCP",
    "stack": "UDP 8805 / PFCP (TS 29.244)",
    "desc": "Règles du classificateur : en montant, ce qui va vers l'application sort localement (N6) ; tout le reste part vers l'UPF central par N9. En descendant, les deux flux sont renvoyés vers le gNodeB.",
    "params": {
     "PFCP": {
      "Create PDR 1 (montant, local)": "source N3, SDF filter « permit out ip from 172.22.0.71 to any » (sens montant : vers 172.22.0.71), précédence 50 → FAR 1",
      "FAR 1": "forward → N6 local (réseau de l'usine)",
      "Create PDR 2 (montant, reste)": "source N3, sans filtre, précédence 255 → FAR 2",
      "FAR 2": "forward → N9, GTP-U vers 172.22.0.8",
      "Create PDR 3 / 4 (descendant)": "source N6 local / N9 → FAR 3 (vers le gNodeB, une fois connu)",
      "F-TEID N3 (ULCL)": "172.22.0.60 / 0x00000c41"
     }
    }
   },
   {
    "id": "e10",
    "from": "UPF_E",
    "to": "SMF",
    "msg": "PFCP SESSION ESTABLISHMENT RESPONSE",
    "iface": "N4 (PFCP)",
    "proto": "PFCP",
    "stack": "UDP 8805 / PFCP (TS 29.244)",
    "desc": "Le classificateur est prêt.",
    "params": {
     "PFCP": {
      "Cause": "Request accepted",
      "F-TEID N3": "172.22.0.60 / 0x00000c41",
      "F-TEID N9": "172.22.0.60 / 0x00000c42"
     }
    }
   },
   {
    "id": "e11",
    "from": "SMF",
    "to": "UPF_C",
    "msg": "PFCP SESSION MODIFICATION REQUEST",
    "iface": "N4 (PFCP)",
    "proto": "PFCP",
    "stack": "UDP 8805 / PFCP (TS 29.244)",
    "desc": "L'ancre centrale renvoie désormais le trafic descendant vers le classificateur du site (N9) au lieu du gNodeB.",
    "params": {
     "PFCP": {
      "Update FAR (descendant)": "Outer header creation : GTP-U 172.22.0.60 / 0x00000c42 (N9)",
      "Update PDR (montant)": "source N9 (depuis l'ULCL)"
     }
    }
   },
   {
    "id": "e12",
    "from": "UPF_C",
    "to": "SMF",
    "msg": "PFCP SESSION MODIFICATION RESPONSE",
    "iface": "N4 (PFCP)",
    "proto": "PFCP",
    "stack": "UDP 8805 / PFCP (TS 29.244)",
    "desc": "Ancre centrale à jour.",
    "params": {
     "PFCP": {
      "Cause": "Request accepted"
     }
    }
   },
   {
    "id": "e13",
    "from": "SMF",
    "to": "AMF",
    "msg": "Namf_Communication_N1N2MessageTransfer (N2 SM : nouveau tunnel montant)",
    "iface": "N11 (Nsmf)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TCP — SBI (JSON)",
    "desc": "Le gNodeB doit maintenant envoyer le trafic montant au classificateur du site. L'UE n'est pas prévenu : sa session et son adresse ne changent pas.",
    "params": {
     "N1N2MessageTransferReqData": {
      "n2InfoContainer": "PDU Session Resource Modify Request Transfer",
      "UL NG-U UP TNL Information": "172.22.0.60 / 0x00000c41"
     }
    }
   },
   {
    "id": "e14",
    "from": "AMF",
    "to": "GNB",
    "msg": "NGAP PDU SESSION RESOURCE MODIFY REQUEST",
    "iface": "N2 (NGAP)",
    "proto": "NGAP",
    "stack": "SCTP / NGAP (TS 38.413)",
    "desc": "Nouveau point d'arrivée du tunnel montant.",
    "params": {
     "NGAP": {
      "PDU Session ID": "1",
      "UL NG-U UP TNL Information": "GTP-U 172.22.0.60 / 0x00000c41"
     }
    }
   },
   {
    "id": "e15",
    "from": "GNB",
    "to": "AMF",
    "msg": "NGAP PDU SESSION RESOURCE MODIFY RESPONSE",
    "iface": "N2 (NGAP)",
    "proto": "NGAP",
    "stack": "SCTP / NGAP (TS 38.413)",
    "desc": "Le gNodeB a basculé.",
    "params": {
     "NGAP": {
      "PDU Session ID": "1",
      "DL NG-U UP TNL Information": "GTP-U 172.22.0.23 / 0x00000001 (inchangé)"
     }
    }
   },
   {
    "id": "e16",
    "from": "AMF",
    "to": "SMF",
    "msg": "Nsmf_PDUSession_UpdateSMContext",
    "iface": "N11 (Nsmf)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TCP — SBI (JSON)",
    "desc": "Retour du gNodeB transmis au SMF.",
    "params": {
     "SmContextUpdateData": {
      "n2SmInfoType": "PDU_RES_MOD_RSP"
     }
    }
   },
   {
    "id": "e17",
    "from": "SMF",
    "to": "UPF_E",
    "msg": "PFCP SESSION MODIFICATION REQUEST (tunnel descendant)",
    "iface": "N4 (PFCP)",
    "proto": "PFCP",
    "stack": "UDP 8805 / PFCP (TS 29.244)",
    "desc": "Le classificateur connaît le gNodeB : la session est complète.",
    "params": {
     "PFCP": {
      "Update FAR 3 (descendant)": "Outer header creation : GTP-U 172.22.0.23 / 0x00000001"
     }
    }
   },
   {
    "id": "e18",
    "from": "SMF",
    "to": "NEF",
    "msg": "Nsmf_EventExposure_Notify (UP_PATH_CH)",
    "iface": "N29 (Nsmf)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TCP — SBI (JSON)",
    "desc": "Le chemin a changé : le SMF prévient la NEF, qui transmet à l'AF. L'application sait que les automates de l'usine sortent désormais chez elle (et peut, par exemple, transférer leur contexte).",
    "params": {
     "EventNotification": {
      "event": "UP_PATH_CH",
      "dnaiChgType": "PERMANENT",
      "sourceDnai": "(aucune : ancre centrale)",
      "targetDnai": "usine-nord",
      "ueIpv4Addr": "192.168.100.2"
     }
    }
   },
   {
    "id": "e19",
    "from": "NEF",
    "to": "AF",
    "msg": "Nnef_TrafficInfluence_Notify (UP_PATH_CHANGE)",
    "iface": "N33 (Nnef)",
    "proto": "HTTP2",
    "stack": "HTTP/2 / TCP — SBI (JSON)",
    "desc": "Notification relayée à la plateforme MEC.",
    "params": {
     "EventNotification": {
      "afTransId": "1",
      "dnaiChgType": "PERMANENT",
      "targetDnai": "usine-nord",
      "ueIpv4Addr": "192.168.100.2"
     }
    }
   },
   {
    "id": "e20",
    "from": "UE",
    "to": "APP_E",
    "msg": "Boucle de commande — détour par le cœur central",
    "iface": "NR-Uu ↔ N3 ↔ N9 ↔ N6 ↔ lien du site",
    "proto": "GTPU",
    "stack": "IP / GTP-U / UDP 2152",
    "path": [
     "UE",
     "GNB",
     "UPF_E",
     "WAN",
     "UPF_C",
     "WAN",
     "APP_E"
    ],
    "desc": "Trajet des consignes de la ligne 3 vers l'application de contrôle, relevé lundi.",
    "params": {
     "Classificateur du site": {
      "Destination": "172.22.0.61",
      "PDR appliqué": "2 (sans filtre) → N9 vers 172.22.0.8"
     },
     "Mesure (sonde de la ligne 3)": {
      "aller-retour médian": "47 ms",
      "99e centile": "58 ms",
      "consignes hors budget (10 ms)": "100 %"
     }
    }
   },
   {
    "id": "e21",
    "from": "UPF_E",
    "to": "UPF_E",
    "msg": "UPF du site : compteurs des règles de la session",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Relevé fait par l'exploitant sur l'UPF du site (compteurs d'usage par PDR).",
    "params": {
     "PDR 1 (filtre de l'application, sortie locale)": {
      "paquets depuis lundi": "0"
     },
     "PDR 2 (sans filtre, vers N9)": {
      "paquets depuis lundi": "31 412 880"
     },
     "Avant samedi (même relevé)": {
      "PDR 1": "≈ 99 % des paquets",
      "PDR 2": "≈ 1 %"
     }
    }
   },
   {
    "id": "e22",
    "from": "AF",
    "to": "AF",
    "msg": "Plateforme MEC : inventaire de l'application de contrôle",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Historique de déploiement de l'application, côté usine.",
    "params": {
     "controle-robots": {
      "jusqu'à samedi": "serveur srv-ligne-a — 172.22.0.71",
      "depuis samedi 14 h": "serveur srv-ligne-b — 172.22.0.61",
      "souscription d'influence de trafic (NEF)": "créée l'an dernier, jamais modifiée"
     }
    }
   },
   {
    "id": "e23",
    "from": "AF",
    "to": "AF",
    "msg": "Supervision : alertes en cours",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "État des alertes de la supervision edge.",
    "params": {
     "BoucleUsineHorsBudget": "active depuis lundi 06:02",
     "UPFSiteAbsent, LienSiteCoupe": "inactives",
     "Lien site ↔ cœur central": "22 ms aller-retour, normal"
    }
   }
  ]
 },
 {
  "id": "tp-38-itn-certificat",
  "workflowId": "5g-itn-n32",
  "level": "Avancé",
  "title": "TP 38 — Depuis lundi matin, nos abonnés qui arrivent chez notre partenaire 999-70 n'ont plus de service",
  "mission": "Vous êtes à la supervision de l'itinérance de l'opérateur 001-01. Depuis lundi 07 h, le service client reçoit des appels d'abonnés qui atterrissent dans le pays de notre partenaire 999-70 : leur téléphone affiche « pas de service » ou « réseau non disponible ». Curieusement, les abonnés arrivés là-bas la semaine dernière continuent de naviguer. Le partenaire affirme n'avoir rien changé ; chez nous, seule une opération de sécurité a eu lieu vendredi. Rejouez l'ouverture de N32 et l'enregistrement d'un abonné tels qu'ils se passent aujourd'hui, et trouvez ce qui bloque.",
  "questions": [
   {
    "type": "step",
    "q": "À quelle étape le défaut se manifeste-t-il ?",
    "points": 25
   },
   {
    "q": "Quel constat explique les refus des nouveaux arrivants ?",
    "options": [
     "La radio du partenaire est saturée à l'aéroport",
     "N32 ne s'établit plus : le SEPP du partenaire refuse le certificat de notre SEPP, si bien qu'aucune requête (authentification, profil) ne peut plus atteindre notre réseau",
     "Notre UDM a perdu les clés de nos abonnés : l'authentification échoue",
     "Le partenaire a retiré notre PLMN de sa liste d'accès (cause 11)"
    ],
    "points": 25
   },
   {
    "q": "Quelle est l'origine du problème ?",
    "options": [
     "Le partenaire a changé son autorité de certification sans nous prévenir",
     "Nous avons renouvelé le certificat de notre SEPP sous une nouvelle autorité (CA Nominal 2027) que le partenaire ne connaît pas ; il est présenté depuis le redémarrage de lundi matin",
     "Le certificat de notre SEPP a expiré pendant le week-end",
     "L'IPX bloque le port N32-f depuis lundi"
    ],
    "points": 25
   },
   {
    "q": "Quelle action corrective proposez-vous ?",
    "options": [
     "Passer N32 en HTTP clair le temps de régler l'affaire",
     "Demander au partenaire de désactiver la vérification des certificats",
     "Remettre tout de suite l'ancien certificat sur notre SEPP, puis faire ajouter la nouvelle autorité chez chaque partenaire avant de basculer (période de recouvrement), avec une procédure de changement partagée et une supervision de N32 par partenaire",
     "Redémarrer le SEPP du partenaire"
    ],
    "points": 25
   }
  ],
  "hints": [
   "Les abonnés déjà sur place naviguent, les nouveaux sont refusés : qu'est-ce qui sert à l'enregistrement mais pas aux données ?",
   "Comparez l'émetteur du certificat présenté par notre SEPP et les autorités en lesquelles le SEPP du partenaire a confiance."
  ],
  "integre": true,
  "steps": [
   {
    "id": "e1",
    "from": "VSEPP",
    "to": "HSEPP",
    "msg": "TLS 1.3 ClientHello (SNI sepp.5gc.mnc001.mcc001.3gppnetwork.org, ALPN h2)",
    "iface": "N32-c (IPX)",
    "proto": "TLS",
    "stack": "TCP 7778 / TLS 1.3",
    "path": [
     "VSEPP",
     "IPX",
     "HSEPP"
    ],
    "desc": "Le SEPP visité ouvre N32-c vers le SEPP nominal. Le nom demandé (SNI) est le nom 3GPP du SEPP : c'est lui que le certificat doit porter.",
    "params": {
     "TLS": {
      "Version": "1.3",
      "SNI": "sepp.5gc.mnc001.mcc001.3gppnetwork.org",
      "ALPN": "h2, http/1.1"
     }
    }
   },
   {
    "id": "e2",
    "from": "HSEPP",
    "to": "VSEPP",
    "msg": "ServerHello, Certificate, CertificateRequest",
    "iface": "N32-c (IPX)",
    "proto": "TLS",
    "stack": "TLS 1.3",
    "path": [
     "HSEPP",
     "IPX",
     "VSEPP"
    ],
    "desc": "Le SEPP nominal présente son certificat et demande celui du SEPP visité (TLS mutuel : verify_client).",
    "params": {
     "Certificat du SEPP nominal": {
      "Sujet": "O = CoreNet Nominal 001-01, CN = sepp.5gc.mnc001.mcc001.3gppnetwork.org",
      "subjectAltName": "DNS:sepp.5gc.mnc001.mcc001.3gppnetwork.org",
      "Émetteur": "CA Nominal 2027",
      "Suite retenue": "TLS_AES_256_GCM_SHA384",
      "Validité": "du vendredi au 31/12/2027"
     }
    }
   },
   {
    "id": "e3",
    "from": "VSEPP",
    "to": "VSEPP",
    "msg": "SEPP visité : vérification du certificat du SEPP nominal",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Contrôle du certificat présenté pendant la poignée de main TLS (extrait du journal du SEPP visité, transmis par le partenaire).",
    "params": {
     "Contrôles": {
      "Nom = SNI demandé (sepp.5gc.mnc001.mcc001.3gppnetwork.org)": "✔",
      "Validité": "jusqu'en 2027 ✔",
      "Chaîne jusqu'à une autorité de confiance": "✘"
     },
     "Autorités de confiance du SEPP visité": "CA IPX CoreNet",
     "Journal v_sepp": "SSL peer certificate or SSH remote key was not OK (60): server certificate verification failed. CAfile: ca-ipx.crt",
     "Puis": "« Retry establishment with Peer SEPP » toutes les 11 s depuis lundi 06:58"
    }
   },
   {
    "id": "e4",
    "from": "UE",
    "to": "VAMF",
    "msg": "REGISTRATION REQUEST (SUCI)",
    "iface": "NR-Uu / N2",
    "proto": "NAS-5GMM",
    "stack": "RRC / NGAP / 5GMM (TS 24.501)",
    "path": [
     "UE",
     "GNB",
     "VAMF"
    ],
    "desc": "Un abonné arrive à l'aéroport et allume son téléphone.",
    "params": {
     "NAS-5GMM": {
      "5GS mobile identity": "suci-0-001-01-0000-0-0-…",
      "PLMN nominal": "001-01"
     }
    }
   },
   {
    "id": "e5",
    "from": "VAMF",
    "to": "VAMF",
    "msg": "AMF visitée : réseau nominal injoignable",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "L'AMF du partenaire n'obtient pas l'authentification.",
    "params": {
     "Journal v_amf": "HTTP response error [500]"
    }
   },
   {
    "id": "e6",
    "from": "VAMF",
    "to": "UE",
    "msg": "REGISTRATION REJECT — cause #9 (UE identity cannot be derived by the network)",
    "iface": "N2 / NR-Uu",
    "proto": "NAS-5GMM",
    "stack": "RRC / NGAP / 5GMM (TS 24.501)",
    "path": [
     "VAMF",
     "GNB",
     "UE"
    ],
    "desc": "Refus transmis à l'abonné.",
    "params": {
     "NAS-5GMM": {
      "5GMM cause": "#9"
     },
     "Statistiques du partenaire depuis lundi 07 h": {
      "refus cause 9, abonnés 001-01": "1 874",
      "refus, abonnés des autres pays": "0"
     }
    }
   },
   {
    "id": "e7",
    "from": "SONDE",
    "to": "SONDE",
    "msg": "Supervision : état de l'itinérance avec 999-70",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Tableau de bord de la supervision de l'itinérance.",
    "params": {
     "Sessions des abonnés déjà sur place (Home Routed)": "trafic normal, 0 perte",
     "itin_sepp_joignable (SEPP du partenaire)": "1",
     "itin_n32_etabli": "0 depuis lundi 06:58",
     "Alertes": "N32NonEtabli, N32CertificatRefuse (critiques), RefusItinerance cause 9"
    }
   },
   {
    "id": "e8",
    "from": "HSEPP",
    "to": "HSEPP",
    "msg": "SEPP nominal : journal des changements",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Registre des opérations de notre côté.",
    "params": {
     "Vendredi 18 h": "renouvellement des certificats des fonctions exposées : nouvelle autorité interne « CA Nominal 2027 »",
     "Lundi 06:55": "redémarrage du SEPP (correctif de sécurité) : il présente désormais le nouveau certificat",
     "Partenaires prévenus": "non (procédure en cours de rédaction)"
    }
   }
  ]
 },
 {
  "id": "tp-39-sms-garde",
  "workflowId": "5g-srv-sms-ims",
  "level": "Avancé",
  "title": "TP 39 — Depuis la mise à jour de samedi, les SMS d'alerte n'arrivent plus aux abonnés des zones rurales",
  "mission": "Vous êtes à l'exploitation du banc de services d'un opérateur. Une coopérative agricole envoie par SMS des alertes météo à ses membres, depuis le numéro 22670000001. Depuis samedi, les membres des villages signalent qu'ils ne reçoivent plus rien ; en ville, tout arrive. La coopérative précise que sa plateforme d'envoi « reçoit beaucoup de SMS du réseau » depuis samedi, que personne ne lit. Côté réseau, la seule opération du week-end est une mise à jour du SMSC adapté. Rejouez l'envoi d'une alerte à un membre (22670000002) dont le téléphone perd la couverture quelques dizaines de secondes, comme souvent au village, et trouvez ce qui se passe.",
  "questions": [
   {
    "type": "step",
    "q": "À quelle étape le défaut se manifeste-t-il ?",
    "points": 25
   },
   {
    "q": "Quel constat explique que les membres des villages ne reçoivent plus les alertes ?",
    "options": [
     "Les alertes n'atteignent plus le SMSC : l'iFC du S-CSCF ne les lui confie plus",
     "Le SMSC stocke bien les alertes, mais les efface 24 s après leur arrivée : un membre hors couverture plus de 24 s ne les reçoit jamais, et les avis de non-remise partent vers la plateforme, où personne ne les lit",
     "PyHSS ne trouve plus le S-CSCF des abonnés des villages (LIR en échec)",
     "Les téléphones des villages n'annoncent plus la capacité SMS sur IP (+g.3gpp.smsip)"
    ],
    "points": 25
   },
   {
    "q": "Quelle est l'origine du problème ?",
    "options": [
     "Le relais radio des villages a été changé samedi : la couverture s'est dégradée",
     "Le SMSC d'origine de docker_open5gs a été remis en service par erreur",
     "La garde a été écrite « 24 » en pensant à des heures, alors que le SMSC la lit en secondes : elle est passée de 86 400 s à 24 s",
     "La base du SMSC est pleine : les nouveaux SMS chassent les anciens"
    ],
    "points": 25
   },
   {
    "q": "Quelle action corrective proposez-vous ?",
    "options": [
     "Remettre SMS_GARDE à 86400 s (ou davantage pour des abonnés souvent hors couverture), écrire l'unité dans le nom ou le commentaire du réglage, vérifier le journal de démarrage à chaque mise à jour, superviser le taux d'expiration, et renvoyer les alertes encore utiles",
     "Allonger l'intervalle entre les essais à 300 s dès le premier essai",
     "Demander aux membres de rester sous couverture au moment des alertes",
     "Désactiver les avis de non-remise, qui encombrent la plateforme"
    ],
    "points": 25
   }
  ],
  "hints": [
   "En ville tout arrive : qu'est-ce qui distingue un membre du village au moment où son alerte est traitée ?",
   "Comparez l'heure d'arrivée et la date limite (valid) d'un SMS dans la base, puis la valeur de garde lue par le SMSC au démarrage."
  ],
  "integre": true,
  "steps": [
   {
    "id": "e1",
    "from": "UE_A",
    "to": "PCSCF",
    "msg": "SIP MESSAGE [RP-DATA (SMS-SUBMIT)]",
    "iface": "Gm (SIP) sur PDU Session ims",
    "proto": "SIP",
    "stack": "SIP / UDP",
    "path": [
     "UE_A",
     "GNB",
     "UPF",
     "PCSCF"
    ],
    "desc": "L'usager de A envoie un SMS. Le téléphone le place dans une requête SIP MESSAGE adressée au numéro du centre de messages ; le corps est binaire : couche RP (TS 24.011), qui contient la TPDU (TS 23.040).",
    "params": {
     "SIP": {
      "Request-Line": "MESSAGE sip:22670000999@ims.mnc001.mcc001.3gppnetwork.org SIP/2.0",
      "Content-Type": "application/vnd.3gpp.sms",
      "Corps (51 octets)": "00 b5 00 07 91 22 76 00 00 99 f9 27 11 23 0b 91 …"
     },
     "RP": {
      "RP-Message Type": "RP-DATA (UE → réseau)",
      "RP-Message Reference": "181",
      "RP-Destination Address": "22670000999 (centre de messages)"
     },
     "TPDU": {
      "TP-MTI": "SMS-SUBMIT",
      "TP-MR": "35",
      "TP-DA": "22670000002",
      "TP-DCS": "0x00 (alphabet GSM 7 bits)",
      "TP-UD": "« Alerte meteo : fortes pluies cette nuit, mettez les recoltes a l'abri. Cooperative » (79 caractères)"
     },
     "État de B": "désenregistré depuis 1,2 s (REGISTER Expires: 0)"
    },
    "dt": 0
   },
   {
    "id": "e2",
    "from": "PCSCF",
    "to": "SCSCF",
    "msg": "SIP MESSAGE",
    "iface": "Mw",
    "proto": "SIP",
    "stack": "SIP / UDP",
    "desc": "Le P-CSCF relaie la requête vers le S-CSCF de A, comme toute requête de l'abonné.",
    "params": {
     "SIP": {
      "Request-Line": "MESSAGE sip:22670000999@ims.mnc001.mcc001.3gppnetwork.org SIP/2.0",
      "P-Asserted-Identity": "<sip:22670000001@ims.mnc001.mcc001.3gppnetwork.org>"
     }
    },
    "dt": 2
   },
   {
    "id": "e3",
    "from": "SCSCF",
    "to": "SCSCF",
    "msg": "S-CSCF : iFC du profil de A → SMSC",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Le S-CSCF évalue les critères de filtrage initiaux (iFC) du profil de A, téléchargé du HSS à l'enregistrement : un MESSAGE dont le type est application/vnd.3gpp.sms part vers le serveur d'application SMS.",
    "params": {
     "iFC (profil IMS de A)": {
      "Méthode": "MESSAGE",
      "Content-Type": "application/vnd.3gpp.sms",
      "Serveur d'application": "sip:smsc.ims.mnc001.mcc001.3gppnetwork.org (enregistrement DNS SRV, port 7090)",
      "Si le SMSC ne répond pas": "SESSION_CONTINUED"
     }
    },
    "dt": 1
   },
   {
    "id": "e4",
    "from": "SCSCF",
    "to": "SMSC",
    "msg": "SIP MESSAGE",
    "iface": "ISC",
    "proto": "SIP",
    "stack": "SIP / UDP",
    "desc": "Le SMS arrive au centre de messages.",
    "params": {
     "SIP": {
      "Request-Line": "MESSAGE sip:22670000999@ims.mnc001.mcc001.3gppnetwork.org SIP/2.0",
      "Destination": "172.22.0.33:7090"
     }
    },
    "dt": 2
   },
   {
    "id": "e5",
    "from": "SMSC",
    "to": "UE_A",
    "msg": "SIP 202 Accepted",
    "iface": "ISC / Mw / Gm",
    "proto": "SIP",
    "stack": "SIP / UDP",
    "path": [
     "SMSC",
     "SCSCF",
     "PCSCF",
     "UPF",
     "GNB",
     "UE_A"
    ],
    "desc": "Le SMSC accepte la requête SIP. 202 signifie « reçu, traitement à suivre » : ce n'est pas encore l'accusé du SMS (il viendra par un RP-ACK). Mesuré : 6 ms entre l'envoi du MESSAGE et la réception du 202.",
    "params": {
     "SIP": {
      "Status-Line": "SIP/2.0 202 Accepted",
      "CSeq": "1 MESSAGE"
     }
    },
    "dt": 1
   },
   {
    "id": "e6",
    "from": "SMSC",
    "to": "SMSC",
    "msg": "SMSC : SMS stocké, premier essai immédiat",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Le SMSC adapté inscrit le SMS dans sa base avec sa date limite de garde, puis lance tout de suite le premier essai de remise (le SMSC d'origine attendait le passage suivant de son minuteur de 30 s).",
    "params": {
     "Journal smsc_local": {
      "1": "CoreNet : SMS 10 de 22670000001 pour 22670000002 stocké (garde 24 s)",
      "2": "CoreNet : essai 1 pour le SMS 10 vers 22670000002, suivant dans 10 s"
     },
     "Table messages (MySQL)": {
      "valid": "date_add(now(), interval 24 second)",
      "Essais": "0"
     }
    },
    "dt": 1
   },
   {
    "id": "e7",
    "from": "SMSC",
    "to": "UE_A",
    "msg": "SIP MESSAGE [RP-ACK]",
    "iface": "Ma / Mw / Gm",
    "proto": "SIP",
    "stack": "SIP / UDP",
    "path": [
     "SMSC",
     "ICSCF",
     "SCSCF",
     "PCSCF",
     "UPF",
     "GNB",
     "UE_A"
    ],
    "desc": "Accusé de la couche RP : le SMSC a pris le SMS en charge. Le téléphone de A affiche « Message envoyé ». Cela ne dit rien de la remise à B. Mesuré : 26 ms après l'envoi (dont 16 ms dans l'I-CSCF, qui cherche le S-CSCF de A au HSS).",
    "params": {
     "SIP": {
      "Request-Line": "MESSAGE sip:22670000001@ims.mnc001.mcc001.3gppnetwork.org SIP/2.0",
      "From": "<sip:22670000999@ims.mnc001.mcc001.3gppnetwork.org>",
      "Content-Type": "application/vnd.3gpp.sms",
      "Corps (13 octets)": "03 95 41 09 01 00 62 21 32 71 02 82 00"
     },
     "RP": {
      "RP-Message Type": "RP-ACK (réseau → UE)",
      "RP-Message Reference": "149 (celle du RP-DATA de A)",
      "RP-User Data": "SMS-SUBMIT-REPORT, horodatage du centre 2026-12-23 17:20:28"
     }
    },
    "dt": 1
   },
   {
    "id": "e8",
    "from": "UE_A",
    "to": "SMSC",
    "msg": "SIP 200 OK",
    "iface": "Gm / Mw / Ma",
    "proto": "SIP",
    "stack": "SIP / UDP",
    "path": [
     "UE_A",
     "GNB",
     "UPF",
     "PCSCF",
     "SCSCF",
     "ICSCF",
     "SMSC"
    ],
    "desc": "Le terminal de A accepte le MESSAGE qui porte l'accusé.",
    "params": {
     "SIP": {
      "Status-Line": "SIP/2.0 200 OK",
      "CSeq": "10 MESSAGE"
     }
    },
    "dt": 3
   },
   {
    "id": "e9",
    "from": "SMSC",
    "to": "ICSCF",
    "msg": "SIP SUBSCRIBE (Event: reg) pour B",
    "iface": "Ma (SIP)",
    "proto": "SIP",
    "stack": "SIP / UDP",
    "desc": "Le SMSC ne connaît pas encore de contact pour B : il s'abonne à son état d'enregistrement (RFC 3680). Le S-CSCF de B lui répondra par un NOTIFY qui liste ses contacts et leurs capacités.",
    "params": {
     "SIP": {
      "Request-Line": "SUBSCRIBE sip:22670000002@ims.mnc001.mcc001.3gppnetwork.org SIP/2.0",
      "Event": "reg",
      "P-Asserted-Identity": "sip:22670000002@ims.mnc001.mcc001.3gppnetwork.org",
      "Expires": "3600",
      "CSeq": "10 SUBSCRIBE"
     }
    },
    "dt": 1
   },
   {
    "id": "e10",
    "from": "ICSCF",
    "to": "SCSCF",
    "msg": "SIP SUBSCRIBE",
    "iface": "Mw",
    "proto": "SIP",
    "stack": "SIP / UDP",
    "desc": "L'I-CSCF a trouvé le S-CSCF qui sert B (requête Cx LIR au HSS, comme pour le MESSAGE plus bas) et lui transmet l'abonnement.",
    "params": {
     "SIP": {
      "Request-Line": "SUBSCRIBE sip:22670000002@ims.mnc001.mcc001.3gppnetwork.org SIP/2.0",
      "Event": "reg"
     }
    },
    "dt": 19
   },
   {
    "id": "e11",
    "from": "SCSCF",
    "to": "SMSC",
    "msg": "SIP 200 Subscription to REG saved",
    "iface": "Mw / Ma",
    "proto": "SIP",
    "stack": "SIP / UDP",
    "path": [
     "SCSCF",
     "ICSCF",
     "SMSC"
    ],
    "desc": "Le S-CSCF enregistre l'abonnement.",
    "params": {
     "SIP": {
      "Status-Line": "SIP/2.0 200 Subscription to REG saved",
      "CSeq": "10 SUBSCRIBE"
     }
    },
    "dt": 1
   },
   {
    "id": "e12",
    "from": "SCSCF",
    "to": "SMSC",
    "msg": "SIP NOTIFY (reg : B non enregistré)",
    "iface": "ISC",
    "proto": "SIP",
    "stack": "SIP / UDP",
    "desc": "Premier NOTIFY : B n'est pas enregistré. Aucun contact : le SMS reste en base. Le SMSC d'origine s'arrêtait là, et le S-CSCF n'envoyait plus rien au retour de B.",
    "params": {
     "SIP": {
      "Request-Line": "NOTIFY sip:smsc.ims.mnc001.mcc001.3gppnetwork.org SIP/2.0",
      "Event": "reg",
      "Subscription-State": "active;expires=3600"
     },
     "Corps (461 octets)": {
      "reginfo": "version 4, state full",
      "registration sip:22670000002@ims.mnc001.mcc001.3gppnetwork.org": "terminated, sans contact",
      "registration tel:22670000002": "terminated"
     },
     "Journal smsc_local": "CoreNet : NOTIFY reg pour 22670000002 (active;expires=3600), résultat -1"
    },
    "dt": 3
   },
   {
    "id": "e13",
    "from": "SMSC",
    "to": "SCSCF",
    "msg": "SIP 202 Accepted (NOTIFY)",
    "iface": "ISC",
    "proto": "SIP",
    "stack": "SIP / UDP",
    "desc": "Le SMSC accuse réception du NOTIFY.",
    "params": {
     "SIP": {
      "Status-Line": "SIP/2.0 202 Accepted",
      "CSeq": "13 NOTIFY"
     }
    },
    "dt": 1
   },
   {
    "id": "e14",
    "from": "SMSC",
    "to": "SMSC",
    "msg": "SMSC : aucun contact, essais espacés",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Le SMS reste en base. Le SMSC adapté réessaie à intervalles doublés, plafonnés à SMS_ATTENTE_MAX, et reprend à chaque essai un nouvel abonnement à l'état de B : le premier NOTIFY de chaque abonnement donne l'état courant.",
    "params": {
     "Journal smsc_local": {
      "1": "CoreNet : 22670000002 : aucun contact connu, abonnement à son état d'enregistrement",
      "2": "CoreNet : essai 2 dans 20 s, essai 3 dans 40 s…"
     },
     "Réglages": {
      "SMS_INTERVALLE": "10 s",
      "SMS_ATTENTE_MAX": "300 s"
     },
     "SMSC d'origine, dans ce cas": "« Dropping SMS … after 2 retries » vers 90 s, sans avis à A"
    },
    "dt": 2
   },
   {
    "id": "e15",
    "from": "SMSC",
    "to": "SCSCF",
    "msg": "SIP SUBSCRIBE (reg) — essai suivant",
    "iface": "Ma / Mw",
    "proto": "SIP",
    "stack": "SIP / UDP",
    "path": [
     "SMSC",
     "ICSCF",
     "SCSCF"
    ],
    "desc": "18 s plus tard, nouvel essai : nouvel abonnement (CSeq 12), même réponse tant que B est absent (NOTIFY sans contact). Le suivant part 20 s après (CSeq 13).",
    "params": {
     "SIP": {
      "Request-Line": "SUBSCRIBE sip:22670000002@ims.mnc001.mcc001.3gppnetwork.org SIP/2.0",
      "Event": "reg",
      "CSeq": "12 SUBSCRIBE"
     },
     "NOTIFY reçu": "reginfo version 5 : terminated, sans contact (résultat -1)"
    },
    "dt": 18250
   },
   {
    "id": "e16",
    "from": "SMSC",
    "to": "SMSC",
    "msg": "SMSC : SMS 10 expiré, effacé de la base",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Passage du minuteur du SMSC (extrait du journal smsc_local, transmis par l'exploitation).",
    "params": {
     "Journal smsc_local": {
      "1": "CoreNet : SMS 10 pour 22670000002 expiré (garde 24 s), avis à 22670000001",
      "2": "CoreNet : SMS 10 supprimé"
     },
     "Table messages": {
      "inserted": "17:21:31",
      "valid": "17:21:55",
      "Essais": "2"
     }
    },
    "dt": 5750
   },
   {
    "id": "e17",
    "from": "SMSC",
    "to": "UE_A",
    "msg": "SIP MESSAGE [RP-DATA (SMS-DELIVER) : avis de non-remise]",
    "iface": "Ma / Mw / Gm",
    "proto": "SIP",
    "stack": "SIP / UDP",
    "path": [
     "SMSC",
     "ICSCF",
     "SCSCF",
     "PCSCF",
     "UPF",
     "GNB",
     "UE_A"
    ],
    "desc": "Le SMSC prévient l'expéditeur, ici la plateforme de la coopérative.",
    "params": {
     "TPDU": {
      "TP-MTI": "SMS-DELIVER",
      "TP-OA": "22670000999 (centre de messages)",
      "TP-DCS": "0x08 (UCS-2)",
      "TP-UD": "« Votre SMS pour 22670000002 n'a pas été remis : délai de garde dépassé. »"
     },
     "Plateforme de la coopérative": "avis reçus et classés « réponses des abonnés », non lus"
    },
    "dt": 1
   },
   {
    "id": "e18",
    "from": "UE_B",
    "to": "SCSCF",
    "msg": "SIP REGISTER (B de retour, +g.3gpp.smsip)",
    "iface": "Gm / Mw",
    "proto": "SIP",
    "stack": "SIP / UDP",
    "path": [
     "UE_B",
     "GNB",
     "UPF",
     "PCSCF",
     "ICSCF",
     "SCSCF"
    ],
    "desc": "Le membre retrouve la couverture 35 s après l'envoi, et se réenregistre.",
    "params": {
     "SIP": {
      "Contact": "<sip:001011234567896@192.168.101.2:5060>;expires=600;+g.3gpp.smsip",
      "Résultat": "401 puis 200 OK"
     },
     "SMS en attente pour 22670000002": "aucun"
    },
    "dt": 10850
   },
   {
    "id": "e19",
    "from": "SMSC",
    "to": "SMSC",
    "msg": "SMSC : statistiques depuis samedi",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Requête de l'exploitation sur la base et le journal du SMSC.",
    "params": {
     "SMS de la coopérative depuis samedi": {
      "remis au premier essai (abonnés joignables)": "3 112, en 0,1 à 0,3 s",
      "remis après une absence": "9 (absences de moins de 24 s)",
      "expirés": "2 486"
     },
     "Semaine précédente": {
      "expirés": "4",
      "remis après une absence": "2 301 (jusqu'à 19 h après l'envoi)"
     },
     "Base du SMSC": "0 SMS en attente, 2 % d'espace utilisé"
    },
    "dt": 50
   },
   {
    "id": "e20",
    "from": "SMSC",
    "to": "SMSC",
    "msg": "SMSC : journal de démarrage et registre des changements",
    "iface": "Traitement interne",
    "proto": "INTERNAL",
    "desc": "Ce que l'équipe a changé samedi, et ce que le SMSC a lu au démarrage.",
    "params": {
     "Journal de démarrage (samedi 09:12)": {
      "1": "CoreNet : base smsc conservée (312 SMS en attente)",
      "2": "CoreNet : garde 24 s, intervalle 10 s (plafond 300 s), avis 1"
     },
     "Registre des changements, samedi 09:10": "mise à jour du fichier de déploiement du SMSC : réglages regroupés et commentés par l'équipe",
     "Extrait du fichier (smsc-local.yaml)": {
      "SMS_GARDE": "\"24\"   # garde : 24 h",
      "SMS_INTERVALLE": "\"10\"",
      "SMS_ATTENTE_MAX": "\"300\""
     },
     "Contrôle après la mise à jour": "SMS de test vers un téléphone du bureau : reçu en 0,2 s ✔"
    },
    "dt": 50
   }
  ]
 }
];

  /* =================================================================
   * MOTEUR
   * ================================================================= */
  const clone = (o) => JSON.parse(JSON.stringify(o));
  // Variantes d'un TP : valeurs par défaut, plus celles imposées par le TP. Les variantes choisies
  // par l'utilisateur n'interviennent pas : la trace est la même chez l'élève et à la correction.
  function variantesDe(tp) {
    const v = {};
    Object.keys((SIM && SIM.variantes) || {}).forEach((g) => { v[g] = SIM.variantes[g].defaut; });
    return Object.assign(v, (tp && tp.variantes) || {});
  }
  const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
  function fusion(cible, src) {
    Object.keys(src || {}).forEach((k) => {
      if (isObj(src[k]) && isObj(cible[k])) fusion(cible[k], src[k]);
      else cible[k] = clone(src[k]);
    });
    return cible;
  }

  // Applique la panne d'un TP à la trace (déjà résolue : variantes appliquées)
  function construire(tp, steps) {
    // TP personnalisé (injecteur de pannes) ou TP intégré du paquet élève : trace déjà fabriquée
    if (tp.steps) { const t = clone(tp.steps); t.forEach((s) => { delete s.note; }); return t; }
    let out = [];
    
    return out;
  }
  

  // Ordre mélangé reproductible (graine texte)
  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function ordre(n, graine) {
    let a = hash(String(graine)) || 1;
    const rnd = () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const r = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; }
    return r;
  }

  const PENALITE_INDICE = 5;   // points (sur 100) retirés par indice consulté

  // Rapport de l'élève : réponses repérées par l'index d'origine des options
  function rapport(o) {
    const tp = o.tp;
    return {
      app: 'CoreNet Lab', kind: 'rapport-tp', version: 1, edition: o.edition || '',
      tp: { id: tp.id, title: tp.title, workflowId: tp.workflowId },
      eleve: o.eleve || '', classe: o.classe || '',
      debut: new Date(o.debut).toISOString(), fin: new Date(o.fin).toISOString(),
      dureeMin: Math.max(0, Math.round((o.fin - o.debut) / 60000)),
      reponses: tp.questions.map((q, i) => {
        const v = o.reponses[i];
        if (q.type === 'step') return { q: q.q, type: 'step', valeur: v == null ? null : v, texte: v == null ? '' : `Étape ${v + 1} — ${o.steps[v] ? o.steps[v].msg : '?'}` };
        if (q.type === 'config') { const vc = v == null ? null : verifierConfig(tp, v); return { q: q.q, type: 'config', valeur: vc ? vc.config : null, texte: vc ? vc.texte : '' }; }
        return { q: q.q, type: 'qcm', valeur: v == null ? null : v, texte: v == null ? '' : q.options[v] };
      }),
      analyse: o.analyse || '',
      indices: o.indices || 0,
      etapesConsultees: o.vus ? o.vus.length : 0,
      etapesTotal: o.steps.length,
      variantes: o.variantes || {},
    };
  }

  

  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dateFr = (iso) => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }); };

  // Rapport imprimable autonome. resultat (facultatif) = sortie de noter()
  function rapportHTML(rap, opts) {
    const o = opts || {};
    const res = o.resultat;
    const lignes = rap.reponses.map((r, i) => {
      const d = res ? res.details[i] : null;
      return `<tr><td>${i + 1}</td><td>${esc(r.q)}</td><td>${esc(r.texte || '(sans réponse)')}</td>` +
        (d ? `<td class="${d.ok ? 'ok' : 'ko'}">${d.ok ? '✔' : '✘'} ${d.points} / ${d.max}</td><td>${esc(d.ok ? '' : d.attendu)}</td>` : '') + '</tr>';
    }).join('');
    const tete = res ? '<th>#</th><th>Question</th><th>Réponse</th><th>Points</th><th>Réponse attendue</th>' : '<th>#</th><th>Question</th><th>Réponse</th>';
    const note = res ? `<div class="note">Note : <b>${String(res.note20).replace('.', ',')} / 20</b> <span>(${res.total} / ${res.max} points${res.penalite ? `, indices : −${res.penalite}` : ''})</span></div>` : '';
    const rca = res && res.rca ? `<h2>Corrigé — cause racine</h2><p>${esc(res.rca)}</p>` : '';
    return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Rapport — ${esc(rap.tp.title)} — ${esc(rap.eleve)}</title>
<style>
body{font:14px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;color:#111;max-width:900px;margin:24px auto;padding:0 20px}
h1{font-size:20px;margin:0 0 4px}h2{font-size:15px;margin:22px 0 8px;border-bottom:1px solid #ccc;padding-bottom:4px}
.meta{color:#444;margin-bottom:12px}.meta b{color:#111}table{border-collapse:collapse;width:100%}
td,th{border:1px solid #bbb;padding:6px 8px;text-align:left;vertical-align:top}th{background:#eef2f7}
.ok{color:#0a7a32;white-space:nowrap}.ko{color:#b42318;white-space:nowrap}.note{font-size:18px;margin:14px 0;padding:10px 14px;border:2px solid #1f6feb;border-radius:8px}
.note span{font-size:13px;color:#555}.analyse{white-space:pre-wrap;border:1px solid #ccc;border-radius:6px;padding:10px;min-height:60px}
footer{margin-top:28px;font-size:12px;color:#666;border-top:1px solid #ccc;padding-top:6px}@media print{body{margin:0}}
</style></head><body>
<h1>Rapport de TP de dépannage — CoreNet Lab</h1>
<div class="meta"><b>${esc(rap.tp.title)}</b><br>Élève : <b>${esc(rap.eleve || '—')}</b>${rap.classe ? ` · Classe : <b>${esc(rap.classe)}</b>` : ''}<br>
Début : ${esc(dateFr(rap.debut))} · Fin : ${esc(dateFr(rap.fin))} · Durée : ${rap.dureeMin} min<br>
Étapes consultées : ${rap.etapesConsultees} / ${rap.etapesTotal} · Indices consultés : ${rap.indices}</div>
${note}
<h2>Réponses</h2><table><thead><tr>${tete}</tr></thead><tbody>${lignes}</tbody></table>
<h2>Analyse et diagnostic de l'élève</h2><div class="analyse">${esc(rap.analyse || '(non rédigée)')}</div>
${rca}
<footer>${esc(o.signature || '')}</footer>
</body></html>`;
  }

  /* Question « configuration » (TP du configurateur de trunks) : la configuration
   * proposée est reconstruite champ par champ, puis rejouée par CNLTrunks. Elle est
   * valide si l'appel de test aboutit (aucune anomalie bloquante), sans toucher aux
   * paramètres verrouillés et en modifiant au plus maxModifs paramètres. */
  function verifierConfig(tp, cfg) {
    const TK = global.CNLTrunks, c = tp && tp.configurateur;
    if (!TK || !c || !TK.CHAMPS[c.pile]) return null;
    const champs = TK.CHAMPS[c.pile];
    const net = (x) => {
      const o = {};
      champs.forEach((f) => {
        let v = x && typeof x === 'object' ? x[f.cle] : undefined;
        if (f.type === 'nombre') v = v === '' || v == null || !isFinite(+v) ? '' : Number(v);
        else if (f.type === 'oui-non') v = v === true;
        else if (f.type === 'codecs') v = Array.isArray(v) ? v.filter((k) => TK.CODECS.includes(k)) : [];
        else v = v == null ? '' : String(v).slice(0, 200);
        o[f.cle] = v;
      });
      return o;
    };
    const val = (f, v) => (f.type === 'oui-non' ? (v ? 'oui' : 'non') : f.type === 'codecs' ? v.join(', ') : String(v));
    const config = { A: net(cfg && cfg.A), B: net(cfg && cfg.B) };
    const modifs = [];
    ['A', 'B'].forEach((cote) => champs.forEach((f) => {
      const av = net(c[cote])[f.cle], ap = config[cote][f.cle];
      if (JSON.stringify(av) !== JSON.stringify(ap)) modifs.push({ cote, cle: f.cle, libelle: f.libelle, avant: val(f, av), apres: val(f, ap), interdit: (c.verrous || []).includes(cote + '.' + f.cle) });
    }));
    const g = TK.generer(c.pile, config.A, config.B);
    const essai = g.erreurs ? { ok: false, code: '—', titre: 'Configuration invalide', erreurs: g.erreurs }
      : { ok: g.resultat.ok && !g.resultat.anomalies.some((a) => a.niveau === 'erreur'), code: g.resultat.code, titre: g.resultat.titre };
    const max = c.maxModifs || 1;
    const interdits = modifs.filter((m) => m.interdit);
    const valide = essai.ok && modifs.length > 0 && modifs.length <= max && !interdits.length;
    const pl = (k) => (k > 1 ? 's' : '');
    const texte = `Appel de test : ${essai.code} ${essai.titre} · ${modifs.length} paramètre${pl(modifs.length)} modifié${pl(modifs.length)}` +
      (modifs.length ? ' : ' + modifs.map((m) => `${m.cote} · ${m.libelle} : ${m.avant} → ${m.apres}${m.interdit ? ' (verrouillé)' : ''}`).join(' ; ') : '') +
      (valide ? ' · configuration corrigée' : modifs.length > max ? ` · au plus ${max} paramètre${pl(max)} attendu${pl(max)}` : '');
    return { config, essai, modifs, max, interdits, valide, texte };
  }

  // Lecture d'un rapport JSON (contrôle minimal de forme)
  function lire(texte) {
    let r;
    try { r = JSON.parse(texte); } catch (e) { throw new Error('Fichier illisible : ce n\'est pas un rapport JSON.'); }
    if (!r || r.kind !== 'rapport-tp' || !r.tp || !Array.isArray(r.reponses)) throw new Error('Ce fichier n\'est pas un rapport de TP CoreNet Lab.');
    return r;
  }

  // TP personnalisés (fichiers de l'enseignant) : ajout ou remplacement, retrait
  function ajouter(tp) {
    const i = TPS.findIndex((t) => t.id === tp.id);
    if (i >= 0 && !TPS[i].perso) throw new Error('Identifiant de TP réservé.');
    if (i >= 0) TPS[i] = tp; else TPS.push(tp);
    return tp;
  }
  function retirer(id) { const i = TPS.findIndex((t) => t.id === id && t.perso); if (i >= 0) TPS.splice(i, 1); }

  const api = { liste: TPS, get: (id) => TPS.find((t) => t.id === id) || null, construire, variantesDe, ordre, rapport, verifierConfig, rapportHTML, lire, ajouter, retirer, PENALITE_INDICE };
  
  global.CNLTP = api;
})(typeof window !== 'undefined' ? window : globalThis);
