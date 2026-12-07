/** Outil `lire` : un document entier ou une de ses sections, ou des lignes d'un tableau. */
import { registerAppTool } from '@modelcontextprotocol/ext-apps/server'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod'
import { FICHIERS, MIS_A_JOUR } from '../lib/contenu.js'
import { errorText, pied, tableMd, text } from '../lib/format.js'
import { norm } from '../lib/texte.js'
import { trouver } from '../lib/trouver.js'
import type { Document, Tableau } from '../lib/types.js'
import { AVEC_WIDGET, avecVue } from './widget.js'

const MAX_CARACTERES = 40_000

function lireSection(f: Document, section: string) {
  const n = norm(section)
  const i = [
    f.sections.findIndex((s) => norm(s.titre) === n),
    f.sections.findIndex((s) => norm(s.titre).includes(n)),
    f.sections.findIndex((s) => norm(s.fil).includes(n)),
  ].find((x) => x >= 0)
  if (i === undefined) {
    const titres = f.sections.filter((s) => s.niveau > 0).map((s) => `« ${s.titre} »`).join(', ')
    return errorText(`Pas de section « ${section} » dans ${f.chemin}. Sections : ${titres || '(aucune)'}.`)
  }
  const tete = f.sections[i]
  const fin = f.sections.findIndex((s, j) => j > i && s.niveau <= tete.niveau && s.niveau > 0)
  const morceau = f.sections.slice(i, fin < 0 ? undefined : fin)
  const corps = morceau.map((s) => `${s.niveau > 0 ? `${'#'.repeat(s.niveau)} ${s.titre}\n\n` : ''}${s.texte}`).join('\n\n')
  const ou = tete.ligne > 0 ? `, à partir de la ligne ${tete.ligne}` : ''
  return avecVue(`Fichier **${f.chemin}**, section « ${tete.fil} »${ou} :\n\n${corps}\n\n${pied(MIS_A_JOUR)}`, {
    vue: 'document', fichier: f.chemin, format: f.format, repere: `section « ${tete.fil} »${ou}`, markdown: corps, coupe: false,
  })
}

function lireDocument(f: Document, depuis?: number, nombre?: number) {
  if (depuis) {
    const n = nombre ?? 80
    const lignes = f.lignes.slice(depuis - 1, depuis - 1 + n)
    const repere = `lignes ${depuis} à ${depuis + lignes.length - 1} sur ${f.lignes.length}`
    return avecVue(`Fichier **${f.chemin}**, ${repere} :\n\n${lignes.join('\n')}\n\n${pied(MIS_A_JOUR)}`, {
      vue: 'document', fichier: f.chemin, format: f.format, repere, markdown: lignes.join('\n'), coupe: false,
    })
  }
  const tout = f.lignes.join('\n')
  const coupe = tout.length > MAX_CARACTERES
  const suite = coupe ? `\n\n[… document coupé à ${MAX_CARACTERES} caractères : lis la suite par section ou avec depuis_ligne]` : ''
  return avecVue(`Fichier **${f.chemin}** (${f.format}, ${f.lignes.length} lignes) :\n\n${tout.slice(0, MAX_CARACTERES)}${suite}\n\n${pied(MIS_A_JOUR)}`, {
    vue: 'document', fichier: f.chemin, format: f.format, repere: `document entier, ${f.lignes.length} lignes`, markdown: tout.slice(0, MAX_CARACTERES), coupe,
  })
}

function lireTableau(t: Tableau, depuis: number | undefined, nombre: number) {
  if (!t.lignes.length) return text(`Le tableau ${t.chemin} n'a aucune ligne de données.`)
  const debut = depuis ?? t.lignes[0].numero
  const choisies = t.lignes.filter((l) => l.numero >= debut).slice(0, nombre)
  if (!choisies.length) return errorText(`Aucune ligne à partir de ${debut} : le tableau va de ${t.lignes[0].numero} à ${t.lignes.at(-1)!.numero}.`)
  const reste = t.lignes.filter((l) => l.numero > choisies.at(-1)!.numero).length
  const entetes = [t.repere === 'ligne' ? 'Ligne' : 'Élément', ...t.colonnes]
  const rangs = choisies.map((l) => [String(l.numero), ...l.valeurs])
  const table = tableMd(entetes, rangs)
  const suite = reste ? `\n\n${reste} ligne(s) suivante(s) : relire avec depuis_ligne = ${choisies.at(-1)!.numero + 1}. Pour compter ou additionner, utilise filtrer_tableau.` : ''
  const alerte = t.avertissement ? `\n⚠ ${t.avertissement}\n` : ''
  const resume = `${t.lignes.length} ligne(s) de données, ${choisies.length} affichée(s)`
  return avecVue(`Tableau **${t.chemin}** — ${resume} :${alerte}\n\n${table}${suite}\n\n${pied(MIS_A_JOUR)}`, {
    vue: 'tableau', fichier: t.chemin, resume, avertissement: t.avertissement, lignes: { entetes, lignes: rangs, reste },
  })
}

export function registerLire(server: McpServer) {
  registerAppTool(
    server,
    'lire',
    {
      title: 'Lire un fichier',
      description:
        "Lit un fichier du connecteur. Un document (Markdown, texte, JSON) : en entier, ou une seule section avec le paramètre section (son titre, ou un morceau du titre). Un tableau (CSV, feuille Excel) : ses lignes, à partir de depuis_ligne (les numéros de ligne sont ceux du fichier, l'en-tête étant la ligne 1, comme dans Excel). Le nom du fichier est celui que donnent sommaire ou chercher ; une feuille Excel s'écrit « classeur.xlsx › Feuille ».",
      inputSchema: {
        fichier: z.string().min(1).describe('Nom du fichier, par exemple « procedure-achat.md » ou « fournisseurs »'),
        section: z.string().optional().describe("Document seulement : titre (ou morceau du titre) de la section à lire"),
        depuis_ligne: z.number().int().min(1).optional().describe('Numéro de la première ligne à lire'),
        nombre_lignes: z.number().int().min(1).max(200).default(50).describe('Tableau : nombre de lignes à rendre (50 par défaut)'),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
      _meta: AVEC_WIDGET,
    },
    async ({ fichier, section, depuis_ligne, nombre_lignes }) => {
      const r = trouver(fichier, FICHIERS)
      if ('erreur' in r) return errorText(r.erreur)
      const f = r.fichier
      if (f.sorte === 'tableau') return lireTableau(f, depuis_ligne, nombre_lignes)
      if (section) return lireSection(f, section)
      return lireDocument(f, depuis_ligne, depuis_ligne ? nombre_lignes : undefined)
    },
  )
}
