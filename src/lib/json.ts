/**
 * Un fichier JSON devient un tableau s'il contient une liste d'objets (à la racine, ou sous une seule clé :
 * { "produits": [ … ] }). Sinon, il est lu comme un document dont les sections sont les clés de premier niveau.
 */
import type { Document, Tableau } from './types.js'

type TableauSansDescription = Omit<Tableau, 'description'>

const estObjet = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

function cellule(v: unknown): string {
  if (v === null || v === undefined) return ''
  if (typeof v === 'object') return JSON.stringify(v)
  return String(v)
}

function listeObjets(v: unknown): Record<string, unknown>[] | null {
  if (Array.isArray(v) && v.length > 0 && v.every(estObjet)) return v
  if (estObjet(v)) {
    const listes = Object.values(v).filter((x) => Array.isArray(x) && x.length > 0 && x.every(estObjet))
    if (listes.length === 1) return listes[0] as Record<string, unknown>[]
  }
  return null
}

export function tableauJson(chemin: string, contenu: string, titre: string): TableauSansDescription | Document {
  const v: unknown = JSON.parse(contenu)
  const objets = listeObjets(v)
  if (objets) {
    const colonnes = [...new Set(objets.flatMap((o) => Object.keys(o)))]
    return {
      sorte: 'tableau',
      chemin,
      format: 'JSON',
      titre,
      colonnes,
      lignes: objets.map((o, i) => ({ numero: i + 1, valeurs: colonnes.map((c) => cellule(o[c])) })),
      repere: 'élément',
    }
  }
  const joli = JSON.stringify(v, null, 2)
  const sections = estObjet(v)
    ? Object.entries(v).map(([cle, val]) => ({ titre: cle, niveau: 1, fil: cle, ligne: 0, texte: JSON.stringify(val, null, 2) }))
    : [{ titre, niveau: 0, fil: titre, ligne: 1, texte: joli }]
  return {
    sorte: 'document',
    chemin,
    format: 'JSON',
    titre,
    description: estObjet(v) ? `Données JSON, clés : ${Object.keys(v).slice(0, 12).join(', ')}.` : 'Données JSON.',
    sections,
    lignes: joli.split('\n'),
  }
}
