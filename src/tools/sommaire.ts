/** Outil `sommaire` : ce que contient le connecteur, fichier par fichier (et feuille par feuille). */
import { registerAppTool } from '@modelcontextprotocol/ext-apps/server'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { CONNECTEUR, FICHIERS, IGNORES, MIS_A_JOUR } from '../lib/contenu.js'
import type { Fichier } from '../lib/types.js'
import type { FicheVue } from '../lib/vues.js'
import { AVEC_WIDGET, avecVue } from './widget.js'

function fiche(f: Fichier): string {
  const tete = `- **${f.chemin}** (${f.format}) — ${f.titre}`
  if (f.sorte === 'tableau') {
    const alerte = f.avertissement ? `\n   ⚠ ${f.avertissement}` : ''
    return `${tete}\n   ${f.description}${alerte}`
  }
  const titres = f.sections.filter((s) => s.niveau >= 1 && s.niveau <= 2).map((s) => s.titre)
  const plan = titres.length ? `\n   Sections : ${titres.slice(0, 15).join(' · ')}${titres.length > 15 ? ' …' : ''}` : ''
  return `${tete}, ${f.lignes.length} lignes\n   ${f.description || '(pas de description)'}${plan}`
}

function ficheVue(f: Fichier): FicheVue {
  const commun = { chemin: f.chemin, format: f.format, sorte: f.sorte, titre: f.titre }
  if (f.sorte === 'tableau') {
    const detail = `${f.lignes.length} ligne${f.lignes.length > 1 ? 's' : ''} · ${f.colonnes.length} colonne${f.colonnes.length > 1 ? 's' : ''}`
    const description = `Colonnes : ${f.colonnes.slice(0, 12).join(', ')}${f.colonnes.length > 12 ? ', …' : ''}`
    return { ...commun, description, detail, avertissement: f.avertissement }
  }
  const n = f.sections.filter((s) => s.niveau > 0).length
  return { ...commun, description: f.description, detail: n ? `${n} section${n > 1 ? 's' : ''}` : `${f.lignes.length} lignes` }
}

export function registerSommaire(server: McpServer) {
  registerAppTool(
    server,
    'sommaire',
    {
      title: 'Sommaire des fichiers',
      description:
        "Liste tous les fichiers du connecteur : leur nom, leur type (document, tableau CSV, feuille Excel, JSON), une ligne de description, les sections d'un document, les colonnes et le nombre de lignes d'un tableau, et un avertissement si un tableau risque d'être mal compris. À appeler en premier quand tu ne sais pas où se trouve une information, ou quand on demande « que contient ce connecteur ? ».",
      inputSchema: {},
      annotations: { readOnlyHint: true, openWorldHint: false },
      _meta: AVEC_WIDGET,
    },
    async () => {
      const corps = FICHIERS.map(fiche).join('\n')
      const ignores = IGNORES.length
        ? `\n\nFichiers présents mais non lus : ${IGNORES.map((i) => `${i.chemin} (${i.raison})`).join(' ; ')}.`
        : ''
      return avecVue(
        `# ${CONNECTEUR.nom}\n${CONNECTEUR.description}\n\n${FICHIERS.length} source(s), mises à jour le ${MIS_A_JOUR} :\n\n${corps || '(aucun fichier dans donnees/)'}${ignores}`,
        { vue: 'sommaire', description: CONNECTEUR.description, fichiers: FICHIERS.map(ficheVue), ignores: IGNORES },
      )
    },
  )
}
