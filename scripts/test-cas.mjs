/**
 * Les cas de test sur le jeu d'exemple : [outil, arguments, vérification du texte, erreur attendue ?].
 * Les valeurs attendues ont été recalculées indépendamment (Python) depuis les fichiers de donnees/.
 */
const sansAvertissement = (t) => !/⚠/.test(t)

export const CAS = [
  // sommaire
  ['sommaire', {}, (t) => /6 source\(s\)/.test(t) && /fournisseurs\.csv/.test(t) && /25 ligne\(s\) et 15 colonne\(s\), séparateur point-virgule/.test(t) && /stocks-entrepot\.xlsx › Commandes ouvertes/.test(t) && /3\. Seuils de validation/.test(t) && sansAvertissement(t)],
  // chercher : accents, casse, repères
  ['chercher', { requete: 'seuils validation' }, (t) => /procedure-achat\.md\*\*, section « Procédure d'achat › 3\. Seuils de validation et mise en concurrence », ligne 2\d/.test(t)],
  ['chercher', { requete: 'ETANCHEITE' }, (t) => /fournisseurs\.csv\*\*, ligne 23/.test(t) && /Joints Ébrelle/.test(t) && /stocks-entrepot\.xlsx › Stocks\*\*, ligne 13/.test(t)],
  ['chercher', { requete: 'retards répétés' }, (t) => /fournisseurs\.csv\*\*, ligne 4/.test(t) && /plan d'action en cours/.test(t)],
  ['chercher', { requete: 'pénalité retard livraison' }, (t) => /faq-conditions-generales\.md/.test(t) && /0,5 %/.test(t)],
  ['chercher', { requete: 'FOB camion', fichier: 'incoterms' }, (t) => /incoterms-memo\.md/.test(t) && !/fournisseurs/.test(t)],
  ['chercher', { requete: 'délai de paiement' }, (t) => /^# \d passage/.test(t) && /délai de paiement standard/.test(t) && (t.match(/fournisseurs\.csv/g) ?? []).length <= 1 && t.indexOf('faq-') < (t.indexOf('fournisseurs.csv') >>> 0)],
  ['chercher', { requete: 'licorne martienne' }, (t) => /Aucun passage/.test(t) && /n'y figure probablement pas/.test(t)],
  // lire
  ['lire', { fichier: 'procedure-achat.md', section: 'seuils' }, (t) => /Plus de 100 000 €/.test(t) && /comité de direction/.test(t) && !/Référencer un nouveau/.test(t)],
  ['lire', { fichier: 'fournisseurs', depuis_ligne: 10, nombre_lignes: 3 }, (t) => /\| 10 \| F009/.test(t) && /\| 12 \| F011/.test(t) && !/F012/.test(t) && /depuis_ligne = 13/.test(t)],
  ['lire', { fichier: 'Mémo Incoterms' }, (t) => /FCA — Franco transporteur/.test(t) && /Erreurs fréquentes/.test(t)],
  ['lire', { fichier: 'stocks-entrepot.xlsx › Commandes ouvertes' }, (t) => /PO-26-0418/.test(t) && /2027-01-14/.test(t)],
  ['lire', { fichier: 'stocks-entrepot' }, (t) => /plusieurs fichiers ou feuilles/.test(t), true],
  ['lire', { fichier: 'budget-2027' }, (t) => /Aucun fichier/.test(t) && /fournisseurs\.csv/.test(t), true],
  // filtrer_tableau : virgule décimale, accents, dates, agrégats, groupes
  ['filtrer_tableau', { fichier: 'fournisseurs.csv', filtres: [{ colonne: 'pays', operateur: '=', valeur: 'belgique' }], agregats: [{ fonction: 'compte' }, { fonction: 'somme', colonne: 'achats_2025_eur' }] }, (t) => /13 ligne\(s\) sur 25/.test(t) && /Somme de « achats_2025_eur »\*\* : 1 793 953,8/.test(t)],
  ['filtrer_tableau', { fichier: 'fournisseurs', agregats: [{ fonction: 'moyenne', colonne: 'note qualité' }, { fonction: 'max', colonne: 'achats_2025_eur' }] }, (t) => /Moyenne de « note_qualite »\*\* : 4,21/.test(t) && /Maximum de « achats_2025_eur »\*\* : 482 350/.test(t)],
  ['filtrer_tableau', { fichier: 'fournisseurs', filtres: [{ colonne: 'delai_jours', operateur: '>', valeur: 20 }], tri: { colonne: 'delai_jours', ordre: 'decroissant' }, colonnes: ['code', 'fournisseur', 'delai_jours'] }, (t) => /7 ligne\(s\) sur 25/.test(t) && t.indexOf('F008') < t.indexOf('F021') && t.indexOf('F021') < t.indexOf('F004') && !/Belgique/.test(t)],
  ['filtrer_tableau', { fichier: 'fournisseurs', grouper_par: 'categorie', agregats: [{ fonction: 'somme', colonne: 'achats_2025_eur' }], limite: 3 }, (t) => /\| Pièces métalliques \| 872 330,4 \|/.test(t) && t.indexOf('Pièces métalliques') < t.indexOf('Composants électroniques') && /Énergie/.test(t) && /3 571 186,45/.test(t)],
  ['filtrer_tableau', { fichier: 'fournisseurs', filtres: [{ colonne: 'derniere_evaluation', operateur: '<', valeur: '01/02/2026' }], colonnes: ['code'] }, (t) => /6 ligne\(s\) sur 25/.test(t) && ['F003', 'F009', 'F013', 'F016', 'F018', 'F024'].every((c) => t.includes(c))],
  ['filtrer_tableau', { fichier: 'fournisseurs', filtres: [{ colonne: 'statut', operateur: '=', valeur: 'bloque' }] }, (t) => /1 ligne\(s\) sur 25/.test(t) && /Thermolaquage Bellerive/.test(t)],
  ['filtrer_tableau', { fichier: 'fournisseurs', filtres: [{ colonne: 'pays', operateur: '=', valeur: 'Japon' }] }, (t) => /0 ligne\(s\) sur 25/.test(t) && /Aucune ligne ne correspond/.test(t)],
  ['filtrer_tableau', { fichier: 'fournisseurs', filtres: [{ colonne: 'chiffre_affaires', operateur: '>', valeur: 1 }] }, (t) => /Pas de colonne « chiffre_affaires »/.test(t) && /achats_2025_eur/.test(t), true],
  ['filtrer_tableau', { fichier: 'stocks-entrepot.xlsx › Stocks', filtres: [{ colonne: 'entrepot', operateur: 'contient', valeur: 'sud' }], agregats: [{ fonction: 'somme', colonne: 'stock' }] }, (t) => /7 ligne\(s\) sur 14/.test(t) && /Somme de « stock »\*\* : 4 124/.test(t)],
  ['filtrer_tableau', { fichier: 'stocks › Stocks', filtres: [{ colonne: 'derniere_entree', operateur: '>', valeur: '15/11/2026' }], colonnes: ['reference'] }, (t) => /4 ligne\(s\) sur 14/.test(t) && !/H-8001/.test(t)],
  ['filtrer_tableau', { fichier: 'Commandes ouvertes', agregats: [{ fonction: 'somme', colonne: 'montant_eur' }, { fonction: 'max', colonne: 'date_prevue' }] }, (t) => /50 501,3/.test(t) && /14\/01\/2027/.test(t)],
]
