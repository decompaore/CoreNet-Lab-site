/* =====================================================================
 * CoreNet Lab — edition.js
 * Auteur : Hassami COMPAORE
 * Version de l'application : 'enseignant' (dossier source, complète) ou 'eleve'.
 * Le script outils/paquets.js écrira 'eleve' dans les paquets élève.
 * ===================================================================== */
(function (global) {
  'use strict';
  // Auteur et contact : signature de toute la documentation générée
  const auteur = { nom: 'Hassami COMPAORE', email: 'decompaore@gmail.com', tel: '+226 79 00 03 04' };
  auteur.signature = `${auteur.nom} · ${auteur.email} · Tél. / WhatsApp : ${auteur.tel}`;
  // Numéro de version (étiquette git vX.Y.Z)
  const numero = '0.22.0';
  // Parcours : 'master' (module Interconnexion Master / Ingénieur inclus) ou 'licence'.
  // outils/paquets.js écrit 'licence' dans le paquet élève Licence.
  global.CNLEdition = { role: 'eleve', parcours: 'licence', numero, auteur };
})(typeof window !== 'undefined' ? window : globalThis);
