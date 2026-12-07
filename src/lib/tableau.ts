/**
 * Filtrer, trier et agréger les lignes d'un tableau. Les comparaisons sont numériques quand les deux
 * valeurs sont des nombres (« 1 234,50 »), chronologiques quand ce sont des dates (« 15/03/2026 »),
 * alphabétiques sinon, toujours sans tenir compte des accents ni des majuscules.
 */
import { norm } from './texte.js'
import type { Ligne, Tableau } from './types.js'
import { date, formaterDate, formaterNombre, nombre } from './valeurs.js'

export type Operateur = '=' | '!=' | 'contient' | 'ne_contient_pas' | '>' | '<' | '>=' | '<='
export type Fonction = 'compte' | 'somme' | 'moyenne' | 'min' | 'max'

export interface Filtre {
  colonne: string
  operateur: Operateur
  valeur: string
}

/** L'index d'une colonne : nom exact (sans accents, casse, espaces ou tirets bas), sinon nom qui le contient. */
export function colonne(t: Tableau, nom: string): number {
  const n = norm(nom.replace(/_/g, ' '))
  const noms = t.colonnes.map((c) => norm(c.replace(/_/g, ' ')))
  const exact = noms.indexOf(n)
  if (exact >= 0) return exact
  return noms.findIndex((c) => c.includes(n) || (c.length > 2 && n.includes(c)))
}

const ISO = /^\s*\d{4}-\d{2}-\d{2}/

/** Comparaison de deux cellules : nombre, puis date, puis texte. */
export function comparer(a: string, b: string): number {
  const na = nombre(a)
  const nb = nombre(b)
  if (na !== null && nb !== null) return na - nb
  const da = date(a)
  const db = date(b)
  // Même jour : l'heure départage (« 2026-12-07 09:15 » avant « 2026-12-07 14:40 »).
  if (da !== null && db !== null) return da - db || (ISO.test(a) && ISO.test(b) ? a.trim().localeCompare(b.trim()) : 0)
  return norm(a).localeCompare(norm(b), 'fr')
}

function egal(a: string, b: string): boolean {
  const na = nombre(a)
  const nb = nombre(b)
  if (na !== null && nb !== null) return na === nb
  return norm(a) === norm(b)
}

export function garde(cellule: string, f: Filtre): boolean {
  switch (f.operateur) {
    case '=':
      return egal(cellule, f.valeur)
    case '!=':
      return !egal(cellule, f.valeur)
    case 'contient':
      return norm(cellule).includes(norm(f.valeur))
    case 'ne_contient_pas':
      return !norm(cellule).includes(norm(f.valeur))
    default: {
      if (cellule.trim() === '') return false
      const c = comparer(cellule, f.valeur)
      return f.operateur === '>' ? c > 0 : f.operateur === '<' ? c < 0 : f.operateur === '>=' ? c >= 0 : c <= 0
    }
  }
}

export function trier(lignes: Ligne[], index: number, decroissant: boolean): Ligne[] {
  return [...lignes].sort((a, b) => {
    const va = a.valeurs[index]
    const vb = b.valeurs[index]
    if (!va && vb) return 1 // les cases vides en dernier
    if (va && !vb) return -1
    return decroissant ? comparer(vb, va) : comparer(va, vb)
  })
}

export interface ResultatAgregat {
  texte: string
  valeur: number
  note?: string
}

/** Un agrégat sur une colonne. Somme et moyenne ne comptent que les cases numériques, et le disent. */
export function agreger(lignes: Ligne[], fonction: Fonction, index: number): ResultatAgregat {
  if (fonction === 'compte') {
    const n = index < 0 ? lignes.length : lignes.filter((l) => l.valeurs[index]?.trim()).length
    return { texte: formaterNombre(n), valeur: n }
  }
  const cellules = lignes.map((l) => l.valeurs[index] ?? '').filter((v) => v.trim())
  const nombres = cellules.map(nombre).filter((n): n is number => n !== null)
  const ecart = cellules.length - nombres.length
  const note = ecart > 0 ? `${ecart} case(s) non numérique(s) ignorée(s)` : undefined
  if (fonction === 'somme' || fonction === 'moyenne') {
    if (!nombres.length) return { texte: '—', valeur: Number.NEGATIVE_INFINITY, note: 'aucune valeur numérique' }
    const somme = nombres.reduce((s, n) => s + n, 0)
    const v = fonction === 'somme' ? somme : somme / nombres.length
    return { texte: formaterNombre(v), valeur: v, note }
  }
  if (nombres.length && nombres.length >= cellules.length / 2) {
    const v = fonction === 'min' ? Math.min(...nombres) : Math.max(...nombres)
    return { texte: formaterNombre(v), valeur: v, note }
  }
  const dates = cellules.map(date).filter((d): d is number => d !== null)
  if (dates.length && dates.length === cellules.length) {
    const v = fonction === 'min' ? Math.min(...dates) : Math.max(...dates)
    return { texte: formaterDate(v), valeur: v }
  }
  if (!cellules.length) return { texte: '—', valeur: Number.NEGATIVE_INFINITY, note: 'aucune valeur' }
  const tries = [...cellules].sort((a, b) => norm(a).localeCompare(norm(b), 'fr'))
  return { texte: fonction === 'min' ? tries[0] : tries[tries.length - 1], valeur: 0, note: 'ordre alphabétique' }
}

/** Les lignes regroupées par valeur d'une colonne (sans accents ni casse), dans l'ordre d'apparition. */
export function grouper(lignes: Ligne[], index: number): { valeur: string; lignes: Ligne[] }[] {
  const groupes = new Map<string, { valeur: string; lignes: Ligne[] }>()
  for (const l of lignes) {
    const v = l.valeurs[index]?.trim() || '(vide)'
    const cle = norm(v)
    if (!groupes.has(cle)) groupes.set(cle, { valeur: v, lignes: [] })
    groupes.get(cle)!.lignes.push(l)
  }
  return [...groupes.values()]
}
