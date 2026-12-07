/** Outil `filtrer_tableau` : filtres, tri, limite et agrégats (compte, somme, moyenne, min, max) sur un tableau. */
import { registerAppTool } from '@modelcontextprotocol/ext-apps/server'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod'
import { MIS_A_JOUR, TABLEAUX } from '../lib/contenu.js'
import { errorText, pied } from '../lib/format.js'
import { colonne, garde, trier, type Filtre } from '../lib/tableau.js'
import { trouver } from '../lib/trouver.js'
import type { Tableau } from '../lib/types.js'
import type { VuePropre, VueTableau } from '../lib/vues.js'
import { grille, lignesMd, resumeAgregats } from './filtrer-rendu.js'
import { AVEC_WIDGET, avecVue } from './widget.js'

export const OPERATEURS = ['=', '!=', 'contient', 'ne_contient_pas', '>', '<', '>=', '<='] as const
export const FONCTIONS = ['compte', 'somme', 'moyenne', 'min', 'max'] as const

/** Les paramètres communs à filtrer_tableau et supabase_tableau. */
export const SCHEMA_REQUETE = {
  filtres: z
    .array(
      z.object({
        colonne: z.string(),
        operateur: z.enum(OPERATEURS),
        valeur: z.union([z.string(), z.number()]).describe('Valeur comparée ; un nombre peut s’écrire 1234,5'),
      }),
    )
    .optional()
    .describe('Tous les filtres doivent être vrais (ET)'),
  colonnes: z.array(z.string()).optional().describe('Colonnes à afficher (toutes par défaut)'),
  tri: z.object({ colonne: z.string(), ordre: z.enum(['croissant', 'decroissant']).default('croissant') }).optional(),
  limite: z.number().int().min(1).max(200).default(20).describe('Nombre maximum de lignes (ou de groupes) affichées'),
  agregats: z
    .array(z.object({ fonction: z.enum(FONCTIONS), colonne: z.string().optional().describe('Inutile pour compte') }))
    .optional(),
  grouper_par: z.string().optional().describe('Calcule les agrégats pour chaque valeur de cette colonne'),
}

/** La description liste les tableaux et leurs colonnes : Claude peut appeler l'outil directement. */
function description(): string {
  const liste = TABLEAUX.slice(0, 25)
    .map((t) => `« ${t.chemin} » (${t.lignes.length} lignes) : ${t.colonnes.slice(0, 20).join(', ')}`)
    .join(' ; ')
  return `Interroge un tableau (CSV, feuille Excel, liste JSON) : filtres (=, !=, contient, ne_contient_pas, >, <, >=, <=), tri, limite, et agrégats (compte, somme, moyenne, min, max), éventuellement groupés par une colonne. Les nombres « 1 234,50 », les pourcentages et les dates « 15/03/2026 » sont compris. Accents et majuscules ne comptent pas, ni dans les noms de colonnes ni dans les valeurs. À utiliser pour TOUT compte, total, moyenne, classement ou liste filtrée : ne calcule jamais toi-même à partir de quelques lignes. Tableaux disponibles : ${liste || 'aucun'}.`
}

export function registerFiltrerTableau(server: McpServer) {
  registerAppTool(
    server,
    'filtrer_tableau',
    {
      title: 'Filtrer et calculer sur un tableau',
      description: description(),
      inputSchema: {
        fichier: z.string().min(1).describe('Nom du tableau, par exemple « fournisseurs.csv » ou « stocks.xlsx › Stocks »'),
        ...SCHEMA_REQUETE,
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
      _meta: AVEC_WIDGET,
    },
    async ({ fichier, filtres, colonnes, tri, limite, agregats, grouper_par }) => {
      const r = trouver(fichier, TABLEAUX)
      if ('erreur' in r) return errorText(r.erreur)
      return interroger(r.fichier, { filtres, colonnes, tri, limite, agregats, grouper_par }, pied(MIS_A_JOUR))
    },
  )
}

export interface Requete {
  filtres?: { colonne: string; operateur: (typeof OPERATEURS)[number]; valeur: string | number }[]
  colonnes?: string[]
  tri?: { colonne: string; ordre: 'croissant' | 'decroissant' }
  limite: number
  agregats?: { fonction: (typeof FONCTIONS)[number]; colonne?: string }[]
  grouper_par?: string
}

/** Filtres, tri, limite et agrégats sur un tableau déjà chargé (fichier ou table Supabase). */
export function interroger(t: Tableau, { filtres, colonnes, tri, limite, agregats, grouper_par }: Requete, piedTexte: string) {
  const inconnue = (nom: string) => errorText(`Pas de colonne « ${nom} » dans ${t.chemin}. Colonnes : ${t.colonnes.join(', ')}.`)

  const fs: (Filtre & { index: number })[] = []
  for (const f of filtres ?? []) {
    const index = colonne(t, f.colonne)
    if (index < 0) return inconnue(f.colonne)
    fs.push({ ...f, valeur: String(f.valeur), index })
  }
  let lignes = t.lignes.filter((l) => fs.every((f) => garde(l.valeurs[f.index] ?? '', f)))
  if (tri) {
    const i = colonne(t, tri.colonne)
    if (i < 0) return inconnue(tri.colonne)
    lignes = trier(lignes, i, tri.ordre === 'decroissant')
  }
  const affichees = (colonnes ?? []).map((c) => ({ c, i: colonne(t, c) }))
  const absente = affichees.find((x) => x.i < 0)
  if (absente) return inconnue(absente.c)
  const indexes = affichees.length ? affichees.map((x) => x.i) : t.colonnes.map((_, i) => i)

  const conditions = fs.length ? ` qui vérifient : ${fs.map((f) => `${t.colonnes[f.index]} ${f.operateur} « ${f.valeur} »`).join(' ET ')}` : ''
  const tete = `Tableau **${t.chemin}** : ${lignes.length} ligne(s) sur ${t.lignes.length}${conditions}.`
  const alerte = t.avertissement ? `\n⚠ ${t.avertissement}` : ''
  const parties = [tete + alerte]
  const vue: VuePropre<VueTableau> = { vue: 'tableau', fichier: t.chemin, resume: `${lignes.length} ligne${lignes.length > 1 ? 's' : ''} sur ${t.lignes.length}${conditions}.`, avertissement: t.avertissement }

  if (agregats?.length || grouper_par) {
    const res = resumeAgregats(t, lignes, agregats ?? [{ fonction: 'compte' }], grouper_par, limite)
    if ('erreur' in res) return inconnue(res.erreur)
    parties.push(res.texte)
    Object.assign(vue, { chiffres: res.chiffres, groupes: res.groupes, notes: res.notes })
    if (lignes.length && lignes.length <= 10) {
      parties.push(`Les lignes concernées :\n\n${lignesMd(t, lignes, indexes)}`)
      vue.lignes = { ...grille(t, lignes, indexes), reste: 0 }
    }
  } else if (lignes.length) {
    const vues = lignes.slice(0, limite)
    const reste = lignes.length - vues.length
    parties.push(lignesMd(t, vues, indexes) + (reste ? `\n\n${reste} autre(s) ligne(s) non affichée(s) : augmenter limite, ou demander un agrégat.` : ''))
    vue.lignes = { ...grille(t, vues, indexes), reste }
  } else {
    parties.push("Aucune ligne ne correspond : l'information n'est pas dans ce tableau (vérifier l'orthographe de la valeur, ou utiliser « contient »).")
  }
  parties.push(piedTexte)
  return avecVue(parties.join('\n\n'), vue)
}
