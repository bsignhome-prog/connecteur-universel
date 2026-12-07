/** Les formes du contenu : ce que produit le script de build, puis ce qu'en tire le connecteur. */

/** Un fichier de donnees/ tel qu'embarqué par scripts/generer-contenu.mjs. */
export type FichierBrut = FichierTexteBrut | ClasseurBrut

export interface FichierTexteBrut {
  chemin: string
  type: 'md' | 'csv' | 'json'
  contenu: string
}

/** Un classeur Excel, lu au build : une grille par feuille (index 0 = ligne 1 d'Excel). */
export interface ClasseurBrut {
  chemin: string
  type: 'xlsx'
  feuilles: { nom: string; lignes: string[][]; fusions: string[] }[]
}

export interface Ignore {
  chemin: string
  raison: string
}

export interface ContenuBrut {
  genere_le: string
  connecteur: string
  fichiers: FichierBrut[]
  ignores: Ignore[]
}

/** Une section d'un document : un titre et le texte qui le suit jusqu'au titre suivant. */
export interface Section {
  titre: string
  niveau: number
  /** Fil des titres parents puis du titre lui-même : « Procédure › 3. Seuils ». */
  fil: string
  /** Numéro de ligne du titre dans le fichier (1 = première ligne). */
  ligne: number
  /** Le texte propre à la section (sans ses sous-sections). */
  texte: string
}

/** Un fichier lu comme du texte : Markdown, .txt, ou JSON qui n'est pas une liste d'objets. */
export interface Document {
  sorte: 'document'
  chemin: string
  format: string
  titre: string
  description: string
  sections: Section[]
  lignes: string[]
}

export interface Ligne {
  /** Repère de la ligne : numéro de ligne dans le fichier CSV (l'en-tête est la ligne 1, comme dans Excel). */
  numero: number
  valeurs: string[]
}

/** Un fichier lu comme un tableau : CSV, ou JSON en liste d'objets. */
export interface Tableau {
  sorte: 'tableau'
  chemin: string
  format: string
  titre: string
  description: string
  colonnes: string[]
  lignes: Ligne[]
  /** « ligne » pour un CSV ou une feuille Excel, « élément » pour un JSON. */
  repere: 'ligne' | 'élément'
  /** Une phrase quand la feuille risque d'être mal comprise (fusions, sous-totaux, en-têtes vides…). */
  avertissement?: string
}

export type Fichier = Document | Tableau

export interface Connecteur {
  nom: string
  description: string
  /** Le corps de connecteur.md : à qui il s'adresse et les règles de réponse. */
  consignes: string
}
