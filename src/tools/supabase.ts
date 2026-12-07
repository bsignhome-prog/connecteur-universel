/**
 * Outils `supabase_sommaire` et `supabase_tableau` : interroger directement une base Supabase, en lecture seule.
 * Ils n'existent que si SUPABASE_URL et SUPABASE_KEY sont réglés dans Netlify (voir src/lib/supabase.ts).
 * Les données sont lues à chaque question : elles sont toujours à jour, sans redéploiement.
 */
import { registerAppTool } from '@modelcontextprotocol/ext-apps/server'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod'
import { errorText } from '../lib/format.js'
import { cleSecrete, configSupabase, listerTables, lireTable, MAX_LIGNES, type ConfigSupabase } from '../lib/supabase.js'
import { norm } from '../lib/texte.js'
import type { Tableau } from '../lib/types.js'
import type { FicheVue } from '../lib/vues.js'
import { interroger, SCHEMA_REQUETE } from './filtrer-tableau.js'
import { AVEC_WIDGET, avecVue } from './widget.js'

export const OUTILS_SUPABASE = ['supabase_sommaire', 'supabase_tableau']

const maintenant = () =>
  new Intl.DateTimeFormat('fr-BE', { timeZone: 'Europe/Brussels', dateStyle: 'short', timeStyle: 'short' }).format(new Date())

const piedSupabase = () =>
  `Source : la base Supabase, lue en direct le ${maintenant()}. Cite la table et le numéro d'élément ; ne complète pas avec ce qui n'y figure pas.`

const REFUS_CLE =
  'Connecteur bloqué : SUPABASE_KEY est une clé secrète (service_role ou sb_secret_). Elle donnerait à toute personne connaissant l’adresse du connecteur un accès complet à la base. Remplacer, dans Netlify, par la clé « publishable » (sb_publishable_…) et régler les droits de lecture avec les règles RLS.'

/** Retrouve la table que Claude désigne (sans accents ni majuscules, avec ou sans « supabase › »). */
function choisir(nom: string, tables: string[]): { table: string } | { erreur: string } {
  const n = norm(nom.replace(/^supabase\s*[›>]\s*/i, '').trim())
  const exacte = tables.find((t) => norm(t) === n)
  if (exacte) return { table: exacte }
  const proches = tables.filter((t) => norm(t).includes(n) || n.includes(norm(t)))
  if (proches.length === 1) return { table: proches[0] }
  const liste = tables.map((t) => `« ${t} »`).join(', ') || '(aucune)'
  return { erreur: proches.length ? `Plusieurs tables correspondent à « ${nom} » : ${proches.join(', ')}. Préciser.` : `Pas de table « ${nom} » dans Supabase. Tables disponibles : ${liste}.` }
}

function fiche(t: Tableau): FicheVue {
  const n = t.lignes.length
  return {
    chemin: t.chemin,
    format: t.format,
    sorte: 'tableau',
    titre: t.titre,
    description: `Colonnes : ${t.colonnes.slice(0, 12).join(', ')}${t.colonnes.length > 12 ? ', …' : ''}`,
    detail: `${n} ligne${n > 1 ? 's' : ''} · ${t.colonnes.length} colonne${t.colonnes.length > 1 ? 's' : ''}`,
    avertissement: t.avertissement,
  }
}

