/* =====================================================================
 * CoreNet Lab — docs.js
 * Auteur : Hassami COMPAORE
 * Documentation intégrée (bouton 📖 Documentation, touche F1), par rubriques :
 *   1. Guide de l'utilisateur   (prise en main, call flows, TP, examen, fichiers)
 *   2. Méthode de dépannage     (lire une trace en échec, codes de cause)
 *   3. Aide-mémoire             (sigles, équipements, interfaces, protocoles,
 *                                catalogue des call flows : générés depuis SIM)
 *   3 bis. Interconnexion       (parcours Master / Ingénieur : dépannage, outils,
 *                                SIP, SIGTRAN, SS7 ; retiré du paquet Licence)
 *   4. Espace enseignant        (version enseignant seulement, retiré du paquet élève)
 *
 * Interface : CNLDocs = { groupes, chapitres }.
 * Chapitre : { id, groupe, titre, intro?, sections: [{ id, titre, html }] }.
 * Liens internes : <a href="#" data-doc="chapitre" data-sec="section">.
 * Règle pédagogique : aucune page ne désigne la panne d'un TP intégré.
 * ===================================================================== */
(function (global) {
  'use strict';
  const SIM = global.SIM || { workflows: [], topologies: {}, nodeInfo: {}, ifaceInfo: {} };

  const G_GUIDE = 'Guide de l\'utilisateur';
  const G_METHODE = 'Méthode de dépannage';
  const G_MEMO = 'Aide-mémoire';
  const G_PROF = 'Espace enseignant';
  const groupes = [G_GUIDE, G_METHODE, G_MEMO];

  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const kbd = (k) => `<kbd>${k}</kbd>`;
  const lien = (chap, sec, txt) => `<a href="#" data-doc="${chap}"${sec ? ` data-sec="${sec}"` : ''}>${txt}</a>`;
  const tableau = (tete, lignes) => `<table class="doc-table"><thead><tr>${tete.map((t) => `<th>${t}</th>`).join('')}</tr></thead><tbody>` +
    lignes.map((l) => `<tr>${l.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('') + '</tbody></table>';
  const note = (txt) => `<p class="doc-note">${txt}</p>`;

  /* ---------------- Figure : les zones de l'écran ---------------- */
  const FIG_ECRAN = `<figure class="doc-fig"><svg viewBox="0 0 660 360" width="660" font-family="system-ui, sans-serif" font-size="12" role="img" aria-label="Les zones de l'écran">
    <rect x="6" y="6" width="648" height="38" rx="6" fill="#16213a" stroke="#38bdf8"/>
    <text x="18" y="30" fill="#e2e8f0" font-weight="bold">① Barre supérieure</text>
    <text x="150" y="30" fill="#a9b8d3">Génération · Service / Workflow · Chrono d\'examen · Documentation · Thème</text>
    <rect x="6" y="52" width="150" height="250" rx="6" fill="#111a2e" stroke="#a78bfa"/>
    <text x="81" y="74" fill="#e2e8f0" font-weight="bold" text-anchor="middle">② Panneau latéral</text>
    <text x="81" y="96" fill="#a9b8d3" text-anchor="middle">Workflows</text>
    <text x="81" y="114" fill="#a9b8d3" text-anchor="middle">TP Dépannage</text>
    <text x="81" y="132" fill="#a9b8d3" text-anchor="middle">Fiches</text>
    <text x="81" y="150" fill="#a9b8d3" text-anchor="middle">Examen</text>
    <rect x="164" y="52" width="490" height="34" rx="6" fill="#111a2e" stroke="#64748b"/>
    <text x="176" y="74" fill="#e2e8f0" font-weight="bold">③ Titre, description du workflow, variantes</text>
    <rect x="164" y="94" width="300" height="100" rx="6" fill="#111a2e" stroke="#4ade80"/>
    <text x="314" y="140" fill="#e2e8f0" font-weight="bold" text-anchor="middle">④ Vue topologique</text>
    <text x="314" y="158" fill="#a9b8d3" text-anchor="middle">équipements, interfaces, chemin du message</text>
    <rect x="472" y="94" width="182" height="208" rx="6" fill="#111a2e" stroke="#fbbf24"/>
    <text x="563" y="190" fill="#e2e8f0" font-weight="bold" text-anchor="middle">⑤ Inspecteur</text>
    <text x="563" y="208" fill="#a9b8d3" text-anchor="middle">protocolaire</text>
    <rect x="164" y="202" width="300" height="100" rx="6" fill="#111a2e" stroke="#22d3ee"/>
    <text x="314" y="248" fill="#e2e8f0" font-weight="bold" text-anchor="middle">⑥ Diagramme de séquence</text>
    <text x="314" y="266" fill="#a9b8d3" text-anchor="middle">une flèche par message, cliquable</text>
    <rect x="164" y="310" width="490" height="22" rx="6" fill="#16213a" stroke="#38bdf8"/>
    <text x="176" y="325" fill="#e2e8f0" font-weight="bold">⑦ Lecteur : ⏮ ◀ ▶ ▶| · progression · vitesse</text>
    <rect x="6" y="338" width="648" height="18" rx="4" fill="#0b1220" stroke="#334155"/>
    <text x="18" y="351" fill="#a9b8d3" font-size="11">⑧ Barre d'état : version, messages de l'application, auteur</text>
  </svg></figure>`;

  /* =================================================================
   * 1. GUIDE DE L'UTILISATEUR
   * ================================================================= */
  const chapitres = [
    {
      id: 'prise-en-main', groupe: G_GUIDE, titre: 'Prise en main',
      intro: '<p>CoreNet Lab rejoue pas à pas les procédures de signalisation du cœur de réseau mobile (2G, 3G, 4G, 5G). Il fonctionne dans le navigateur, sans installation ni connexion Internet : ouvrez <code>index.html</code> dans Chrome, Edge ou Firefox.</p>',
      sections: [
        { id: 'ecran', titre: 'Les zones de l\'écran', html: FIG_ECRAN +
          '<ol><li><b>Barre supérieure</b> : choix de la génération et du service (workflow) ; pendant un examen, le chronomètre ; le bouton 📖 de cette documentation ; le thème clair / sombre.</li>' +
          '<li><b>Panneau latéral</b> : la liste des workflows, les TP de dépannage, les fiches des équipements et interfaces, l\'examen.</li>' +
          '<li><b>En-tête</b> : titre et description de la procédure ; s\'il en existe, le choix d\'une variante (par exemple la signalisation Nc en SIP-I ou en BICC).</li>' +
          '<li><b>Vue topologique</b> : les équipements du réseau et leurs interfaces. Le chemin du message en cours s\'allume ; un clic sur un équipement ouvre sa fiche.</li>' +
          '<li><b>Inspecteur protocolaire</b> : le message affiché, décodé couche par couche (paramètres et valeurs).</li>' +
          '<li><b>Diagramme de séquence</b> : une colonne par équipement, une flèche par message, dans l\'ordre chronologique. Un clic sur une flèche affiche ce message.</li>' +
          '<li><b>Lecteur</b> : lecture, étape par étape, barre de progression, vitesse.</li>' +
          '<li><b>🖨 Imprimer</b> : <i>Télécharger le schéma (PDF)</i> (topologie et diagramme de séquence, en paysage) ou <i>Télécharger la fiche complète (PDF)</i> (le schéma, puis les paramètres de chaque étape) : le fichier arrive dans le dossier Téléchargements. <i>Imprimer…</i> passe par la boîte d\'impression du navigateur.</li>' +
          '<li><b>Barre d\'état</b> : version (élève ou enseignant) et messages de l\'application.</li></ol>' },
        { id: 'cours', titre: 'Suivre le cours', html:
          `<p>La documentation contient un <b>cours complet sur les réseaux cœurs mobiles</b>, de la 2G à la 5G, NGN et IMS compris : 26 chapitres en quatre paliers, du Bac Pro / CAP au Master / Ingénieur. Chaque chapitre donne ses objectifs, ses prérequis, l'essentiel à retenir et un quiz. Les boutons <b>▶</b> ouvrent le call flow correspondant dans le simulateur. Commencez par la ${lien('cours-presentation', '', 'présentation du cursus')}.</p>` },
        { id: 'choisir', titre: 'Choisir une procédure', html:
          '<p>Cliquez sur une génération (<b>2G</b>, <b>3G</b>, <b>4G</b>, <b>5G</b>), puis choisissez le service dans la liste <b>Service / Workflow</b> ou dans l\'onglet <b>▶ Workflows</b> du panneau latéral, où les procédures sont rangées par catégorie (mobilité et sécurité, voix, services supplémentaires, données…).</p>' +
          `<p>La liste complète est dans l\'${lien('catalogue', '', 'aide-mémoire : catalogue des call flows')}.</p>` },
        { id: 'lecteur', titre: 'Le lecteur et les raccourcis clavier', html: tableau(['Touche ou bouton', 'Action'], [
          [`${kbd('Espace')} · ▶`, 'Lecture / pause : les messages s\'enchaînent avec leur animation'],
          [`${kbd('→')} · ▶|`, 'Étape suivante'],
          [`${kbd('←')} · ◀`, 'Étape précédente'],
          [`${kbd('Origine')} · ⏮`, 'Retour au début (aucun message affiché)'],
          ['Barre de progression', 'Aller directement à une étape'],
          ['Vitesse', 'De 0,25× à 4× pendant la lecture'],
          [kbd('F1'), 'Ouvrir cette documentation'],
          [kbd('Échap'), 'Fermer une fenêtre'],
        ]) + note('Les raccourcis ne s\'appliquent pas pendant la saisie dans un champ de texte.') },
        { id: 'memoire', titre: 'Ce que l\'application mémorise', html:
          '<p>Le navigateur garde, sur ce poste : le dernier workflow affiché, la vitesse, le thème, les variantes choisies, le TP ou l\'examen en cours, les workflows et TP ouverts depuis un fichier. Rien n\'est envoyé sur Internet.</p>' +
          note('Effacer les données du navigateur (ou utiliser une fenêtre de navigation privée) efface aussi ces éléments : exportez votre rapport de TP avant.') },
        { id: 'auteur', titre: 'Auteur et contact', html: '<p>CoreNet Lab — Hassami COMPAORE · decompaore@gmail.com · Tél. / WhatsApp : +226 79 00 03 04. © Tous droits réservés.</p>' },
      ],
    },
    {
      id: 'call-flow', groupe: G_GUIDE, titre: 'Lire un call flow',
      intro: '<p>Un call flow est la suite ordonnée des messages qu\'échangent les équipements pour réaliser un service : s\'enregistrer, établir un appel, ouvrir une session de données… L\'objectif est de comprendre <b>qui parle à qui, sur quelle interface, avec quel protocole, et pourquoi</b>.</p>',
      sections: [
        { id: 'topologie', titre: 'La vue topologique', html:
          '<p>Chaque génération a sa topologie de référence. Les équipements utilisés par le workflow sont mis en valeur ; les autres sont estompés. Pendant la lecture, le lien emprunté par le message s\'allume et un paquet circule de l\'émetteur au destinataire ; l\'interface (Iu-CS, S1-MME, Gx, N4…) est rappelée en haut à droite.</p>' +
          `<p>Un clic sur un équipement ouvre sa fiche : rôle, normes de référence et interfaces dans cette topologie. Toutes les fiches sont aussi dans l\'onglet <b>📘 Fiches</b> et dans l\'${lien('equipements', '', 'aide-mémoire')}.</p>` },
        { id: 'sequence', titre: 'Le diagramme de séquence', html:
          '<p>Une colonne par équipement (dans l\'ordre où ils interviennent), une flèche par message, numérotée. Sous chaque flèche figure l\'interface. La couleur indique la famille de protocoles (radio, NAS, accès, MAP, Diameter, ISUP/BICC, GTP/PFCP, SIP/HTTP…). Une flèche qui revient sur la même colonne représente un <b>traitement interne</b> (calcul, décision, temporisation).</p>' +
          '<p>Cliquez sur une flèche pour afficher ce message dans l\'inspecteur.</p>' },
        { id: 'inspecteur', titre: 'L\'inspecteur protocolaire', html:
          '<p>L\'inspecteur affiche le message courant : protocole, nom, étape, émetteur → destinataire, interface, puis une <b>explication</b> en une phrase et la <b>trame décodée</b> : pile de protocoles et horodatage simulé, puis les couches et paramètres, que l\'on déplie ou replie (▼).</p>' +
          '<p>Lisez les paramètres comme sur un analyseur de protocoles : identités (IMSI, TMSI, GUTI, SUCI…), identifiants de session (TEID, SEID, Call-ID…), codes de cause, valeurs de QoS. Ce sont eux qui permettent de suivre une procédure et de diagnostiquer une panne.</p>' },
        { id: 'variantes', titre: 'Les variantes', html:
          '<p>Certaines procédures existent sous plusieurs formes. Les boutons de l\'en-tête choisissent la variante (par exemple la signalisation <b>Nc entre MSC Servers en SIP-I ou en BICC</b>) ; les messages concernés sont remplacés et le choix est mémorisé.</p>' +
          note('Un TP impose ses propres variantes : vos choix ne modifient ni sa trace ni sa correction.') },
        { id: 'conseils', titre: 'Conseils pour apprendre', html:
          '<ul><li>Première lecture en continu (Espace) pour la vue d\'ensemble, puis étape par étape (→) en lisant chaque message.</li>' +
          '<li>Repérez les <b>phases</b> : accès radio, identification et authentification, mise à jour de localisation ou d\'enregistrement, établissement des ressources (bearer, session, circuit), service, libération.</li>' +
          '<li>Suivez une identité ou un identifiant d\'un bout à l\'autre (un TEID de GTP, un Call-ID SIP, un numéro de circuit ISUP).</li>' +
          '<li>Comparez deux générations pour le même service (appel sortant 2G, 3G R4, VoLTE, VoNR).</li></ul>' },
      ],
    },
    {
      id: 'tp', groupe: G_GUIDE, titre: 'Faire un TP de dépannage',
      intro: '<p>Chaque TP rejoue un call flow dans lequel une panne a été introduite. La panne n\'est jamais nommée : seuls ses <b>symptômes</b> sont visibles dans la trace (messages et paramètres). Votre travail : trouver l\'étape en échec, la cause, l\'élément responsable et l\'action corrective.</p>',
      sections: [
        { id: 'deroulement', titre: 'Déroulement', html:
          '<ol><li>Onglet <b>🛠 TP Dépannage</b> : lisez la mission (ticket client) et cliquez sur <b>Commencer</b>.</li>' +
          '<li>Indiquez votre nom, prénom et classe.</li>' +
          '<li>Rejouez la trace et inspectez chaque message. Le compteur « Étapes consultées » suit votre progression.</li>' +
          '<li>Répondez aux questions : l\'étape en défaut (choisie parmi les étapes déjà consultées, ou avec <b>Prendre l\'étape affichée</b>), puis les questions à choix multiple.</li>' +
          '<li>Rédigez votre <b>analyse</b> : symptômes observés, raisonnement, cause racine proposée, action corrective.</li>' +
          '<li>Exportez votre <b>rapport</b> (JSON pour la correction, HTML ou PDF pour lecture) et remettez-le à l\'enseignant.</li></ol>' +
          `<p>La méthode pour analyser la trace est décrite dans la rubrique ${lien('methode', '', 'Méthode de dépannage')}.</p>` },
        { id: 'bareme', titre: 'Barème', html: tableau(['Élément', 'Points'], [
          ['Étape en défaut', '25'], ['Chaque question à choix multiple', '25 (sauf TP de l\'enseignant : répartition indiquée)'],
          ['Chaque indice consulté', '−5'], ['Note finale', 'total ramené sur 20 (arrondi au demi-point)'],
        ]) + note('L\'analyse rédigée n\'est pas notée automatiquement : l\'enseignant l\'apprécie à la lecture. Elle compte souvent plus que les cases cochées.') },
        { id: 'indices', titre: 'Les indices', html: '<p>Le bouton <b>Afficher un indice</b> révèle une piste (par exemple « comparez tel paramètre dans tel et tel message »). Chaque indice coûte 5 points sur 100 : essayez d\'abord seul.</p>' },
        { id: 'tp-fichier', titre: 'TP fourni par l\'enseignant', html:
          '<p>L\'enseignant peut créer ses propres TP. Il vous remet un fichier <code>.json</code> : onglet <b>TP Dépannage → Ouvrir un TP (.json)</b>. Le TP rejoint la liste (étiquette « TP de l\'enseignant ») et se joue comme les autres ; <b>Retirer</b> l\'enlève de la liste.</p>' },
        { id: 'reprise', titre: 'Interrompre et reprendre', html:
          '<p>Le TP en cours est mémorisé : en rouvrant l\'application, vous le retrouvez avec vos réponses. <b>Quitter le TP</b> l\'abandonne (pensez à exporter le rapport avant). Changer de workflow pendant un TP demande confirmation.</p>' },
      ],
    },
    {
      id: 'examen', groupe: G_GUIDE, titre: 'Passer un examen',
      intro: '<p>Un examen réunit plusieurs TP de dépannage (les <b>parties</b>), en temps limité. Vous recevez un fichier <b>sujet</b> et rendez un fichier <b>copie</b>.</p>',
      sections: [
        { id: 'commencer', titre: 'Commencer l\'épreuve', html:
          '<ol><li>Onglet <b>🎓 Examen → Ouvrir un sujet d\'examen</b> et choisissez le fichier remis par l\'enseignant.</li>' +
          '<li>Lisez les règles : nombre de parties, durée, indices autorisés ou non, workflows de référence et documentation consultables ou non, consignes.</li>' +
          '<li>Saisissez votre nom, prénom et classe (sur un sujet nominatif, le nom attendu est affiché), puis <b>Commencer l\'examen</b> : le chronomètre démarre.</li></ol>' },
        { id: 'pendant', titre: 'Pendant l\'épreuve', html:
          '<ul><li>Le chronomètre s\'affiche en haut à droite ; il passe en rouge dans les 5 dernières minutes.</li>' +
          '<li>Passez d\'une partie à l\'autre avec les boutons <b>Partie 1, Partie 2…</b> ; ✓ indique une partie dont toutes les questions ont une réponse.</li>' +
          '<li>Chaque partie se traite comme un TP : rejouer, inspecter, répondre, rédiger l\'analyse.</li>' +
          '<li>Seuls les onglets <b>Examen</b> et <b>Fiches</b> sont disponibles. Les <b>workflows de référence</b> et cette <b>documentation</b> ne sont consultables que si le sujet l\'autorise (chaque consultation est notée dans le journal). Les TP libres et le choix de la génération sont bloqués.</li>' +
          '<li>Si la page est rechargée ou le navigateur fermé, l\'épreuve reprend où elle en était ; le temps continue de courir.</li></ul>' },
        { id: 'rendre', titre: 'Rendre la copie', html:
          '<p><b>Rendre la copie</b> (confirmation, nombre de questions sans réponse rappelé) télécharge le fichier <code>copie-….json</code> dans votre dossier Téléchargements : remettez-le à l\'enseignant. Les réponses ne sont plus modifiables ; <b>Télécharger à nouveau la copie</b> la redonne si besoin. <b>Terminer l\'examen</b> ferme l\'épreuve.</p>' +
          '<p>À la fin du temps imparti, les réponses sont verrouillées : rendez alors votre copie.</p>' },
        { id: 'journal', titre: 'Le journal de l\'épreuve', html:
          '<p>La copie contient un journal horodaté : début, changements de partie, réponses, indices, consultations des workflows, <b>sorties de la fenêtre de l\'examen</b> (changement d\'onglet ou d\'application), fin du temps, remise. L\'enseignant le voit à la correction.</p>' +
          note('Le sujet est signé et ses corrigés sont chiffrés : modifier le fichier rend la copie impossible à corriger.') },
      ],
    },
    {
      id: 'fichiers', groupe: G_GUIDE, titre: 'Fichiers et versions',
      sections: [
        { id: 'echanges', titre: 'Les fichiers échangés', html: tableau(['Fichier', 'Pour', 'Où l\'ouvrir'], [
          ['Rapport de TP <code>rapport-….json</code>', 'l\'enseignant (correction)', 'version enseignant, onglet Corrigés'],
          ['Workflow <code>workflow-….json</code>', 'tous', 'Workflows → Ouvrir un workflow (.json)'],
          ['Sujet de TP <code>tp-…-sujet.json</code>', 'l\'élève', 'TP Dépannage → Ouvrir un TP (.json)'],
          ['Sujet d\'examen <code>sujet-….json</code>', 'l\'élève', 'Examen → Ouvrir un sujet d\'examen'],
          ['Copie d\'examen <code>copie-….json</code>', 'l\'enseignant (correction)', 'version enseignant, onglet Examen'],
        ]) + note('Tout fichier ouvert est contrôlé : un fichier abîmé ou d\'un autre type est refusé avec un message.') },
        { id: 'versions', titre: 'Version élève et version enseignant', html:
          '<p>La <b>version élève</b> contient les call flows, les fiches, les TP et l\'examen côté candidat. La <b>version enseignant</b> ajoute les corrigés, la notation des rapports et des copies, l\'injecteur de pannes, l\'éditeur de workflow, le mode présentation et la création des sujets d\'examen. La version affichée est indiquée en bas à gauche.</p>' },
      ],
    },

    /* =================================================================
     * 2. MÉTHODE DE DÉPANNAGE
     * ================================================================= */
    {
      id: 'methode', groupe: G_METHODE, titre: 'Lire une trace en échec',
      intro: '<p>Une trace en échec raconte une procédure qui ne se termine pas comme prévu. La difficulté n\'est pas de voir le message de rejet final, mais de remonter à <b>l\'endroit où les choses ont commencé à dévier</b>, puis à la <b>cause racine</b>.</p>',
      sections: [
        { id: 'demarche', titre: 'La démarche en six temps', html:
          '<ol><li><b>Lire la mission.</b> Qui se plaint, de quoi, depuis quand, pour qui (un abonné, un site, tous les abonnés) ? Qu\'est-ce qui marche encore ?</li>' +
          '<li><b>Situer la procédure.</b> Quel service, quelles grandes phases (accès, sécurité, localisation, ressources, service, libération) ?</li>' +
          '<li><b>Trouver le premier message anormal.</b> Ce n\'est pas toujours le dernier : un rejet en fin de trace est souvent la <i>conséquence</i> d\'un échec antérieur. Cherchez le premier message dont le résultat est négatif (code de cause, erreur, refus) ou dont les valeurs sont incohérentes.</li>' +
          '<li><b>Lire le code de cause.</b> Il dit <i>ce qui</i> a échoué, du point de vue de l\'équipement qui répond. Voir les ' + lien('causes', '', 'codes de cause') + '.</li>' +
          '<li><b>Remonter aux données.</b> Comparez les paramètres des messages précédents : identités, numéros, APN / DNN, QoS, clés, horodatages. La donnée erronée a souvent été transmise plusieurs étapes avant l\'échec.</li>' +
          '<li><b>Conclure.</b> Équipement ou donnée responsable, pourquoi le défaut ne touche que certains abonnés, action corrective immédiate et mesure de prévention (supervision, procédure).</li></ol>' },
        { id: 'symptome-cause', titre: 'Symptôme, cause, cause racine', html: tableau(['Niveau', 'Question', 'Exemple de formulation'], [
          ['Symptôme', 'Que constate l\'abonné ou le réseau ?', '« L\'appel est libéré après la numérotation »'],
          ['Message en échec', 'Quel message signe l\'échec, avec quelle cause ?', '« Réponse de rejet avec la cause X »'],
          ['Cause', 'Pourquoi cet équipement a-t-il refusé ?', '« La donnée reçue n\'est pas reconnue »'],
          ['Cause racine', 'Quelle erreur de configuration, de données ou de procédure est à l\'origine ?', '« La donnée a été provisionnée dans un mauvais format, sans contrôle »'],
          ['Action', 'Que corriger maintenant, et comment éviter que cela se reproduise ?', '« Corriger la donnée ; ajouter un contrôle et une alarme »'],
        ]) },
        { id: 'comparer', titre: 'Comparer avec le flux normal', html:
          '<p>Le meilleur outil est le call flow <b>sans panne</b> : rejouez le même workflow (onglet Workflows, hors examen) et comparez message par message. Un message absent, en plus ou dans un ordre différent, une valeur qui change entre deux messages qui devraient la transporter à l\'identique : ce sont des indices forts.</p>' +
          note('Pendant un examen, le flux normal n\'est consultable que si le sujet l\'autorise.') },
        { id: 'pieges', titre: 'Pièges fréquents', html:
          '<ul><li>Désigner le <b>dernier</b> message de la trace (souvent une libération) au lieu du premier échec.</li>' +
          '<li>Accuser l\'équipement qui <b>envoie le rejet</b> : il ne fait souvent que constater une erreur venue d\'ailleurs.</li>' +
          '<li>Confondre deux causes voisines d\'un même protocole : lisez la valeur exacte et sa définition, pas seulement le nom du message.</li>' +
          '<li>Oublier la portée : un défaut qui touche un seul abonné vient rarement d\'un équipement partagé ; un défaut qui touche tout un site vient rarement d\'un profil d\'abonné.</li></ul>' },
      ],
    },
    {
      id: 'causes', groupe: G_METHODE, titre: 'Codes de cause usuels',
      intro: '<p>Principales valeurs rencontrées dans les traces, avec leur signification normative. Une cause dit <i>ce que</i> l\'équipement a constaté, pas <i>pourquoi</i> : la cause racine reste à établir.</p>',
      sections: [
        { id: 'q850', titre: 'ISUP / BICC / SIP-I — causes Q.850', html: tableau(['Cause', 'Signification'], [
          ['#1', 'Unallocated (unassigned) number — numéro non attribué'], ['#3', 'No route to destination'], ['#16', 'Normal call clearing — fin normale'],
          ['#17', 'User busy — abonné occupé'], ['#18', 'No user responding'], ['#19', 'No answer from user (user alerted) — pas de réponse'],
          ['#20', 'Subscriber absent — abonné absent (injoignable)'], ['#21', 'Call rejected'], ['#22', 'Number changed'], ['#27', 'Destination out of order'],
          ['#28', 'Invalid number format (address incomplete)'], ['#31', 'Normal, unspecified'], ['#34', 'No circuit / channel available'],
          ['#38', 'Network out of order'], ['#41', 'Temporary failure'], ['#42', 'Switching equipment congestion'], ['#47', 'Resource unavailable, unspecified'],
          ['#57', 'Bearer capability not authorized'], ['#63', 'Service or option not available'], ['#102', 'Recovery on timer expiry'], ['#111', 'Protocol error, unspecified'], ['#127', 'Interworking, unspecified'],
        ]) },
        { id: 'map', titre: 'MAP — erreurs (TS 29.002)', html: tableau(['Erreur', 'Signification'], [
          ['unknownSubscriber (1)', 'IMSI ou MSISDN inconnu du HLR'], ['unidentifiedSubscriber (5)', 'Abonné non identifié (VLR)'],
          ['roamingNotAllowed (8)', 'Itinérance interdite'], ['illegalSubscriber (9)', 'Échec d\'authentification de l\'abonné'],
          ['teleserviceNotProvisioned (11)', 'Service non souscrit'], ['illegalEquipment (12)', 'Terminal interdit (EIR)'], ['callBarred (13)', 'Appel interdit (restriction)'],
          ['facilityNotSupported (21)', 'Fonction non prise en charge'], ['absentSubscriber (27)', 'Abonné absent (détaché, injoignable)'],
          ['systemFailure (34)', 'Défaillance de l\'équipement distant'], ['dataMissing (35)', 'Donnée obligatoire absente'], ['unexpectedDataValue (36)', 'Valeur de donnée inattendue'],
        ]) },
        { id: 'nas', titre: 'NAS — MM / GMM / SM (TS 24.008)', html: tableau(['Cause', 'Signification'], [
          ['#2', 'IMSI unknown in HLR'], ['#3', 'Illegal MS'], ['#6', 'Illegal ME'], ['#7', 'GPRS services not allowed'], ['#11', 'PLMN not allowed'],
          ['#12', 'Location Area not allowed'], ['#13', 'Roaming not allowed in this location area'], ['#15', 'No suitable cells in location area'],
          ['#17', 'Network failure'], ['#20 (Authentication Failure)', 'MAC failure — l\'USIM n\'authentifie pas le réseau'], ['#21 (Authentication Failure)', 'Synch failure — désynchronisation du SQN (resynchronisation par AUTS)'],
          ['#22', 'Congestion'], ['SM #26', 'Insufficient resources'], ['SM #27', 'Missing or unknown APN'], ['SM #29', 'User authentication failed'],
          ['SM #30', 'Activation rejected by GGSN'], ['SM #31', 'Activation rejected, unspecified'], ['SM #32 / #33', 'Service option not supported / not subscribed'],
        ]) },
        { id: 'eps', titre: 'NAS — EMM / ESM (TS 24.301)', html: tableau(['Cause', 'Signification'], [
          ['EMM #3', 'Illegal UE'], ['EMM #7', 'EPS services not allowed'], ['EMM #8', 'EPS services and non-EPS services not allowed'], ['EMM #9', 'UE identity cannot be derived by the network'],
          ['EMM #10', 'Implicitly detached'], ['EMM #11 / #12 / #13', 'PLMN not allowed / Tracking Area not allowed / Roaming not allowed in this TA'],
          ['EMM #16', 'MSC temporarily not reachable (attachement combiné)'], ['EMM #17', 'Network failure'], ['EMM #18', 'CS domain not available (attachement combiné : EPS only)'],
          ['EMM #22', 'Congestion'], ['ESM #26', 'Insufficient resources'], ['ESM #27', 'Missing or unknown APN'], ['ESM #29', 'User authentication failed'],
          ['ESM #30', 'Request rejected by Serving GW or PDN GW'], ['ESM #31', 'Request rejected, unspecified'], ['ESM #33', 'Requested service option not subscribed'], ['ESM #38', 'Network failure'],
        ]) },
        { id: '5gs', titre: 'NAS — 5GMM / 5GSM (TS 24.501)', html: tableau(['Cause', 'Signification'], [
          ['5GMM #3', 'Illegal UE'], ['5GMM #7', '5GS services not allowed'], ['5GMM #11 / #12 / #13', 'PLMN / Tracking Area / roaming in TA not allowed'],
          ['5GMM #22', 'Congestion'], ['5GMM #27', 'N1 mode not allowed'], ['5GMM #62', 'No network slices available'],
          ['5GSM #26', 'Insufficient resources (avec back-off timer T3396)'], ['5GSM #27', 'Missing or unknown DNN'], ['5GSM #29', 'User authentication or authorization failed'],
          ['5GSM #31', 'Request rejected, unspecified'], ['5GSM #33', 'Requested service option not subscribed'], ['5GSM #54', 'PDU session does not exist'],
        ]) },
        { id: 'gtp', titre: 'GTP-C — causes (TS 29.060, 29.274)', html: tableau(['Cause', 'Signification'], [
          ['GTPv1 128', 'Request accepted'], ['GTPv1 192', 'Non-existent'], ['GTPv1 199', 'No resources available'], ['GTPv1 204', 'System failure'],
          ['GTPv1 209', 'User authentication failed'], ['GTPv1 210', 'Context not found'], ['GTPv1 211', 'All dynamic PDP addresses are occupied'],
          ['GTPv1 219', 'Missing or unknown APN'], ['GTPv1 220', 'Unknown PDP address or PDP type'],
          ['GTPv2 16', 'Request accepted'], ['GTPv2 64', 'Context Not Found'], ['GTPv2 72', 'System failure'], ['GTPv2 73', 'No resources available'],
          ['GTPv2 78', 'Missing or unknown APN'], ['GTPv2 83', 'Preferred PDN type not supported'], ['GTPv2 92', 'User authentication failed'], ['GTPv2 94', 'Request rejected (reason not specified)'],
        ]) },
        { id: 'pfcp', titre: 'PFCP — causes (TS 29.244)', html: tableau(['Cause', 'Signification'], [
          ['1', 'Request accepted'], ['64', 'Request rejected (reason not specified)'], ['65', 'Session context not found'], ['66', 'Mandatory IE missing'],
          ['69', 'Mandatory IE incorrect'], ['72', 'No established PFCP Association'], ['73', 'Rule creation / modification failure'],
          ['74', 'PFCP entity in congestion'], ['75', 'No resources available'],
        ]) },
        { id: 'diameter', titre: 'Diameter — Result-Code et Experimental-Result', html: tableau(['Code', 'Signification'], [
          ['2001', 'DIAMETER_SUCCESS (Cx : first registration)'], ['2002', 'Cx : DIAMETER_SUBSEQUENT_REGISTRATION'], ['3002', 'DIAMETER_UNABLE_TO_DELIVER'], ['3004', 'DIAMETER_TOO_BUSY'],
          ['4001', 'DIAMETER_AUTHENTICATION_REJECTED'], ['5001', 'DIAMETER_ERROR_USER_UNKNOWN (S6a, Cx)'], ['5002', 'Cx : DIAMETER_ERROR_IDENTITIES_DONT_MATCH (IMPU non associée à l\'IMPI)'],
          ['5003', 'Cx : DIAMETER_ERROR_IDENTITY_NOT_REGISTERED'], ['5004', 'DIAMETER_ERROR_ROAMING_NOT_ALLOWED'], ['5012', 'DIAMETER_UNABLE_TO_COMPLY (échec générique ; aussi utilisé par le Steering of Roaming, car la MME le traduit par la cause EMM #17, qui n\'interdit pas le réseau)'],
          ['5420', 'S6a : DIAMETER_ERROR_UNKNOWN_EPS_SUBSCRIPTION'], ['5421', 'S6a : DIAMETER_ERROR_RAT_NOT_ALLOWED'],
        ]) + note('Sur Gx et Rx, l\'échec d\'une règle PCC est remonté par Charging-Rule-Report (RESOURCE_ALLOCATION_FAILURE…) et Specific-Action (INDICATION_OF_FAILED_RESOURCES_ALLOCATION…).') },
        { id: 'sip', titre: 'SIP — réponses', html: tableau(['Code', 'Signification'], [
          ['100 / 180 / 183', 'Trying / Ringing / Session Progress (préconditions, SDP)'], ['200', 'OK'],
          ['401', 'Unauthorized — défi d\'authentification IMS-AKA (normal au premier REGISTER)'], ['403', 'Forbidden'], ['404', 'Not Found'],
          ['408', 'Request Timeout'], ['480', 'Temporarily Unavailable'], ['486', 'Busy Here'], ['487', 'Request Terminated (après CANCEL)'],
          ['488', 'Not Acceptable Here (média)'], ['500 / 503', 'Server Internal Error / Service Unavailable'], ['580', 'Precondition Failure (ressources non réservées)'], ['603', 'Decline'],
        ]) },
        { id: 'autres', titre: 'Accès radio, SGsAP et SBI', html: tableau(['Protocole', 'Valeurs fréquentes'], [
          ['S1AP / NGAP', 'Échec d\'E-RAB ou de PDU session resource : causes radioNetwork (not-supported-QCI-value, radio-resources-not-available, multiple-E-RAB-ID-instances…), transport, nas, protocol, misc. Handover : unknown-targetID (cible inconnue de l\'AMF)'],
          ['SCCP (MAP, CAP)', 'UDTS : message retourné à l\'émetteur. Return Cause 0 : no translation for an address of such nature ; 1 : no translation for this specific address'],
          ['BSSMAP / RANAP', 'Assignment Failure, Iu Release : causes radio interface failure, no radio resource available, requested terrestrial resource unavailable…'],
          ['SGsAP', 'Paging Reject avec SGs cause : IMSI detached for EPS services, IMSI detached for non-EPS services, IMSI unknown…'],
          ['HTTP/2 SBI (5GC)', '201 Created, 204 No Content, 400 Bad Request, 403 Forbidden, 404 Not Found (USER_NOT_FOUND, DATA_NOT_FOUND…), 503 Service Unavailable ; le détail est dans ProblemDetails (cause). Un 200 OK peut aussi porter un refus partiel : sur N16, lisez qosFlowsFailedtoAddModList et qosFlowsVsmfRejectedAddModList'],
        ]) },
      ],
    },
  ];

  /* =================================================================
   * 3. AIDE-MÉMOIRE (en partie généré depuis les données du simulateur)
   * ================================================================= */
  const SIGLES = [
    ['3GPP', '3rd Generation Partnership Project : organisme de normalisation des réseaux mobiles'], ['AKA', 'Authentication and Key Agreement : authentification mutuelle 3G/4G/5G'],
    ['AMF', 'Access and Mobility Management Function (5GC)'], ['APN / DNN', 'Access Point Name (2G-4G) / Data Network Name (5G) : réseau de données demandé'],
    ['AuC', 'Authentication Centre : génère les vecteurs d\'authentification (associé au HLR)'], ['AUSF', 'Authentication Server Function (5GC)'],
    ['BICC', 'Bearer Independent Call Control : signalisation d\'appel entre MSC Servers'], ['BSC / BTS', 'Base Station Controller / Base Transceiver Station (2G)'],
    ['CDIV', 'Communication Diversion : renvois d\'appel en IMS'], ['CFU / CFB / CFNRy / CFNRc', 'Renvoi inconditionnel / sur occupation / sur non-réponse / sur non-joignable'],
    ['CS / PS', 'Circuit Switched (voix, SMS) / Packet Switched (données)'], ['CSFB', 'Circuit Switched Fallback : repli de la 4G vers la 2G/3G pour un appel'],
    ['EIR', 'Equipment Identity Register : contrôle de l\'IMEI'], ['eNodeB / gNodeB', 'Station de base 4G (E-UTRAN) / 5G (NG-RAN)'], ['EPS / EPC', 'Evolved Packet System / Evolved Packet Core (4G)'],
    ['E-RAB', 'E-UTRAN Radio Access Bearer : bearer radio + S1'], ['EBI', 'EPS Bearer Identity : numéro de bearer 4G, attribué dès la 5G pour préparer le passage en EPS'], ['EPS Fallback', 'Passage de la 5G à la 4G au moment d\'un appel, pour l\'établir en VoLTE'], ['GFBR / MFBR', 'Débit garanti / maximal d\'un QoS Flow (5G)'], ['FTN', 'Forwarded-To Number : numéro de renvoi'], ['GGSN / SGSN', 'Gateway / Serving GPRS Support Node (2G/3G PS)'],
    ['GMSC', 'Gateway MSC : point d\'entrée des appels entrants, interroge le HLR'], ['GTP', 'GPRS Tunnelling Protocol (GTP-C : contrôle ; GTP-U : données)'],
    ['GUTI / TMSI', 'Identités temporaires (4G-5G / 2G-3G) qui protègent l\'IMSI'], ['HLR / HSS', 'Home Location Register (2G/3G) / Home Subscriber Server (4G, IMS)'],
    ['IMEI', 'International Mobile Equipment Identity : identité du terminal'], ['IMPI / IMPU', 'IMS Private / Public User Identity'], ['IMS', 'IP Multimedia Subsystem : cœur de réseau voix sur IP (VoLTE, VoNR)'],
    ['IMSI', 'International Mobile Subscriber Identity : identité de l\'abonné (SIM)'], ['ISIM / USIM', 'Applications de la carte : IMS / UMTS-LTE-5G'], ['ISUP', 'ISDN User Part : signalisation d\'appel SS7 entre commutateurs'],
    ['Ki / OPc', 'Clé secrète de l\'abonné / constante d\'opérateur dérivée (dans la carte et l\'AuC)'], ['LAI / TAI', 'Location Area Identity (2G/3G) / Tracking Area Identity (4G/5G)'],
    ['Handover Xn / N2', 'Changement de gNodeB en communication, préparé directement entre gNodeB (Xn) ou via l\'AMF (N2)'], ['CAMEL / gsmSCF', 'Customised Applications for Mobile network Enhanced Logic : services (prépayé…) contrôlés par le réseau nominal en itinérance'], ['DEA', 'Diameter Edge Agent : passerelle Diameter entre opérateurs (routage par realm, filtrage)'],
    ['E.214 (MGT)', 'Mobile Global Title : adresse SCCP du HLR construite à partir de l\'IMSI'], ['GRX / IPX', 'Réseaux IP privés entre opérateurs pour l\'itinérance (GTP, Diameter, SIP, N32)'],
    ['HPLMN / VPLMN', 'Réseau nominal (d\'origine) / réseau visité'], ['Home Routed / Local Breakout', 'Session data ancrée au réseau nominal / sortie locale dans le réseau visité'],
    ['MAP', 'Mobile Application Part : dialogue HLR, VLR, MSC, SGSN (SS7)'], ['MGCF / MGW', 'Media Gateway Control Function / Media Gateway'], ['MME', 'Mobility Management Entity (4G)'],
    ['MSC / MSC Server', 'Mobile Switching Centre ; en R4, contrôle séparé (MSC Server) du média (MGW)'], ['MSISDN', 'Numéro de téléphone de l\'abonné'], ['MSRN', 'Mobile Station Roaming Number : numéro temporaire pour router un appel entrant'],
    ['N26', 'Interface AMF ↔ MME (GTPv2) : passage entre 5G et 4G sans coupure'], ['N9HR', 'N9 Home Routing : voix 5G en itinérance, avec l\'IMS et la PDU Session ims au réseau nominal (équivalent 5G du S8HR)'],
    ['NAS', 'Non-Access Stratum : signalisation entre le terminal et le cœur de réseau'], ['NRF', 'Network Repository Function : annuaire des fonctions 5GC'],
    ['P-CSCF / I-CSCF / S-CSCF', 'Proxy / Interrogating / Serving Call Session Control Function (IMS)'], ['PCC', 'Policy and Charging Control'], ['PCRF / PCF', 'Policy and Charging Rules Function (4G) / Policy Control Function (5G)'],
    ['PDP / PDN / PDU session', 'Session de données 2G-3G / 4G / 5G'], ['PFCP', 'Packet Forwarding Control Protocol : SMF ↔ UPF (N4)'], ['P-GW / S-GW', 'PDN Gateway / Serving Gateway (4G)'],
    ['QCI / 5QI', 'Indicateur de classe de QoS (4G / 5G) : 1 = voix, 5 = signalisation IMS, 9 = Internet'], ['RAND, SRES, XRES, AUTN, MAC', 'Éléments du vecteur d\'authentification'],
    ['RAU / TAU', 'Routing / Tracking Area Update'], ['RNC / NodeB', 'Radio Network Controller / station de base 3G'], ['Service Request', 'Procédure NAS qui fait repasser un UE en veille en mode connecté (réponse au paging ou données à envoyer)'], ['S8HR', 'S8 Home Routing : VoLTE en itinérance, IMS et APN ims ancrés au réseau nominal'], ['SEPP', 'Security Edge Protection Proxy : passerelle 5G entre opérateurs (N32)'], ['MNP / NPDB', 'Mobile Number Portability : base des numéros portés, qui donne le numéro de routage de l\'opérateur actuel'], ['ACQ', 'All Call Query : interrogation de la base de portabilité avant chaque appel'], ['POI', 'Point d\'interconnexion entre les commutateurs de deux opérateurs'], ['ENUM', 'Annuaire DNS qui transforme un numéro E.164 en adresse SIP (NAPTR)'], ['IBCF / TrGW', 'Bordure IMS entre opérateurs : signalisation SIP (IBCF) et média RTP (TrGW)'], ['II-NNI', 'Inter-IMS Network to Network Interface : interconnexion SIP entre deux opérateurs IMS'], ['Network slicing', 'Découpage du réseau 5G en tranches logiques, chacune avec ses fonctions et sa qualité de service'], ['S-NSSAI (SST / SD)', 'Identifiant d\'une tranche : type de service (SST 1 eMBB, 2 URLLC, 3 MIoT) et différenciateur facultatif (SD)'], ['NSSAI (Requested / Allowed / Rejected / Pending)', 'Liste de S-NSSAI : demandées par l\'UE, autorisées, rejetées avec une cause, ou en attente d\'authentification'], ['NSSF', 'Network Slice Selection Function : choisit les tranches autorisées et le jeu d\'AMF'], ['NSSAA / NSSAAF', 'Authentification propre à la tranche par un tiers (EAP), relayée par la NSSAAF'], ['NSACF', 'Network Slice Admission Control Function : quota d\'UE et de sessions par tranche'], ['URSP', 'UE Route Selection Policy : règles qui associent chaque application à une tranche et un DNN'],
    ['Open RAN (O-RAN)', 'Station de base découpée en fonctions aux interfaces ouvertes : O-RU, O-DU, O-CU-CP, O-CU-UP, pilotées par des RIC'], ['CU / DU (CU-CP, CU-UP)', 'Central Unit (RRC, PDCP ; contrôle et plan usager reliés par E1) / Distributed Unit (RLC, MAC, ordonnanceur), reliés par F1'],
    ['near-RT RIC / non-RT RIC', 'RAN Intelligent Controller : boucle de 10 ms à 1 s par E2 (xApps) / au-delà de 1 s, dans le SMO, par A1 (rApps)'], ['xApp / rApp', 'Application du near-RT RIC / du non-RT RIC'],
    ['E2SM-KPM / E2SM-RC', 'Modèles de service E2 : mesures de performance (RIC Indication) / commandes de la RAN (RIC Control)'], ['PRB', 'Physical Resource Block : 12 sous-porteuses, unité distribuée par l\'ordonnanceur du DU (52 PRB pour 10 MHz à 15 kHz)'], ['SMO', 'Service Management and Orchestration : gestion de la RAN (O1) et non-RT RIC'], ['Itinérance nationale', 'Usage du réseau d\'un autre opérateur du même pays, là où l\'opérateur nominal n\'a pas de couverture'], ['Regional Subscription', 'Codes de zone envoyés par le HLR : zones où l\'abonné est autorisé (sinon rejet #13)'], ['Home Routing (voix)', 'Appel de l\'abonné itinérant ramené dans son réseau nominal (CAMEL Connect, ou IMS nominal par S8HR)'], ['SMS Home Routing', 'Les SMS venant d\'autres réseaux passent par un routeur SMS qui masque l\'IMSI et le MSC réels (pare-feu SMS)'],
    ['TAP', 'Transferred Account Procedure : échange des tickets d\'itinérance entre opérateurs'], ['SBI', 'Service Based Interface : API HTTP/2 entre fonctions 5GC'],
    ['SGs', 'Interface MME ↔ MSC/VLR (CSFB, SMS)'], ['SIP / SDP', 'Session Initiation Protocol / Session Description Protocol'], ['SMF / UPF', 'Session Management Function / User Plane Function (5GC)'], ['SMSF', 'SMS Function : SMS over NAS en 5G'], ['SoR / SoR-AF', 'Steering of Roaming : orientation des abonnés en itinérance vers les réseaux partenaires préférés / fonction 5G qui en fournit la liste à l\'UDM'],
    ['SRVCC', 'Single Radio Voice Call Continuity : bascule d\'un appel VoLTE vers le CS'], ['SUCI / SUPI', 'Identité chiffrée / permanente de l\'abonné (5G)'], ['TAS', 'Telephony Application Server (IMS, services supplémentaires)'],
    ['TEID / SEID', 'Tunnel Endpoint Identifier (GTP) / Session Endpoint Identifier (PFCP)'], ['UDM / UDR', 'Unified Data Management / Repository (5GC)'], ['UE / MS', 'User Equipment / Mobile Station : le terminal'],
    ['VLR', 'Visitor Location Register : copie locale du profil des abonnés présents'], ['VoLTE / VoNR', 'Voix sur LTE / sur NR (IMS)'],
  ];
  const PROTOCOLES = [
    ['RR / RRC', 'Contrôle radio (terminal ↔ BSC, RNC, eNodeB, gNodeB)', 'TS 44.018, 25.331, 36.331, 38.331'],
    ['MM / CC / SS, GMM / SM', 'NAS 2G/3G : mobilité, appels, services supplémentaires, sessions', 'TS 24.008, 24.080'],
    ['EMM / ESM, 5GMM / 5GSM', 'NAS 4G / 5G', 'TS 24.301, 24.501'],
    ['BSSMAP / RANAP', 'Accès 2G (A) / 3G (Iu)', 'TS 48.008, 25.413'], ['CAP (CAMEL)', 'Services intelligents en itinérance : MSC visité ↔ gsmSCF nominal (prépayé)', 'TS 29.078'],
    ['SCCP (Global Title)', 'Routage des messages MAP / CAP entre réseaux et pays (E.164, E.214)', 'ITU-T Q.713, E.214'], ['DNS (GRX / IPX)', 'Résolution des APN et des P-GW entre opérateurs', 'GSMA IR.67, TS 29.303'],
    ['N32 (SEPP)', 'Sécurité et relais de la signalisation 5G entre opérateurs', 'TS 29.573'], ['S1AP / NGAP', 'Accès 4G (S1-MME) / 5G (N2)', 'TS 36.413, 38.413'], ['XnAP', 'gNodeB ↔ gNodeB : handover Xn', 'TS 38.423'],
    ['MAP', 'Dialogue HLR, VLR, MSC, SGSN, GMSC', 'TS 29.002'], ['ISUP / BICC / SIP-I', 'Signalisation d\'appel entre commutateurs', 'Q.761-764, Q.1902, Q.1912.5'],
    ['H.248', 'Contrôle des Media Gateways (Mc)', 'ITU-T H.248, TS 29.232'], ['GTPv1 / GTPv2', 'Tunnels et sessions PS (Gn, S11, S5/S8)', 'TS 29.060, 29.274'],
    ['PFCP', 'Contrôle du plan usager (Sx, N4)', 'TS 29.244'], ['SGsAP', 'MME ↔ MSC/VLR', 'TS 29.118'],
    ['Diameter', 'S6a (MME-HSS), Gx (PCRF-PGW), Rx (P-CSCF-PCRF), Cx (CSCF-HSS)…', 'TS 29.272, 29.212, 29.214, 29.229'],
    ['SIP', 'Signalisation IMS', 'RFC 3261, TS 24.229'], ['HTTP/2 (SBI)', 'Services 5GC (Namf, Nsmf, Nudm, Npcf, Nnrf…)', 'TS 29.500 et suivantes'],
    ['F1AP / E1AP', 'gNB désagrégé : DU ↔ CU-CP (F1-C, contextes d\'UE, transport du RRC) ; CU-CP ↔ CU-UP (E1, porteuses)', 'TS 38.473, 38.463'],
    ['E2AP (E2SM-KPM, E2SM-RC)', 'Open RAN : nœud RAN ↔ near-RT RIC (E2 Setup, abonnements, indications, commandes)', 'O-RAN.WG3.E2AP, E2SM-KPM, E2SM-RC'],
    ['A1 (A1AP)', 'Open RAN : non-RT RIC ↔ near-RT RIC, politiques en JSON', 'O-RAN.WG2.A1AP'],
  ];

  // Équipements, interfaces et catalogue : générés depuis SIM (toujours à jour)
  function equipements() {
    return tableau(['Équipement', 'Rôle', 'Normes'], Object.keys(SIM.nodeInfo || {}).map((k) => {
      const f = SIM.nodeInfo[k];
      return [`<b>${esc(f.title)}</b>`, esc(f.text), esc(f.specs || '')];
    }));
  }
  function interfaces(gen) {
    const t = (SIM.topologies || {})[gen];
    if (!t) return '';
    const par = new Map();
    (t.links || []).forEach((l) => {
      const nom = (n) => (t.nodes[n] ? t.nodes[n].label : n);
      if (!par.has(l.iface)) par.set(l.iface, []);
      const e = `${nom(l.a)} ↔ ${nom(l.b)}`;
      if (!par.get(l.iface).includes(e)) par.get(l.iface).push(e);
    });
    return tableau(['Interface', 'Entre', 'Description'], Array.from(par.keys()).map((i) => [`<b>${esc(i)}</b>`, esc(par.get(i).join(' ; ')), esc((SIM.ifaceInfo || {})[i] || '')]));
  }
  function catalogue(gen) {
    const l = (SIM.workflows || []).filter((w) => w.gen === gen && !w.perso);
    return tableau(['Procédure', 'Catégorie', 'Étapes'], l.map((w) => [esc(w.title), esc(w.category || ''), String(w.steps.length)]));
  }
  // Onglets : 2G à 5G, plus l'interconnexion (module Master / Ingénieur) si elle est chargée
  const GENS = ['2G', '3G', '4G', '5G'].concat(SIM.topologies && SIM.topologies.ICX ? ['ICX'] : []);
  const nomGen = (g) => (g === 'ICX' ? 'Interconnexion (Master / Ingénieur)' : g);
  const avecWorkflows = (g) => (SIM.workflows || []).some((w) => w.gen === g && !w.perso);
  chapitres.push(
    { id: 'sigles', groupe: G_MEMO, titre: 'Sigles', sections: [{ id: 'liste', titre: 'Sigles du cœur de réseau', html: tableau(['Sigle', 'Signification'], SIGLES.map(([a, b]) => [`<b>${a}</b>`, b])) }] },
    { id: 'equipements', groupe: G_MEMO, titre: 'Équipements', sections: [{ id: 'liste', titre: 'Rôle des équipements', html: equipements() }] },
    { id: 'interfaces', groupe: G_MEMO, titre: 'Interfaces',
      intro: '<p>Interfaces des topologies de référence, avec les équipements qu\'elles relient.</p>',
      sections: GENS.map((g) => ({ id: g.toLowerCase(), titre: `Interfaces ${nomGen(g)} — ${esc(((SIM.topologies || {})[g] || {}).label || '')}`, html: interfaces(g) })) },
    { id: 'protocoles', groupe: G_MEMO, titre: 'Protocoles et normes', sections: [{ id: 'liste', titre: 'Protocoles de signalisation', html: tableau(['Protocole', 'Usage', 'Référence'], PROTOCOLES) }] },
    { id: 'catalogue', groupe: G_MEMO, titre: 'Catalogue des call flows',
      intro: `<p>${(SIM.workflows || []).filter((w) => !w.perso).length} procédures intégrées.</p>`,
      sections: GENS.filter(avecWorkflows).map((g) => ({ id: g.toLowerCase(), titre: `Call flows ${nomGen(g)}`, html: catalogue(g) })) },
  );

  

  

  global.CNLDocs = { groupes, chapitres };
})(typeof window !== 'undefined' ? window : globalThis);
