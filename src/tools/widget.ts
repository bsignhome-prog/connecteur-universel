/**
 * Le widget (MCP Apps) : une page HTML autonome que Claude affiche dans le chat à côté de la réponse.
 * Elle est fabriquée au build par scripts/generer-widget.mjs (couleurs et logo de theme/) et embarquée ici.
 * Les quatre outils la désignent par son adresse ui:// ; leur texte pour Claude ne change pas.
 */
import { registerAppResource, RESOURCE_MIME_TYPE } from '@modelcontextprotocol/ext-apps/server'
import { ResourceTemplate, type McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import widget from '../generated/widget.json' with { type: 'json' }
import { CONNECTEUR, MIS_A_JOUR } from '../lib/contenu.js'
import { text } from '../lib/format.js'
import type { Vue, VuePropre } from '../lib/vues.js'

/** L'adresse du widget : elle change avec les couleurs ou le logo (Claude garde en cache par adresse). */
export const WIDGET_URI = widget.uri
export const AVEC_WIDGET = { ui: { resourceUri: WIDGET_URI } }

const lire = (uri: string) => ({
  contents: [{ uri, mimeType: RESOURCE_MIME_TYPE, text: widget.html, _meta: { ui: { prefersBorder: true } } }],
})

export function registerWidget(server: McpServer) {
  registerAppResource(
    server,
    `${CONNECTEUR.nom} (affichage des réponses)`,
    WIDGET_URI,
    { description: 'Affiche les réponses du connecteur dans le chat : fichiers, extraits trouvés, tableaux et totaux, documents.' },
    async () => lire(WIDGET_URI),
  )
  // Une conversation ouverte avant un changement de couleurs demande l'ancienne adresse : on sert la version actuelle.
  server.registerResource(
    'affichage-versions-precedentes',
    new ResourceTemplate('ui://connecteur/reponse-{version}.html', { list: undefined }),
    { mimeType: RESOURCE_MIME_TYPE },
    async (uri) => lire(uri.href),
  )
}

/** Le résultat d'un outil : le texte pour Claude (inchangé) et la vue pour le widget. */
export function avecVue(texte: string, vue: VuePropre) {
  const complete = { ...vue, connecteur: CONNECTEUR.nom, mis_a_jour: MIS_A_JOUR } as Vue
  return { ...text(texte), structuredContent: complete as unknown as Record<string, unknown> }
}