export function registerSupabase(server: McpServer, c: ConfigSupabase) {
  const tablesReglees = c.tables.length ? ` Tables : ${c.tables.join(', ')}.` : ''

  registerAppTool(
    server,
    'supabase_sommaire',
    {
      title: 'Tables de la base Supabase',
      description: `Liste les tables de la base Supabase reliée au connecteur, avec leurs colonnes et leur nombre de lignes, lues en direct.${tablesReglees} À appeler en premier pour toute question sur les données de la base, ou quand on demande ce qu'elle contient.`,
      inputSchema: {},
      annotations: { readOnlyHint: true, openWorldHint: false },
      _meta: AVEC_WIDGET,
    },
    async () => {
      if (cleSecrete(c.key)) return errorText(REFUS_CLE)
      let noms: string[]
      try {
        noms = await listerTables(c)
      } catch (e) {
        return errorText((e as Error).message)
      }
      const lues = await Promise.all(noms.map((n) => lireTable(c, n).then((t) => ({ t }), (e: Error) => ({ n, erreur: e.message }))))
      const ok = lues.flatMap((x) => ('t' in x ? [x.t] : []))
      const ko = lues.flatMap((x) => ('erreur' in x ? [{ chemin: `supabase › ${x.n}`, raison: x.erreur }] : []))
      const corps = ok
        .map((t) => `- **${t.titre}** : ${t.lignes.length} ligne(s)${t.avertissement ? ` (⚠ ${t.avertissement})` : ''}\n   Colonnes : ${t.colonnes.join(', ') || '(table vide : colonnes inconnues)'}`)
        .join('\n')
      const refus = ko.length ? `\n\nTables non lisibles : ${ko.map((k) => `${k.chemin} (${k.raison})`).join(' ; ')}.` : ''
      const description = `Base Supabase lue en direct le ${maintenant()}.`
      return avecVue(`# Base Supabase\n${description}\n\n${ok.length} table(s) lisible(s) :\n\n${corps || '(aucune)'}${refus}\n\nPour filtrer, compter, additionner ou classer : supabase_tableau.`, {
        vue: 'sommaire',
        description,
        fichiers: ok.map(fiche),
        ignores: ko,
      })
    },
  )

  registerAppTool(
    server,
    'supabase_tableau',
    {
      title: 'Filtrer et calculer sur une table Supabase',
      description: `Interroge une table ou une vue de la base Supabase, lue en direct : filtres (=, !=, contient, ne_contient_pas, >, <, >=, <=), tri, limite, et agrégats (compte, somme, moyenne, min, max), éventuellement groupés par une colonne. Les dates et heures sont données à l'heure de Bruxelles (« 2026-12-07 14:40 »), les booléens en « oui » / « non ». Jusqu'à ${MAX_LIGNES} lignes par table. À utiliser pour TOUT compte, total, moyenne, classement ou liste filtrée sur la base : ne calcule jamais toi-même.${tablesReglees} Appeler supabase_sommaire d'abord si tu ne connais pas les colonnes.`,
      inputSchema: {
        table: z.string().min(1).describe('Nom de la table ou de la vue, par exemple « questions »'),
        ...SCHEMA_REQUETE,
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
      _meta: AVEC_WIDGET,
    },
    async ({ table, ...requete }) => {
      if (cleSecrete(c.key)) return errorText(REFUS_CLE)
      try {
        const choix = choisir(table, await listerTables(c))
        if ('erreur' in choix) return errorText(choix.erreur)
        const t = await lireTable(c, choix.table)
        if (!t.lignes.length && !t.avertissement)
          return avecVue(`Table **${t.chemin}** : aucune ligne lisible. Soit elle est vide, soit les règles RLS de Supabase n'autorisent pas la lecture avec cette clé.\n\n${piedSupabase()}`, {
            vue: 'tableau',
            fichier: t.chemin,
            resume: 'Aucune ligne lisible (table vide, ou lecture non autorisée par RLS).',
          })
        return interroger(t, requete, piedSupabase())
      } catch (e) {
        return errorText((e as Error).message)
      }
    },
  )
}

/** Pour la fiche GET /mcp et la page d'accueil : l'état de la liaison, sans jamais montrer la clé. */
export function etatSupabase(): { relie: boolean; projet?: string; tables?: string[]; alerte?: string } {
  const c = configSupabase()
  if (!c) return { relie: false }
  return {
    relie: true,
    projet: c.url.replace(/^https?:\/\//, ''),
    tables: c.tables.length ? c.tables : undefined,
    alerte: cleSecrete(c.key) ? 'Clé secrète détectée : outils bloqués. Utiliser la clé publishable.' : undefined,
  }
}
