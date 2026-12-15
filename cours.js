/* =====================================================================
 * CoreNet Lab — cours.js
 * Auteur : Hassami COMPAORE
 * Cours « Réseaux cœurs mobiles, de la 2G à la 5G » intégré à la
 * documentation (bouton 📖 Documentation). Progression par paliers :
 *   Palier 1 — Bac Pro / CAP        (découverte)
 *   Palier 2 — BTS / BUT            (fondamentaux)
 *   Palier 3 — Licence              (architecture, NGN / IMS)
 *   Palier 4 — Master / Ingénieur   (expertise 5GC)
 *   Cursus  — Virtualisation NFV / SDN (formation complète)
 *
 * Chargé après docs.js : ajoute ses rubriques à CNLDocs (groupes et
 * chapitres), juste après l'aide-mémoire. Aucune dépendance au DOM.
 * Chaque chapitre : niveau, durée, objectifs, cours, « à retenir »,
 * quiz d'autoévaluation (réponses dépliables), liens vers les call flows.
 * Règle pédagogique : aucune page ne désigne la panne d'un TP intégré.
 * ===================================================================== */
(function (global) {
  'use strict';
  const DOCS = global.CNLDocs;
  if (!DOCS) return;
  const SIM = global.SIM || { workflows: [] };

  /* ---------------- Rubriques ---------------- */
  const P1 = 'Cours 1 — Bac Pro / CAP';
  const P2 = 'Cours 2 — BTS / BUT';
  const P3 = 'Cours 3 — Licence';
  const P4 = 'Cours 4 — Master / Ingénieur';
  const RUBRIQUES = [P1, P2, P3, P4];
  const apres = DOCS.groupes.indexOf('Aide-mémoire');
  DOCS.groupes.splice(apres >= 0 ? apres + 1 : DOCS.groupes.length, 0, ...RUBRIQUES);

  /* ---------------- Outils de mise en page ---------------- */
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const tableau = (tete, lignes) => `<table class="doc-table"><thead><tr>${tete.map((t) => `<th>${t}</th>`).join('')}</tr></thead><tbody>` +
    lignes.map((l) => `<tr>${l.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('') + '</tbody></table>';
  const lien = (chap, sec, txt) => `<a href="#" data-doc="${chap}"${sec ? ` data-sec="${sec}"` : ''}>${txt}</a>`;
  const ul = (l) => '<ul>' + l.map((x) => `<li>${x}</li>`).join('') + '</ul>';
  const ol = (l) => '<ol>' + l.map((x) => `<li>${x}</li>`).join('') + '</ol>';
  const note = (txt) => `<p class="doc-note">${txt}</p>`;
  const retenir = (l) => `<div class="cours-retenir"><b>À retenir</b>${ul(l)}</div>`;
  const definition = (mot, txt) => `<div class="cours-def"><b>${mot}</b> — ${txt}</div>`;
  const exemple = (txt) => `<div class="cours-ex"><b>Exemple</b> ${txt}</div>`;
  // Lien vers un call flow du simulateur (ignoré s'il n'existe pas dans ce paquet)
  const voir = (id, txt) => {
    const wf = (SIM.workflows || []).find((w) => w.id === id);
    return wf ? `<button class="cours-voir" data-voir-wf="${esc(id)}">▶ ${txt || esc(wf.title)}</button>` : '';
  };
  // Quiz : la réponse est dépliable (<details>), pas de JavaScript
  const quiz = (qs) => '<div class="cours-quiz">' + qs.map((q, i) =>
    `<div class="cours-q"><p><b>Q${i + 1}.</b> ${q.q}</p>${q.choix ? ul(q.choix) : ''}<details><summary>Voir la réponse</summary><p>${q.r}</p></details></div>`).join('') + '</div>';
  // En-tête de chapitre : niveau, durée, prérequis, objectifs
  const entete = (o) => `<div class="cours-entete"><span class="cours-niveau">${o.niveau}</span><span class="cours-duree">⏱ ${o.duree}</span>` +
    (o.prerequis ? `<span class="cours-pre">Prérequis : ${o.prerequis}</span>` : '') + '</div>' +
    `<div class="cours-objectifs"><b>Objectifs — à la fin de ce chapitre, vous savez :</b>${ul(o.objectifs)}</div>`;

  // Figures SVG aux couleurs du thème (classes définies dans style.css)
  const fig = (w, h, label, corps) => `<figure class="doc-fig cours-fig"><svg viewBox="0 0 ${w} ${h}" width="${w}" font-family="system-ui, sans-serif" font-size="12" role="img" aria-label="${esc(label)}">${corps}</svg><figcaption>${esc(label)}</figcaption></figure>`;
  const boite = (x, y, w, h, titre, sous, cls) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" class="cv-b ${cls || ''}"/>` +
    `<text x="${x + w / 2}" y="${y + (sous ? h / 2 - 2 : h / 2 + 4)}" text-anchor="middle" class="cv-t">${titre}</text>` +
    (sous ? `<text x="${x + w / 2}" y="${y + h / 2 + 14}" text-anchor="middle" class="cv-m">${sous}</text>` : '');
  const fleche = (x1, y1, x2, y2, txt, cls) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="cv-l ${cls || ''}" marker-end="url(#cv-fl)"/>` +
    (txt ? `<text x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2 - 6}" text-anchor="middle" class="cv-m">${txt}</text>` : '');
  const trait = (x1, y1, x2, y2, txt) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="cv-l"/>` +
    (txt ? `<text x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2 - 6}" text-anchor="middle" class="cv-m">${txt}</text>` : '');
  const DEFS = '<defs><marker id="cv-fl" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="cv-pointe"/></marker></defs>';

  const chapitres = [];

  /* =================================================================
   * PRÉSENTATION DU CURSUS
   * ================================================================= */
  chapitres.push({
    id: 'cours-presentation', groupe: P1, titre: 'Présentation du cursus',
    intro: '<p>Ce cours accompagne le simulateur. Il part de zéro (aucune connaissance des réseaux n\'est supposée) et monte progressivement jusqu\'au niveau attendu d\'un ingénieur cœur de réseau. Chaque palier s\'appuie sur le précédent.</p>',
    sections: [
      { id: 'paliers', titre: 'Les paliers et leur public', html: tableau(['Palier', 'Public visé', 'Ce qu\'on y apprend', 'Durée indicative'], [
        ['1 — Découverte', 'Bac Pro SN / CIEL, CAP, grand public curieux', 'À quoi sert un réseau mobile, ses grandes parties, le trajet d\'un appel, d\'un SMS, d\'une connexion Internet, le vocabulaire de base', '8 h'],
        ['2 — Fondamentaux', 'BTS CIEL / SN, BUT Réseaux et Télécoms (1re et 2e année)', 'Les équipements du cœur 2G / 3G, la signalisation SS7, la mobilité, la sécurité, les données en mode paquet', '24 h'],
        ['3 — Architecture', 'Licence (L3), licence professionnelle, BUT 3e année', 'L\'EPC 4G, la QoS, la voix en 4G, le NGN et l\'IMS, l\'itinérance et l\'interconnexion', '30 h'],
        ['4 — Expertise', 'Master, cycle ingénieur, techniciens confirmés', 'Le cœur 5G orienté services, les sessions et la QoS 5G, la sécurité 5G, l\'interfonctionnement 4G / 5G, le slicing, l\'itinérance 5G', '30 h'],
        ['Cursus NFV / SDN', 'Licence pro, Master, ingénieurs (après le palier 3)', 'Virtualisation des fonctions réseau, cloud-native, SDN, orchestration, automatisation, cœurs 5G et IMS open source, SBC d\'interconnexion, Open RAN : un parcours de formation complet', '52 h'],
      ]) + note('Les durées comprennent le cours, la manipulation du simulateur et les quiz. Un enseignant peut ne retenir que certains chapitres.') },
      { id: 'methode', titre: 'Comment travailler', html: ol([
        'Lisez les <b>objectifs</b> en tête de chapitre : ils disent ce que vous devez savoir faire à la fin.',
        'Lisez le cours. Les mots en gras sont des <b>définitions</b> à connaître.',
        'Cliquez sur les boutons <b>▶</b> : ils ouvrent le call flow correspondant dans le simulateur. Rejouez-le pas à pas et observez la topologie.',
        'Relisez l\'encadré <b>À retenir</b>.',
        'Faites le <b>quiz</b> sans regarder le cours, puis dépliez les réponses pour vous corriger.',
      ]) },
      { id: 'liens', titre: 'Liens avec le reste de l\'application', html: ul([
        'L\'' + lien('sigles', null, 'aide-mémoire') + ' donne les sigles, les équipements, les interfaces et les protocoles.',
        'La ' + lien('methode', null, 'méthode de dépannage') + ' prolonge le cours par la pratique : les TP partent d\'une trace en échec.',
        'Le ' + lien('catalogue', null, 'catalogue des call flows') + ' liste tous les échanges rejouables.',
      ]) },
    ],
  });

  /* =================================================================
   * PALIER 1 — Chapitre 1 : qu'est-ce qu'un réseau mobile ?
   * ================================================================= */
  const FIG_RESEAU = fig(720, 250, 'Les trois grandes parties d\'un réseau mobile', DEFS +
    boite(10, 90, 110, 60, '📱 Terminal', 'téléphone + SIM') +
    `<rect x="150" y="30" width="190" height="190" rx="10" class="cv-zone"/><text x="245" y="50" text-anchor="middle" class="cv-t">Réseau d'accès radio</text>` +
    boite(175, 70, 140, 50, 'Antenne', 'station de base') + boite(175, 140, 140, 50, 'Contrôleur', '(2G / 3G)') +
    `<rect x="370" y="30" width="200" height="190" rx="10" class="cv-zone"/><text x="470" y="50" text-anchor="middle" class="cv-t">Cœur de réseau</text>` +
    boite(390, 70, 160, 40, 'Commutation', 'appels, sessions') + boite(390, 118, 160, 40, 'Base des abonnés', 'droits, position') + boite(390, 166, 160, 40, 'Passerelles', 'vers les autres réseaux') +
    boite(600, 60, 110, 45, '☎ Fixe', 'autres opérateurs') + boite(600, 135, 110, 45, '🌐 Internet', 'serveurs, sites') +
    fleche(120, 120, 175, 95, 'ondes') + trait(245, 120, 245, 140) + fleche(315, 165, 390, 140, 'câble / fibre') +
    fleche(550, 120, 600, 85) + fleche(550, 185, 600, 158));

  chapitres.push({
    id: 'cours-p1-reseau', groupe: P1, titre: '1. Qu\'est-ce qu\'un réseau mobile ?',
    intro: entete({ niveau: 'Palier 1 — Bac Pro / CAP', duree: '2 h', objectifs: [
      'citer les trois grandes parties d\'un réseau mobile et le rôle de chacune ;',
      'expliquer pourquoi le réseau doit toujours savoir où se trouve un abonné ;',
      'dire ce que contient une carte SIM et à quoi elle sert ;',
      'situer le « cœur de réseau » par rapport à l\'antenne.',
    ] }),
    sections: [
      { id: 'besoin', titre: 'Le besoin : communiquer en se déplaçant', html:
        '<p>Un téléphone fixe est relié par un fil à un central téléphonique : le réseau sait toujours où il se trouve. Un téléphone mobile, lui, se déplace. Le réseau doit donc résoudre trois problèmes que le fixe ne connaît pas :</p>' +
        ol(['<b>remplacer le fil par des ondes radio</b>, entre le téléphone et une antenne proche ;',
          '<b>savoir à tout moment où est l\'abonné</b>, pour pouvoir lui faire sonner un appel ;',
          '<b>vérifier qui il est</b> : n\'importe qui peut émettre des ondes, il faut donc prouver qu\'on est bien un client.']) +
        '<p>Tout le reste du cours développe ces trois idées : la radio, la mobilité et la sécurité.</p>' },
      { id: 'parties', titre: 'Les trois grandes parties', html: FIG_RESEAU +
        definition('Le terminal', 'le téléphone, la tablette, le modem 4G / 5G ou l\'objet connecté, avec sa carte SIM.') +
        definition('Le réseau d\'accès radio', 'les antennes installées sur des pylônes ou des toits (les « sites »), et en 2G / 3G des contrôleurs qui les pilotent. Il transporte les ondes jusqu\'au réseau fixe de l\'opérateur.') +
        definition('Le cœur de réseau', 'le « cerveau » de l\'opérateur, installé dans quelques salles techniques (data centers). Il sait qui sont les abonnés et où ils sont, il établit les appels et les connexions Internet, et il relie le réseau mobile aux autres réseaux.') +
        exemple('Une ville moyenne compte des centaines d\'antennes, mais tout un pays n\'a que quelques sites de cœur de réseau, souvent doublés pour la sécurité.') +
        note('Ce simulateur s\'intéresse au <b>cœur de réseau</b> : c\'est là que circulent les messages de signalisation que vous rejouerez.') },
      { id: 'cellules', titre: 'Les cellules : pourquoi « cellulaire » ?', html:
        '<p>Une antenne ne couvre qu\'une petite zone, appelée <b>cellule</b> : quelques centaines de mètres en ville, quelques kilomètres à la campagne. Le territoire est pavé de cellules qui se chevauchent légèrement. Comme le nombre de fréquences est limité, les mêmes fréquences sont réutilisées dans des cellules éloignées les unes des autres : c\'est ce qui permet de servir des millions d\'abonnés.</p>' +
        definition('Le handover (transfert intercellulaire)', 'quand vous téléphonez en voiture et que vous passez d\'une cellule à l\'autre, la communication est transférée d\'une antenne à la suivante sans coupure.') +
        definition('La mise à jour de localisation', 'quand votre téléphone est allumé mais que vous ne téléphonez pas, il prévient le réseau chaque fois qu\'il change de grande zone (un groupe de cellules). Ainsi le cœur de réseau sait toujours dans quelle zone vous chercher.') +
        voir('2g-lu', 'Voir une mise à jour de localisation (2G)') },
      { id: 'sim', titre: 'La carte SIM : l\'identité de l\'abonné', html:
        '<p>La carte SIM (aujourd\'hui souvent une eSIM, puce soudée dans le téléphone) appartient à l\'opérateur. Elle contient :</p>' +
        ul(['l\'<b>IMSI</b>, le numéro d\'abonné international, unique au monde, utilisé par le réseau (ce n\'est pas votre numéro de téléphone) ;',
          'une <b>clé secrète</b> (Ki ou K), connue seulement de la SIM et du cœur de réseau, qui sert à prouver l\'identité de l\'abonné ;',
          'des réglages de l\'opérateur : réseaux préférés à l\'étranger, numéro du centre de SMS, etc.']) +
        '<p>Votre <b>numéro de téléphone</b> (MSISDN) n\'est pas forcément écrit dans la SIM : c\'est le cœur de réseau qui fait la correspondance entre l\'IMSI et le numéro. C\'est pour cela qu\'on peut garder son numéro en changeant de carte.</p>' +
        note('La clé secrète ne sort jamais de la SIM : même l\'opérateur ne la transmet pas sur les ondes. La SIM répond à un « défi » envoyé par le réseau : c\'est l\'<b>authentification</b>.') },
      { id: 'operateurs', titre: 'Les opérateurs et les autres réseaux', html:
        '<p>Un abonné doit pouvoir joindre un abonné d\'un autre opérateur, un téléphone fixe, ou un site Internet. Le cœur de réseau est donc relié :</p>' +
        ul(['aux <b>autres opérateurs mobiles et fixes</b> du pays (c\'est l\'<b>interconnexion</b>) ;',
          'aux <b>opérateurs étrangers</b>, pour l\'<b>itinérance</b> (« roaming ») : utiliser son téléphone à l\'étranger ;',
          'à <b>Internet</b>, par des passerelles.']) },
      { id: 'retenir', titre: 'À retenir', html: retenir([
        'Un réseau mobile = <b>terminal</b> + <b>réseau d\'accès radio</b> (antennes) + <b>cœur de réseau</b> (le cerveau).',
        'Le cœur de réseau sait <b>qui</b> est l\'abonné (SIM, authentification) et <b>où</b> il est (mises à jour de localisation).',
        'Le territoire est découpé en <b>cellules</b> ; le <b>handover</b> fait passer une communication d\'une cellule à l\'autre.',
        'L\'<b>IMSI</b> identifie l\'abonné pour le réseau ; le <b>MSISDN</b> est son numéro de téléphone.',
      ]) },
      { id: 'quiz', titre: 'Quiz', html: quiz([
        { q: 'Quelles sont les trois grandes parties d\'un réseau mobile ?', r: 'Le terminal (avec sa SIM), le réseau d\'accès radio (antennes et contrôleurs) et le cœur de réseau.' },
        { q: 'Pourquoi le téléphone prévient-il le réseau quand il change de zone, même sans téléphoner ?', r: 'Pour que le cœur de réseau sache dans quelle zone le chercher (faire sonner son téléphone) en cas d\'appel entrant.' },
        { q: 'Votre numéro de téléphone est-il l\'identifiant utilisé par le réseau ?', choix: ['a) Oui, c\'est l\'IMSI', 'b) Non, le réseau utilise l\'IMSI, le numéro est le MSISDN', 'c) Non, le réseau utilise le numéro de série du téléphone'], r: 'b). Le réseau identifie l\'abonné par l\'IMSI, stocké dans la SIM ; le MSISDN est le numéro composé par vos correspondants. Le numéro de série du téléphone (IMEI) identifie l\'appareil, pas l\'abonné.' },
        { q: 'Que se passe-t-il quand on téléphone en voiture et qu\'on change de cellule ?', r: 'Un handover : la communication est transférée de l\'antenne de l\'ancienne cellule à celle de la nouvelle, sans coupure.' },
        { q: 'La clé secrète de la SIM est-elle envoyée sur les ondes lors de l\'authentification ?', r: 'Non. Le réseau envoie un nombre aléatoire (défi) ; la SIM calcule une réponse avec sa clé, et le réseau compare avec le résultat attendu. La clé ne circule jamais.' },
      ]) },
    ],
  });

  /* =================================================================
   * PALIER 1 — Chapitre 2 : de la 1G à la 5G
   * ================================================================= */
  const FIG_FRISE = fig(720, 170, 'Frise des générations de réseaux mobiles', DEFS +
    `<line x1="20" y1="80" x2="705" y2="80" class="cv-l" marker-end="url(#cv-fl)"/>` +
    [['1G', '1980', 'voix analogique'], ['2G', '1992', 'voix numérique, SMS'], ['3G', '2002', 'Internet mobile'], ['4G', '2010', 'haut débit, tout IP'], ['5G', '2019', 'très haut débit, objets, faible latence'], ['6G', '≈ 2030', 'en préparation']]
      .map(([g, a, t], i) => { const x = 50 + i * 125; return `<circle cx="${x}" cy="80" r="16" class="cv-b"/><text x="${x}" y="85" text-anchor="middle" class="cv-t">${g}</text>` +
        `<text x="${x}" y="50" text-anchor="middle" class="cv-m">${a}</text><text x="${x}" y="118" text-anchor="middle" class="cv-m">${t.split(', ')[0]}</text>` +
        (t.split(', ')[1] ? `<text x="${x}" y="134" text-anchor="middle" class="cv-m">${t.split(', ').slice(1).join(', ')}</text>` : ''); }).join(''));

  chapitres.push({
    id: 'cours-p1-generations', groupe: P1, titre: '2. De la 1G à la 5G',
    intro: entete({ niveau: 'Palier 1 — Bac Pro / CAP', duree: '2 h', prerequis: 'chapitre 1', objectifs: [
      'situer chaque génération dans le temps et citer son service phare ;',
      'expliquer la différence entre « commutation de circuits » et « commutation de paquets » ;',
      'comprendre pourquoi la voix est passée sur IP en 4G ;',
      'citer les trois grandes familles d\'usages de la 5G.',
    ] }),
    sections: [
      { id: 'frise', titre: 'Une génération tous les dix ans environ', html: FIG_FRISE +
        tableau(['Génération', 'Norme (nom)', 'Service phare', 'Débit typique', 'Cœur de réseau'], [
          ['1G', 'NMT, AMPS, Radiocom 2000', 'voix analogique, non chiffrée', '—', 'circuits analogiques'],
          ['2G', 'GSM, puis GPRS / EDGE (2,5G / 2,75G)', 'voix numérique, SMS, premiers accès Internet', '10 à 200 kbit/s', 'circuits (MSC) + paquets (GPRS)'],
          ['3G', 'UMTS, puis HSPA (3G+)', 'Internet mobile, appels vidéo', '0,4 à 42 Mbit/s', 'circuits + paquets'],
          ['4G', 'LTE, LTE-Advanced', 'haut débit, vidéo, voix sur IP (VoLTE)', '20 à 300 Mbit/s (et plus)', 'tout IP (EPC) + IMS pour la voix'],
          ['5G', 'NR (New Radio)', 'très haut débit, objets massifs, faible latence', '100 Mbit/s à plusieurs Gbit/s', '5GC orienté services, logiciel, virtualisé'],
        ]) },
      { id: 'circuits-paquets', titre: 'Circuits ou paquets : la grande bascule', html:
        definition('Commutation de circuits', 'pendant toute la durée d\'un appel, un chemin est réservé de bout en bout, même pendant les silences. C\'est simple et la qualité est garantie, mais les ressources sont mal utilisées. C\'est le principe du téléphone classique, de la 1G, de la voix 2G et 3G.') +
        definition('Commutation de paquets', 'les informations sont découpées en petits paquets qui empruntent le réseau seulement quand il y a quelque chose à envoyer, comme des lettres à la poste. Les ressources sont partagées entre tous les utilisateurs. C\'est le principe d\'Internet (IP).') +
        '<p>La 2G et la 3G avaient <b>deux cœurs côte à côte</b> : un pour les appels (circuits), un pour les données (paquets). La 4G a fait le grand saut : <b>tout passe en paquets IP</b>, y compris la voix. La 5G poursuit dans cette voie.</p>' +
        exemple('Un appel téléphonique en 2G occupe un circuit de 13 kbit/s pendant 3 minutes, même quand personne ne parle. En VoLTE (4G), les paquets de voix ne sont envoyés que lorsqu\'on parle, et les autres abonnés profitent des ressources libérées.') },
      { id: 'voix-ip', titre: 'Pourquoi la voix sur IP ?', html:
        ul(['un <b>seul réseau</b> à exploiter au lieu de deux : moins d\'équipements, moins de coûts ;',
          'une <b>meilleure qualité</b> : la VoLTE utilise un codage haute définition (HD Voice) ;',
          'un <b>établissement d\'appel plus rapide</b> (environ 2 s contre 5 à 7 s) ;',
          'de <b>nouveaux services</b> faciles à ajouter (vidéo, messagerie enrichie), comme sur Internet.']) +
        '<p>Pour gérer les appels sur IP, les opérateurs utilisent une plateforme appelée <b>IMS</b> (IP Multimedia Subsystem), étudiée au palier 3.</p>' +
        voir('4g-volte-mo', 'Voir un appel VoLTE (4G)') + ' ' + voir('2g-moc', 'Voir un appel 2G (circuits)') },
      { id: '5g', titre: 'La 5G : trois familles d\'usages', html:
        tableau(['Famille', 'Signification', 'Exemples'], [
          ['eMBB', 'enhanced Mobile Broadband — très haut débit', 'vidéo 4K, réalité virtuelle, box Internet 5G'],
          ['URLLC', 'Ultra-Reliable Low Latency — fiabilité et réaction en quelques millisecondes', 'robots industriels, véhicules connectés, chirurgie à distance'],
          ['mMTC', 'massive Machine-Type Communications — des millions d\'objets', 'compteurs, capteurs agricoles, ville intelligente'],
        ]) +
        '<p>Un même réseau 5G sert ces usages très différents grâce au <b>découpage en tranches</b> (« network slicing ») : plusieurs réseaux virtuels sur la même infrastructure, chacun réglé pour son usage.</p>' +
        note('On distingue la 5G <b>NSA</b> (non autonome : antennes 5G, mais cœur 4G) et la 5G <b>SA</b> (autonome : cœur 5G). Les fonctions les plus avancées (slicing, très faible latence) demandent la 5G SA.') },
      { id: 'coexistence', titre: 'Les générations cohabitent', html:
        '<p>Une nouvelle génération ne remplace pas immédiatement l\'ancienne : un opérateur exploite souvent la 2G, la 4G et la 5G en même temps. La 3G et la 2G sont progressivement arrêtées pour réutiliser leurs fréquences. Le téléphone choisit la meilleure génération disponible et peut passer de l\'une à l\'autre, par exemple de la 5G à la 4G pour un appel.</p>' +
        voir('5g-epsfb', 'Voir un appel qui démarre en 5G et passe en 4G (EPS Fallback)') },
      { id: 'retenir', titre: 'À retenir', html: retenir([
        '1G analogique ; 2G numérique + SMS ; 3G Internet mobile ; 4G tout IP ; 5G très haut débit, objets, faible latence.',
        'Circuits : un chemin réservé pendant tout l\'appel. Paquets : ressources partagées, envoi seulement si nécessaire.',
        'Depuis la 4G, la voix passe sur IP (VoLTE, puis VoNR en 5G), gérée par l\'IMS.',
        '5G = eMBB (débit) + URLLC (latence, fiabilité) + mMTC (objets massifs).',
      ]) },
      { id: 'quiz', titre: 'Quiz', html: quiz([
        { q: 'Quelle génération a introduit le SMS ?', r: 'La 2G (GSM).' },
        { q: 'En 2G, combien de « cœurs » cohabitent, et pour quels services ?', r: 'Deux : un cœur en commutation de circuits pour la voix et les SMS (MSC), et un cœur en commutation de paquets pour les données (GPRS).' },
        { q: 'Citez deux avantages de la voix sur IP.', r: 'Par exemple : un seul réseau à exploiter, une meilleure qualité (HD Voice), un établissement d\'appel plus rapide, des services nouveaux.' },
        { q: 'Une usine veut piloter ses robots sans fil avec un temps de réaction de quelques millisecondes. Quelle famille d\'usage 5G ?', choix: ['a) eMBB', 'b) URLLC', 'c) mMTC'], r: 'b) URLLC : faible latence et grande fiabilité.' },
        { q: 'Que signifie « 5G NSA » ?', r: 'Non Stand-Alone : la radio est 5G, mais le cœur de réseau reste celui de la 4G. En 5G SA, le cœur est un vrai cœur 5G.' },
      ]) },
    ],
  });

  /* =================================================================
   * PALIER 1 — Chapitre 3 : le trajet d'un appel, d'un SMS, d'une connexion
   * ================================================================= */
  const FIG_APPEL = fig(720, 210, 'Le trajet simplifié d\'un appel entre deux mobiles', DEFS +
    boite(10, 80, 100, 50, '📱 Alice', 'appelante') + boite(140, 80, 100, 50, 'Antenne', 'cellule d\'Alice') +
    boite(270, 20, 180, 50, 'Base des abonnés', 'où est Bob ?') + boite(300, 80, 120, 50, 'Commutateur', 'cœur de réseau') +
    boite(480, 80, 100, 50, 'Antenne', 'cellule de Bob') + boite(610, 80, 100, 50, '📱 Bob', 'appelé') +
    fleche(110, 105, 140, 105, '①') + fleche(240, 105, 300, 105, '②') + fleche(360, 80, 360, 70, '') + `<text x="380" y="78" class="cv-m">③</text>` +
    fleche(420, 105, 480, 105, '④') + fleche(580, 105, 610, 105, '⑤') +
    `<text x="360" y="170" text-anchor="middle" class="cv-m">① numérotation  ② demande au cœur  ③ recherche de Bob  ④ appel vers sa zone  ⑤ sonnerie</text>`);

  chapitres.push({
    id: 'cours-p1-trajets', groupe: P1, titre: '3. Le trajet d\'un appel, d\'un SMS, d\'une connexion',
    intro: entete({ niveau: 'Palier 1 — Bac Pro / CAP', duree: '2 h', prerequis: 'chapitres 1 et 2', objectifs: [
      'décrire, dans l\'ordre, les grandes étapes d\'un appel entre deux mobiles ;',
      'expliquer pourquoi un SMS peut être reçu plus tard, téléphone éteint ;',
      'décrire ce qui se passe quand on allume les données mobiles ;',
      'distinguer la « signalisation » des « données utiles ».',
    ] }),
    sections: [
      { id: 'signalisation', titre: 'Signalisation et données utiles', html:
        definition('La signalisation', 'les messages que les équipements s\'échangent pour organiser une communication : « qui appelle qui ? », « où est l\'abonné ? », « l\'appelé a-t-il décroché ? ». C\'est le « dialogue des machines ».') +
        definition('Les données utiles (plan usager)', 'ce que l\'utilisateur échange vraiment : sa voix, le texte d\'un SMS, une page web, une vidéo.') +
        '<p>Avant qu\'un seul mot ne soit échangé, des dizaines de messages de signalisation ont circulé. Ce sont ces messages que le simulateur affiche dans le <b>diagramme de séquence</b>.</p>' +
        exemple('C\'est comme organiser une réunion : il faut d\'abord des courriels pour fixer la date, le lieu et inviter les participants (signalisation), avant la réunion elle-même (données utiles).') },
      { id: 'appel', titre: 'Un appel entre deux mobiles', html: FIG_APPEL + ol([
        '<b>Alice compose le numéro</b>. Son téléphone demande un canal radio à l\'antenne, puis envoie une demande d\'appel au cœur de réseau.',
        'Le cœur de réseau <b>vérifie Alice</b> : est-elle bien cliente, a-t-elle le droit d\'appeler (forfait, crédit) ? Il peut lui demander de s\'authentifier.',
        'Le cœur de réseau <b>cherche Bob</b> : il interroge la base des abonnés, qui sait dans quelle zone Bob s\'est signalé pour la dernière fois.',
        'Le cœur de réseau envoie un <b>avis de recherche</b> (« paging ») à toutes les antennes de la zone de Bob. Le téléphone de Bob se reconnaît et répond.',
        'Le téléphone de Bob <b>sonne</b> ; Alice entend la tonalité de retour d\'appel.',
        'Bob <b>décroche</b> : un chemin est établi pour la voix, et la taxation démarre.',
        'L\'un des deux <b>raccroche</b> : les ressources sont libérées et un ticket de taxation est enregistré.',
      ]) + voir('2g-mtc', 'Voir un appel reçu par un mobile (2G)') },
      { id: 'sms', titre: 'Un SMS : « enregistrer puis faire suivre »', html:
        '<p>Le SMS ne fonctionne pas comme un appel. Il passe par un <b>centre de messages</b> (SMSC) qui le <b>stocke</b> puis le <b>remet</b> :</p>' +
        ol(['le téléphone d\'Alice envoie le SMS au centre de messages de son opérateur ;',
          'le centre accuse réception (Alice voit « envoyé ») ;',
          'le centre demande à la base des abonnés où se trouve Bob ;',
          'il envoie le SMS vers la zone de Bob ; le téléphone de Bob le reçoit et accuse réception ;',
          'si Bob est injoignable (téléphone éteint, hors couverture), le centre <b>garde le SMS</b> et réessaie plus tard. La base des abonnés le prévient dès que Bob réapparaît.']) +
        note('C\'est pour cela qu\'on peut recevoir un SMS plusieurs heures après son envoi, en rallumant son téléphone.') +
        voir('5g-sms', 'Voir un SMS en 5G') },
      { id: 'data', titre: 'Allumer les données mobiles', html:
        '<p>Quand vous activez les données mobiles, votre téléphone demande au cœur de réseau une <b>session de données</b> :</p>' +
        ol(['le téléphone s\'identifie et s\'authentifie auprès du cœur de réseau ;',
          'il indique le service voulu (le « nom du point d\'accès », par exemple <i>internet</i>) ;',
          'le cœur de réseau vérifie les droits de l\'abonné (forfait, débit autorisé) ;',
          'une <b>passerelle</b> du cœur de réseau attribue au téléphone une <b>adresse IP</b>, comme une box Internet le fait pour un ordinateur ;',
          'un « tuyau » est établi entre le téléphone et la passerelle ; tous les paquets vers Internet l\'empruntent.']) +
        '<p>Cette session reste ouverte tant que les données sont activées, même quand vous vous déplacez : le cœur de réseau déplace le « tuyau » d\'antenne en antenne.</p>' +
        voir('4g-attach', 'Voir l\'attachement 4G et l\'ouverture de la session') + ' ' + voir('5g-pdu', 'Voir l\'ouverture d\'une session 5G') },
      { id: 'retenir', titre: 'À retenir', html: retenir([
        'La <b>signalisation</b> organise la communication ; les <b>données utiles</b> sont la voix, le texte, la vidéo.',
        'Appel : demande → vérification de l\'appelant → recherche de l\'appelé (paging) → sonnerie → décroché → taxation.',
        'SMS : stocké par le <b>centre de messages</b>, puis remis ; il attend si le destinataire est injoignable.',
        'Données : une session avec une <b>adresse IP</b> attribuée par une passerelle du cœur de réseau.',
      ]) },
      { id: 'quiz', titre: 'Quiz', html: quiz([
        { q: 'Qu\'est-ce que le paging ?', r: 'L\'avis de recherche envoyé par le réseau à toutes les antennes de la zone où se trouve l\'abonné appelé, pour que son téléphone se manifeste.' },
        { q: 'Bob a éteint son téléphone. Alice lui envoie un SMS. Que se passe-t-il ?', r: 'Le centre de messages garde le SMS et le remettra quand Bob rallumera son téléphone (la base des abonnés prévient le centre).' },
        { q: 'Qui attribue l\'adresse IP du téléphone quand on active les données mobiles ?', choix: ['a) L\'antenne', 'b) Une passerelle du cœur de réseau', 'c) La carte SIM'], r: 'b) Une passerelle du cœur de réseau (GGSN en 3G, P-GW en 4G, SMF / UPF en 5G).' },
        { q: 'Classez : « Bob décroche », « paging », « Alice compose », « le téléphone de Bob sonne ».', r: 'Alice compose → paging → le téléphone de Bob sonne → Bob décroche.' },
        { q: 'La voix d\'une conversation fait-elle partie de la signalisation ?', r: 'Non : c\'est une donnée utile (plan usager). La signalisation, ce sont les messages qui organisent l\'appel.' },
      ]) },
    ],
  });

  /* =================================================================
   * PALIER 1 — Chapitre 4 : le vocabulaire de base
   * ================================================================= */
  chapitres.push({
    id: 'cours-p1-vocabulaire', groupe: P1, titre: '4. Le vocabulaire de base',
    intro: entete({ niveau: 'Palier 1 — Bac Pro / CAP', duree: '2 h', prerequis: 'chapitres 1 à 3', objectifs: [
      'distinguer IMSI, MSISDN, IMEI et identité temporaire ;',
      'lire un IMSI : pays, opérateur, abonné ;',
      'expliquer itinérance, interconnexion, handover et couverture ;',
      'utiliser le simulateur pour retrouver ces identifiants dans un message.',
    ] }),
    sections: [
      { id: 'identifiants', titre: 'Les identifiants', html: tableau(['Identifiant', 'Ce qu\'il identifie', 'Où il est', 'Exemple'], [
        ['<b>IMSI</b>', 'l\'abonné (sa carte SIM), pour le réseau', 'SIM et base des abonnés', '208 01 0123456789'],
        ['<b>MSISDN</b>', 'le numéro de téléphone de l\'abonné', 'base des abonnés', '+33 6 12 34 56 78'],
        ['<b>IMEI</b>', 'le téléphone lui-même (l\'appareil)', 'le téléphone (tapez *#06#)', '35 209900 176148 1'],
        ['<b>TMSI / GUTI</b>', 'identité temporaire qui remplace l\'IMSI sur les ondes, pour la confidentialité', 'téléphone et cœur de réseau', '0x4F2A19C3'],
        ['<b>Adresse IP</b>', 'le téléphone pendant une session de données', 'attribuée par le cœur de réseau', '10.45.0.12'],
      ]) + note('L\'IMSI est rarement envoyé sur les ondes : le réseau donne une identité temporaire (TMSI en 2G / 3G, GUTI en 4G / 5G) pour éviter qu\'on puisse suivre un abonné à la trace. En 5G, l\'IMSI est même chiffré (SUCI).') },
      { id: 'imsi', titre: 'Lire un IMSI', html:
        '<p>Un IMSI compte au plus 15 chiffres, en trois parties :</p>' +
        tableau(['Partie', 'Rôle', 'Exemple (208 01 0123456789)'], [
          ['<b>MCC</b> (Mobile Country Code)', 'le pays', '208 = France (613 = Burkina Faso, 612 = Côte d\'Ivoire, 608 = Sénégal)'],
          ['<b>MNC</b> (Mobile Network Code)', 'l\'opérateur dans le pays', '01'],
          ['<b>MSIN</b>', 'l\'abonné chez cet opérateur', '0123456789'],
        ]) +
        '<p>Le couple MCC + MNC désigne le <b>réseau</b> d\'un opérateur : on l\'appelle le <b>PLMN</b> (Public Land Mobile Network). Dans le simulateur, les réseaux fictifs utilisent les codes de test 001-01 (réseau nominal) et 002-05 (réseau visité).</p>' +
        exemple('Un abonné dont l\'IMSI commence par 613 et qui se trouve au Ghana est en itinérance : le réseau ghanéen voit qu\'il vient du Burkina Faso et interroge son opérateur d\'origine.') },
      { id: 'mots', titre: 'Les mots du métier', html: tableau(['Mot', 'Définition simple'], [
        ['Couverture', 'zone où le réseau d\'un opérateur est disponible'],
        ['Cellule', 'zone couverte par une antenne'],
        ['Zone de localisation', 'groupe de cellules ; le téléphone prévient le réseau quand il en change'],
        ['Handover', 'transfert d\'une communication en cours d\'une cellule à une autre'],
        ['Itinérance (roaming)', 'utilisation du réseau d\'un autre opérateur, le plus souvent à l\'étranger'],
        ['Réseau nominal / visité', 'réseau de son propre opérateur / réseau de l\'opérateur qui accueille l\'abonné en itinérance'],
        ['Interconnexion', 'liaison entre les réseaux de deux opérateurs, pour que leurs abonnés se joignent'],
        ['Signalisation', 'messages échangés entre équipements pour organiser les communications'],
        ['Taxation', 'enregistrement des consommations (tickets) pour la facturation'],
        ['3GPP', 'organisme mondial qui écrit les normes des réseaux mobiles, de la 3G à la 5G (et reprend la 2G)'],
      ]) },
      { id: 'tp', titre: 'Activité dans le simulateur', html: ol([
        'Ouvrez l\'onglet <b>2G</b>, puis le workflow « Location Update ». ' + voir('2g-lu', 'Ouvrir'),
        'Rejouez les messages un par un avec le bouton ▶.',
        'Cliquez sur le premier message et cherchez, dans l\'inspecteur, l\'identité présentée par le téléphone : est-ce un IMSI ou un TMSI ?',
        'Cherchez le message dans lequel le réseau attribue un nouveau TMSI.',
        'Notez le MCC et le MNC du réseau.',
      ]) + note('Si vous bloquez, le chapitre ' + lien('call-flow', null, 'Lire un call flow') + ' explique l\'écran.') },
      { id: 'retenir', titre: 'À retenir', html: retenir([
        'IMSI = l\'abonné (SIM) ; MSISDN = son numéro ; IMEI = l\'appareil ; TMSI / GUTI = identité temporaire.',
        'IMSI = MCC (pays) + MNC (opérateur) + MSIN (abonné) ; MCC + MNC = le PLMN.',
        'Itinérance : réseau visité ↔ réseau nominal. Interconnexion : entre opérateurs.',
      ]) },
      { id: 'quiz', titre: 'Quiz', html: quiz([
        { q: 'Un voleur change la carte SIM d\'un téléphone volé. Quel identifiant permet encore de reconnaître l\'appareil ?', r: 'L\'IMEI, qui identifie le téléphone et non la carte SIM. Les opérateurs peuvent bloquer un IMEI déclaré volé.' },
        { q: 'Dans l\'IMSI 613 03 1234567890, que désignent 613 et 03 ?', r: '613 est le MCC (Burkina Faso), 03 le MNC (l\'opérateur dans ce pays).' },
        { q: 'Pourquoi le réseau utilise-t-il un TMSI plutôt que l\'IMSI sur les ondes ?', r: 'Pour la confidentialité : une identité temporaire, changée régulièrement, empêche de suivre un abonné en écoutant les ondes.' },
        { q: 'Quelle différence entre itinérance et interconnexion ?', r: 'L\'itinérance, c\'est un abonné qui utilise le réseau d\'un autre opérateur (souvent à l\'étranger). L\'interconnexion, c\'est la liaison entre les réseaux de deux opérateurs pour que leurs abonnés puissent se joindre.' },
        { q: 'Que signifie PLMN, et comment est-il identifié ?', r: 'Public Land Mobile Network : le réseau mobile d\'un opérateur, identifié par son MCC et son MNC.' },
      ]) },
    ],
  });

  /* =================================================================
   * PALIER 2 — BTS / BUT : les fondamentaux du cœur 2G / 3G
   * ================================================================= */
  const FIG_GSM = fig(740, 300, 'Architecture d\'un réseau GSM (2G) et ses interfaces', DEFS +
    `<rect x="8" y="28" width="250" height="262" rx="10" class="cv-zone"/><text x="133" y="20" text-anchor="middle" class="cv-t">BSS — sous-système radio</text>` +
    `<rect x="272" y="28" width="460" height="262" rx="10" class="cv-zone"/><text x="502" y="20" text-anchor="middle" class="cv-t">NSS — sous-système réseau (cœur CS)</text>` +
    boite(18, 130, 60, 44, 'MS', 'mobile + SIM') + boite(98, 130, 60, 44, 'BTS', 'antenne') + boite(178, 130, 70, 44, 'BSC', 'contrôleur') +
    boite(300, 130, 100, 44, 'MSC / VLR', 'commutateur') + boite(300, 50, 100, 40, 'EIR', 'terminaux') +
    boite(460, 50, 110, 40, 'HLR / AuC', 'abonnés') + boite(460, 130, 110, 44, 'GMSC', 'passerelle') + boite(300, 220, 100, 44, 'SMSC', 'SMS (IWMSC)') +
    boite(620, 130, 100, 44, 'RTPC / autres', 'opérateurs') + boite(460, 220, 110, 44, 'Autre MSC / VLR', 'voisin') +
    trait(78, 152, 98, 152, 'Um') + trait(158, 152, 178, 152, 'Abis') + trait(248, 152, 300, 152, 'A') +
    trait(350, 130, 350, 90, 'F') + trait(400, 140, 460, 80, 'D') + trait(400, 152, 460, 152, 'ISUP') + trait(515, 130, 515, 90, 'C') +
    trait(570, 152, 620, 152, 'ISUP') + trait(350, 174, 350, 220, 'E') + trait(400, 200, 460, 235, 'E / G'));

  chapitres.push({
    id: 'cours-p2-coeur-cs', groupe: P2, titre: '5. Le cœur 2G en mode circuit',
    intro: entete({ niveau: 'Palier 2 — BTS / BUT', duree: '4 h', prerequis: 'palier 1', objectifs: [
      'nommer les équipements du BSS et du NSS GSM et décrire leur rôle ;',
      'associer chaque interface (Um, Abis, A, B à G) aux équipements qu\'elle relie ;',
      'dérouler un appel sortant et un appel entrant, y compris le rôle du MSRN ;',
      'expliquer le fonctionnement des services supplémentaires (renvois) et du SMS.',
    ] }),
    sections: [
      { id: 'architecture', titre: 'Architecture générale', html: FIG_GSM +
        '<p>Le réseau GSM, normalisé par l\'ETSI à partir de 1987, se divise en deux sous-systèmes. Le <b>BSS</b> (Base Station Subsystem) gère tout ce qui est radio ; le <b>NSS</b> (Network and Switching Subsystem) gère les abonnés et les appels : c\'est le cœur de réseau en commutation de circuits. Un troisième ensemble, l\'<b>OSS</b> (Operation Support System), assure l\'exploitation (supervision, configuration).</p>' },
      { id: 'equipements', titre: 'Les équipements', html: tableau(['Équipement', 'Rôle', 'À savoir'], [
        ['<b>BTS</b> (Base Transceiver Station)', 'émetteurs-récepteurs radio d\'une ou plusieurs cellules', 'modulation GMSK, 8 intervalles de temps par porteuse de 200 kHz (TDMA)'],
        ['<b>BSC</b> (Base Station Controller)', 'pilote des dizaines à des centaines de BTS : allocation des canaux, puissance, handovers internes', 'l\'interface A le relie au MSC ; le transcodeur (TRAU) passe de 13 à 64 kbit/s'],
        ['<b>MSC</b> (Mobile Switching Center)', 'commutateur : établit, surveille et libère les appels ; gère la mobilité et les handovers entre BSC', 'un MSC sert une région ; il produit les tickets de taxation (CDR)'],
        ['<b>VLR</b> (Visitor Location Register)', 'copie temporaire du profil des abonnés présents dans la zone du MSC, et leur zone de localisation', 'presque toujours intégré au MSC (MSC / VLR) ; attribue le TMSI'],
        ['<b>HLR</b> (Home Location Register)', 'base de données de référence des abonnés : profil, services, et adresse du VLR où se trouve l\'abonné', 'un seul HLR « logique » par abonné, chez son opérateur'],
        ['<b>AuC</b> (Authentication Center)', 'garde la clé secrète Ki de chaque SIM et calcule les données d\'authentification', 'associé au HLR ; la clé ne le quitte jamais'],
        ['<b>EIR</b> (Equipment Identity Register)', 'liste des IMEI autorisés, surveillés ou interdits (téléphones volés)', 'interrogé par le MSC (interface F)'],
        ['<b>GMSC</b> (Gateway MSC)', 'MSC d\'entrée pour les appels venant de l\'extérieur : interroge le HLR pour savoir où router l\'appel', 'fonction souvent assurée par un MSC ordinaire'],
        ['<b>SMSC</b> + SMS-GMSC / IWMSC', 'centre de messages (stockage) et passerelles vers le réseau mobile', 'dialogue en MAP avec le HLR et les MSC'],
      ]) },
      { id: 'interfaces', titre: 'Les interfaces', html: tableau(['Interface', 'Entre', 'Protocoles', 'Usage'], [
        ['Um', 'MS ↔ BTS', 'radio TDMA, LAPDm, RR / MM / CC', 'interface radio'],
        ['Abis', 'BTS ↔ BSC', 'LAPD sur E1', 'transport des canaux radio et de leur contrôle'],
        ['A', 'BSC ↔ MSC', 'SS7 : MTP, SCCP, BSSAP (BSSMAP + DTAP)', 'appels, mobilité, handovers ; DTAP transporte le NAS (MM, CC) de façon transparente'],
        ['B', 'MSC ↔ VLR', 'interne (MSC / VLR intégré)', '—'],
        ['C', 'GMSC ↔ HLR', 'MAP', 'interrogation pour un appel entrant (SendRoutingInfo)'],
        ['D', 'VLR ↔ HLR', 'MAP', 'mise à jour de localisation, profil, authentification'],
        ['E', 'MSC ↔ MSC / SMSC', 'MAP (et ISUP pour le circuit)', 'handover entre MSC, SMS'],
        ['F', 'MSC ↔ EIR', 'MAP', 'vérification de l\'IMEI'],
        ['G', 'VLR ↔ VLR', 'MAP', 'récupération de l\'IMSI auprès de l\'ancien VLR'],
      ]) + note('Toutes les interfaces du NSS utilisent la signalisation SS7, étudiée au ' + lien('cours-p2-ss7', null, 'chapitre suivant') + '.') },
      { id: 'appel-sortant', titre: 'L\'appel sortant (MOC)', html: ol([
        'Le mobile demande un canal de signalisation (<b>RR Channel Request</b> sur le RACH) ; le BSC lui attribue un SDCCH (<b>Immediate Assignment</b>).',
        'Le mobile envoie un <b>CM Service Request</b> (MM) avec son TMSI ; le MSC / VLR peut l\'authentifier et active le chiffrement (<b>Cipher Mode Command</b>).',
        'Le mobile envoie le <b>Setup</b> (CC) avec le numéro appelé ; le MSC vérifie le profil (interdictions, services) dans le VLR et répond <b>Call Proceeding</b>.',
        'Le MSC demande au BSC un canal de trafic (<b>Assignment Request</b>, BSSMAP) ; le mobile passe sur un TCH.',
        'Le MSC analyse le numéro et envoie un <b>IAM</b> (ISUP) vers le réseau de l\'appelé.',
        'Réception de l\'<b>ACM</b> (l\'appelé sonne) → <b>Alerting</b> vers le mobile ; puis <b>ANM</b> (décroché) → <b>Connect</b>. La taxation démarre.',
        'Libération : <b>Disconnect / Release / Release Complete</b> côté mobile, <b>REL / RLC</b> côté ISUP, puis libération des canaux radio (<b>Clear Command</b>).',
      ]) + voir('2g-moc') + ' ' + voir('2g-moc-oacsu') },
      { id: 'appel-entrant', titre: 'L\'appel entrant (MTC) et le MSRN', html:
        '<p>Le réseau qui reçoit un appel vers un mobile ne sait pas où il se trouve. Le <b>GMSC</b> interroge le HLR, qui lui-même demande au VLR un numéro de routage temporaire, le <b>MSRN</b> (Mobile Station Roaming Number) :</p>' +
        ol(['le GMSC reçoit l\'IAM avec le MSISDN appelé ;',
          'il envoie un <b>MAP SendRoutingInfo</b> au HLR de l\'abonné ;',
          'le HLR connaît le VLR où l\'abonné est enregistré : il lui envoie un <b>MAP ProvideRoamingNumber</b> ;',
          'le VLR réserve un MSRN (numéro pris dans une plage qui lui appartient) et le renvoie au HLR, qui le transmet au GMSC ;',
          'le GMSC route l\'appel (IAM) vers ce MSRN, donc vers le bon MSC ;',
          'le MSC retrouve l\'abonné grâce au MSRN, lance le <b>paging</b> dans sa zone de localisation, puis établit l\'appel.']) +
        note('Le MSRN n\'est valable que quelques secondes, le temps d\'acheminer l\'appel. Si l\'abonné a un renvoi inconditionnel, le HLR répond directement au GMSC avec le numéro de renvoi, sans interroger le VLR.') +
        voir('2g-mtc') },
      { id: 'services', titre: 'Services supplémentaires et SMS', html:
        tableau(['Service', 'Décision prise par', 'Remarque'], [
          ['Renvoi inconditionnel (CFU)', 'HLR (au SendRoutingInfo)', 'l\'appel ne va jamais jusqu\'au VLR'],
          ['Renvoi sur occupation (CFB)', 'MSC / VLR visité', 'l\'abonné est joignable mais déjà en communication'],
          ['Renvoi sur non-réponse (CFNRy)', 'MSC / VLR visité', 'temporisation de sonnerie (par défaut 20 s)'],
          ['Renvoi sur non-joignable (CFNRc)', 'VLR (pas de réponse au paging) ou HLR (abonné détaché)', 'deux variantes rejouables dans le simulateur'],
          ['Signal d\'appel, mise en garde', 'MSC visité', 'le mobile peut gérer deux appels'],
        ]) +
        '<p>Le <b>SMS</b> utilise le canal de signalisation, pas de canal de trafic. Envoi : MS → MSC → SMS-IWMSC → SMSC (<b>MAP MO-ForwardSM</b>). Réception : SMSC → SMS-GMSC, qui demande au HLR le MSC servant (<b>MAP SendRoutingInfoForSM</b>), puis <b>MAP MT-ForwardSM</b> vers le MSC et le mobile.</p>' +
        voir('2g-cfu') + ' ' + voir('2g-cfnry') + ' ' + voir('2g-ss-ops') },
      { id: 'retenir', titre: 'À retenir', html: retenir([
        'BSS = BTS + BSC (radio) ; NSS = MSC / VLR, HLR / AuC, EIR, GMSC (cœur CS).',
        'Interface A entre BSC et MSC ; interfaces C, D, E, F, G en MAP sur SS7.',
        'Appel entrant : GMSC → HLR (SendRoutingInfo) → VLR (ProvideRoamingNumber) → MSRN → routage ISUP vers le MSC.',
        'Le CFU est décidé par le HLR ; CFB et CFNRy par le MSC visité.',
      ]) },
      { id: 'quiz', titre: 'Quiz', html: quiz([
        { q: 'Quel équipement connaît en permanence le VLR dans lequel se trouve un abonné ?', r: 'Le HLR : chaque mise à jour de localisation inter-VLR lui indique le nouveau VLR.' },
        { q: 'À quoi sert le MSRN et qui l\'attribue ?', r: 'C\'est un numéro de routage temporaire qui permet au GMSC d\'acheminer un appel entrant jusqu\'au MSC où se trouve l\'abonné. Il est attribué par le VLR visité, à la demande du HLR (ProvideRoamingNumber).' },
        { q: 'Quelle interface relie le BSC au MSC, et que transporte la partie DTAP ?', r: 'L\'interface A. Le DTAP transporte de façon transparente les messages NAS échangés entre le mobile et le MSC (MM, CC, SS).' },
        { q: 'Un abonné a activé un renvoi inconditionnel. Le VLR visité est-il interrogé lors d\'un appel entrant ?', r: 'Non : le HLR répond directement au GMSC avec le numéro de renvoi.' },
        { q: 'Un SMS occupe-t-il un canal de trafic (TCH) ?', r: 'Non : il passe sur un canal de signalisation (SDCCH, ou SACCH pendant un appel).' },
        { q: 'Quel est le rôle de l\'EIR ?', r: 'Vérifier l\'IMEI du terminal (liste blanche, grise, noire), par exemple pour refuser un téléphone déclaré volé.' },
      ]) },
    ],
  });

  /* ---------------- Chapitre 6 : SS7 ---------------- */
  const FIG_SS7 = fig(700, 250, 'La pile SS7 comparée au modèle OSI', DEFS +
    boite(20, 200, 300, 34, 'MTP 1 — physique', 'intervalle de temps à 64 kbit/s d\'un E1') +
    boite(20, 162, 300, 34, 'MTP 2 — liaison', 'trames, contrôle d\'erreur, alignement') +
    boite(20, 124, 300, 34, 'MTP 3 — réseau', 'codes de point, routage, gestion des liens') +
    boite(20, 86, 150, 34, 'SCCP', 'Global Title, SSN') + boite(170, 86, 150, 72, 'ISUP', 'appels (circuits)') +
    boite(20, 48, 150, 34, 'TCAP', 'transactions') +
    boite(20, 10, 75, 34, 'MAP', 'mobilité') + boite(95, 10, 75, 34, 'CAP', 'IN / CAMEL') +
    `<text x="360" y="222" class="cv-m">OSI 1</text><text x="360" y="184" class="cv-m">OSI 2</text><text x="360" y="146" class="cv-m">OSI 3</text><text x="360" y="108" class="cv-m">OSI 3 (complément)</text><text x="360" y="70" class="cv-m">OSI 4 à 6 (transactions)</text><text x="360" y="32" class="cv-m">OSI 7 (applications)</text>` +
    `<text x="520" y="100" class="cv-t">SIGTRAN (sur IP)</text><text x="520" y="120" class="cv-m">MTP 1-2-3 remplacés par</text><text x="520" y="136" class="cv-m">IP / SCTP / M3UA</text><text x="520" y="152" class="cv-m">(voir palier 3)</text>`);

  chapitres.push({
    id: 'cours-p2-ss7', groupe: P2, titre: '6. La signalisation SS7',
    intro: entete({ niveau: 'Palier 2 — BTS / BUT', duree: '4 h', prerequis: 'chapitre 5', objectifs: [
      'décrire la pile SS7 couche par couche ;',
      'distinguer code de point (MTP3) et Global Title (SCCP) ;',
      'citer les messages ISUP d\'un appel et les opérations MAP principales ;',
      'expliquer le rôle d\'un STP et le mode de signalisation associé ou quasi associé.',
    ] }),
    sections: [
      { id: 'principe', titre: 'Signalisation par canal sémaphore', html:
        '<p>Dans les anciens réseaux, la signalisation passait dans le même circuit que la voix (fréquences vocales, impulsions). Le <b>Système de signalisation n° 7</b> (SS7, normes UIT-T Q.700) la sépare complètement : elle circule sur des <b>liens sémaphores</b> dédiés, partagés par des milliers de circuits. C\'est plus rapide, plus sûr, et cela permet des services impossibles autrement, comme l\'interrogation d\'une base de données (HLR) sans établir d\'appel.</p>' +
        definition('Point sémaphore (SP)', 'tout équipement qui émet ou reçoit de la signalisation SS7 (MSC, HLR, commutateur fixe). Il est identifié par un <b>code de point</b> (Point Code, 14 bits en norme UIT).') +
        definition('Point de transfert sémaphore (STP)', 'routeur de signalisation : il relaie les messages entre points sémaphores, sans traiter les appels. Il est toujours déployé par paires pour la redondance.') +
        definition('Mode associé / quasi associé', 'en mode associé, la signalisation suit le même chemin direct que les circuits ; en mode quasi associé, elle passe par des STP.') },
      { id: 'pile', titre: 'La pile protocolaire', html: FIG_SS7 + tableau(['Couche', 'Rôle', 'Éléments clés'], [
        ['MTP 1', 'support physique', 'un intervalle de temps à 64 kbit/s (souvent le TS 16 d\'un E1)'],
        ['MTP 2', 'transmission fiable sur un lien', 'trames MSU (messages), LSSU (état du lien), FISU (remplissage) ; alignement (test du lien), retransmission'],
        ['MTP 3', 'acheminement dans le réseau sémaphore', 'étiquette de routage : OPC (origine), DPC (destination), SLS (partage de charge) ; SIO / indicateur de réseau (national, international) ; gestion des liens et des routes'],
        ['SCCP', 'adressage étendu, mode sans connexion', '<b>Global Title</b> (un numéro au format E.164 / E.214 traduit en code de point), <b>SSN</b> (sous-système : HLR = 6, VLR = 7, MSC = 8, EIR = 9, AuC = 10)'],
        ['TCAP', 'dialogues de transactions', 'Begin, Continue, End, Abort ; identifiants de transaction ; composants Invoke / Result / Error'],
        ['MAP', 'application mobile (TS 29.002)', 'mobilité, authentification, SMS, services supplémentaires'],
        ['CAP', 'réseau intelligent mobile (CAMEL)', 'prépayé, services de l\'opérateur nominal en itinérance'],
        ['ISUP', 'établissement des appels (circuits)', 'IAM, ACM, ANM, REL, RLC ; le circuit est désigné par son CIC'],
      ]) },
      { id: 'isup', titre: 'ISUP : l\'appel entre commutateurs', html: tableau(['Message', 'Sens', 'Signification'], [
        ['IAM (Initial Address Message)', 'aller', 'demande d\'établissement : numéro appelé, appelant, CIC du circuit choisi, nature de l\'appel'],
        ['ACM (Address Complete Message)', 'retour', 'numéro complet, l\'appelé sonne'],
        ['CPG (Call Progress)', 'retour', 'information sur la progression (renvoi, tonalité)'],
        ['ANM (Answer Message)', 'retour', 'l\'appelé a décroché : début de la taxation'],
        ['REL (Release)', 'l\'un ou l\'autre', 'libération, avec une <b>cause</b> (16 = libération normale, 17 = occupé, 18 / 19 = pas de réponse, 1 = numéro inexistant)'],
        ['RLC (Release Complete)', 'réponse', 'le circuit est libre'],
      ]) + note('Les causes de libération (UIT-T Q.850) sont un outil essentiel de dépannage : elles sont listées dans les ' + lien('causes', 'q850', 'codes de cause usuels') + '.') },
      { id: 'map', titre: 'MAP : les opérations essentielles', html: tableau(['Opération', 'Entre', 'Usage'], [
        ['UpdateLocation (2)', 'VLR → HLR', 'l\'abonné arrive dans un nouveau VLR'],
        ['InsertSubscriberData (7)', 'HLR → VLR', 'envoi du profil'],
        ['CancelLocation (3)', 'HLR → ancien VLR', 'effacer l\'abonné de l\'ancien VLR'],
        ['SendAuthenticationInfo (56)', 'VLR → HLR / AuC', 'demande de triplets ou de quintuplets'],
        ['SendRoutingInfo (22)', 'GMSC → HLR', 'appel entrant'],
        ['ProvideRoamingNumber (4)', 'HLR → VLR', 'demande d\'un MSRN'],
        ['SendRoutingInfoForSM (45)', 'SMS-GMSC → HLR', 'SMS entrant'],
        ['MO-ForwardSM (46) / MT-ForwardSM (44)', 'MSC ↔ SMSC', 'transport du SMS'],
      ]) + voir('2g-lu-intervlr', 'Voir une mise à jour inter-VLR (UpdateLocation, CancelLocation)') },
      { id: 'gt', titre: 'Code de point ou Global Title ?', html:
        '<p>Le code de point ne sert qu\'à l\'intérieur d\'un réseau sémaphore national. Pour joindre le HLR d\'un abonné étranger, le VLR ne connaît pas son code de point : il adresse le message au <b>Global Title</b> construit à partir de l\'IMSI (format E.214, « Mobile Global Title »). Les STP effectuent la <b>traduction du Global Title</b> (GTT) de proche en proche jusqu\'au réseau de destination.</p>' +
        exemple('IMSI 001 01 0123456789 → Global Title E.214 : indicatif pays + code réseau + MSIN tronqué. Le STP international traduit ce GT vers le code de point de la passerelle de l\'opérateur 001-01.') },
      { id: 'retenir', titre: 'À retenir', html: retenir([
        'SS7 = signalisation sur canal sémaphore séparé ; STP = routeurs de signalisation, toujours en paire.',
        'MTP 1-2-3 (transport, codes de point OPC / DPC) → SCCP (Global Title, SSN) → TCAP → MAP / CAP ; ISUP directement sur MTP 3.',
        'ISUP : IAM → ACM → ANM → REL → RLC, avec une cause Q.850.',
        'Global Title : adressage entre réseaux, traduit par les STP.',
      ]) },
      { id: 'quiz', titre: 'Quiz', html: quiz([
        { q: 'Quels sont les trois champs de l\'étiquette de routage MTP3 ?', r: 'OPC (code de point d\'origine), DPC (code de point de destination) et SLS (sélection du lien de signalisation, pour le partage de charge).' },
        { q: 'Sur quelle couche repose ISUP ? Et MAP ?', r: 'ISUP repose directement sur MTP3. MAP repose sur TCAP, lui-même sur SCCP, puis MTP3.' },
        { q: 'Que signifie un REL avec la cause 17 ?', r: 'User busy : l\'appelé est occupé.' },
        { q: 'Pourquoi le VLR utilise-t-il un Global Title plutôt qu\'un code de point pour joindre le HLR d\'un abonné étranger ?', r: 'Les codes de point n\'ont de sens que dans un réseau sémaphore donné ; le Global Title, construit à partir de l\'IMSI, est mondialement unique et traduit de proche en proche par les STP.' },
        { q: 'Quelle opération MAP le HLR envoie-t-il à l\'ancien VLR quand l\'abonné change de VLR ?', r: 'CancelLocation (3).' },
        { q: 'Quel numéro de sous-système (SSN) désigne un HLR ?', r: '6 (VLR = 7, MSC = 8).' },
      ]) },
    ],
  });

  /* ---------------- Chapitre 7 : mobilité ---------------- */
  chapitres.push({
    id: 'cours-p2-mobilite', groupe: P2, titre: '7. La gestion de la mobilité',
    intro: entete({ niveau: 'Palier 2 — BTS / BUT', duree: '4 h', prerequis: 'chapitres 5 et 6', objectifs: [
      'expliquer les notions de zone de localisation (LA), de routage (RA) et de suivi (TA) ;',
      'dérouler une mise à jour de localisation intra-VLR et inter-VLR ;',
      'expliquer le paging et l\'IMSI attach / detach ;',
      'distinguer les types de handover et l\'équipement qui les contrôle.',
    ] }),
    sections: [
      { id: 'zones', titre: 'Les zones : un compromis', html:
        '<p>Si le réseau devait connaître la cellule exacte de chaque abonné, les mobiles devraient se signaler à chaque changement de cellule : trop de signalisation. S\'il ne savait rien, il devrait chercher l\'abonné dans tout le pays : trop de paging. La solution est intermédiaire : des <b>zones</b> regroupant plusieurs dizaines de cellules.</p>' +
        tableau(['Zone', 'Génération / domaine', 'Identifiant', 'Gérée par'], [
          ['LA — Location Area', '2G / 3G, circuits', 'LAI = MCC + MNC + LAC', 'MSC / VLR'],
          ['RA — Routing Area', '2G / 3G, paquets (incluse dans une LA)', 'RAI = LAI + RAC', 'SGSN'],
          ['TA — Tracking Area', '4G et 5G', 'TAI = MCC + MNC + TAC', 'MME (4G), AMF (5G)'],
        ]) + note('En 4G / 5G, le réseau envoie une <b>liste</b> de TA : le mobile ne se signale qu\'en sortant de toute la liste, ce qui évite les allers-retours en limite de zone.') },
      { id: 'lu', titre: 'La mise à jour de localisation', html:
        tableau(['Type', 'Déclencheur', 'Ce qui se passe dans le cœur'], [
          ['Normale, intra-VLR', 'nouvelle LA servie par le même VLR', 'le VLR met à jour la LA, attribue éventuellement un nouveau TMSI ; le HLR n\'est pas prévenu'],
          ['Normale, inter-VLR', 'nouvelle LA servie par un autre VLR', 'le nouveau VLR récupère l\'IMSI (auprès de l\'ancien VLR ou du mobile), authentifie, puis <b>UpdateLocation</b> vers le HLR ; le HLR envoie le profil (<b>InsertSubscriberData</b>) et efface l\'ancien VLR (<b>CancelLocation</b>)'],
          ['Périodique', 'expiration de la temporisation T3212 (réglée par l\'opérateur, en dixièmes d\'heure)', 'prouve que le mobile est toujours là ; sans elle, le VLR le détache implicitement'],
          ['IMSI attach', 'mise sous tension dans la même LA', 'le mobile redevient joignable'],
        ]) + definition('IMSI detach', 'à l\'extinction, le mobile prévient le VLR qui le marque « détaché » : les appels entrants sont aussitôt renvoyés (messagerie) au lieu de déclencher un paging inutile.') +
        voir('2g-lu') + ' ' + voir('2g-lu-intervlr') + ' ' + voir('3g-rau') },
      { id: 'paging', titre: 'Le paging', html: ol([
        'Le MSC reçoit un appel (ou le SGSN des données) pour un abonné au repos.',
        'Le VLR donne la LA de l\'abonné et son TMSI.',
        'Le MSC envoie un <b>Paging</b> (BSSMAP) à tous les BSC de la LA, qui le diffusent dans toutes les cellules (canal PCH).',
        'Le mobile se reconnaît (son TMSI), demande un canal et répond par un <b>Paging Response</b>.',
        'Sans réponse après les répétitions, le MSC conclut que l\'abonné est injoignable (renvoi CFNRc, ou annonce).',
      ]) },
      { id: 'handover', titre: 'Les handovers', html: tableau(['Type', 'Décidé et exécuté par', 'Signalisation du cœur'], [
        ['Intra-BSC', 'BSC', 'aucune (le MSC est seulement informé)'],
        ['Inter-BSC, même MSC', 'MSC', 'Handover Required / Request / Command / Complete (BSSMAP)'],
        ['Inter-MSC', 'MSC d\'ancrage + MSC cible', 'MAP Prepare Handover sur l\'interface E, circuit ISUP entre MSC ; le MSC d\'origine reste <b>ancre</b> de l\'appel'],
        ['Inter-système (3G ↔ 2G, 4G → 2G / 3G)', 'MSC / RNC / MME', 'relocation, SRVCC pour la voix 4G'],
      ]) + '<p>La décision repose sur les <b>mesures</b> remontées par le mobile (niveau et qualité des cellules voisines).</p>' + voir('4g-srvcc', 'Voir un handover inter-système de la voix (SRVCC)') },
      { id: 'retenir', titre: 'À retenir', html: retenir([
        'LA (circuits), RA (paquets), TA (4G / 5G, en liste) : le compromis entre mises à jour et paging.',
        'LU inter-VLR : UpdateLocation → InsertSubscriberData → CancelLocation vers l\'ancien VLR.',
        'Le paging est diffusé dans toute la LA / TA ; l\'IMSI detach évite un paging inutile.',
        'Intra-BSC : le BSC seul ; inter-BSC : le MSC ; inter-MSC : MSC d\'ancrage et MAP sur E.',
      ]) },
      { id: 'quiz', titre: 'Quiz', html: quiz([
        { q: 'Pourquoi ne pas faire une mise à jour de localisation à chaque changement de cellule ?', r: 'Cela générerait une signalisation énorme et viderait les batteries. Les zones (LA, RA, TA) regroupent des cellules pour limiter les mises à jour, au prix d\'un paging sur plusieurs cellules.' },
        { q: 'Lors d\'une LU intra-VLR, le HLR est-il prévenu ?', r: 'Non : seul le VLR change la LA mémorisée.' },
        { q: 'À quoi sert la mise à jour périodique ?', r: 'À prouver que le mobile est toujours joignable. Si elle n\'arrive pas, le VLR détache implicitement l\'abonné, ce qui évite des paging inutiles.' },
        { q: 'Qui contrôle un handover entre deux BSC reliés au même MSC ?', r: 'Le MSC.' },
        { q: 'Que contient l\'identifiant d\'une Routing Area ?', r: 'Le LAI (MCC + MNC + LAC) complété par le RAC.' },
      ]) },
    ],
  });

  /* ---------------- Chapitre 8 : sécurité ---------------- */
  const FIG_AKA = fig(720, 230, 'Authentification 2G : le défi-réponse A3 / A8', DEFS +
    boite(20, 70, 140, 90, 'SIM', 'Ki (128 bits)') + boite(290, 70, 140, 90, 'MSC / VLR', 'compare SRES') + boite(560, 70, 140, 90, 'HLR / AuC', 'Ki (128 bits)') +
    fleche(560, 95, 430, 95, 'triplets (RAND, SRES, Kc)') + fleche(290, 110, 160, 110, 'RAND') + fleche(160, 135, 290, 135, 'SRES calculé') +
    `<text x="90" y="185" text-anchor="middle" class="cv-m">A3(Ki, RAND) = SRES</text><text x="90" y="200" text-anchor="middle" class="cv-m">A8(Ki, RAND) = Kc</text>` +
    `<text x="630" y="185" text-anchor="middle" class="cv-m">même calcul à l'avance</text><text x="360" y="185" text-anchor="middle" class="cv-m">égaux → abonné authentifié</text><text x="360" y="200" text-anchor="middle" class="cv-m">puis chiffrement A5 avec Kc</text>`);

  chapitres.push({
    id: 'cours-p2-securite', groupe: P2, titre: '8. La sécurité en 2G et en 3G',
    intro: entete({ niveau: 'Palier 2 — BTS / BUT', duree: '4 h', prerequis: 'chapitres 5 à 7', objectifs: [
      'expliquer le défi-réponse GSM (A3, A8, A5) et le contenu d\'un triplet ;',
      'citer les faiblesses de la sécurité GSM ;',
      'expliquer l\'authentification mutuelle UMTS (AKA) et le contenu d\'un quintuplet ;',
      'distinguer authentification, chiffrement, intégrité et confidentialité de l\'identité.',
    ] }),
    sections: [
      { id: 'objectifs-secu', titre: 'Les quatre services de sécurité', html: tableau(['Service', 'Question', 'Moyen'], [
        ['Authentification', 'est-ce vraiment cet abonné ?', 'défi-réponse avec la clé secrète de la SIM'],
        ['Confidentialité des données', 'peut-on écouter la conversation ?', 'chiffrement de l\'interface radio'],
        ['Intégrité', 'un message a-t-il été modifié ?', 'code d\'intégrité (à partir de la 3G)'],
        ['Confidentialité de l\'identité', 'peut-on suivre un abonné ?', 'identité temporaire (TMSI), puis SUCI en 5G'],
      ]) },
      { id: 'gsm', titre: 'La sécurité GSM', html: FIG_AKA +
        ul(['l\'AuC tire un nombre aléatoire <b>RAND</b> (128 bits) et calcule avec la clé <b>Ki</b> la réponse attendue <b>SRES</b> (32 bits, algorithme A3) et la clé de chiffrement <b>Kc</b> (64 bits, algorithme A8) ;',
          'le VLR reçoit des <b>triplets</b> (RAND, SRES, Kc) par <b>MAP SendAuthenticationInfo</b> et en garde une réserve ;',
          'il envoie RAND au mobile (<b>Authentication Request</b>) ; la SIM calcule SRES et le renvoie (<b>Authentication Response</b>) ;',
          'si les deux SRES sont égaux, l\'abonné est authentifié ; le chiffrement radio démarre avec Kc (<b>Cipher Mode Command</b>, algorithme A5/1 ou A5/3).']) +
        note('Faiblesses de la 2G : l\'authentification est <b>unilatérale</b> (le réseau n\'a pas à prouver son identité, ce qui permet de fausses stations de base, les « IMSI catchers ») ; pas d\'intégrité ; Kc de 64 bits et A5/1 cassables ; chiffrement limité à la radio (entre le mobile et la BTS) ; certains algorithmes A3 / A8 anciens (COMP128-1) ont été cassés.') },
      { id: 'umts', titre: 'L\'AKA de l\'UMTS : l\'authentification mutuelle', html:
        '<p>La 3G corrige ces défauts avec l\'<b>AKA</b> (Authentication and Key Agreement, TS 33.102). L\'AuC produit des <b>quintuplets</b> (vecteurs d\'authentification) :</p>' +
        tableau(['Élément', 'Taille', 'Rôle'], [
          ['RAND', '128 bits', 'défi aléatoire'],
          ['XRES', '32 à 128 bits', 'réponse attendue de l\'USIM'],
          ['CK', '128 bits', 'clé de chiffrement'],
          ['IK', '128 bits', 'clé d\'intégrité'],
          ['AUTN', '128 bits', 'jeton qui <b>authentifie le réseau</b> : SQN ⊕ AK, AMF, MAC'],
        ]) +
        ol(['le réseau envoie RAND et AUTN ;',
          'l\'USIM recalcule le MAC avec sa clé K : s\'il ne correspond pas, le réseau est faux (rejet « MAC failure ») ;',
          'elle vérifie que le numéro de séquence SQN est récent (protection contre le rejeu ; sinon « synch failure » et resynchronisation) ;',
          'elle calcule RES, CK et IK ; le réseau compare RES à XRES.']) +
        '<p>Le chiffrement (UEA1 / UEA2, algorithmes KASUMI / SNOW 3G) et l\'<b>intégrité</b> de la signalisation (UIA1 / UIA2) vont jusqu\'au <b>RNC</b>. Les fonctions de calcul f1 à f5 sont généralement réalisées par l\'ensemble <b>MILENAGE</b> (basé sur AES).</p>' +
        voir('3g-itn-data', 'Voir les quintuplets dans un échange 3G') },
      { id: 'suite', titre: 'Et après ?', html: tableau(['Génération', 'Évolution principale'], [
        ['4G (EPS-AKA)', 'les clés sont dérivées d\'une clé KASME liée au réseau visité ; chiffrement et intégrité du NAS (MME) et de la radio (eNodeB)'],
        ['5G (5G-AKA, EAP-AKA\')', 'l\'IMSI n\'est plus jamais envoyé en clair (SUCI) ; le réseau nominal confirme lui-même l\'authentification (AUSF) ; SEPP entre opérateurs'],
      ]) + note('Ces évolutions sont détaillées aux paliers 3 et 4.') },
      { id: 'retenir', titre: 'À retenir', html: retenir([
        'GSM : triplet (RAND, SRES, Kc), A3 / A8 dans la SIM et l\'AuC, chiffrement A5 ; authentification unilatérale.',
        'UMTS : quintuplet (RAND, XRES, CK, IK, AUTN), authentification mutuelle grâce à AUTN, intégrité, protection contre le rejeu (SQN).',
        'La clé secrète (Ki / K) ne quitte jamais la SIM ni l\'AuC.',
      ]) },
      { id: 'quiz', titre: 'Quiz', html: quiz([
        { q: 'Que contient un triplet GSM et qui le calcule ?', r: 'RAND, SRES et Kc ; il est calculé par l\'AuC avec la clé Ki de l\'abonné.' },
        { q: 'Pourquoi une fausse station de base est-elle possible en 2G mais beaucoup plus difficile en 3G ?', r: 'En 2G seul l\'abonné s\'authentifie. En 3G, le jeton AUTN (avec son MAC calculé avec la clé K) prouve au mobile que le réseau connaît sa clé : l\'authentification est mutuelle.' },
        { q: 'À quoi sert le numéro de séquence SQN ?', r: 'À empêcher le rejeu d\'un ancien vecteur d\'authentification : l\'USIM refuse un SQN trop ancien.' },
        { q: 'Jusqu\'à quel équipement va le chiffrement en 2G ? En 3G ?', r: 'En 2G, jusqu\'à la BTS ; en 3G, jusqu\'au RNC.' },
        { q: 'Quel service de sécurité apparaît en 3G et n\'existait pas en 2G ?', r: 'L\'intégrité de la signalisation (et l\'authentification du réseau).' },
      ]) },
    ],
  });

  /* ---------------- Chapitre 9 : GPRS et domaine paquet 3G ---------------- */
  const FIG_GPRS = fig(720, 210, 'Le domaine paquet GPRS / UMTS', DEFS +
    boite(10, 90, 70, 44, 'MS / UE', '') + boite(110, 90, 90, 44, 'BSC + PCU', 'ou RNC') + boite(240, 90, 100, 44, 'SGSN', 'mobilité, sessions') +
    boite(420, 90, 100, 44, 'GGSN', 'passerelle IP') + boite(600, 90, 100, 44, 'Internet', 'réseau de données') +
    boite(240, 10, 100, 40, 'HLR', 'profil GPRS') + boite(420, 10, 100, 40, 'DNS', 'APN → GGSN') + boite(240, 160, 100, 40, 'MSC / VLR', '(Gs, option)') +
    trait(80, 112, 110, 112, '') + trait(200, 112, 240, 112, 'Gb / Iu-PS') + trait(340, 112, 420, 112, 'Gn (GTP)') + trait(520, 112, 600, 112, 'Gi') +
    trait(290, 90, 290, 50, 'Gr') + trait(340, 100, 420, 40, '') + trait(290, 134, 290, 160, 'Gs'));

  chapitres.push({
    id: 'cours-p2-paquets', groupe: P2, titre: '9. GPRS et le domaine paquet 3G',
    intro: entete({ niveau: 'Palier 2 — BTS / BUT', duree: '4 h', prerequis: 'chapitres 5 à 8', objectifs: [
      'décrire le rôle du SGSN et du GGSN et les interfaces Gb, Gn, Gi, Gr ;',
      'distinguer l\'attachement GPRS et l\'activation d\'un contexte PDP ;',
      'expliquer le rôle de l\'APN, du DNS et du tunnel GTP ;',
      'citer les classes de QoS UMTS.',
    ] }),
    sections: [
      { id: 'architecture', titre: 'Architecture', html: FIG_GPRS + tableau(['Équipement', 'Rôle'], [
        ['<b>PCU</b> (Packet Control Unit)', 'dans le BSC : gère les canaux radio paquets (PDCH) en 2G'],
        ['<b>SGSN</b> (Serving GPRS Support Node)', 'équivalent « paquet » du MSC / VLR : attachement, authentification, mobilité (RA), sessions, taxation ; relaie les données vers le GGSN'],
        ['<b>GGSN</b> (Gateway GPRS Support Node)', 'passerelle vers les réseaux de données : attribue l\'adresse IP, applique les règles et la taxation, ancre la session'],
      ]) + tableau(['Interface', 'Entre', 'Protocole'], [
        ['Gb', 'BSC / PCU ↔ SGSN', 'BSSGP sur Frame Relay ou IP'],
        ['Iu-PS', 'RNC ↔ SGSN', 'RANAP (contrôle), GTP-U (données)'],
        ['Gn / Gp', 'SGSN ↔ GGSN (Gp entre opérateurs, par le GRX)', 'GTP-C (port UDP 2123) et GTP-U (port 2152)'],
        ['Gi', 'GGSN ↔ Internet ou réseau d\'entreprise', 'IP'],
        ['Gr', 'SGSN ↔ HLR', 'MAP'],
        ['Gs', 'SGSN ↔ MSC / VLR', 'BSSAP+ (procédures combinées, paging CS par le SGSN)'],
      ]) },
      { id: 'attach', titre: 'Attachement et contexte PDP', html:
        definition('GPRS Attach', 'le mobile se fait connaître du SGSN (mobilité paquet) : authentification, UpdateGprsLocation vers le HLR, attribution d\'un P-TMSI. Il n\'a pas encore d\'adresse IP.') +
        definition('Activation de contexte PDP', 'ouverture d\'une session de données : le mobile demande un APN ; le SGSN choisit le GGSN, qui attribue une adresse IP. Un tunnel GTP relie le SGSN et le GGSN.') +
        ol(['<b>Activate PDP Context Request</b> (SM) : APN, type PDP (IPv4 / IPv6), QoS demandée ;',
          'le SGSN vérifie l\'abonnement (profil reçu du HLR) et résout l\'APN par le <b>DNS</b> (par exemple internet.mnc001.mcc001.gprs) pour trouver l\'adresse du GGSN ;',
          '<b>GTP Create PDP Context Request</b> vers le GGSN : identifiants de tunnel (TEID), QoS, IMSI, MSISDN ;',
          'le GGSN attribue l\'adresse IP (pool local, DHCP ou RADIUS) et répond ;',
          '<b>Activate PDP Context Accept</b> : le mobile reçoit son adresse et peut naviguer.']) +
        voir('2g-gprs-pdp') + ' ' + voir('3g-pdp') + ' ' + voir('3g-pdp-secondary') },
      { id: 'gtp', titre: 'Le tunnel GTP', html:
        '<p>Les paquets IP de l\'utilisateur ne sont pas routés directement dans le cœur : ils sont <b>encapsulés</b> dans GTP-U (sur UDP / IP), avec un identifiant de tunnel (<b>TEID</b>) qui désigne la session. Ainsi, quand le mobile change de SGSN, seul le tunnel est déplacé : l\'adresse IP, attribuée par le GGSN, ne change pas. Ce principe de tunnel est conservé en 4G (S1-U, S5) et en 5G (N3, N9).</p>' +
        exemple('Paquet vers un site web : [IP mobile → IP serveur | données] encapsulé dans [IP SGSN → IP GGSN | UDP 2152 | GTP-U TEID 0x1A2B].') },
      { id: 'qos', titre: 'La qualité de service UMTS', html: tableau(['Classe', 'Caractéristique', 'Exemple'], [
        ['Conversational', 'délai minimal, débit garanti', 'voix, visiophonie'],
        ['Streaming', 'débit garanti, délai tolérable (mémoire tampon)', 'vidéo en continu'],
        ['Interactive', 'requête-réponse, priorité relative (THP)', 'navigation web'],
        ['Background', 'aucune contrainte de délai', 'courriel, téléchargement'],
      ]) + '<p>Un <b>contexte PDP secondaire</b> permet d\'ouvrir, sur la même adresse IP, un second tunnel avec une autre QoS, filtré par un TFT (Traffic Flow Template). C\'est l\'ancêtre du bearer dédié 4G.</p>' },
      { id: 'retenir', titre: 'À retenir', html: retenir([
        'SGSN = mobilité et sessions paquet ; GGSN = passerelle IP, attribue l\'adresse.',
        'Attach (mobilité) ≠ contexte PDP (session avec adresse IP).',
        'APN résolu par DNS → GGSN ; données encapsulées dans GTP-U (TEID).',
        'Quatre classes de QoS : conversational, streaming, interactive, background.',
      ]) },
      { id: 'quiz', titre: 'Quiz', html: quiz([
        { q: 'Après un GPRS Attach, le mobile a-t-il une adresse IP ?', r: 'Non : l\'adresse est attribuée par le GGSN à l\'activation d\'un contexte PDP.' },
        { q: 'Comment le SGSN trouve-t-il le GGSN qui sert un APN ?', r: 'Par une requête DNS sur le nom de l\'APN complété par l\'identité du réseau (par exemple internet.mnc001.mcc001.gprs).' },
        { q: 'Quels ports UDP utilisent GTP-C et GTP-U ?', r: '2123 pour GTP-C (contrôle), 2152 pour GTP-U (données).' },
        { q: 'Pourquoi l\'adresse IP ne change-t-elle pas quand le mobile change de SGSN ?', r: 'Parce qu\'elle est attribuée et ancrée par le GGSN ; seul le tunnel GTP entre le SGSN et le GGSN est mis à jour.' },
        { q: 'Quelle classe de QoS pour un appel vidéo ?', r: 'Conversational.' },
      ]) },
    ],
  });

  /* ---------------- Chapitre 10 : la 3G et le cœur R4 ---------------- */
  const FIG_R4 = fig(720, 230, 'Le cœur CS 3GPP Release 4 : séparation du contrôle et du transport', DEFS +
    boite(20, 100, 100, 44, 'RNC', 'UTRAN') + boite(220, 30, 140, 44, 'MSC Server', 'contrôle d\'appel') + boite(460, 30, 140, 44, 'MSC Server / GMSC-S', 'autre site') +
    boite(220, 160, 140, 44, 'MGW', 'média, transcodage') + boite(460, 160, 140, 44, 'MGW', 'autre site') +
    fleche(120, 112, 220, 55, 'Iu-CS contrôle (RANAP)') + fleche(120, 132, 220, 180, 'Iu-CS usager') + trait(290, 74, 290, 160, 'Mc (H.248)') +
    trait(530, 74, 530, 160, 'Mc (H.248)') + trait(360, 52, 460, 52, 'Nc (BICC / SIP-I)') + trait(360, 182, 460, 182, 'Nb (IP / ATM)'));

  chapitres.push({
    id: 'cours-p2-r4', groupe: P2, titre: '10. La 3G et le cœur Release 4',
    intro: entete({ niveau: 'Palier 2 — BTS / BUT', duree: '4 h', prerequis: 'chapitres 5 à 9', objectifs: [
      'décrire l\'UTRAN (NodeB, RNC) et les interfaces Iu-CS, Iu-PS ;',
      'expliquer la séparation contrôle / transport du cœur R4 (MSC Server, MGW) ;',
      'citer le rôle des interfaces Mc, Nc et Nb et des protocoles H.248 et BICC ;',
      'faire le lien entre le R4 et l\'architecture NGN.',
    ] }),
    sections: [
      { id: 'utran', titre: 'L\'UTRAN', html:
        '<p>La 3G (UMTS, normalisée par le <b>3GPP</b>, créé en 1998) change complètement la radio : accès <b>WCDMA</b> sur des porteuses de 5 MHz, avec des codes d\'étalement plutôt que des intervalles de temps. Le BSS devient l\'<b>UTRAN</b> :</p>' +
        tableau(['2G', '3G', 'Rôle'], [['BTS', 'NodeB', 'émission-réception radio'], ['BSC', 'RNC', 'contrôle radio, handovers (y compris le « soft handover », connexion simultanée à plusieurs NodeB), chiffrement'], ['A', 'Iu-CS', 'vers le domaine circuit (MSC)'], ['Gb', 'Iu-PS', 'vers le domaine paquet (SGSN)']]) +
        '<p>Le protocole <b>RANAP</b> remplace BSSMAP sur Iu. Les premières versions (Release 99) gardaient un cœur circuit identique au GSM.</p>' +
        voir('3g-lu') + ' ' + voir('3g-moc') },
      { id: 'r4', titre: 'La Release 4 : séparer le contrôle et le transport', html: FIG_R4 +
        '<p>Un MSC classique fait tout : signalisation et commutation des circuits de voix. La Release 4 (2001) le coupe en deux :</p>' +
        tableau(['Élément', 'Rôle', 'Analogie'], [
          ['<b>MSC Server</b> (MSC-S)', 'traite la signalisation : appels, mobilité, VLR, services. Pilote les MGW.', 'le cerveau, installé dans un site central'],
          ['<b>MGW</b> (Media Gateway)', 'transporte et traite la voix : commutation, transcodage (AMR ↔ G.711), annonces, conférence', 'les muscles, répartis près des abonnés'],
        ]) + tableau(['Interface', 'Entre', 'Protocole'], [
          ['Mc', 'MSC Server ↔ MGW', '<b>H.248 / MEGACO</b> : le serveur crée des « contextes » et des « terminaisons » dans la MGW'],
          ['Nc', 'MSC Server ↔ MSC Server', '<b>BICC</b> (évolution d\'ISUP indépendante du transport) ou SIP-I'],
          ['Nb', 'MGW ↔ MGW', 'voix sur IP (RTP) ou ATM'],
        ]) + voir('3g-mtc') },
      { id: 'avantages', titre: 'Pourquoi cette séparation ?', html: ul([
        '<b>Économies</b> : quelques MSC Server centraux pilotent de nombreuses MGW ; la voix circule sur un réseau IP partagé au lieu de liens E1 dédiés.',
        '<b>Évolutivité</b> : on ajoute de la capacité de signalisation ou de transport indépendamment.',
        '<b>Qualité</b> : en évitant les transcodages inutiles (TrFO, TFO), la voix reste en AMR de bout en bout entre deux mobiles.',
        '<b>Préparation de l\'avenir</b> : le principe « contrôle séparé du transport » est celui du NGN et de l\'IMS, puis de la séparation SMF / UPF en 5G.',
      ]) },
      { id: 'ngn', titre: 'Vers le NGN', html:
        '<p>Le cœur R4 applique au mobile le principe du <b>NGN</b> (Next Generation Network) défini par l\'UIT-T pour le fixe : un réseau de transport IP unique, une couche de contrôle (softswitch) et une couche de services. Le <b>softswitch</b> du fixe est l\'équivalent du MSC Server. L\'étape suivante est l\'<b>IMS</b>, où le contrôle des appels se fait en SIP : c\'est l\'objet du palier 3.</p>' },
      { id: 'retenir', titre: 'À retenir', html: retenir([
        'UTRAN = NodeB + RNC ; Iu-CS vers le MSC, Iu-PS vers le SGSN ; RANAP.',
        'R4 : MSC Server (contrôle) + MGW (média) ; Mc = H.248, Nc = BICC / SIP-I, Nb = transport IP.',
        'La séparation contrôle / transport prépare le NGN, l\'IMS et la 5G.',
      ]) },
      { id: 'quiz', titre: 'Quiz', html: quiz([
        { q: 'Quel équipement 3G remplace le BSC ?', r: 'Le RNC (Radio Network Controller).' },
        { q: 'Quel protocole le MSC Server utilise-t-il pour piloter la MGW ?', r: 'H.248 (MEGACO), sur l\'interface Mc.' },
        { q: 'Entre deux MSC Server, quel protocole remplace ISUP ?', r: 'BICC (ou SIP-I), sur l\'interface Nc.' },
        { q: 'Qui réalise le transcodage AMR ↔ G.711 dans un cœur R4 ?', r: 'La MGW.' },
        { q: 'Quel principe du R4 retrouve-t-on dans la 5G ?', r: 'La séparation du contrôle et du transport (ou plan usager) : en 5G, le SMF contrôle et l\'UPF transporte.' },
      ]) },
    ],
  });

  /* =================================================================
   * PALIER 3 — Licence : EPC, voix 4G, NGN, IMS, itinérance
   * ================================================================= */
  const FIG_EPC = fig(740, 270, 'Architecture EPS : E-UTRAN et EPC', DEFS +
    boite(10, 130, 60, 40, 'UE', '') + boite(100, 130, 80, 40, 'eNodeB', 'E-UTRAN') + boite(100, 210, 80, 40, 'eNodeB', 'voisin') +
    boite(240, 40, 100, 44, 'MME', 'contrôle') + boite(240, 180, 100, 44, 'S-GW', 'ancre locale') + boite(420, 180, 100, 44, 'P-GW', 'passerelle IP') +
    boite(420, 40, 100, 44, 'HSS', 'abonnés') + boite(600, 110, 120, 44, 'PCRF', 'politiques') + boite(600, 190, 120, 44, 'PDN', 'Internet, IMS') +
    trait(70, 150, 100, 150, 'LTE-Uu') + trait(140, 170, 140, 210, 'X2') + trait(180, 140, 240, 70, 'S1-MME') + trait(180, 160, 240, 200, 'S1-U') +
    trait(290, 84, 290, 180, 'S11') + trait(340, 62, 420, 62, 'S6a') + trait(340, 202, 420, 202, 'S5 / S8') + trait(520, 195, 600, 140, 'Gx') + trait(520, 210, 600, 212, 'SGi'));

  chapitres.push({
    id: 'cours-p3-epc', groupe: P3, titre: '11. L\'EPC, le cœur de la 4G',
    intro: entete({ niveau: 'Palier 3 — Licence', duree: '4 h', prerequis: 'palier 2', objectifs: [
      'décrire le rôle de la MME, du S-GW, du P-GW, du HSS et du PCRF ;',
      'associer chaque interface (S1, S5 / S8, S6a, S11, Gx, SGi) à ses protocoles ;',
      'dérouler l\'attachement EPS et expliquer les états EMM / ECM ;',
      'expliquer la Tracking Area Update et le Service Request.',
    ] }),
    sections: [
      { id: 'principes', titre: 'Les principes de l\'EPS', html: FIG_EPC + ul([
        '<b>Tout IP</b> : plus de domaine circuit ; la voix passe par l\'IMS (VoLTE) ou se replie sur la 2G / 3G (CSFB).',
        '<b>Architecture aplatie</b> : plus de contrôleur radio ; l\'eNodeB gère seul la radio et dialogue directement avec le cœur. Les eNodeB voisins se parlent sur X2 (handovers).',
        '<b>Séparation du contrôle et des données</b> dans le cœur : la MME ne voit jamais les paquets de l\'utilisateur.',
        '<b>Toujours connecté</b> : une session de données (bearer par défaut) est ouverte dès l\'attachement.',
      ]) + note('EPS (Evolved Packet System) = E-UTRAN (radio LTE) + EPC (Evolved Packet Core). Normes principales : TS 23.401 (architecture et procédures), TS 24.301 (NAS).') },
      { id: 'equipements', titre: 'Les équipements', html: tableau(['Équipement', 'Rôle', 'Héritage'], [
        ['<b>MME</b> (Mobility Management Entity)', 'plan de contrôle : NAS (EMM, ESM), authentification, sécurité NAS, choix du S-GW et du P-GW, listes de TA, paging, interface SGs vers le MSC', 'partie contrôle du SGSN'],
        ['<b>S-GW</b> (Serving Gateway)', 'ancre de mobilité du plan usager entre eNodeB ; garde en mémoire les paquets d\'un UE au repos et demande le paging (Downlink Data Notification)', 'partie données du SGSN'],
        ['<b>P-GW</b> (PDN Gateway)', 'passerelle vers un réseau de données (APN) : adresse IP, application des règles (PCEF), taxation, interception légale', 'GGSN'],
        ['<b>HSS</b> (Home Subscriber Server)', 'profil (APN autorisés, AMBR, QCI), vecteurs d\'authentification EPS, MME servante ; sert aussi l\'IMS (Cx)', 'HLR / AuC'],
        ['<b>PCRF</b> (Policy and Charging Rules Function)', 'décide des règles de QoS et de taxation (PCC) et les pousse au P-GW', 'nouveau'],
        ['OCS / OFCS', 'taxation en ligne (prépayé, Gy) et hors ligne (tickets, Gz)', 'CAMEL, CDR'],
      ]) },
      { id: 'interfaces', titre: 'Les interfaces', html: tableau(['Interface', 'Entre', 'Protocole'], [
        ['S1-MME', 'eNodeB ↔ MME', 'S1AP sur SCTP (port 36412)'],
        ['S1-U', 'eNodeB ↔ S-GW', 'GTP-U'],
        ['S11', 'MME ↔ S-GW', 'GTPv2-C'],
        ['S5 / S8', 'S-GW ↔ P-GW (S8 entre deux opérateurs, en itinérance)', 'GTPv2-C + GTP-U (ou PMIPv6)'],
        ['S6a', 'MME ↔ HSS', 'Diameter'],
        ['S10', 'MME ↔ MME', 'GTPv2-C'],
        ['Gx', 'P-GW ↔ PCRF', 'Diameter'],
        ['Rx', 'P-CSCF ↔ PCRF', 'Diameter'],
        ['SGs', 'MME ↔ MSC / VLR', 'SGsAP sur SCTP'],
        ['SGi', 'P-GW ↔ réseau de données', 'IP'],
        ['X2', 'eNodeB ↔ eNodeB', 'X2AP (SCTP) et GTP-U'],
      ]) },
      { id: 'attach', titre: 'L\'attachement EPS', html: ol([
        '<b>Attach Request</b> + <b>PDN Connectivity Request</b> (ESM) dans le même message : IMSI ou GUTI, capacités, APN éventuel.',
        'Authentification <b>EPS-AKA</b> : la MME obtient un vecteur du HSS (<b>Diameter AIR / AIA</b>) ; Authentication Request / Response.',
        '<b>Security Mode Command</b> : chiffrement et intégrité du NAS (EEA / EIA).',
        '<b>Diameter ULR / ULA</b> : la MME s\'enregistre auprès du HSS et reçoit le profil (APN, QoS).',
        'La MME choisit un S-GW et un P-GW (DNS) : <b>Create Session Request / Response</b> (S11 puis S5). Le P-GW attribue l\'adresse IP et consulte le PCRF (Gx).',
        '<b>Initial Context Setup</b> (S1AP) qui transporte l\'<b>Attach Accept</b> et l\'<b>Activate Default EPS Bearer Context Request</b> ; l\'eNodeB configure la radio.',
        '<b>Attach Complete</b>, puis <b>Modify Bearer Request</b> : le S-GW apprend l\'adresse de l\'eNodeB, le chemin de données est complet.',
      ]) + voir('4g-attach') },
      { id: 'etats', titre: 'États et procédures de mobilité', html: tableau(['État', 'Signification'], [
        ['EMM-DEREGISTERED', 'inconnu du réseau (éteint, détaché)'],
        ['EMM-REGISTERED', 'attaché, localisé au niveau d\'une liste de TA'],
        ['ECM-IDLE', 'au repos : pas de connexion de signalisation ; joignable par paging'],
        ['ECM-CONNECTED', 'connexion S1 active ; localisé à la cellule près'],
      ]) + ul([
        '<b>Tracking Area Update</b> (TAU) : en sortant de sa liste de TA, ou périodiquement (T3412). Si la MME change, la nouvelle récupère le contexte sur S10.',
        '<b>Service Request</b> : un UE au repos qui veut émettre (ou qui est appelé, après paging) rétablit ses bearers.',
        '<b>Handover</b> : par X2 entre eNodeB (la MME ne fait que basculer le chemin), ou par S1 via la MME.',
      ]) + voir('4g-tau') },
      { id: 'retenir', titre: 'À retenir', html: retenir([
        'EPC = MME (contrôle) + S-GW (ancre locale) + P-GW (passerelle IP) + HSS + PCRF.',
        'S1-MME (S1AP), S11 et S5 / S8 (GTPv2), S6a et Gx (Diameter).',
        'Attach = authentification + enregistrement au HSS + bearer par défaut avec adresse IP.',
        'ECM-IDLE / ECM-CONNECTED ; TAU et Service Request.',
      ]) },
      { id: 'quiz', titre: 'Quiz', html: quiz([
        { q: 'Quel équipement EPC n\'est jamais traversé par les paquets de l\'utilisateur ?', r: 'La MME (ainsi que le HSS et le PCRF) : elle ne traite que la signalisation.' },
        { q: 'Quelle interface relie le S-GW au P-GW d\'un autre opérateur, en itinérance ?', r: 'S8 (S5 au sein d\'un même opérateur).' },
        { q: 'À quelle étape de l\'attachement l\'UE reçoit-il son adresse IP ?', r: 'Dans l\'Activate Default EPS Bearer Context Request, transporté avec l\'Attach Accept ; l\'adresse a été attribuée par le P-GW pendant le Create Session.' },
        { q: 'Qui garde les paquets descendants d\'un UE au repos et déclenche le paging ?', r: 'Le S-GW, par une Downlink Data Notification envoyée à la MME.' },
        { q: 'Que signifie ECM-IDLE ?', r: 'L\'UE est attaché mais sans connexion de signalisation active ; le réseau le connaît à la liste de TA près.' },
        { q: 'Quel protocole sur S6a ? Sur S11 ?', r: 'Diameter sur S6a, GTPv2-C sur S11.' },
      ]) },
    ],
  });

  /* ---------------- Chapitre 12 : bearers et QoS ---------------- */
  const FIG_BEARER = fig(720, 190, 'EPS bearer : du terminal au P-GW', DEFS +
    boite(10, 70, 70, 40, 'UE', '') + boite(170, 70, 90, 40, 'eNodeB', '') + boite(350, 70, 90, 40, 'S-GW', '') + boite(530, 70, 90, 40, 'P-GW', '') + boite(650, 70, 60, 40, 'PDN', '') +
    trait(80, 90, 170, 90, 'radio bearer') + trait(260, 90, 350, 90, 'S1 bearer') + trait(440, 90, 530, 90, 'S5 / S8 bearer') + trait(620, 90, 650, 90, '') +
    `<line x1="45" y1="135" x2="350" y2="135" class="cv-l" marker-end="url(#cv-fl)" marker-start="url(#cv-fl)"/><text x="200" y="152" text-anchor="middle" class="cv-m">E-RAB</text>` +
    `<line x1="45" y1="168" x2="575" y2="168" class="cv-l" marker-end="url(#cv-fl)" marker-start="url(#cv-fl)"/><text x="310" y="185" text-anchor="middle" class="cv-m">EPS bearer (QCI, ARP, débits, TFT)</text>`);

  chapitres.push({
    id: 'cours-p3-qos', groupe: P3, titre: '12. Bearers et qualité de service',
    intro: entete({ niveau: 'Palier 3 — Licence', duree: '3 h', prerequis: 'chapitre 11', objectifs: [
      'définir EPS bearer, E-RAB, bearer par défaut et bearer dédié ;',
      'lire les paramètres de QoS : QCI, ARP, GBR, MBR, AMBR ;',
      'expliquer le rôle du TFT ;',
      'décrire la chaîne PCC (P-CSCF, PCRF, P-GW) qui crée un bearer voix.',
    ] }),
    sections: [
      { id: 'bearer', titre: 'Le bearer, unité de QoS', html: FIG_BEARER +
        definition('EPS bearer', 'tuyau logique entre l\'UE et le P-GW, avec une QoS unique : tous les paquets qui l\'empruntent sont traités de la même façon.') +
        definition('Bearer par défaut', 'créé à l\'ouverture de chaque connexion PDN (APN) ; non garanti (non-GBR) ; reste ouvert tant que la connexion existe.') +
        definition('Bearer dédié', 'ajouté à une connexion PDN existante pour un flux particulier (par exemple la voix), souvent à débit garanti (GBR). Il partage l\'adresse IP du bearer par défaut.') +
        definition('TFT (Traffic Flow Template)', 'filtres (adresses, ports, protocole) qui indiquent quels paquets empruntent un bearer dédié ; appliqués par l\'UE en montant et par le P-GW en descendant.') },
      { id: 'parametres', titre: 'Les paramètres de QoS', html: tableau(['Paramètre', 'Signification'], [
        ['<b>QCI</b> (QoS Class Identifier)', 'classe normalisée : type de ressource (GBR ou non), priorité, délai et taux de perte visés'],
        ['<b>ARP</b> (Allocation and Retention Priority)', 'priorité d\'admission (1 à 15) et capacité de préemption : qui est accepté ou sacrifié en cas de congestion'],
        ['<b>GBR / MBR</b>', 'débit garanti / maximal d\'un bearer GBR'],
        ['<b>APN-AMBR</b>', 'débit maximal de l\'ensemble des bearers non-GBR d\'une connexion PDN'],
        ['<b>UE-AMBR</b>', 'débit maximal de tous les bearers non-GBR d\'un UE'],
      ]) + tableau(['QCI', 'Type', 'Priorité', 'Délai visé', 'Perte visée', 'Usage'], [
        ['1', 'GBR', '2', '100 ms', '10⁻²', 'voix (VoLTE)'],
        ['2', 'GBR', '4', '150 ms', '10⁻³', 'vidéo conversationnelle'],
        ['3', 'GBR', '3', '50 ms', '10⁻³', 'jeu en temps réel'],
        ['4', 'GBR', '5', '300 ms', '10⁻⁶', 'vidéo en continu'],
        ['5', 'non-GBR', '1', '100 ms', '10⁻⁶', 'signalisation IMS'],
        ['6', 'non-GBR', '6', '300 ms', '10⁻⁶', 'vidéo, TCP (abonnés prioritaires)'],
        ['7', 'non-GBR', '7', '100 ms', '10⁻³', 'voix, vidéo, jeu interactif'],
        ['8 / 9', 'non-GBR', '8 / 9', '300 ms', '10⁻⁶', 'Internet (QCI 9 = valeur courante du bearer par défaut)'],
      ]) + note('Valeurs du TS 23.203. La 5G reprend ce principe avec le 5QI, appliqué non plus à un bearer mais à un QoS Flow.') },
      { id: 'pcc', titre: 'La chaîne PCC', html: ol([
        'Pendant l\'établissement d\'un appel VoLTE, le P-CSCF connaît le média négocié (SDP : codec, ports).',
        'Il le décrit au PCRF (<b>Diameter AAR sur Rx</b>).',
        'Le PCRF décide d\'une règle : QCI 1, GBR adapté au codec, ARP. Il la pousse au P-GW (<b>Diameter RAR sur Gx</b>).',
        'Le P-GW (PCEF) demande la création d\'un bearer dédié : <b>Create Bearer Request</b> vers le S-GW et la MME.',
        'La MME fait créer l\'E-RAB par l\'eNodeB (<b>E-RAB Setup</b>) et l\'UE accepte (<b>Activate Dedicated EPS Bearer Context</b>).',
      ]) + voir('4g-volte-mo', 'Voir la création du bearer QCI 1 dans un appel VoLTE') },
      { id: 'retenir', titre: 'À retenir', html: retenir([
        'EPS bearer = radio bearer + S1 bearer + S5 / S8 bearer ; E-RAB = jusqu\'au S-GW.',
        'Bearer par défaut (non-GBR, à l\'ouverture de l\'APN) et bearers dédiés (souvent GBR, filtrés par TFT).',
        'QCI 1 = voix, QCI 5 = signalisation IMS, QCI 9 = Internet. ARP = priorité d\'admission et préemption.',
        'Rx (P-CSCF → PCRF) → Gx (PCRF → P-GW) → Create Bearer.',
      ]) },
      { id: 'quiz', titre: 'Quiz', html: quiz([
        { q: 'Quel QCI pour la signalisation SIP de la VoLTE ? Pour la voix ?', r: 'QCI 5 (non-GBR, priorité la plus haute) pour la signalisation, QCI 1 (GBR) pour la voix.' },
        { q: 'Un bearer dédié a-t-il sa propre adresse IP ?', r: 'Non : il partage l\'adresse de la connexion PDN (du bearer par défaut). Le TFT sélectionne les paquets qui l\'empruntent.' },
        { q: 'À quoi sert l\'ARP ?', r: 'À décider, en cas de manque de ressources, quel bearer est admis et lequel peut être préempté.' },
        { q: 'Que limite l\'APN-AMBR ?', r: 'Le débit cumulé de tous les bearers non-GBR d\'une même connexion PDN.' },
        { q: 'Sur quelle interface le P-CSCF demande-t-il des ressources pour un appel ?', r: 'Rx, vers le PCRF (Diameter AAR).' },
      ]) },
    ],
  });

  /* ---------------- Chapitre 13 : Diameter et GTPv2 ---------------- */
  chapitres.push({
    id: 'cours-p3-protocoles', groupe: P3, titre: '13. Les protocoles du cœur 4G : Diameter et GTPv2',
    intro: entete({ niveau: 'Palier 3 — Licence', duree: '4 h', prerequis: 'chapitres 11 et 12', objectifs: [
      'décrire le fonctionnement de Diameter : pairs, AVP, applications, codes de résultat ;',
      'citer les commandes S6a, Gx, Rx, Cx et Gy ;',
      'décrire GTPv2-C : TEID, numéro de séquence, messages et causes principales ;',
      'lire une trace et retrouver rapidement la cause d\'un échec.',
    ] }),
    sections: [
      { id: 'diameter', titre: 'Diameter', html:
        '<p>Diameter (RFC 6733) remplace RADIUS pour l\'authentification, l\'autorisation et la taxation. Il fonctionne sur <b>SCTP ou TCP, port 3868</b>, entre des <b>pairs</b> qui établissent une connexion durable.</p>' +
        ul(['<b>Capabilities Exchange</b> (CER / CEA) à l\'ouverture de la connexion : identités (Origin-Host, Origin-Realm), applications supportées ;',
          '<b>Device Watchdog</b> (DWR / DWA) : test de vie périodique ;',
          'chaque message est une <b>commande</b> (Command-Code, requête ou réponse) contenant des <b>AVP</b> (Attribute-Value Pairs) ;',
          'le routage se fait sur <b>Destination-Realm</b> (et Destination-Host) ; des agents de routage (<b>DRA</b>, et <b>DEA</b> en bordure entre opérateurs) relaient les messages.']) +
        tableau(['Interface', 'Commandes', 'Usage'], [
          ['S6a (MME ↔ HSS)', 'AIR / AIA, ULR / ULA, CLR / CLA, IDR / IDA, PUR / PUA, NOR / NOA', 'authentification, localisation, profil'],
          ['Gx (P-GW ↔ PCRF)', 'CCR / CCA (Initial, Update, Termination), RAR / RAA', 'règles PCC'],
          ['Rx (P-CSCF ↔ PCRF)', 'AAR / AAA, STR / STA, ASR / ASA', 'ressources pour les sessions IMS'],
          ['Cx (CSCF ↔ HSS)', 'UAR / UAA, MAR / MAA, SAR / SAA, LIR / LIA', 'IMS : enregistrement, authentification, localisation'],
          ['Gy (P-GW ↔ OCS)', 'CCR / CCA', 'taxation en ligne (crédit)'],
        ]) + tableau(['Code', 'Signification'], [
          ['2001', 'DIAMETER_SUCCESS'],
          ['3002', 'DIAMETER_UNABLE_TO_DELIVER (routage impossible)'],
          ['5001 (Experimental)', 'DIAMETER_ERROR_USER_UNKNOWN'],
          ['5004 (Experimental)', 'DIAMETER_ERROR_ROAMING_NOT_ALLOWED'],
          ['5420 (Experimental)', 'DIAMETER_ERROR_UNKNOWN_EPS_SUBSCRIPTION'],
        ]) + note('Les erreurs propres au 3GPP sont dans l\'AVP <b>Experimental-Result</b> (avec le Vendor-Id 10415), pas dans Result-Code : un piège fréquent à la lecture d\'une trace.') },
      { id: 'gtpv2', titre: 'GTPv2-C', html:
        '<p>GTPv2-C (TS 29.274) est le protocole de contrôle des sessions en 4G (S11, S5 / S8, S10, et N26 en 5G). Il fonctionne sur <b>UDP, port 2123</b>.</p>' +
        ul(['chaque entité désigne ses sessions par un <b>TEID</b> (Tunnel Endpoint Identifier) qu\'elle donne à son interlocuteur dans un <b>F-TEID</b> (adresse IP + TEID) ;',
          'un <b>numéro de séquence</b> associe chaque réponse à sa requête ; une requête sans réponse est retransmise (temporisation T3, N3 essais) ;',
          'les informations sont codées en <b>IE</b> (Information Elements) : IMSI, APN, Bearer Context, Cause…']) +
        tableau(['Messages', 'Type', 'Usage'], [
          ['Echo Request / Response', '1 / 2', 'test de vie entre nœuds (redémarrage détecté par le Recovery)'],
          ['Create Session Request / Response', '32 / 33', 'ouverture d\'une connexion PDN'],
          ['Modify Bearer Request / Response', '34 / 35', 'mise à jour (nouvel eNodeB, handover)'],
          ['Delete Session Request / Response', '36 / 37', 'fermeture'],
          ['Create Bearer Request / Response', '95 / 96', 'bearer dédié'],
          ['Release Access Bearers', '170 / 171', 'passage au repos'],
          ['Downlink Data Notification', '176 / 177', 'données pour un UE au repos'],
        ]) + tableau(['Cause', 'Signification'], [
          ['16', 'Request accepted'], ['64', 'Context not found'], ['72', 'System failure'], ['73', 'No resources available'],
          ['78', 'Missing or unknown APN'], ['84', 'All dynamic addresses are occupied'], ['93', 'APN access denied – no subscription'],
        ]) },
      { id: 'lecture', titre: 'Lire une trace', html: ol([
        'Repérez la <b>dernière requête sans réponse positive</b> : c\'est là que la procédure échoue.',
        'Lisez le code : <b>Result-Code / Experimental-Result</b> (Diameter), <b>Cause</b> (GTPv2), cause NAS (EMM / ESM).',
        'Remontez au message qui a <b>fourni la donnée en cause</b> (un APN, une adresse, un profil).',
        'Comparez avec le flux normal rejoué dans le simulateur.',
      ]) + note('La démarche complète est dans la ' + lien('methode', null, 'méthode de dépannage') + ', et les codes dans les ' + lien('causes', null, 'codes de cause usuels') + '.') + voir('4g-attach', 'Repérer les AIR / ULR et le Create Session dans l\'attachement') },
      { id: 'retenir', titre: 'À retenir', html: retenir([
        'Diameter : SCTP / TCP 3868, pairs (CER / DWR), commandes à AVP, routage par realm ; 2001 = succès ; erreurs 3GPP dans Experimental-Result.',
        'GTPv2-C : UDP 2123, F-TEID, numéro de séquence ; Create Session (32 / 33) ; cause 16 = accepté.',
      ]) },
      { id: 'quiz', titre: 'Quiz', html: quiz([
        { q: 'Un ULA contient Experimental-Result 5420. Que signifie-t-il ?', r: 'DIAMETER_ERROR_UNKNOWN_EPS_SUBSCRIPTION : l\'abonné existe dans le HSS mais n\'a pas d\'abonnement EPS (4G).' },
        { q: 'À quoi servent les messages CER / CEA ?', r: 'À établir une connexion entre deux pairs Diameter en échangeant leurs identités et les applications supportées.' },
        { q: 'Que contient un F-TEID ?', r: 'Une adresse IP et un TEID : l\'identifiant de tunnel à utiliser pour joindre l\'entité qui l\'a fourni.' },
        { q: 'Un Create Session Response revient avec la cause 84. Que faire ?', r: 'Le pool d\'adresses du P-GW pour cet APN est épuisé : agrandir le pool ou répartir la charge.' },
        { q: 'Quelle commande Diameter le P-GW envoie-t-il au PCRF à l\'ouverture d\'une connexion PDN ?', r: 'CCR-Initial (Credit-Control-Request, CC-Request-Type INITIAL_REQUEST) sur Gx.' },
      ]) },
    ],
  });

  /* ---------------- Chapitre 14 : la voix en 4G ---------------- */
  chapitres.push({
    id: 'cours-p3-voix4g', groupe: P3, titre: '14. La voix en 4G : CSFB, VoLTE, SRVCC',
    intro: entete({ niveau: 'Palier 3 — Licence', duree: '4 h', prerequis: 'chapitres 11 à 13', objectifs: [
      'expliquer pourquoi la 4G n\'a pas de voix « native » et les solutions retenues ;',
      'dérouler un CSFB (attachement combiné, SGs, repli) ;',
      'décrire les prérequis de la VoLTE (APN IMS, P-CSCF, bearers) ;',
      'expliquer le SRVCC et le rôle du SCC AS.',
    ] }),
    sections: [
      { id: 'probleme', titre: 'Le problème', html:
        '<p>L\'EPC n\'a pas de domaine circuit. Trois réponses se sont succédé :</p>' +
        tableau(['Solution', 'Principe', 'Inconvénient'], [
          ['<b>CSFB</b> (Circuit Switched Fallback, TS 23.272)', 'le mobile revient en 2G / 3G pour chaque appel', 'établissement plus long (quelques secondes), débit de données réduit pendant l\'appel'],
          ['<b>VoLTE</b> (GSMA IR.92)', 'la voix en IP sur la 4G, contrôlée par l\'IMS', 'demande un cœur IMS et une bonne couverture 4G'],
          ['<b>SRVCC</b> (TS 23.216)', 'complément de la VoLTE : bascule un appel en cours vers la 2G / 3G en limite de couverture', 'infrastructure supplémentaire (Sv, MSC enrichi)'],
        ]) },
      { id: 'csfb', titre: 'Le CSFB', html: ol([
        'À l\'attachement, l\'UE fait un <b>attachement combiné EPS / IMSI</b> : la MME l\'enregistre aussi auprès du MSC / VLR par <b>SGsAP Location Update</b> sur l\'interface SGs.',
        'Appel sortant : l\'UE envoie un <b>Extended Service Request</b> ; la MME demande à l\'eNodeB de le basculer en 2G / 3G (redirection ou handover PS).',
        'Appel entrant : le MSC envoie un <b>SGsAP Paging</b> à la MME, qui prévient l\'UE ; celui-ci se replie et répond au MSC en 2G / 3G.',
        'L\'appel se déroule en circuit ; à la fin, l\'UE revient en 4G.',
      ]) + note('Les SMS peuvent passer par SGs sans repli (SMS over SGs).') + voir('4g-csfb-mo') + ' ' + voir('4g-csfb-mt') },
      { id: 'volte', titre: 'La VoLTE', html: ol([
        'À l\'attachement, une seconde connexion PDN est ouverte vers l\'<b>APN « ims »</b> (bearer par défaut QCI 5). Le P-GW donne à l\'UE l\'adresse du <b>P-CSCF</b> (dans les PCO).',
        'L\'UE s\'enregistre à l\'IMS (<b>SIP REGISTER</b>, authentification IMS-AKA, protection IPsec).',
        'Pour un appel, l\'<b>INVITE</b> part avec une offre SDP (codec AMR-WB ou EVS) ; les <b>préconditions</b> retardent la sonnerie jusqu\'à la réservation des ressources.',
        'Le P-CSCF demande au PCRF un <b>bearer dédié QCI 1</b> (chaîne PCC, chapitre 12).',
        'Sonnerie (180), décroché (200 OK), puis voix en RTP sur le bearer QCI 1.',
      ]) + voir('4g-volte-reg') + ' ' + voir('4g-volte-mo') + ' ' + voir('4g-volte-mt') },
      { id: 'srvcc', titre: 'Le SRVCC', html: ul([
        'L\'eNodeB détecte la perte de couverture LTE et demande un handover vers la 2G / 3G en indiquant le SRVCC.',
        'La MME sépare le bearer voix (QCI 1) et demande au <b>MSC Server enrichi</b> de préparer la partie circuit : <b>SRVCC PS to CS Request</b> sur l\'interface <b>Sv</b>.',
        'Le MSC Server prépare les ressources radio cibles, puis transfère la session dans l\'IMS : il envoie un INVITE vers le <b>STN-SR</b>, numéro qui désigne le <b>SCC AS</b> (serveur d\'application qui ancre les appels VoLTE).',
        'Le SCC AS remplace la branche IP par la branche circuit : le correspondant ne s\'aperçoit de rien.',
      ]) + note('La variante eSRVCC (Release 10) ancre le média dans une passerelle proche du réseau visité (ATCF / ATGW) pour réduire la coupure.') + voir('4g-srvcc') },
      { id: 'retenir', titre: 'À retenir', html: retenir([
        'CSFB : attachement combiné, SGs, repli en 2G / 3G pour chaque appel.',
        'VoLTE : APN ims (QCI 5), P-CSCF par les PCO, REGISTER IMS, bearer dédié QCI 1 par la chaîne PCC.',
        'SRVCC : Sv entre MME et MSC Server, transfert de session vers le SCC AS (STN-SR).',
      ]) },
      { id: 'quiz', titre: 'Quiz', html: quiz([
        { q: 'Quelle interface relie la MME au MSC / VLR pour le CSFB ?', r: 'SGs (protocole SGsAP sur SCTP).' },
        { q: 'Comment l\'UE apprend-il l\'adresse de son P-CSCF ?', r: 'Par les PCO (Protocol Configuration Options) reçues à l\'ouverture de la connexion PDN vers l\'APN ims (ou par DNS / DHCP).' },
        { q: 'Pourquoi utiliser des préconditions dans un INVITE VoLTE ?', r: 'Pour que le téléphone de l\'appelé ne sonne qu\'une fois les ressources radio (bearer QCI 1) réservées aux deux extrémités : on évite qu\'il décroche sur un appel sans voix.' },
        { q: 'Quel serveur IMS permet de basculer un appel VoLTE en circuit sans couper le correspondant ?', r: 'Le SCC AS (Service Centralization and Continuity Application Server).' },
        { q: 'Citez un inconvénient du CSFB.', r: 'Un établissement d\'appel plus long et une dégradation des données pendant l\'appel (repli en 2G / 3G).' },
      ]) },
    ],
  });

  /* ---------------- Chapitre 15 : NGN ---------------- */
  const FIG_NGN = fig(720, 250, 'Les couches du NGN', DEFS +
    boite(20, 10, 680, 44, 'Couche services', 'serveurs d\'application, plateformes de services, API ouvertes') +
    boite(20, 70, 680, 44, 'Couche contrôle', 'softswitch / MGC, IMS (CSCF), bases d\'abonnés') +
    boite(20, 130, 680, 44, 'Couche transport', 'réseau IP / MPLS unique, passerelles média (MGW), passerelles de signalisation (SG)') +
    boite(20, 190, 680, 44, 'Couche accès', 'ADSL, fibre, câble, mobile 2G / 3G / 4G, Wi-Fi, entreprises'));

  chapitres.push({
    id: 'cours-p3-ngn', groupe: P3, titre: '15. Le NGN : réseaux de nouvelle génération',
    intro: entete({ niveau: 'Palier 3 — Licence', duree: '4 h', prerequis: 'chapitre 10', objectifs: [
      'définir le NGN et ses couches ;',
      'décrire le rôle du softswitch, de la MGW et de la passerelle de signalisation ;',
      'décrire les mécanismes de base de SIP et de SDP ;',
      'expliquer comment l\'IMS est devenu le cœur commun du NGN fixe et mobile.',
    ] }),
    sections: [
      { id: 'definition', titre: 'Définition', html: FIG_NGN +
        '<p>Selon l\'UIT-T (recommandation Y.2001), un <b>NGN</b> est un réseau en mode paquet capable de fournir des services de télécommunication, dans lequel les fonctions de service sont <b>indépendantes des technologies de transport</b>. Concrètement : un seul réseau IP pour la voix, la vidéo et les données, quel que soit l\'accès.</p>' +
        ul(['séparation des couches (transport, contrôle, services) et interfaces ouvertes entre elles ;',
          'mobilité généralisée : l\'usager retrouve ses services sur tout accès ;',
          'interfonctionnement avec les réseaux existants (RTC, RNIS, mobiles circuit).']) },
      { id: 'composants', titre: 'Les composants', html: tableau(['Composant', 'Rôle', 'Protocoles'], [
        ['<b>Softswitch / MGC</b> (Media Gateway Controller)', 'contrôle des appels, routage, taxation : le « cerveau » (équivalent fixe du MSC Server)', 'SIP, SIP-I, BICC, H.248'],
        ['<b>MGW</b> (Media Gateway)', 'conversion entre circuits TDM et paquets RTP, transcodage, tonalités', 'H.248 (piloté), RTP'],
        ['<b>SG</b> (Signalling Gateway)', 'conversion de la signalisation SS7 sur TDM vers IP', 'SIGTRAN (SCTP, M3UA, M2PA, SUA)'],
        ['<b>AS</b> (Application Server)', 'services : messagerie, conférence, numéros spéciaux, centrex IP', 'SIP, API'],
        ['<b>MRF</b> (Media Resource Function)', 'annonces, conférences, reconnaissance de tonalités', 'H.248, SIP'],
        ['<b>SBC</b> (Session Border Controller)', 'frontière du réseau : sécurité, traversée de NAT, normalisation SIP, contrôle d\'admission', 'SIP, RTP'],
      ]) },
      { id: 'sip', titre: 'SIP en bref', html:
        '<p>SIP (Session Initiation Protocol, RFC 3261) est un protocole <b>texte</b>, proche de HTTP, qui établit, modifie et termine des sessions. Il ne transporte pas le média : il négocie, avec <b>SDP</b>, les paramètres du flux RTP (adresses, ports, codecs) selon le modèle <b>offre / réponse</b> (RFC 3264).</p>' +
        tableau(['Méthode', 'Usage'], [
          ['REGISTER', 'enregistrer sa position (Contact) auprès d\'un registrar'],
          ['INVITE / ACK / BYE / CANCEL', 'établir, confirmer, terminer, annuler une session'],
          ['OPTIONS', 'connaître les capacités, test de vie'],
          ['PRACK, UPDATE', 'acquitter une réponse provisoire, modifier la session avant la réponse finale'],
          ['SUBSCRIBE / NOTIFY, MESSAGE, REFER, INFO', 'événements, messages instantanés, transfert, informations en cours de session'],
        ]) + tableau(['Classe', 'Sens', 'Exemples'], [
          ['1xx', 'provisoire', '100 Trying, 180 Ringing, 183 Session Progress'],
          ['2xx', 'succès', '200 OK'],
          ['3xx', 'redirection', '302 Moved Temporarily'],
          ['4xx', 'erreur du client', '401 / 407 (authentification), 404 Not Found, 486 Busy Here, 488 Not Acceptable Here'],
          ['5xx', 'erreur du serveur', '500, 503 Service Unavailable'],
          ['6xx', 'échec global', '603 Decline'],
        ]) + note('En-têtes à connaître : Via (chemin des réponses), From / To, Call-ID et CSeq (identification du dialogue et de la transaction), Contact, Route / Record-Route.') },
      { id: 'vers-ims', titre: 'Du softswitch à l\'IMS', html:
        '<p>Les premiers NGN reposaient sur des softswitches propriétaires. Pour garantir l\'interopérabilité, l\'ETSI (projet TISPAN) puis le 3GPP ont adopté l\'<b>IMS</b>, conçu à l\'origine pour le mobile (Release 5), comme cœur de contrôle commun au fixe et au mobile. Aujourd\'hui, la voix fixe sur IP et la VoLTE / VoNR des opérateurs reposent sur le même IMS.</p>' },
      { id: 'retenir', titre: 'À retenir', html: retenir([
        'NGN = un réseau paquet unique, services indépendants du transport ; couches accès, transport, contrôle, services.',
        'Softswitch (contrôle) + MGW (média, H.248) + SG (signalisation, SIGTRAN) + AS + SBC.',
        'SIP établit les sessions, SDP négocie le média (offre / réponse), RTP transporte la voix.',
        'L\'IMS est devenu le cœur de contrôle commun du NGN fixe et mobile.',
      ]) },
      { id: 'quiz', titre: 'Quiz', html: quiz([
        { q: 'Quel équipement NGN convertit la signalisation SS7 sur TDM en signalisation sur IP ?', r: 'La passerelle de signalisation (SG), avec SIGTRAN.' },
        { q: 'SIP transporte-t-il la voix ?', r: 'Non : il établit la session ; la voix est transportée par RTP, avec les paramètres négociés en SDP.' },
        { q: 'Que signifie la réponse 488 ?', r: 'Not Acceptable Here : l\'offre SDP n\'est pas acceptable (par exemple aucun codec commun).' },
        { q: 'Quel protocole le softswitch utilise-t-il pour piloter une MGW ?', r: 'H.248 (MEGACO).' },
        { q: 'Quel organisme a défini le NGN (Y.2001) ?', r: 'L\'UIT-T.' },
      ]) },
    ],
  });

  /* ---------------- Chapitre 16 : IMS (1) ---------------- */
  const FIG_IMS = fig(740, 280, 'Architecture IMS simplifiée', DEFS +
    boite(10, 120, 70, 44, 'UE', 'ISIM') + boite(120, 120, 100, 44, 'P-CSCF', 'proxy') + boite(270, 60, 100, 44, 'I-CSCF', 'entrée') + boite(270, 180, 100, 44, 'S-CSCF', 'contrôle') +
    boite(430, 60, 100, 44, 'HSS', 'profils IMS') + boite(430, 180, 100, 44, 'AS', 'TAS, SCC AS') + boite(600, 120, 120, 44, 'BGCF / MGCF', 'vers le RTC') + boite(600, 210, 120, 44, 'IBCF', 'autres IMS') +
    boite(120, 220, 100, 44, 'PCRF / PCF', 'QoS') +
    trait(80, 142, 120, 142, 'Gm') + trait(220, 132, 270, 85, 'Mw') + trait(220, 152, 270, 200, 'Mw') + trait(320, 104, 320, 180, 'Mw') +
    trait(370, 82, 430, 82, 'Cx') + trait(370, 195, 430, 82, 'Cx') + trait(370, 202, 430, 202, 'ISC') + trait(370, 190, 600, 145, 'Mi / Mg') + trait(370, 215, 600, 232, 'Mx') + trait(170, 164, 170, 220, 'Rx / N5'));

  chapitres.push({
    id: 'cours-p3-ims1', groupe: P3, titre: '16. L\'IMS (1) : architecture et enregistrement',
    intro: entete({ niveau: 'Palier 3 — Licence', duree: '4 h', prerequis: 'chapitres 14 et 15', objectifs: [
      'décrire le rôle des trois CSCF, du HSS et des serveurs d\'application ;',
      'distinguer IMPI et IMPU ;',
      'dérouler un enregistrement IMS avec authentification IMS-AKA ;',
      'expliquer la sélection du S-CSCF par l\'I-CSCF.',
    ] }),
    sections: [
      { id: 'architecture', titre: 'Les fonctions', html: FIG_IMS + tableau(['Fonction', 'Rôle'], [
        ['<b>P-CSCF</b> (Proxy)', 'premier contact de l\'UE : sécurité IPsec sur Gm, compression, relais vers le réseau nominal, demande de QoS (Rx / N5), détection des appels d\'urgence'],
        ['<b>I-CSCF</b> (Interrogating)', 'point d\'entrée du réseau nominal : interroge le HSS (UAR, LIR) pour trouver ou choisir le S-CSCF'],
        ['<b>S-CSCF</b> (Serving)', 'cœur du contrôle : registrar, authentification (MAR), téléchargement du profil (SAR), déclenchement des services selon les iFC, routage des sessions'],
        ['<b>HSS</b>', 'profils IMS (identités, iFC), vecteurs d\'authentification, S-CSCF attribué'],
        ['<b>AS</b> (Application Servers)', 'TAS (téléphonie MMTel), SCC AS (continuité), IP-SM-GW (SMS sur IP), messagerie vocale'],
        ['<b>BGCF / MGCF / IM-MGW</b>', 'sortie vers le RTC : choix du point de sortie, conversion SIP ↔ ISUP, conversion des médias'],
        ['<b>MRFC / MRFP</b>', 'annonces et conférences'],
        ['<b>IBCF / TrGW</b>', 'frontière avec les autres réseaux IMS (masquage de la topologie, traduction d\'adresses)'],
        ['<b>E-CSCF</b>', 'traitement des appels d\'urgence'],
      ]) },
      { id: 'identites', titre: 'Les identités', html: tableau(['Identité', 'Format', 'Rôle'], [
        ['<b>IMPI</b> (IMS Private User Identity)', '001010123456789@ims.mnc001.mcc001.3gppnetwork.org', 'identité d\'abonnement, utilisée pour l\'authentification ; jamais visible des correspondants'],
        ['<b>IMPU</b> (IMS Public User Identity)', 'sip:+99970112233@ims.mnc001.mcc001.3gppnetwork.org ou tel:+99970112233', 'identité publique, pour joindre l\'abonné ; un abonné peut en avoir plusieurs'],
        ['<b>GRUU</b>', 'identité propre à un terminal', 'joindre un terminal précis quand l\'abonné en a plusieurs'],
      ]) + note('L\'ISIM (application de la carte UICC) contient l\'IMPI, les IMPU et le domaine. Sans ISIM, ces identités sont dérivées de l\'IMSI de l\'USIM.') },
      { id: 'registration', titre: 'L\'enregistrement', html: ol([
        'L\'UE envoie un <b>REGISTER</b> au P-CSCF, qui le relaie à l\'I-CSCF du réseau nominal (trouvé par DNS à partir du domaine).',
        'L\'I-CSCF interroge le HSS (<b>Diameter UAR</b>) : l\'abonné peut-il s\'enregistrer, et quel S-CSCF le sert (ou quelles capacités exiger pour en choisir un) ?',
        'Le S-CSCF obtient un vecteur d\'authentification (<b>MAR / MAA</b>) et répond <b>401 Unauthorized</b> avec RAND et AUTN.',
        'L\'UE vérifie AUTN (authentification du réseau), calcule RES ; des associations <b>IPsec</b> sont établies avec le P-CSCF.',
        'Deuxième <b>REGISTER</b> avec la réponse, protégé par IPsec ; le S-CSCF vérifie RES.',
        'Le S-CSCF télécharge le profil (<b>SAR / SAA</b>) avec les iFC et répond <b>200 OK</b>.',
        'Le S-CSCF fait un enregistrement pour le compte de l\'abonné auprès du TAS (<b>third-party REGISTER</b>) ; l\'UE et le P-CSCF s\'abonnent à l\'état d\'enregistrement (<b>SUBSCRIBE reg</b>).',
      ]) + note('<b>Sur un vrai cœur IMS.</b> Avec un cœur IMS open source (CSCF Kamailio, héritiers d\'OpenIMSCore, et le HSS PyHSS), la trace montre exactement cette suite : UAR / UAA, MAR / MAA, <b>401</b> avec <code>algorithm=AKAv1-MD5</code> et un <code>nonce</code> qui est RAND ‖ AUTN codés en base64, second REGISTER, SAR / SAA, puis <b>200 OK</b> portant les IMPU de l\'abonné (<code>P-Associated-URI</code>) et la route vers son S-CSCF (<code>Service-Route</code>). Le P-CSCF retire du 401 les clés CK et IK que le S-CSCF lui transmet : elles servent à établir IPsec et ne doivent jamais atteindre le terminal. Parcours Master / Ingénieur : TP réel du module M11 du cursus NFV / SDN.') + voir('4g-volte-reg') },
      { id: 'retenir', titre: 'À retenir', html: retenir([
        'P-CSCF (proxy, IPsec, QoS), I-CSCF (entrée, choix du S-CSCF), S-CSCF (registrar, services).',
        'IMPI = identité privée (authentification) ; IMPU = identité publique (sip: ou tel:).',
        'REGISTER → UAR → MAR → 401 (RAND, AUTN) → REGISTER protégé → SAR → 200 OK → REGISTER vers le TAS.',
      ]) },
      { id: 'quiz', titre: 'Quiz', html: quiz([
        { q: 'Quel CSCF est toujours dans le réseau nominal et applique les services de l\'abonné ?', r: 'Le S-CSCF.' },
        { q: 'Quelle commande Diameter l\'I-CSCF envoie-t-il au HSS à l\'enregistrement ?', r: 'UAR (User-Authorization-Request) sur Cx.' },
        { q: 'Pourquoi le premier REGISTER reçoit-il une réponse 401 ?', r: 'C\'est le défi d\'authentification IMS-AKA : la réponse contient RAND et AUTN ; l\'UE doit répondre dans un second REGISTER.' },
        { q: 'L\'IMPI est-elle visible par les correspondants ?', r: 'Non : c\'est l\'identité privée, utilisée pour l\'authentification. Les correspondants voient les IMPU.' },
        { q: 'Entre quels éléments les associations IPsec sont-elles établies ?', r: 'Entre l\'UE et le P-CSCF (interface Gm).' },
      ]) },
    ],
  });

  /* ---------------- Chapitre 17 : IMS (2) ---------------- */
  chapitres.push({
    id: 'cours-p3-ims2', groupe: P3, titre: '17. L\'IMS (2) : sessions, services et interfonctionnement',
    intro: entete({ niveau: 'Palier 3 — Licence', duree: '4 h', prerequis: 'chapitre 16', objectifs: [
      'dérouler un appel IMS avec préconditions ;',
      'expliquer le fonctionnement des iFC et le déclenchement des AS ;',
      'citer les services MMTel ;',
      'décrire la sortie vers le RTC (BGCF, MGCF, IM-MGW).',
    ] }),
    sections: [
      { id: 'session', titre: 'Un appel IMS', html: ol([
        'INVITE de l\'appelant avec une offre SDP et l\'indication des <b>préconditions</b> (a=curr / a=des : ressources pas encore réservées).',
        'Côté appelant : P-CSCF → S-CSCF d\'origine, qui applique les services « originating » (TAS) puis cherche le réseau de l\'appelé (<b>ENUM</b> / DNS sur le numéro).',
        'Côté appelé : I-CSCF (interroge le HSS par <b>LIR</b>) → S-CSCF de l\'appelé (services « terminating ») → P-CSCF → UE appelé.',
        '<b>183 Session Progress</b> avec la réponse SDP ; chaque P-CSCF demande les ressources à son PCRF / PCF (bearer QCI 1 ou QoS Flow 5QI 1).',
        '<b>PRACK</b> et <b>UPDATE</b> : chaque côté signale que ses ressources sont prêtes.',
        '<b>180 Ringing</b>, puis <b>200 OK</b> au décroché et <b>ACK</b> ; la voix circule en RTP. <b>BYE</b> à la fin.',
      ]) + note('<b>Sans préconditions.</b> Un terminal qui ne gère pas les préconditions envoie un INVITE simple : pas de 183, de PRACK ni d\'UPDATE, mais directement 180 puis 200 OK. Chaque P-CSCF demande alors le flux voix au PCRF / PCF quand il voit passer la réponse SDP, avant de la relayer. Au BYE, il libère la ressource. C\'est ce qu\'on observe avec les terminaux de test SIPp du TP réel IMS (module M11 du cursus NFV / SDN, parcours Master). On y voit aussi que, lorsque l\'appelant et l\'appelé ont le même S-CSCF, l\'INVITE le traverse deux fois : une fois pour les services « originating », une fois pour les services « terminating ».') + voir('4g-volte-mt') + ' ' + voir('5g-vonr') },
      { id: 'ifc', titre: 'Les iFC : déclencher les services', html:
        '<p>Les <b>iFC</b> (initial Filter Criteria), stockés dans le profil HSS, indiquent au S-CSCF quand faire intervenir un serveur d\'application (interface <b>ISC</b>). Chaque iFC contient :</p>' +
        ul(['une <b>priorité</b> (ordre d\'évaluation) ;',
          'un <b>point de déclenchement</b> (Trigger Point) : méthode SIP, en-tête, Request-URI, cas de session (originating, terminating registered / unregistered) ;',
          'l\'<b>adresse de l\'AS</b> ;',
          'le <b>comportement par défaut</b> si l\'AS ne répond pas (continuer ou terminer la session).']) +
        exemple('iFC n° 1, priorité 0 : méthode INVITE, cas terminating → AS sip:tas01.ims.mnc001.mcc001.3gppnetwork.org, comportement SESSION_CONTINUED.') },
      { id: 'mmtel', titre: 'Les services MMTel', html: tableau(['Service', 'Équivalent GSM'], [
        ['OIP / OIR', 'présentation / restriction du numéro de l\'appelant (CLIP / CLIR)'],
        ['TIP / TIR', 'présentation / restriction de l\'identité de l\'appelé'],
        ['CDIV (CFU, CFB, CFNR, CFNRc)', 'renvois d\'appel'],
        ['CW, HOLD', 'signal d\'appel, mise en garde'],
        ['CONF', 'conférence'],
        ['ICB / OCB', 'interdictions d\'appels entrants / sortants'],
        ['ECT', 'transfert d\'appel'],
      ]) + '<p>Le TAS réalise ces services ; l\'abonné les configure par <b>XCAP</b> (interface Ut, en HTTP) au lieu des codes USSD du GSM.</p>' + voir('4g-cdiv-cfu') + ' ' + voir('4g-cdiv-cfnr') },
      { id: 'interfonctionnement', titre: 'Vers le RTC et les autres réseaux', html: tableau(['Élément', 'Rôle'], [
        ['<b>ENUM</b>', 'base DNS qui traduit un numéro E.164 en URI SIP : si le numéro appartient à un réseau IMS, l\'appel reste en SIP'],
        ['<b>BGCF</b>', 'choisit où sortir vers le RTC (MGCF local ou autre réseau)'],
        ['<b>MGCF</b>', 'convertit SIP ↔ ISUP / BICC (TS 29.163) ; pilote l\'IM-MGW en H.248 (interface Mn)'],
        ['<b>IM-MGW</b>', 'convertit RTP (AMR-WB) ↔ circuits G.711'],
        ['<b>IBCF / TrGW</b>', 'frontière avec un autre opérateur IMS (II-NNI) : masquage, filtrage, traduction d\'adresses'],
      ]) + voir('4g-icx-volte', 'Voir un appel VoLTE entre deux cœurs IMS') },
      { id: 'retenir', titre: 'À retenir', html: retenir([
        'Appel IMS : INVITE (préconditions) → 183 → ressources (PCRF / PCF) → PRACK / UPDATE → 180 → 200 → ACK.',
        'iFC = priorité + point de déclenchement + AS + comportement par défaut ; interface ISC.',
        'MMTel : OIP / OIR, CDIV, CW, HOLD, CONF… configurés par XCAP (Ut).',
        'ENUM (rester en IP), BGCF (choisir la sortie), MGCF / IM-MGW (vers le RTC), IBCF (autres IMS).',
      ]) },
      { id: 'quiz', titre: 'Quiz', html: quiz([
        { q: 'Quelle commande Diameter l\'I-CSCF du réseau de l\'appelé envoie-t-il au HSS pour un appel entrant ?', r: 'LIR (Location-Info-Request) : il demande quel S-CSCF sert l\'appelé.' },
        { q: 'Que se passe-t-il si un AS ne répond pas et que l\'iFC indique SESSION_TERMINATED ?', r: 'La session est terminée (échec) ; avec SESSION_CONTINUED, le S-CSCF continuerait sans l\'AS.' },
        { q: 'Quel élément convertit SIP en ISUP ?', r: 'Le MGCF.' },
        { q: 'À quoi sert ENUM ?', r: 'À traduire un numéro de téléphone en URI SIP, pour savoir si l\'appelé est joignable en IP (et éviter un passage inutile par le RTC).' },
        { q: 'Comment un abonné VoLTE configure-t-il un renvoi d\'appel ?', r: 'Par XCAP (HTTP) sur l\'interface Ut vers le TAS, à la place des codes USSD.' },
      ]) },
    ],
  });

  /* ---------------- Chapitre 18 : itinérance et interconnexion ---------------- */
  const FIG_HR = fig(720, 220, 'Itinérance data : Home Routed ou Local Breakout', DEFS +
    `<rect x="10" y="20" width="300" height="180" rx="10" class="cv-zone"/><text x="160" y="14" text-anchor="middle" class="cv-t">Réseau visité</text>` +
    `<rect x="410" y="20" width="300" height="180" rx="10" class="cv-zone"/><text x="560" y="14" text-anchor="middle" class="cv-t">Réseau nominal</text>` +
    boite(25, 80, 60, 40, 'UE', '') + boite(110, 40, 90, 40, 'MME', 'visitée') + boite(110, 120, 90, 40, 'S-GW', 'visité') + boite(220, 150, 80, 40, 'P-GW', 'local (LBO)') +
    boite(430, 40, 90, 40, 'HSS', 'nominal') + boite(430, 120, 90, 40, 'P-GW', 'nominal (HR)') + boite(600, 120, 100, 40, 'Internet', '') +
    `<rect x="320" y="80" width="80" height="50" rx="8" class="cv-b"/><text x="360" y="110" text-anchor="middle" class="cv-t">IPX</text>` +
    trait(85, 100, 110, 140, '') + trait(200, 60, 320, 95, 'S6a') + trait(400, 95, 430, 60, '') + trait(200, 140, 320, 115, 'S8 (HR)') + trait(400, 120, 430, 140, '') + trait(520, 140, 600, 140, 'SGi') + trait(200, 150, 220, 165, 'S5'));

  chapitres.push({
    id: 'cours-p3-itinerance', groupe: P3, titre: '18. Itinérance et interconnexion',
    intro: entete({ niveau: 'Palier 3 — Licence', duree: '3 h', prerequis: 'chapitres 6, 11 et 16', objectifs: [
      'expliquer les principes de l\'itinérance (accords, réseau visité, réseau nominal) ;',
      'décrire le rôle du GRX / IPX et des passerelles de signalisation (STP, DEA, SEPP) ;',
      'comparer Home Routed et Local Breakout ;',
      'décrire les principes de l\'interconnexion nationale et de la portabilité.',
    ] }),
    sections: [
      { id: 'principes', titre: 'Les principes de l\'itinérance', html: ul([
        'Un <b>accord d\'itinérance</b> (bilatéral, ou par un hub) lie le réseau visité (VPLMN) et le réseau nominal (HPLMN) : services autorisés, tarifs, qualité.',
        'Le réseau visité <b>authentifie</b> l\'abonné avec des vecteurs fournis par le réseau nominal et lui en demande le <b>profil</b> : le réseau nominal garde le contrôle.',
        'Les consommations sont enregistrées par le réseau visité et facturées au réseau nominal (fichiers <b>TAP</b>, par une chambre de compensation), qui facture son abonné.',
        'Le réseau nominal peut orienter ses abonnés vers ses partenaires préférés (<b>Steering of Roaming</b>, palier 4).',
      ]) + voir('2g-itn-lu') + ' ' + voir('4g-itn-attach') },
      { id: 'transport', titre: 'Le transport entre opérateurs', html: tableau(['Élément', 'Rôle'], [
        ['Réseau SS7 international (opérateurs de transit SCCP)', 'MAP / CAP en 2G / 3G, routage par Global Title'],
        ['<b>GRX</b> (GPRS Roaming Exchange, GSMA IR.34)', 'réseau IP privé entre opérateurs pour l\'itinérance data (Gp, S8), avec son DNS'],
        ['<b>IPX</b> (IP eXchange)', 'évolution du GRX avec qualité de service garantie et transport de tous les services (data, voix, signalisation Diameter et 5G)'],
        ['<b>DEA</b> (Diameter Edge Agent)', 'frontière Diameter d\'un opérateur (S6a, S9) : routage, sécurité, masquage'],
        ['<b>SEPP</b> (5G)', 'frontière de la signalisation 5G (N32) : TLS ou PRINS, filtrage'],
      ]) },
      { id: 'hr-lbo', titre: 'Home Routed ou Local Breakout', html: FIG_HR + tableau(['Mode', 'Principe', 'Avantages', 'Inconvénients'], [
        ['<b>Home Routed</b> (HR)', 'la session est ancrée dans le réseau nominal (P-GW / GGSN / H-SMF nominal) ; le trafic fait l\'aller-retour', 'contrôle total du réseau nominal (taxation, services, interception)', 'latence plus élevée, coût de transport'],
        ['<b>Local Breakout</b> (LBO)', 'la session sort directement dans le réseau visité', 'latence faible, moins de transport', 'le réseau nominal dépend du visité pour la taxation et les politiques'],
      ]) + '<p>Pour la VoLTE en itinérance, la GSMA recommande le <b>S8HR</b> (IR.65) : la voix est routée vers l\'IMS du réseau nominal par S8.</p>' + voir('4g-itn-volte') + ' ' + voir('5g-itn-pdu') },
      { id: 'interconnexion', titre: 'L\'interconnexion nationale', html: ul([
        'Les opérateurs d\'un pays se raccordent en des <b>points d\'interconnexion</b> (PoI) ; chacun paie à l\'autre la <b>terminaison d\'appel</b> des appels qu\'il lui livre.',
        'Historiquement en TDM / ISUP, l\'interconnexion migre vers <b>SIP</b> (SIP-I) par des <b>SBC</b> ou des IBCF.',
        'La <b>portabilité des numéros</b> permet de garder son numéro en changeant d\'opérateur : avant de router, l\'opérateur interroge une base de portabilité (consultation systématique, ou après un refus).',
        'Les SMS entre opérateurs passent par des routeurs et pare-feu SMS (contrôle des usurpations).',
      ]) + note('<b>Sur un vrai réseau.</b> Avec un SBC open source (Kamailio pour la signalisation, RTPEngine pour le média) placé entre un IMS et un opérateur partenaire, la trace montre de part et d\'autre du SBC le même appel sous deux visages : côté IMS, trois Via, trois Record-Route et les en-têtes internes (P-Charging-Vector…) ; côté partenaire, un seul Via, aucun Record-Route, le Contact du SBC et des numéros au format national. Le S-CSCF trouve le SBC par l\'ENUM ; le trunk est surveillé par des requêtes OPTIONS, et un partenaire muet est mis hors service : les appels sont alors refusés aussitôt (503). Parcours Master / Ingénieur : TP réel du module M12 du cursus NFV / SDN.') + voir('2g-icx-mnp') + ' ' + voir('4g-icx-volte') + ' ' + voir('icx-sip-appel') },
      { id: 'retenir', titre: 'À retenir', html: retenir([
        'Itinérance : le réseau visité sert, le réseau nominal authentifie, fournit le profil et facture (TAP).',
        'GRX / IPX pour l\'IP, SS7 international pour MAP / CAP ; DEA (Diameter) et SEPP (5G) en frontière.',
        'Home Routed : contrôle du nominal, latence ; Local Breakout : latence faible, contrôle partagé. VoLTE : S8HR.',
        'Interconnexion nationale : points d\'interconnexion, terminaison d\'appel, portabilité, migration vers SIP.',
      ]) },
      { id: 'quiz', titre: 'Quiz', html: quiz([
        { q: 'En itinérance 4G, qui fournit les vecteurs d\'authentification ?', r: 'Le HSS du réseau nominal (Diameter AIA sur S6a, à travers les DEA et l\'IPX).' },
        { q: 'Quelle différence entre GRX et IPX ?', r: 'L\'IPX est l\'évolution du GRX : il garantit la qualité de service et transporte tous les services (voix, data, signalisation), pas seulement l\'itinérance data.' },
        { q: 'Un opérateur veut garder la maîtrise de la taxation des données de ses abonnés à l\'étranger. Quel mode choisit-il ?', r: 'Home Routed : la session est ancrée dans son propre P-GW.' },
        { q: 'Que recommande la GSMA pour la VoLTE en itinérance ?', r: 'Le S8HR (IR.65) : la voix est traitée par l\'IMS du réseau nominal, transportée par S8.' },
        { q: 'À quoi sert la base de portabilité ?', r: 'À savoir chez quel opérateur se trouve réellement un numéro, pour router l\'appel correctement.' },
      ]) },
    ],
  });

  /* =================================================================
   * PALIER 4 — Master / Ingénieur : le cœur 5G (5GC)
   * ================================================================= */
  const FIG_SBA = fig(740, 260, 'Le 5GC en architecture orientée services (SBA)', DEFS +
    ['NSSF', 'NEF', 'NRF', 'PCF', 'UDM', 'AF', 'CHF'].map((n, i) => boite(20 + i * 102, 20, 90, 36, n, '')).join('') +
    `<line x1="20" y1="90" x2="720" y2="90" class="cv-l" style="stroke-width:3"/><text x="370" y="82" text-anchor="middle" class="cv-m">bus SBI : HTTP/2 + JSON (TLS) — SCP en option</text>` +
    ['AUSF', 'AMF', 'SMF', 'SMSF', 'NWDAF', 'UDR', 'SEPP'].map((n, i) => boite(20 + i * 102, 110, 90, 36, n, '')).join('') +
    [0, 1, 2, 3, 4, 5, 6].map((i) => trait(65 + i * 102, 56, 65 + i * 102, 90) + trait(65 + i * 102, 90, 65 + i * 102, 110)).join('') +
    boite(20, 200, 70, 40, 'UE', '') + boite(140, 200, 90, 40, '(R)AN', 'gNodeB') + boite(330, 200, 90, 40, 'UPF', '') + boite(500, 200, 90, 40, 'DN', 'Internet…') +
    trait(90, 220, 140, 220, '') + trait(230, 220, 330, 220, 'N3') + trait(420, 220, 500, 220, 'N6') + trait(185, 200, 167, 146, 'N2') + trait(375, 200, 269, 146, 'N4') + `<text x="40" y="190" class="cv-m">N1 (NAS) → AMF</text>`);

  chapitres.push({
    id: 'cours-p4-sba', groupe: P4, titre: '19. Le 5GC en architecture orientée services',
    intro: entete({ niveau: 'Palier 4 — Master / Ingénieur', duree: '4 h', prerequis: 'palier 3', objectifs: [
      'expliquer la rupture qu\'introduit la SBA par rapport à l\'EPC ;',
      'décrire le rôle de chaque fonction réseau (NF) du 5GC ;',
      'décrire le fonctionnement de l\'interface SBI (HTTP/2, REST, OpenAPI, abonnement / notification) ;',
      'expliquer l\'enregistrement et la découverte par le NRF, et les modes de communication par le SCP.',
    ] }),
    sections: [
      { id: 'rupture', titre: 'Une rupture d\'architecture', html: FIG_SBA + ul([
        'Dans l\'EPC, les nœuds communiquent par des <b>interfaces point à point</b> aux protocoles variés (GTPv2, Diameter). Dans le 5GC, les fonctions du plan de contrôle exposent des <b>services</b> que les autres consomment, sur un protocole unique : <b>HTTP/2</b>.',
        'Chaque <b>NF</b> (Network Function) est un logiciel, conçu pour être déployé dans le cloud (conteneurs, microservices : voir le cursus NFV / SDN pour le parcours Master).',
        'Le plan de contrôle et le plan usager sont <b>totalement séparés</b> (CUPS) : le SMF pilote l\'UPF par PFCP (N4).',
        'Les interfaces avec l\'accès restent des points de référence : <b>N1</b> (NAS, UE ↔ AMF), <b>N2</b> (NGAP), <b>N3</b> (GTP-U), <b>N4</b> (PFCP), <b>N6</b> (vers le réseau de données), <b>N9</b> (UPF ↔ UPF).',
      ]) + note('Normes : TS 23.501 (architecture), 23.502 (procédures), 29.500 / 29.501 (principes de la SBI), puis une spécification par service (29.5xx).') },
      { id: 'nf', titre: 'Les fonctions réseau', html: tableau(['NF', 'Rôle', 'Équivalent 4G'], [
        ['<b>AMF</b>', 'accès et mobilité : NAS (N1), NGAP (N2), enregistrement, joignabilité, sécurité NAS (SEAF)', 'MME (partie mobilité)'],
        ['<b>SMF</b>', 'sessions : PDU Sessions, adresse IP, choix et contrôle de l\'UPF (N4), QoS', 'MME (ESM) + S-GW-C + P-GW-C'],
        ['<b>UPF</b>', 'plan usager : routage, QoS, comptage, ancre de session', 'S-GW-U + P-GW-U'],
        ['<b>AUSF</b>', 'authentification pour le compte du réseau nominal', 'partie du HSS'],
        ['<b>UDM</b> (+ ARPF, SIDF)', 'données d\'abonnement, vecteurs, déchiffrement du SUCI, NF servantes', 'HSS'],
        ['<b>UDR</b> / UDSF', 'bases de données (abonnement, politiques) / données de contexte non structurées', '—'],
        ['<b>PCF</b>', 'politiques d\'accès, de session et du terminal (URSP)', 'PCRF'],
        ['<b>NRF</b>', 'annuaire : enregistrement et découverte des NF, jetons OAuth2', 'DNS (en partie)'],
        ['<b>NSSF</b>', 'sélection des tranches (slices)', '—'],
        ['<b>NEF</b>', 'exposition sécurisée des capacités du réseau aux applications tierces', 'SCEF'],
        ['<b>CHF</b>', 'taxation convergente (en ligne et hors ligne)', 'OCS + OFCS'],
        ['<b>SMSF</b>', 'SMS sur NAS', 'SGs + MSC'],
        ['<b>SCP</b>', 'proxy de communication entre NF (routage, équilibrage, découverte déléguée)', 'DRA'],
        ['<b>SEPP</b>', 'frontière de signalisation entre opérateurs (N32)', 'DEA'],
        ['<b>NWDAF</b>', 'analyses de données du réseau (charge, comportement des UE), pour les autres NF', '—'],
        ['NSSAAF, NSACF, BSF, LMF…', 'authentification de tranche, quotas de tranche, liaison PCF, localisation', '—'],
      ]) },
      { id: 'sbi', titre: 'L\'interface SBI', html: ul([
        '<b>HTTP/2</b> sur TCP, protégé par <b>TLS</b> ; contenus en <b>JSON</b> ; chaque API est décrite en <b>OpenAPI</b> (YAML publiés par le 3GPP).',
        'Nommage : <code>N&lt;nf&gt;_&lt;Service&gt;_&lt;Opération&gt;</code>, par exemple <code>Nudm_UECM_Registration</code>, <code>Nsmf_PDUSession_CreateSMContext</code>.',
        'Deux modes : <b>requête / réponse</b> (le consommateur appelle le producteur) et <b>abonnement / notification</b> (le consommateur s\'abonne, le producteur le rappelle sur une URI de notification).',
        'Style <b>REST</b> : les ressources sont manipulées par POST (création), GET (lecture), PUT / PATCH (mise à jour), DELETE. Exemple : <code>PUT /nudm-uecm/v1/{supi}/registrations/amf-3gpp-access</code>.',
        'Autorisation : le consommateur présente un <b>jeton d\'accès OAuth 2.0</b> délivré par le NRF.',
      ]) + voir('5g-reg', 'Voir les services SBI d\'un enregistrement 5G') },
      { id: 'nrf', titre: 'Le NRF et le SCP', html:
        ol(['au démarrage, chaque NF s\'enregistre auprès du NRF avec son profil (<b>Nnrf_NFManagement_NFRegister</b>) : type, instance, services, tranches, DNN, capacité, localité ; puis elle envoie des battements de cœur ;',
          'un consommateur cherche un producteur (<b>Nnrf_NFDiscovery</b>) par type, service, tranche, DNN, zone… ; il peut s\'abonner aux changements de statut ;',
          'il appelle ensuite directement le producteur choisi.']) +
        tableau(['Modèle', 'Communication', 'Découverte'], [
          ['A', 'directe', 'configuration locale, sans NRF'],
          ['B', 'directe', 'le consommateur interroge le NRF'],
          ['C', 'indirecte, par le SCP', 'le consommateur interroge le NRF puis passe par le SCP'],
          ['D', 'indirecte, par le SCP', '<b>déléguée</b> : le SCP découvre et choisit lui-même le producteur'],
        ]) + note('Dans le modèle D, le consommateur indique des critères dans les en-têtes <code>3gpp-Sbi-Discovery-*</code> et la cible dans <code>3gpp-Sbi-Target-apiRoot</code>.') },
      { id: 'retenir', titre: 'À retenir', html: retenir([
        'SBA : des NF qui exposent des services sur une SBI HTTP/2 / JSON / TLS, décrite en OpenAPI.',
        'AMF (accès, mobilité), SMF (sessions), UPF (plan usager), AUSF / UDM (authentification, abonnement), PCF, NRF, NSSF, NEF, CHF, SCP, SEPP, NWDAF.',
        'Requête / réponse et abonnement / notification ; jetons OAuth2 du NRF.',
        'Modèles de communication A à D ; le SCP permet la découverte déléguée.',
      ]) },
      { id: 'quiz', titre: 'Quiz', html: quiz([
        { q: 'Quelles fonctions 4G le SMF reprend-il ?', r: 'La gestion de session de la MME (ESM) et le plan de contrôle du S-GW et du P-GW (allocation d\'adresse, contrôle du plan usager).' },
        { q: 'Comment une NF trouve-t-elle une autre NF ?', r: 'Par une requête Nnrf_NFDiscovery au NRF (modèles B et C), ou en confiant la découverte au SCP (modèle D) ; dans le modèle A, par configuration locale.' },
        { q: 'Que signifie Nsmf_PDUSession_UpdateSMContext ?', r: 'Opération UpdateSMContext du service PDUSession produit par le SMF.' },
        { q: 'Citez les deux modes d\'interaction de la SBI.', r: 'Requête / réponse, et abonnement / notification.' },
        { q: 'Quelle NF expose les capacités du réseau aux applications tierces ?', r: 'La NEF (Network Exposure Function).' },
        { q: 'L\'interface N2 est-elle une interface SBI ?', r: 'Non : c\'est un point de référence utilisant NGAP sur SCTP entre le gNodeB et l\'AMF.' },
      ]) },
    ],
  });

  /* ---------------- Chapitre 20 : enregistrement et sécurité 5G ---------------- */
  const FIG_CLES = fig(720, 250, 'Hiérarchie des clés 5G (TS 33.501)', DEFS +
    boite(300, 10, 120, 32, 'K', 'USIM / ARPF') + boite(300, 58, 120, 32, 'CK, IK', '') + boite(300, 106, 120, 32, 'KAUSF', 'AUSF') +
    boite(300, 154, 120, 32, 'KSEAF', 'SEAF (AMF)') + boite(300, 202, 120, 32, 'KAMF', 'AMF') +
    boite(470, 202, 120, 32, 'KNASint / KNASenc', 'NAS') + boite(120, 202, 120, 32, 'KgNB', 'gNodeB') +
    boite(10, 150, 110, 32, 'KRRC / KUP', 'radio (int, enc)') +
    fleche(360, 42, 360, 58) + fleche(360, 90, 360, 106) + fleche(360, 138, 360, 154) + fleche(360, 186, 360, 202) +
    fleche(420, 218, 470, 218) + fleche(300, 218, 240, 218) + fleche(180, 202, 90, 182));

  chapitres.push({
    id: 'cours-p4-securite', groupe: P4, titre: '20. Enregistrement et sécurité 5G',
    intro: entete({ niveau: 'Palier 4 — Master / Ingénieur', duree: '4 h', prerequis: 'chapitres 8 et 19', objectifs: [
      'distinguer SUPI, SUCI, 5G-GUTI et expliquer la protection de l\'identité ;',
      'dérouler l\'enregistrement initial et le 5G-AKA, en situant le contrôle du réseau nominal ;',
      'décrire la hiérarchie des clés et les nouveautés de sécurité de la 5G ;',
      'citer les types d\'enregistrement et leurs déclencheurs.',
    ] }),
    sections: [
      { id: 'identites', titre: 'Identités et protection de la vie privée', html: tableau(['Identité', 'Contenu', 'Remarque'], [
        ['<b>SUPI</b>', 'identité permanente : IMSI (imsi-…) ou NAI (nai-…)', 'n\'est jamais transmise en clair sur la radio'],
        ['<b>SUCI</b>', 'SUPI chiffré : MCC / MNC, indicateur de routage, schéma de protection, identifiant de la clé publique, MSIN chiffré', 'chiffrement ECIES avec la clé publique du réseau nominal (profil A : X25519, profil B : secp256r1) ; un SUCI différent à chaque fois'],
        ['<b>5G-GUTI</b>', 'GUAMI (MCC, MNC, région, jeu, pointeur d\'AMF) + 5G-TMSI', 'identité temporaire, réattribuée après chaque enregistrement et paging'],
        ['PEI', 'identité du terminal (IMEI / IMEISV)', 'demandée après l\'activation de la sécurité'],
        ['GPSI', 'identité publique (MSISDN)', 'pour l\'extérieur'],
      ]) + '<p>Le SUCI est déchiffré par la fonction <b>SIDF</b> de l\'UDM du réseau nominal : le réseau visité ne connaît le SUPI qu\'après une authentification réussie.</p>' },
      { id: 'enregistrement', titre: 'L\'enregistrement initial', html: ol([
        'Registration Request (type initial, SUCI ou 5G-GUTI, NSSAI demandé, capacités) ; le gNodeB choisit une AMF.',
        'L\'AMF choisit une AUSF et demande l\'authentification (<b>Nausf_UEAuthentication_Authenticate</b>), qui obtient un vecteur de l\'UDM (<b>Nudm_UEAuthentication_Get</b>, déchiffrement du SUCI).',
        'Authentication Request / Response sur NAS, confirmation à l\'AUSF ; puis <b>Security Mode Command</b> (chiffrement et intégrité NAS).',
        'L\'AMF s\'enregistre à l\'UDM (<b>Nudm_UECM_Registration</b>), lit l\'abonnement (<b>Nudm_SDM_Get</b>) et s\'y abonne.',
        'Politique d\'accès et de mobilité auprès du PCF (<b>Npcf_AMPolicyControl_Create</b>) ; sélection des tranches.',
        'Registration Accept (5G-GUTI, liste de TA, Allowed NSSAI, fonctionnalités supportées : IMS VoPS, N26…), puis Registration Complete.',
      ]) + tableau(['Type d\'enregistrement', 'Déclencheur'], [
        ['Initial', 'mise sous tension, premier accès'],
        ['Mobility registration update', 'sortie de la liste de TA, changement de capacités, passage depuis l\'EPS'],
        ['Periodic', 'expiration de T3512'],
        ['Emergency', 'appel d\'urgence sans abonnement valide'],
      ]) + voir('5g-reg') + ' ' + voir('5g-mru') },
      { id: '5gaka', titre: 'Le 5G-AKA : le réseau nominal décide', html: ol([
        'L\'ARPF (UDM) calcule un vecteur <b>5G HE AV</b> : RAND, AUTN, XRES*, KAUSF.',
        'L\'AUSF en tire un vecteur pour le réseau de service : RAND, AUTN, <b>HXRES*</b> (empreinte de XRES*), et calcule KSEAF.',
        'L\'AMF (SEAF) envoie RAND et AUTN ; l\'UE vérifie AUTN et répond <b>RES*</b>.',
        'La SEAF compare l\'empreinte de RES* à HXRES* (contrôle local), puis transmet RES* à l\'AUSF.',
        'L\'<b>AUSF compare RES* à XRES*</b> : c\'est le réseau nominal qui confirme l\'authentification, et c\'est seulement alors qu\'il livre KSEAF et le SUPI au réseau visité.',
      ]) + note('Le nom du réseau de service (<b>serving network name</b>, par exemple 5G:mnc005.mcc002.3gppnetwork.org) entre dans le calcul des clés : une clé obtenue pour un réseau ne peut pas servir dans un autre. <b>EAP-AKA\'</b> est l\'autre méthode normalisée (accès non 3GPP, réseaux privés).') + voir('5g-itn-reg', 'Voir le 5G-AKA en itinérance (confirmation par l\'AUSF nominale)') },
      { id: 'cles', titre: 'La hiérarchie des clés', html: FIG_CLES + ul([
        'KAUSF reste dans le réseau nominal ; KSEAF est livrée au réseau de service ; KAMF est liée à l\'AMF et peut être recalculée lors d\'un changement d\'AMF.',
        'De KAMF dérivent les clés NAS et la clé du gNodeB (<b>KgNB</b>), d\'où dérivent les clés radio RRC et plan usager.',
        'Nouveauté 5G : l\'<b>intégrité du plan usager</b> est possible (activée par session selon la politique du SMF).',
        'Lors d\'un passage en 4G, KAMF sert à dériver la clé K\'ASME (interfonctionnement N26, chapitre 23).',
      ]) },
      { id: 'retenir', titre: 'À retenir', html: retenir([
        'SUPI (permanent) → SUCI (chiffré ECIES, déchiffré par le SIDF de l\'UDM) ; 5G-GUTI temporaire.',
        '5G-AKA : HXRES* vérifié par la SEAF, RES* confirmé par l\'AUSF nominale ; le SUPI n\'est livré qu\'après succès.',
        'K → CK / IK → KAUSF → KSEAF → KAMF → clés NAS et KgNB → clés radio.',
        'Intégrité du plan usager possible en 5G ; serving network name dans le calcul des clés.',
      ]) },
      { id: 'quiz', titre: 'Quiz', html: quiz([
        { q: 'Qui déchiffre le SUCI ?', r: 'Le SIDF, fonction de l\'UDM du réseau nominal, avec la clé privée correspondant à la clé publique stockée dans l\'USIM.' },
        { q: 'Pourquoi l\'AUSF vérifie-t-elle RES* alors que la SEAF a déjà vérifié HRES* ?', r: 'Pour que le réseau nominal contrôle lui-même le résultat : un réseau visité malveillant ne peut pas prétendre qu\'un abonné absent s\'est authentifié (et facturer en conséquence).' },
        { q: 'Que se passe-t-il pour l\'identité d\'un UE lors d\'un enregistrement initial sans 5G-GUTI valide ?', r: 'L\'UE envoie un SUCI ; le SUPI n\'est jamais transmis en clair.' },
        { q: 'Quelle clé est donnée au gNodeB ?', r: 'KgNB, dérivée de KAMF par l\'AMF.' },
        { q: 'Citez une nouveauté de sécurité de la 5G par rapport à la 4G.', r: 'Par exemple : SUCI (identité chiffrée), confirmation de l\'authentification par le réseau nominal, intégrité du plan usager, SEPP entre opérateurs.' },
      ]) },
    ],
  });

  /* ---------------- Chapitre 21 : sessions et QoS 5G ---------------- */
  const FIG_PDU = fig(720, 210, 'PDU Session et QoS Flows', DEFS +
    boite(10, 80, 80, 50, 'UE', 'règles QoS') + boite(180, 80, 90, 50, 'gNodeB', 'profil QoS') + boite(360, 80, 100, 50, 'UPF (PSA)', 'PDR, FAR, QER') + boite(560, 80, 100, 50, 'DN', '') +
    `<rect x="40" y="150" width="380" height="40" rx="8" class="cv-zone"/><text x="230" y="174" text-anchor="middle" class="cv-m">PDU Session : un tunnel N3 par session, plusieurs QoS Flows (QFI)</text>` +
    trait(90, 95, 180, 95, 'DRB 1 ← QFI 1') + trait(90, 115, 180, 115, 'DRB 2 ← QFI 2') + trait(270, 105, 360, 105, 'N3 (GTP-U + QFI)') + trait(460, 105, 560, 105, 'N6') +
    boite(360, 10, 100, 40, 'SMF', 'N4 (PFCP)') + trait(410, 50, 410, 80, ''));

  chapitres.push({
    id: 'cours-p4-sessions', groupe: P4, titre: '21. Sessions et qualité de service 5G',
    intro: entete({ niveau: 'Palier 4 — Master / Ingénieur', duree: '4 h', prerequis: 'chapitres 12 et 19', objectifs: [
      'décrire la PDU Session, ses types et ses modes de continuité (SSC) ;',
      'expliquer le modèle de QoS 5G (QoS Flow, QFI, 5QI) et le comparer au bearer 4G ;',
      'décrire les règles PFCP (PDR, FAR, QER, URR) ;',
      'expliquer les topologies d\'UPF (PSA, I-UPF, ULCL, point de branchement).',
    ] }),
    sections: [
      { id: 'pdu', titre: 'La PDU Session', html: FIG_PDU + ul([
        'Connexion entre l\'UE et un réseau de données (<b>DNN</b>) sur une tranche (<b>S-NSSAI</b>), identifiée par un PDU Session ID.',
        'Types : <b>IPv4, IPv6, IPv4v6, Ethernet, Unstructured</b> (objets non IP).',
        'Établie à la demande de l\'UE (PDU Session Establishment Request) : l\'AMF choisit un SMF, qui lit l\'abonnement (UDM), obtient la politique (PCF), choisit un UPF et l\'installe par PFCP, puis l\'AMF fait créer les ressources dans le gNodeB.',
      ]) + tableau(['Mode SSC', 'Continuité', 'Usage'], [
        ['1', 'l\'ancre (PSA) ne change jamais : adresse IP conservée', 'voix IMS, services classiques'],
        ['2', 'l\'ancre peut changer : l\'ancienne session est libérée avant d\'établir la nouvelle (« break before make »)', 'applications tolérantes'],
        ['3', 'nouvelle session avant la libération de l\'ancienne (« make before break »)', 'edge computing : rapprocher l\'ancre'],
      ]) + voir('5g-pdu') },
      { id: 'qos', titre: 'Le modèle de QoS', html:
        '<p>En 4G, la QoS est portée par des bearers (un tunnel par bearer). En 5G, la <b>PDU Session a un seul tunnel N3</b> ; à l\'intérieur, les paquets sont marqués d\'un <b>QFI</b> (QoS Flow Identifier). Le gNodeB associe chaque QoS Flow à un DRB (protocole SDAP).</p>' +
        tableau(['Élément', 'Où', 'Contenu'], [
          ['Règles QoS', 'UE', 'filtres de paquets montants → QFI ; QoS réflexive possible (l\'UE déduit la règle des paquets descendants)'],
          ['Profil QoS', 'gNodeB', '5QI, ARP, GFBR / MFBR pour un flux GBR'],
          ['PDR / QER', 'UPF', 'détection des paquets et application de la QoS, marquage du QFI'],
        ]) + tableau(['5QI', 'Type', 'Délai visé', 'Usage'], [
          ['1', 'GBR', '100 ms', 'voix'], ['2', 'GBR', '150 ms', 'vidéo conversationnelle'], ['5', 'non-GBR', '100 ms', 'signalisation IMS'],
          ['9', 'non-GBR', '300 ms', 'Internet'], ['65 / 69', 'GBR / non-GBR', '75 ms / 60 ms', 'voix et signalisation des services critiques (MCPTT)'],
          ['80', 'non-GBR', '10 ms', 'eMBB faible latence, réalité augmentée'], ['82 à 86', 'GBR à délai critique', '5 à 30 ms', 'automatisation industrielle, V2X'],
        ]) + note('Débits : GFBR / MFBR par flux GBR, <b>Session-AMBR</b> par session, <b>UE-AMBR</b> par UE.') + voir('5g-slice-pdu', 'Voir une PDU Session URLLC (5QI 82)') },
      { id: 'pfcp', titre: 'PFCP : le SMF pilote l\'UPF', html: tableau(['Règle', 'Rôle'], [
        ['<b>PDR</b> (Packet Detection Rule)', 'reconnaître les paquets : interface d\'entrée, TEID, adresse de l\'UE, filtres SDF, QFI ; priorité'],
        ['<b>FAR</b> (Forwarding Action Rule)', 'que faire : transférer (avec l\'en-tête GTP-U de sortie), mémoriser, abandonner, dupliquer'],
        ['<b>QER</b> (QoS Enforcement Rule)', 'débits maximaux et garantis, marquage du QFI, ouverture ou fermeture (gating)'],
        ['<b>URR</b> (Usage Reporting Rule)', 'compter les volumes et les durées, déclencher des rapports (taxation, quotas)'],
        ['<b>BAR</b> (Buffering Action Rule)', 'mémorisation des paquets pour un UE au repos'],
      ]) + '<p>Messages : Association Setup (entre SMF et UPF), Session Establishment / Modification / Deletion, Session Report (par exemple « données descendantes pour un UE au repos »). Transport : <b>UDP, port 8805</b>.</p>' + voir('5g-sr', 'Voir un Service Request déclenché par l\'UPF') },
      { id: 'upf', titre: 'Les topologies d\'UPF', html: tableau(['Rôle', 'Description'], [
        ['<b>PSA</b> (PDU Session Anchor)', 'UPF qui termine N6 et garde l\'adresse IP'],
        ['<b>I-UPF</b> (intermédiaire)', 'UPF entre le gNodeB et la PSA (N3 d\'un côté, N9 de l\'autre), par exemple quand l\'UE s\'éloigne de la zone de la PSA'],
        ['<b>ULCL</b> (Uplink Classifier)', 'aiguille certains flux montants vers une PSA locale (edge) et le reste vers la PSA centrale, sans que l\'UE le sache'],
        ['Point de branchement (IPv6 multi-homing)', 'l\'UE reçoit deux préfixes IPv6 et choisit l\'ancre selon l\'adresse source'],
      ]) },
      { id: 'retenir', titre: 'À retenir', html: retenir([
        'PDU Session = DNN + S-NSSAI + type (IP, Ethernet, Unstructured) + mode SSC (1, 2, 3).',
        'Un tunnel N3 par session, des QoS Flows marqués par le QFI ; règles QoS (UE), profil QoS (gNodeB), PDR / QER (UPF).',
        '5QI 1 voix, 5 signalisation IMS, 9 Internet, 82 à 86 délai critique.',
        'PFCP (UDP 8805) : PDR, FAR, QER, URR, BAR. UPF : PSA, I-UPF, ULCL.',
      ]) },
      { id: 'quiz', titre: 'Quiz', html: quiz([
        { q: 'Combien de tunnels N3 pour une PDU Session avec trois QoS Flows ?', r: 'Un seul : les flux sont distingués par le QFI dans l\'en-tête GTP-U.' },
        { q: 'Quel mode SSC convient pour déplacer l\'ancre vers un site edge sans interruption ?', r: 'Le mode 3 (make before break).' },
        { q: 'Quelle règle PFCP limite le débit ?', r: 'La QER.' },
        { q: 'À quoi sert un ULCL ?', r: 'À diriger certains flux montants (selon leur destination) vers une ancre locale, par exemple un serveur edge, tout en gardant le reste vers l\'ancre centrale.' },
        { q: 'Qu\'est-ce que la QoS réflexive ?', r: 'L\'UE déduit une règle QoS montante des paquets descendants marqués, sans signalisation explicite.' },
      ]) },
    ],
  });

  /* ---------------- Chapitre 22 : politiques et taxation ---------------- */
  chapitres.push({
    id: 'cours-p4-politiques', groupe: P4, titre: '22. Politiques, exposition et taxation',
    intro: entete({ niveau: 'Palier 4 — Master / Ingénieur', duree: '3 h', prerequis: 'chapitre 21', objectifs: [
      'distinguer les trois familles de politiques du PCF ;',
      'expliquer l\'URSP et son rôle dans le choix de la tranche et du DNN ;',
      'décrire l\'exposition par la NEF et l\'influence d\'une application sur le routage ;',
      'décrire la taxation convergente (CHF).',
    ] }),
    sections: [
      { id: 'pcf', titre: 'Les politiques du PCF', html: tableau(['Politique', 'Interface', 'Consommateur', 'Contenu'], [
        ['Accès et mobilité (AM)', 'N15', 'AMF', 'restrictions de zone, priorité de sélection RAT / fréquence (RFSP)'],
        ['Session (SM)', 'N7', 'SMF', 'règles PCC : QoS, gating, taxation, déclencheurs'],
        ['Terminal (UE policy)', 'N15 puis N1', 'UE (par l\'AMF)', 'URSP (choix de route), ANDSP (choix d\'accès non 3GPP)'],
        ['Autorisation d\'application', 'N5', 'AF (P-CSCF, application)', 'décrire un flux pour obtenir une QoS'],
      ]) + voir('5g-vonr', 'Voir N5 et N7 dans un appel VoNR') },
      { id: 'ursp', titre: 'L\'URSP', html:
        '<p>L\'<b>URSP</b> (UE Route Selection Policy) indique au terminal quelle PDU Session utiliser pour quel trafic. Chaque règle contient un <b>descripteur de trafic</b> (application, domaine, adresse, DNN) et des <b>descripteurs de route</b> par ordre de préférence (S-NSSAI, DNN, mode SSC, type d\'accès).</p>' +
        exemple('Règle 1 : application « robot-usine » → S-NSSAI URLLC (SST 2, SD 000010), DNN « usine », SSC 1. Règle par défaut : tout le reste → SST 1, DNN « internet ».') },
      { id: 'nef', titre: 'L\'exposition (NEF)', html: ul([
        'La NEF offre aux applications autorisées des API sur la QoS, la localisation, les événements (joignabilité, connectivité), le paramétrage de groupes d\'appareils.',
        '<b>Influence sur le routage</b> (Nnef_TrafficInfluence) : une application demande que son trafic soit dirigé vers un serveur edge ; le PCF traduit la demande pour le SMF, qui insère un ULCL.',
        'Le <b>NWDAF</b> fournit des analyses (charge des NF, mobilité attendue, QoS prévisible) aux NF et, par la NEF, aux applications.',
      ]) },
      { id: 'chf', titre: 'La taxation convergente', html: ul([
        'Le <b>CHF</b> (Charging Function) réunit la taxation en ligne (prépayé, contrôle du crédit) et hors ligne (tickets) : <b>Nchf_ConvergedCharging</b> (Create, Update, Release).',
        'Le SMF compte les usages (URR dans l\'UPF) et demande des quotas au CHF ; à épuisement, il redirige, bride ou coupe selon les règles.',
        'Le CHF produit les tickets (CDR) transmis à la facturation.',
      ]) },
      { id: 'retenir', titre: 'À retenir', html: retenir([
        'PCF : politiques AM (N15), SM (N7), UE (URSP) ; N5 pour les applications.',
        'URSP : trafic → S-NSSAI, DNN, SSC.',
        'NEF : exposition et influence sur le routage ; NWDAF : analyses.',
        'CHF : taxation convergente, quotas pilotés par le SMF à partir des URR.',
      ]) },
      { id: 'quiz', titre: 'Quiz', html: quiz([
        { q: 'Comment l\'UE sait-il qu\'une application doit utiliser la tranche URLLC ?', r: 'Grâce à une règle URSP fournie par le PCF (par l\'AMF), qui associe l\'application à un descripteur de route (S-NSSAI URLLC, DNN).' },
        { q: 'Sur quelle interface le PCF transmet-il les règles PCC au SMF ?', r: 'N7 (Npcf_SMPolicyControl).' },
        { q: 'Une application veut que son trafic sorte sur un serveur edge. Par quelle fonction passe-t-elle ?', r: 'La NEF (Nnef_TrafficInfluence), qui transmet au PCF ; le SMF met alors en place un ULCL vers une ancre locale.' },
        { q: 'Quelle fonction remplace l\'OCS et l\'OFCS ?', r: 'Le CHF (taxation convergente).' },
      ]) },
    ],
  });

  /* ---------------- Chapitre 23 : interfonctionnement 4G / 5G ---------------- */
  const FIG_NSA = fig(720, 200, 'Options de déploiement : NSA (option 3x) et SA (option 2)', DEFS +
    `<text x="170" y="18" text-anchor="middle" class="cv-t">NSA — option 3x (EN-DC)</text>` +
    boite(20, 40, 90, 40, 'EPC', 'MME, S/P-GW') + boite(20, 130, 90, 40, 'eNodeB', 'maître') + boite(230, 130, 90, 40, 'gNodeB', 'secondaire') + boite(130, 170, 80, 26, 'UE', '') +
    trait(65, 80, 65, 130, 'S1-MME') + trait(110, 70, 275, 130, 'S1-U') + trait(110, 150, 230, 150, 'X2') +
    `<text x="540" y="18" text-anchor="middle" class="cv-t">SA — option 2</text>` +
    boite(490, 40, 100, 40, '5GC', 'AMF, SMF, UPF') + boite(490, 130, 100, 40, 'gNodeB', '') + trait(540, 80, 540, 130, 'N2 / N3'));

  chapitres.push({
    id: 'cours-p4-interfonctionnement', groupe: P4, titre: '23. Interfonctionnement 4G / 5G et voix',
    intro: entete({ niveau: 'Palier 4 — Master / Ingénieur', duree: '4 h', prerequis: 'chapitres 14, 20 et 21', objectifs: [
      'comparer les options de déploiement NSA et SA ;',
      'expliquer l\'interfonctionnement avec et sans N26 ;',
      'décrire l\'EPS Fallback et la VoNR ;',
      'diagnostiquer les problèmes typiques de mobilité entre systèmes.',
    ] }),
    sections: [
      { id: 'options', titre: 'NSA et SA', html: FIG_NSA + tableau(['Option', 'Cœur', 'Radio', 'Remarques'], [
        ['3 / 3a / 3x (NSA, <b>EN-DC</b>)', 'EPC', 'LTE maître + NR secondaire', 'déploiement rapide, débit NR ; pas de slicing ni de QoS 5G ; la voix reste en VoLTE'],
        ['2 (SA)', '5GC', 'NR seul', 'toutes les fonctions 5G : SBA, slicing, URLLC, VoNR'],
        ['4 / 7', '5GC', 'NR + LTE (eLTE)', 'peu déployées'],
      ]) + note('En option 3x, le plan usager est divisé au gNodeB (split bearer) ; la MME doit connaître la capacité NR (restriction « secondary RAT ») pour la taxation des volumes.') },
      { id: 'n26', titre: 'Avec ou sans N26', html: tableau(['', 'Avec N26 (AMF ↔ MME, GTPv2)', 'Sans N26'], [
        ['Handover en connexion', 'oui : Forward Relocation, données réacheminées', 'non : redirection et nouvel attachement'],
        ['Sécurité', 'contexte transposé (K\'ASME ↔ KAMF\')', 'nouvelle authentification'],
        ['Sessions', 'transférées (PDU Session ↔ connexion PDN, EBI)', 'redemandées (« handover » / « existing PDU Session »), ancre retrouvée grâce à l\'UDM / HSS'],
        ['Adresse IP', 'conservée', 'conservée si le SMF+PGW-C est enregistré dans l\'UDM'],
        ['Coupure', 'quelques dizaines de ms', 'de l\'ordre de la seconde'],
      ]) + '<p>Dans les deux cas, l\'ancre est un <b>SMF+PGW-C</b> et un <b>UPF+PGW-U</b> combinés, et le <b>HSS+UDM</b> est commun : c\'est ce qui permet de garder l\'adresse IP.</p>' +
        voir('5g-iwk-ho-5g4g') + ' ' + voir('5g-iwk-idle-4g5g') + ' ' + voir('5g-iwk-ho-4g5g') },
      { id: 'voix', titre: 'La voix en 5G', html: tableau(['Solution', 'Principe'], [
        ['<b>VoNR</b>', 'appel IMS directement sur NR, QoS Flow 5QI 1 (GSMA NG.114)'],
        ['<b>EPS Fallback</b>', 'le gNodeB refuse le 5QI 1 et déclenche un passage en LTE (N26) ; l\'appel s\'établit en VoLTE'],
        ['RAT Fallback', 'variante vers l\'E-UTRA connecté au 5GC'],
      ]) + note('L\'EPS Fallback ajoute environ 1 à 2 s à l\'établissement ; il permet d\'ouvrir la 5G SA avant que la couverture NR ne soit suffisante pour la voix.') + note('<b>La VoNR sur un vrai cœur 5G.</b> Avec Open5GS et un IMS Kamailio, chaque appel VoNR montre la même chaîne, pour chaque terminal : le P-CSCF demande le flux voix au PCF (<b>N5</b>, <code>Npcf_PolicyAuthorization_Create</code>) ; le PCF met à jour la politique de la PDU Session ims auprès du SMF ; le SMF ajoute les règles dans l\'UPF (<b>PFCP Session Modification</b>) et demande à l\'AMF de transmettre la modification au terminal et au gNodeB (<b>NGAP PDU Session Resource Modify</b>). Le flux créé a le 5QI 1 et un débit garanti de 128 kbit/s : ces valeurs viennent de la règle PCC du DNN ims dans la base des abonnés. Parcours Master / Ingénieur : TP réel du module M11 du cursus NFV / SDN.') + voir('5g-vonr') + ' ' + voir('5g-epsfb') },
      { id: 'pannes', titre: 'Problèmes typiques', html: tableau(['Symptôme', 'Pistes'], [
        ['Coupure longue au passage 5G → 4G', 'N26 absente ou non annoncée ; MME injoignable sur N26 ; vérifier l\'indication « IWK N26 » du Registration Accept'],
        ['Nouvelle adresse IP après le passage', 'SMF+PGW-C non enregistré dans l\'UDM, ou PGW-C différent choisi par DNS'],
        ['Échec de l\'EPS Fallback', 'pas de mesure LTE configurée, cellule LTE cible inconnue, refus de la MME'],
        ['UE bloqué en 4G après un appel', 'pas de redirection vers le NR à la fin de l\'appel, priorités de resélection'],
      ]) },
      { id: 'retenir', titre: 'À retenir', html: retenir([
        'NSA (option 3x, EN-DC) : cœur EPC, NR en appoint ; SA (option 2) : 5GC complet.',
        'N26 = mobilité sans coupure (Forward Relocation, Context Transfer) ; sans N26 : redirection, réauthentification, ancre retrouvée par l\'UDM.',
        'Voix 5G : VoNR, ou EPS Fallback vers la VoLTE.',
      ]) },
      { id: 'quiz', titre: 'Quiz', html: quiz([
        { q: 'En 5G NSA option 3x, quel cœur de réseau est utilisé ?', r: 'L\'EPC (cœur 4G).' },
        { q: 'Sans N26, comment la MME retrouve-t-elle le PGW-C qui ancre la session de l\'UE ?', r: 'Grâce au profil reçu du HSS+UDM, où le SMF+PGW-C s\'est enregistré pour ce DNN / APN.' },
        { q: 'Quel élément d\'un PDU Session permet sa conversion en connexion PDN EPS ?', r: 'L\'EBI attribué par le SMF+PGW-C à l\'établissement (et les paramètres de QoS correspondants).' },
        { q: 'Pourquoi un opérateur choisit-il l\'EPS Fallback plutôt que la VoNR ?', r: 'Quand la couverture ou l\'optimisation NR ne permettent pas encore une voix de qualité : la VoLTE, éprouvée, prend le relais.' },
        { q: 'Que transporte le GTPv2 Forward Relocation Request sur N26 ?', r: 'Le contexte de mobilité (sécurité transposée), les connexions PDN (EBI, PGW-C) et l\'identification de la cible.' },
      ]) },
    ],
  });

  /* ---------------- Chapitre 24 : network slicing ---------------- */
  chapitres.push({
    id: 'cours-p4-slicing', groupe: P4, titre: '24. Le network slicing',
    intro: entete({ niveau: 'Palier 4 — Master / Ingénieur', duree: '4 h', prerequis: 'chapitres 19 à 22', objectifs: [
      'définir une tranche et décoder un S-NSSAI ;',
      'distinguer NSSAI demandé, configuré, autorisé et rejeté ;',
      'expliquer le rôle de la NSSF, de la NSSAAF et de la NSACF ;',
      'décrire la mise en œuvre de bout en bout (radio, transport, cœur).',
    ] }),
    sections: [
      { id: 'definition', titre: 'Tranche et S-NSSAI', html:
        '<p>Une <b>tranche</b> (network slice) est un réseau logique de bout en bout, avec ses propres caractéristiques (débit, latence, isolation, sécurité), construit sur une infrastructure partagée. Elle est identifiée par un <b>S-NSSAI</b> :</p>' +
        tableau(['Champ', 'Taille', 'Valeurs'], [
          ['SST (Slice/Service Type)', '8 bits', '1 eMBB, 2 URLLC, 3 MIoT, 4 V2X, 5 HMTC, 6 HDLLC… (valeurs normalisées) ; 128 à 255 propres à l\'opérateur'],
          ['SD (Slice Differentiator)', '24 bits, facultatif', 'distingue plusieurs tranches de même type (par exemple une tranche par entreprise)'],
        ]) + tableau(['NSSAI', 'Signification'], [
          ['Requested', 'tranches demandées par l\'UE dans la Registration Request'],
          ['Configured', 'tranches configurées pour l\'UE dans ce réseau'],
          ['Allowed', 'tranches autorisées dans la zone d\'enregistrement (8 au plus)'],
          ['Rejected', 'tranches refusées, avec une cause (non disponible dans ce PLMN, dans cette zone, NSSAA échouée, quota atteint)'],
        ]) },
      { id: 'fonctions', titre: 'Les fonctions du slicing', html: tableau(['Fonction', 'Rôle'], [
        ['<b>NSSF</b>', 'détermine l\'Allowed NSSAI et l\'ensemble d\'AMF qui peut servir l\'UE ; peut déclencher une réallocation d\'AMF'],
        ['<b>NSSAAF</b>', 'authentification propre à la tranche (NSSAA) avec le serveur AAA d\'un tiers (entreprise), en EAP'],
        ['<b>NSACF</b>', 'contrôle d\'admission : nombre maximal d\'UE ou de sessions par tranche'],
        ['SMF / UPF par tranche', 'chaque tranche peut avoir ses propres fonctions de session et de plan usager (isolation, edge)'],
        ['NRF', 'les profils des NF indiquent les tranches servies ; la découverte filtre sur le S-NSSAI'],
      ]) + voir('5g-slice-reg') + ' ' + voir('5g-slice-nssaa') + ' ' + voir('5g-slice-nsacf') },
      { id: 'bout-en-bout', titre: 'De bout en bout', html: ul([
        '<b>Radio</b> : le gNodeB réserve et priorise les ressources par tranche (ordonnancement, partage des blocs de ressources).',
        '<b>Transport</b> : la tranche est projetée sur le réseau IP / MPLS (VPN, Segment Routing, FlexE) avec des garanties de débit et de latence.',
        '<b>Cœur</b> : NF dédiées ou partagées selon le degré d\'isolation ; UPF au plus près pour l\'URLLC.',
        '<b>Gestion</b> : la tranche est décrite par un gabarit (GSMA GST / NEST) et déployée par l\'orchestration (voir le cursus NFV / SDN pour le parcours Master).',
      ]) + note('<b>Sur un vrai réseau.</b> Dans une RAN ouverte (Open RAN), la part radio d\'une tranche se commande de l\'extérieur de la station de base : une xApp du near-RT RIC envoie au DU, par l\'interface E2, une commande E2SM-RC « Slice-level PRB quota » qui borne la part des blocs de ressources (PRB) d\'une tranche ou d\'un UE. Avec srsRAN et le RIC de l\'O-RAN SC, un quota de 20 % fait passer un UE de 44 à 9 PRB utilisés en moins de 5 s, mesure E2SM-KPM à l\'appui. Parcours Master / Ingénieur : TP réel du module M13 du cursus NFV / SDN.') + voir('5g-oran-rc', 'Voir une commande E2SM-RC de quota de PRB') },
      { id: 'retenir', titre: 'À retenir', html: retenir([
        'S-NSSAI = SST (type) + SD (différenciateur) ; Allowed NSSAI : 8 tranches au plus.',
        'NSSF (sélection), NSSAAF (authentification tierce), NSACF (quotas).',
        'Slicing de bout en bout : radio, transport, cœur, orchestration.',
      ]) },
      { id: 'quiz', titre: 'Quiz', html: quiz([
        { q: 'Que signifie le S-NSSAI « SST 2, SD 000010 » ?', r: 'Une tranche de type URLLC (SST 2), distinguée par le différenciateur 000010.' },
        { q: 'Une tranche demandée par l\'UE n\'est pas servie par l\'AMF qui le reçoit. Que peut-il se passer ?', r: 'Une réallocation d\'AMF : la NSSF désigne un ensemble d\'AMF qui sert toutes les tranches autorisées.' },
        { q: 'À quoi sert la NSACF ?', r: 'À limiter le nombre d\'UE (ou de PDU Sessions) admis sur une tranche.' },
        { q: 'Quelle cause NAS signale l\'échec de l\'authentification propre à la tranche ?', r: 'La cause 2 du Rejected NSSAI : S-NSSAI non disponible du fait d\'une NSSAA échouée ou révoquée.' },
      ]) },
    ],
  });

  /* ---------------- Chapitre 25 : itinérance 5G avancée ---------------- */
  chapitres.push({
    id: 'cours-p4-itinerance5g', groupe: P4, titre: '25. Itinérance 5G avancée',
    intro: entete({ niveau: 'Palier 4 — Master / Ingénieur', duree: '4 h', prerequis: 'chapitres 18 à 24', objectifs: [
      'décrire le rôle des SEPP et les modes de protection N32 (TLS, PRINS) ;',
      'comparer Home Routed et Local Breakout en 5G (V-SMF, H-SMF, N9, N16) ;',
      'expliquer le Steering of Roaming par l\'UDM ;',
      'décrire la VoNR et le SMS en itinérance.',
    ] }),
    sections: [
      { id: 'sepp', titre: 'Les SEPP et N32', html: ul([
        'Toute la signalisation SBI entre deux opérateurs passe par leurs <b>SEPP</b> (Security Edge Protection Proxy) : le vSEPP du réseau visité et le hSEPP du réseau nominal.',
        '<b>N32-c</b> : négociation entre SEPP (capacités, méthode de protection). <b>N32-f</b> : transport des messages.',
        'Protection : <b>TLS</b> de bout en bout entre SEPP, ou <b>PRINS</b> (chiffrement et signature au niveau applicatif, JWE / JWS) quand les intermédiaires IPX doivent lire ou modifier certains champs de façon contrôlée.',
        'Le SEPP filtre les messages (topologie masquée, contrôle de cohérence entre l\'identité du réseau et le contenu).',
      ]) + voir('5g-itn-reg') },
      { id: 'hr-lbo', titre: 'Sessions en itinérance', html: tableau(['Mode', 'Fonctions', 'Interfaces'], [
        ['<b>Home Routed</b>', 'V-SMF + V-UPF dans le réseau visité, H-SMF + PSA dans le réseau nominal', 'N16 (V-SMF ↔ H-SMF, par les SEPP), N9 (V-UPF ↔ H-UPF, par l\'IPX)'],
        ['<b>Local Breakout</b>', 'SMF et UPF du réseau visité ; politiques du V-PCF, éventuellement du H-PCF', 'N24 (V-PCF ↔ H-PCF)'],
      ]) + '<p>L\'autorisation du Local Breakout figure dans l\'abonnement (<code>lboRoamingAllowed</code> par DNN).</p>' + voir('5g-itn-pdu') },
      { id: 'sor', titre: 'Le Steering of Roaming', html:
        '<p>Le réseau nominal veut orienter ses abonnés vers ses partenaires préférés (meilleurs tarifs, meilleure qualité). En 2G / 3G / 4G, la seule méthode était de <b>refuser</b> l\'enregistrement sur un réseau non préféré (MAP UpdateLocation ou Diameter ULR rejetés), jusqu\'à ce que le terminal essaie un autre réseau : lent et source d\'échecs.</p>' +
        '<p>En 5G, le <b>SoR</b> est normalisé (TS 23.122, annexe C ; TS 33.501) :</p>' +
        ol(['pendant l\'enregistrement, l\'UDM nominal (avec une fonction SoR-AF) fournit une <b>liste de réseaux et de technologies préférés</b> ;',
          'la liste est transmise dans le Registration Accept (ou plus tard par DL NAS Transport), <b>protégée en intégrité</b> par une clé connue de l\'UE et de l\'AUSF nominale : le réseau visité ne peut pas la modifier ;',
          'l\'UE vérifie la protection, met à jour sa liste et peut accuser réception ; si le réseau courant n\'est pas préféré, il en change.']) +
        note('La liste est protégée en intégrité, pas chiffrée : le réseau visité peut la lire, mais toute modification est détectée par l\'UE.') + voir('4g-sor') + ' ' + voir('5g-sor') },
      { id: 'vonr-sms', titre: 'VoNR et SMS en itinérance', html: ul([
        '<b>VoNR en itinérance</b> : comme le S8HR en 4G, la voix est généralement traitée par l\'IMS nominal ; la PDU Session ims est Home Routed et le QoS Flow 5QI 1 doit être autorisé par l\'accord d\'itinérance. Les appels d\'urgence restent traités localement.',
        '<b>SMS en itinérance</b> : la SMSF du réseau visité s\'enregistre auprès de l\'UDM nominal (Nudm_UECM) et lit les données SMS de l\'abonné ; les SMS sont échangés avec le centre de messages nominal par MAP ou Diameter (SGd), ou par SBI à travers les SEPP (Rel-17, TS 23.540).',
      ]) + voir('5g-itn-vonr') + ' ' + voir('5g-itn-sms') + ' ' + voir('2g-itn-sms', 'Comparer avec le SMS en itinérance 2G') },
      { id: 'retenir', titre: 'À retenir', html: retenir([
        'SEPP aux frontières ; N32-c (négociation), N32-f (messages) ; TLS ou PRINS.',
        'HR : V-SMF / H-SMF, N16 et N9 ; LBO : SMF visité, N24 vers le H-PCF.',
        'SoR 5G : liste de réseaux préférés de l\'UDM, protégée par l\'AUSF, dans le Registration Accept.',
        'VoNR en itinérance : IMS nominal, 5QI 1 selon l\'accord ; SMS : SMSF visitée enregistrée à l\'UDM nominal.',
      ]) },
      { id: 'quiz', titre: 'Quiz', html: quiz([
        { q: 'Pourquoi utiliser PRINS plutôt que TLS entre SEPP ?', r: 'Quand des intermédiaires (IPX) doivent lire ou modifier certains éléments des messages : PRINS protège au niveau applicatif en n\'exposant que les champs autorisés.' },
        { q: 'Quelle interface relie le V-SMF au H-SMF ?', r: 'N16 (à travers les SEPP).' },
        { q: 'Pourquoi le réseau visité ne peut-il pas falsifier la liste SoR ?', r: 'Elle est protégée en intégrité par une clé connue seulement de l\'UE et de l\'AUSF nominale.' },
        { q: 'Comment fonctionnait le Steering of Roaming avant la 5G ?', r: 'En refusant l\'enregistrement sur les réseaux non préférés (UpdateLocation / ULR rejetés) jusqu\'à ce que le terminal choisisse un autre réseau.' },
      ]) },
    ],
  });

  /* ---------------- Chapitre 26 : edge, 5G-Advanced, 6G ---------------- */
  chapitres.push({
    id: 'cours-p4-perspectives', groupe: P4, titre: '26. Edge computing, 5G-Advanced et 6G',
    intro: entete({ niveau: 'Palier 4 — Master / Ingénieur', duree: '3 h', prerequis: 'chapitres 19 à 25', objectifs: [
      'expliquer le principe de l\'edge computing (MEC) et son intégration au 5GC ;',
      'décrire l\'architecture Open RAN (O-CU, O-DU, O-RU, RIC) et ses interfaces ;',
      'citer les grands thèmes de la 5G-Advanced ;',
      'situer le calendrier et les orientations de la 6G.',
    ] }),
    sections: [
      { id: 'mec', titre: 'Edge computing (MEC)', html: ul([
        'Rapprocher les serveurs d\'application des utilisateurs (sites régionaux, usines) pour réduire la latence et le trafic vers le cœur.',
        'Dans le 5GC : une <b>PSA locale</b> (UPF edge), sélectionnée par le SMF, un <b>ULCL</b> ou un point de branchement, et l\'<b>influence sur le routage</b> demandée par l\'application (NEF → PCF → SMF).',
        'Découverte des serveurs edge : <b>EASDF</b> (résolution DNS orientée vers le serveur le plus proche), architecture SA6 (EES, ECS) ; cadre de l\'ETSI MEC pour la plateforme et ses API.',
        'Mobilité : mode SSC 3 ou relocalisation du contexte applicatif d\'un serveur à l\'autre.',
      ]) + voir('5g-slice-pdu', 'Voir un UPF edge pour une tranche URLLC') },
      { id: 'oran', titre: 'L\'Open RAN', html:
        '<p>La station de base n\'est plus une boîte unique. La 3GPP la découpe en <b>CU</b> (RRC, PDCP) et <b>DU</b> (RLC, MAC, ordonnanceur), reliés par F1 ; l\'<b>O-RAN Alliance</b> sépare en plus la radio (<b>O-RU</b>, Open Fronthaul), ouvre les interfaces à plusieurs fournisseurs, et ajoute des contrôleurs logiciels : les <b>RIC</b>.</p>' +
        tableau(['Élément', 'Rôle'], [
          ['near-RT RIC', 'pilote la RAN par l\'interface <b>E2</b>, en 10 ms à 1 s, avec des <b>xApps</b> : mesures (E2SM-KPM), commandes (E2SM-RC)'],
          ['non-RT RIC (dans le SMO)', 'politiques et apprentissage, au-delà de la seconde, avec des <b>rApps</b> ; guide le near-RT RIC par <b>A1</b>'],
          ['SMO', 'gestion et orchestration de la RAN (O1), comme le MANO pour le cœur'],
        ]) + note('<b>Sur un vrai réseau.</b> Avec srsRAN (CU et DU séparés, UE logiciel sur une radio simulée) et le near-RT RIC de l\'O-RAN SC, on voit le DU déclarer ses fonctions RAN au RIC (E2 Setup), une xApp recevoir ses mesures (RIC Indication), puis une autre xApp changer l\'ordonnancement du DU (RIC Control). Quand le RIC tombe, les UE gardent le service : le RIC optimise, il n\'est pas indispensable. Parcours Master / Ingénieur : TP réel du module M13 du cursus NFV / SDN.') + '<p>Dans le simulateur, sans VM : ' + voir('5g-oran-demarrage', 'Démarrage d\'un gNB désagrégé') + ' ' + voir('5g-oran-e2setup', 'E2 Setup') + ' ' + voir('5g-oran-kpm', 'Mesures KPM') + ' ' + voir('5g-oran-rc', 'Commande RC') + ' ' + voir('5g-oran-boucle', 'Boucle fermée A1 → KPM → RC') + '</p>' },
      { id: '5ga', titre: 'La 5G-Advanced (Releases 18 à 20)', html: tableau(['Thème', 'Exemples'], [
        ['IA / apprentissage automatique', 'NWDAF enrichi, entraînement fédéré, IA dans la radio'],
        ['Nouveaux terminaux', 'RedCap (objets à capacité réduite), objets passifs (Ambient IoT)'],
        ['Réseaux non terrestres (NTN)', 'satellites intégrés à la 5G, y compris le cœur'],
        ['XR et médias', 'QoS par ensemble de paquets (PDU set), gestion de la gigue'],
        ['Efficacité énergétique', 'mise en veille de cellules et de NF, mesure de la consommation'],
        ['Positionnement et détection', 'localisation de précision, détection intégrée (ISAC)'],
      ]) },
      { id: '6g', titre: 'La 6G', html: ul([
        'Cadre de l\'UIT : <b>IMT-2030</b>. Au 3GPP, les études commencent avec la Release 20 ; les premières spécifications sont attendues avec la Release 21, pour des déploiements autour de <b>2030</b>.',
        'Orientations : réseau <b>nativement piloté par l\'IA</b>, intégration terrestre / satellite, nouvelles bandes (centimétriques hautes, sub-THz), détection intégrée, sobriété énergétique, sécurité résistante au calcul quantique.',
        'Le cœur continuera de s\'appuyer sur les principes du 5GC (services, cloud-native), avec plus d\'automatisation et d\'exposition.',
      ]) + note('Ces éléments évoluent : consultez le site du 3GPP pour l\'état des Releases.') },
      { id: 'retenir', titre: 'À retenir', html: retenir([
        'MEC : UPF local, ULCL, influence sur le routage (NEF / PCF), EASDF.',
        'Open RAN : CU / DU / RU désagrégés, interfaces ouvertes ; near-RT RIC (E2, xApps) et non-RT RIC (A1, rApps).',
        '5G-Advanced : IA, RedCap, NTN, XR, énergie, positionnement.',
        '6G : IMT-2030, Release 21, horizon 2030, réseau natif IA.',
      ]) },
      { id: 'quiz', titre: 'Quiz', html: quiz([
        { q: 'Quel élément du 5GC permet de diriger une partie du trafic vers un serveur edge sans changer l\'adresse IP de l\'UE ?', r: 'L\'ULCL (Uplink Classifier) inséré par le SMF, avec une PSA locale.' },
        { q: 'Qu\'est-ce que le RedCap ?', r: 'Reduced Capability : une catégorie de terminaux 5G simplifiés (montres, capteurs industriels, caméras), moins chers et moins gourmands.' },
        { q: 'Quel est le nom du cadre UIT pour la 6G ?', r: 'IMT-2030.' },
        { q: 'Par quelle interface une xApp agit-elle sur la station de base ?', r: 'Par l\'interface E2, entre le near-RT RIC et l\'O-DU ou l\'O-CU (protocole E2AP, modèles de service E2SM-KPM pour les mesures et E2SM-RC pour les commandes).' },
        { q: 'Que signifie NTN ?', r: 'Non-Terrestrial Networks : réseaux non terrestres (satellites, plateformes en altitude) intégrés au système 5G.' },
      ]) },
    ],
  });

  

  DOCS.chapitres.push(...chapitres);
  DOCS.cours = { rubriques: RUBRIQUES };
})(typeof window !== 'undefined' ? window : globalThis);
