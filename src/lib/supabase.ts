/**
 * Lecture d'une base Supabase (API REST « PostgREST »), en lecture seule.
 * Réglages dans Netlify, jamais dans le dépôt : Project configuration › Environment variables.
 *   SUPABASE_URL     l'adresse du projet, ex. https://abcdefgh.supabase.co
 *   SUPABASE_KEY     la clé « publishable » (sb_publishable_…) : elle respecte les règles RLS de la base.
 *   SUPABASE_TABLES  (facultatif) les tables ou vues à exposer, séparées par des virgules.
 * Chaque table lue devient un Tableau, comme un CSV : les mêmes filtres et calculs s'y appliquent.
 */
import type { Ligne, Tableau } from './types.js'

/** Au-delà, on lit les premières lignes et on le signale. */
export const MAX_LIGNES = 5000
const DELAI_MS = 8000

export interface ConfigSupabase {
  url: string
  key: string
  tables: string[]
}

const NOM_TABLE = /^[A-Za-z_][A-Za-z0-9_]{0,62}$/

/** La configuration, ou null si le connecteur n'est pas relié à Supabase. */
export function configSupabase(env: Record<string, string | undefined> = process.env): ConfigSupabase | null {
  const url = (env.SUPABASE_URL ?? '').trim().replace(/\/+$/, '')
  const key = (env.SUPABASE_KEY ?? '').trim()
  if (!/^https:\/\/[^/]+$/.test(url) && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(url)) return null
  if (!key) return null
  const tables = (env.SUPABASE_TABLES ?? '')
    .split(',')
    .map((t) => t.trim())
    .filter((t) => NOM_TABLE.test(t))
  return { url, key, tables }
}

/** Les clés secrètes donnent tous les droits : elles ne doivent pas servir à un connecteur public. */
export function cleSecrete(key: string): boolean {
  if (key.startsWith('sb_secret_')) return true
  const p = key.split('.')
  if (p.length !== 3) return false
  try {
    const charge = JSON.parse(Buffer.from(p[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'))
    return charge?.role === 'service_role'
  } catch {
    return false
  }
}

async function appeler(c: ConfigSupabase, chemin: string, entetes: Record<string, string> = {}): Promise<Response> {
  const ctrl = new AbortController()
  const minuteur = setTimeout(() => ctrl.abort(), DELAI_MS)
  try {
    return await fetch(`${c.url}/rest/v1/${chemin}`, {
      headers: { apikey: c.key, accept: 'application/json', ...entetes },
      signal: ctrl.signal,
    })
  } catch (e) {
    throw new Error(ctrl.signal.aborted ? 'Supabase ne répond pas (délai dépassé).' : `Supabase injoignable : ${(e as Error).message}`)
  } finally {
    clearTimeout(minuteur)
  }
}

async function erreurHttp(r: Response, quoi: string): Promise<Error> {
  let detail = ''
  try {
    const j = (await r.json()) as { message?: string; hint?: string }
    detail = [j.message, j.hint].filter(Boolean).join(' ')
  } catch {
    /* corps vide */
  }
  if (r.status === 401 || r.status === 403)
    return new Error(`Supabase refuse la lecture de ${quoi} (${r.status}). La clé n'a pas le droit de lire : vérifier SUPABASE_KEY et les règles RLS. ${detail}`.trim())
  if (r.status === 404) return new Error(`${quoi} n'existe pas dans Supabase (ou n'est pas exposé par l'API). ${detail}`.trim())
  return new Error(`Erreur Supabase ${r.status} sur ${quoi}. ${detail}`.trim())
}

/** Les tables et vues exposées : la liste réglée, sinon celles que décrit l'API. */
export async function listerTables(c: ConfigSupabase): Promise<string[]> {
  if (c.tables.length) return c.tables
  const r = await appeler(c, '', { accept: 'application/openapi+json' })
  if (!r.ok) throw new Error(`Impossible d'obtenir la liste des tables (${r.status}). Indiquer les tables dans la variable SUPABASE_TABLES, séparées par des virgules.`)
  const spec = (await r.json()) as { definitions?: Record<string, unknown>; paths?: Record<string, unknown> }
  const noms = Object.keys(spec.definitions ?? {}).length
    ? Object.keys(spec.definitions ?? {})
    : Object.keys(spec.paths ?? {}).map((p) => p.replace(/^\//, '')).filter((p) => p && !p.startsWith('rpc/'))
  return noms.filter((n) => NOM_TABLE.test(n)).sort()
}

/** « 2026-12-07T13:40:12.5+00:00 » → « 2026-12-07 14:40 » (heure de Bruxelles), lisible et triable. */
const HORODATAGE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}(:?\d{2})?)$/
const FORMAT_HEURE = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Brussels',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
})

export function enTexte(v: unknown): string {
  if (v === null || v === undefined) return ''
  if (typeof v === 'string') return HORODATAGE.test(v) ? FORMAT_HEURE.format(new Date(v)) : v
  if (typeof v === 'number' || typeof v === 'bigint') return String(v)
  if (typeof v === 'boolean') return v ? 'oui' : 'non'
  return JSON.stringify(v)
}

/** Des enregistrements JSON → un Tableau (colonnes dans l'ordre de la base, puis celles qui manqueraient). */
export function enTableau(nom: string, lignesJson: Record<string, unknown>[], total: number | null): Tableau {
  const colonnes: string[] = []
  for (const l of lignesJson) for (const k of Object.keys(l)) if (!colonnes.includes(k)) colonnes.push(k)
  const lignes: Ligne[] = lignesJson.map((l, i) => ({ numero: i + 1, valeurs: colonnes.map((k) => enTexte(l[k])) }))
  const partiel = total !== null && total > lignesJson.length
  const avertissement = partiel
    ? `La table compte ${total} lignes : seules les ${lignesJson.length} premières sont lues, les calculs ne portent que sur elles.`
    : undefined
  return {
    sorte: 'tableau',
    chemin: `supabase › ${nom}`,
    format: 'Supabase',
    titre: nom,
    description: `Table Supabase « ${nom} » : ${total ?? lignesJson.length} ligne(s), colonnes : ${colonnes.join(', ') || '(aucune ligne)'}`,
    colonnes,
    lignes,
    repere: 'élément',
    avertissement,
  }
}

/** Lit une table (ou une vue) en entier, jusqu'à MAX_LIGNES lignes. */
export async function lireTable(c: ConfigSupabase, nom: string): Promise<Tableau> {
  if (!NOM_TABLE.test(nom)) throw new Error(`Nom de table invalide : « ${nom} ».`)
  const r = await appeler(c, `${encodeURIComponent(nom)}?select=*`, {
    Range: `0-${MAX_LIGNES - 1}`,
    'Range-Unit': 'items',
    Prefer: 'count=exact',
  })
  if (!r.ok && r.status !== 206) throw await erreurHttp(r, `la table « ${nom} »`)
  const lignes = (await r.json()) as Record<string, unknown>[]
  const plage = r.headers.get('content-range') ?? ''
  const total = Number(plage.split('/')[1])
  return enTableau(nom, Array.isArray(lignes) ? lignes : [], Number.isFinite(total) ? total : null)
}
