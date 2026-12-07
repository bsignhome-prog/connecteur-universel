/** Outil `chercher` : recherche plein texte dans tous les fichiers, avec le fichier et le repère de chaque extrait. */
import { registerAppTool } from '@modelcontextprotocol/ext-apps/server'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod'
import { FICHIERS, MIS_A_JOUR } from '../lib/contenu.js'
import { errorText, pied } from '../lib/format.js'
import { paragraphes } from '../lib/markdown.js'
import { extrait, noter, norm, racines } from '../lib/texte.js'
import { trouver } from '../lib/trouver.js'
import type { Fichier } from '../lib/types.js'
import type { PassageVue } from '../lib/vues.js'
import { AVEC_WIDGET, avecVue } from './widget.js'

interface Passage {
  fichier: string
  repere: string
  titre: string
  /** Le texte noté (pour un tableau : les valeurs seules, pas les noms de colonnes répétés à chaque ligne). */
  texte: string
  /** Le texte montré (pour un tableau : « colonne : valeur »). */
  affichage: string
}

/** Les passages d'un fichier : un paragraphe d'une section, ou une ligne d'un tableau. */
function passages(f: Fichier): Passage[] {
  if (f.sorte === 'tableau') {
    return f.lignes.map((l) => ({
      fichier: f.chemin,
      repere: `${f.repere} ${l.numero}`,
      titre: '',
      texte: l.valeurs.join(' · '),
      affichage: l.valeurs.map((v, i) => (v ? `${f.colonnes[i]} : ${v}` : '')).filter(Boolean).join(' · '),
    }))
  }
  return f.sections.flatMap((s) => {
    const ou = s.ligne > 0 ? `section « ${s.fil} », ligne ${s.ligne}` : `clé « ${s.fil} »`
    const blocs = paragraphes(s.texte)
    return (blocs.length ? blocs : ['']).map((b) => ({ fichier: f.chemin, repere: ou, titre: s.fil, texte: b, affichage: b || s.fil }))
  })
}

export function registerChercher(server: McpServer) {
  registerAppTool(
    server,
    'chercher',
    {
      title: 'Chercher dans les fichiers',
      description:
        "Recherche par mots-clés dans tous les fichiers (documents, tableaux, feuilles Excel). Rend les extraits les plus pertinents avec, pour chacun, le fichier source et le repère : la section d'un document, ou le numéro de ligne d'un tableau (le même que dans Excel). Accents et majuscules ne comptent pas, le début d'un mot suffit (« négoci » trouve « négociation »). Donne quelques mots simples, pas une phrase. Pour compter, additionner ou classer des lignes, utilise plutôt filtrer_tableau.",
      inputSchema: {
        requete: z.string().min(2).max(200).describe('Quelques mots-clés, par exemple « délai de paiement » ou « Incoterm DAP »'),
        fichier: z.string().optional().describe('Facultatif : limiter la recherche à un fichier (nom donné par sommaire)'),
        nombre: z.number().int().min(1).max(25).default(8).describe("Nombre maximum d'extraits"),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
      _meta: AVEC_WIDGET,
    },
    async ({ requete, fichier, nombre }) => {
      const rs = racines(requete)
      if (!rs.length) return errorText('Donne au moins un mot qui porte le sens (un sujet, un nom, un code).')
      let liste = FICHIERS
      if (fichier) {
        const r = trouver(fichier, FICHIERS)
        if ('erreur' in r) return errorText(r.erreur)
        liste = [r.fichier]
      }
      const rn = norm(requete)
      const notes = liste
        .flatMap(passages)
        .map((p) => ({ p, n: noter(norm(p.titre), norm(p.texte), rs, rn) }))
        .filter((x) => x.n.trouves > 0)
      const vue = { vue: 'chercher' as const, requete, mots: rs, total: 0, partiel: false, passages: [] as PassageVue[] }
      if (!notes.length) {
        return avecVue(
          `Aucun passage ne contient « ${requete} » dans les fichiers du connecteur. L'information n'y figure probablement pas : dis-le à l'utilisateur, sans la compléter de mémoire. (On peut aussi réessayer avec un synonyme.)\n\n${pied(MIS_A_JOUR)}`,
          vue,
        )
      }
      const maxT = Math.max(...notes.map((x) => x.n.trouves))
      const retenus = notes
        .filter((x) => x.n.trouves === maxT || (maxT >= 3 && x.n.trouves >= maxT - 1))
        .sort((a, b) => b.n.trouves - a.n.trouves || b.n.score - a.n.score)
      const affiches = retenus.slice(0, nombre)
      const partiel = maxT < rs.length ? `\nAucun passage ne contient tous les mots de la recherche : résultats partiels, à vérifier.` : ''
      const vus = affiches.map(({ p }) => ({ fichier: p.fichier, repere: p.repere, extrait: extrait(p.affichage, rs, 480) }))
      const corps = vus.map((p) => `- **${p.fichier}**, ${p.repere}\n   ${p.extrait}`).join('\n')
      return avecVue(
        `# ${retenus.length} passage(s) pour « ${requete} »${retenus.length > affiches.length ? ` (${affiches.length} affichés)` : ''}${partiel}\n\n${corps}\n\nPour le passage complet : lire (fichier et section, ou lignes).\n${pied(MIS_A_JOUR)}`,
        { ...vue, total: retenus.length, partiel: maxT < rs.length, passages: vus },
      )
    },
  )
}
