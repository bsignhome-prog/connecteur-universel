/**
 * Ce que reçoit le widget (le « structuredContent » de chaque réponse) : une vue par outil.
 * Le texte rendu à Claude ne change pas ; ces données servent seulement à l'affichage dans le chat.
 * Types seuls : le widget (src/widget/) les importe sans embarquer le contenu du connecteur.
 */

interface Commun {
  /** Le nom du connecteur (connecteur.md). */
  connecteur: string
  /** La date du dernier déploiement, en clair. */
  mis_a_jour: string
}

export interface FicheVue {
  chemin: string
  format: string
  sorte: 'document' | 'tableau'
  titre: string
  description: string
  /** « 25 lignes · 15 colonnes » ou « 8 sections ». */
  detail: string
  avertissement?: string
}

export interface VueSommaire extends Commun {
  vue: 'sommaire'
  description: string
  fichiers: FicheVue[]
  ignores: { chemin: string; raison: string }[]
}

export interface PassageVue {
  fichier: string
  repere: string
  extrait: string
}

export interface VueChercher extends Commun {
  vue: 'chercher'
  requete: string
  /** Les débuts de mots cherchés, sans accents : le widget les surligne. */
  mots: string[]
  total: number
  partiel: boolean
  passages: PassageVue[]
}

export interface GrilleVue {
  entetes: string[]
  lignes: string[][]
  /** Lignes ou groupes non affichés. */
  reste: number
}

export interface VueTableau extends Commun {
  vue: 'tableau'
  fichier: string
  /** « 13 ligne(s) sur 25 qui vérifient : pays = « belgique » ». */
  resume: string
  avertissement?: string
  /** Agrégats sans groupe : un chiffre clé par calcul. */
  chiffres?: { libelle: string; valeur: string }[]
  /** Agrégats groupés : un tableau, puis le total d'ensemble. */
  groupes?: GrilleVue & { ensemble: string }
  lignes?: GrilleVue
  notes?: string[]
}

export interface VueDocument extends Commun {
  vue: 'document'
  fichier: string
  format: string
  /** « section « Procédure › 3. Seuils », à partir de la ligne 21 », ou « lignes 10 à 40 ». */
  repere: string
  markdown: string
  coupe: boolean
}

export type Vue = VueSommaire | VueChercher | VueTableau | VueDocument

/** Une vue sans les champs communs, que l'outil n'a pas à remplir lui-même. */
export type VuePropre<V extends Vue = Vue> = V extends Vue ? Omit<V, keyof Commun> : never
