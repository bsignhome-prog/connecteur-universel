/**
 * Un tableau « fait pour une machine » a une seule ligne d'en-têtes, une ligne par enregistrement et
 * aucun total. Quand ce n'est pas le cas (classeur mis en page pour l'œil), on le dit en une phrase
 * plutôt que de laisser Claude additionner des sous-totaux ou confondre deux colonnes « CA ».
 */
import { norm } from './texte.js'
import type { Ligne } from './types.js'
import { nombre } from './valeurs.js'

const plage = (ns: (number | string)[]) => (ns.length > 4 ? `${ns.slice(0, 4).join(', ')}…` : ns.join(', '))

/** Rend des noms de colonnes uniques et non vides, et note ce qui a dû être corrigé. */
export function nommerColonnes(brutes: string[], problemes: string[]): string[] {
  const vides = brutes.map((c, i) => (c.trim() ? -1 : i)).filter((i) => i >= 0)
  if (vides.length) problemes.push(`${vides.length} en-tête(s) vide(s)`)
  const vus = new Map<string, number>()
  const doubles = new Set<string>()
  const noms = brutes.map((c, i) => {
    const base = c.trim().replace(/\s+/g, ' ') || `colonne ${i + 1}`
    const n = (vus.get(norm(base)) ?? 0) + 1
    vus.set(norm(base), n)
    if (n > 1) doubles.add(base)
    return n > 1 ? `${base} (${n})` : base
  })
  if (doubles.size) problemes.push(`en-têtes en double (${[...doubles].join(', ')}), renommés « … (2) »`)
  return noms
}

/** Sous-totaux, texte dans une colonne de nombres : ce qui fausserait un calcul. */
export function examinerLignes(colonnes: string[], lignes: Ligne[], problemes: string[]): void {
  const totaux = lignes
    .filter((l) => l.valeurs.some((v) => /^(sous[ -]?)?total\b|^grand total|^totaux?\b/.test(norm(v))))
    .map((l) => l.numero)
  if (totaux.length) problemes.push(`lignes de total ou sous-total (lignes ${plage(totaux)}) : à exclure des sommes`)
  colonnes.forEach((col, i) => {
    const pleines = lignes.filter((l) => l.valeurs[i]?.trim())
    const textes = pleines.filter((l) => nombre(l.valeurs[i]) === null)
    if (pleines.length >= 4 && textes.length > 0 && textes.length <= pleines.length * 0.2) {
      const ex = textes[0]
      problemes.push(`du texte dans la colonne de nombres « ${col} » (ligne ${ex.numero} : « ${ex.valeurs[i].slice(0, 40)} »)`)
    }
  })
}

export function phrase(problemes: string[]): string | undefined {
  if (!problemes.length) return undefined
  return `Cette feuille risque d'être mal comprise : ${problemes.join(' ; ')}. Idéal pour une machine : une seule ligne d'en-têtes, une ligne par enregistrement, sans total ni cellule fusionnée.`
}

/** Grille Excel → en-têtes et lignes de données, avec le diagnostic. Les numéros sont ceux d'Excel. */
export function grilleEnTableau(grille: string[][], fusions: string[]) {
  const problemes: string[] = []
  if (fusions.length) problemes.push(`${fusions.length} zone(s) de cellules fusionnées (${plage(fusions)})`)
  // Colonnes entièrement vides (marge à gauche, colonnes de séparation) : retirées.
  const largeur = Math.max(...grille.map((l) => l.length))
  const utiles = Array.from({ length: largeur }, (_, c) => c).filter((c) => grille.some((l) => l[c]?.trim()))
  const lignesUtiles = grille.map((l, i) => ({ numero: i + 1, valeurs: utiles.map((c) => l[c] ?? '') }))
  const pleines = (l: { valeurs: string[] }) => l.valeurs.filter((v) => v.trim()).length
  const nonVides = lignesUtiles.filter((l) => pleines(l) > 0)
  const max = Math.max(0, ...nonVides.map(pleines))
  // L'en-tête : la première ligne assez remplie (un titre ou une ligne d'années au-dessus est sauté).
  const entete = nonVides.find((l) => pleines(l) >= Math.max(2, Math.ceil(max * 0.6))) ?? nonVides[0]
  if (!entete) return { colonnes: [], lignes: [], avertissement: undefined }
  const avant = nonVides.filter((l) => l.numero < entete.numero).map((l) => l.numero)
  if (avant.length) problemes.push(`${avant.length} ligne(s) au-dessus des en-têtes (lignes ${plage(avant)}), ignorées : titre ou en-têtes sur deux niveaux`)
  const colonnes = nommerColonnes(entete.valeurs, problemes)
  const apres = lignesUtiles.filter((l) => l.numero > entete.numero)
  const lignes = apres.filter((l) => pleines(l) > 0)
  // Une ligne vide suivie d'autres données : plusieurs tableaux sur la même feuille.
  const trou = apres.findIndex((l, i) => pleines(l) === 0 && apres.slice(i + 1).some((x) => pleines(x) > 0))
  if (trou >= 0) problemes.push(`des lignes vides au milieu des données (ligne ${apres[trou].numero}) : peut-être plusieurs tableaux sur la feuille`)
  examinerLignes(colonnes, lignes, problemes)
  return { colonnes, lignes, avertissement: phrase(problemes) }
}
