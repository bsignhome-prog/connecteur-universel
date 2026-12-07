/**
 * Le serveur MCP : quatre outils génériques en lecture seule sur les fichiers de donnees/,
 * et le widget qui affiche leurs réponses dans Claude (couleurs et logo : dossier theme/).
 * Nom, description et règles viennent de connecteur.md. Sans état : une instance par requête HTTP.
 */
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { CONNECTEUR, FICHIERS, MIS_A_JOUR } from './lib/contenu.js'
import { norm } from './lib/texte.js'
import { registerChercher } from './tools/chercher.js'
import { registerFiltrerTableau } from './tools/filtrer-tableau.js'
import { registerLire } from './tools/lire.js'
import { registerSommaire } from './tools/sommaire.js'
import { registerWidget } from './tools/widget.js'

export const SERVER_VERSION = '1.0.0'
export const TOOLS = ['sommaire', 'chercher', 'lire', 'filtrer_tableau']

/** Nom technique du serveur : « Achats Exemplia » → « achats-exemplia ». */
export const SERVER_NAME = norm(CONNECTEUR.nom).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'connecteur'

function instructions(): string {
  const liste = FICHIERS.slice(0, 30)
    .map((f) => `- ${f.chemin} : ${f.titre}`)
    .join('\n')
  const plus = FICHIERS.length > 30 ? `\n- … et ${FICHIERS.length - 30} autre(s), voir sommaire` : ''
  return `Tu as accès au connecteur « ${CONNECTEUR.nom} » : ${CONNECTEUR.description}
Ses informations viennent uniquement de ces fichiers, mis à jour le ${MIS_A_JOUR} :
${liste || '- (aucun fichier pour l’instant)'}${plus}

${CONNECTEUR.consignes}

Comment utiliser les outils :
- Tu ne sais pas où se trouve l'information, ou on demande ce que contient le connecteur → sommaire.
- Une question sur le contenu → chercher (quelques mots-clés), puis lire pour le passage complet ou une section.
- Un compte, un total, une moyenne, un minimum, un maximum, un classement ou une liste filtrée sur un tableau → filtrer_tableau. Ne calcule jamais toi-même à partir de quelques lignes vues.
- Si sommaire signale qu'un tableau risque d'être mal compris (sous-totaux, en-têtes en double…), tiens-en compte et dis-le à l'utilisateur.
- Chaque résultat donne le fichier et un repère (section, ou numéro de ligne comme dans Excel) : cite-les.`
}

export function buildServer(): McpServer {
  const server = new McpServer({ name: SERVER_NAME, version: SERVER_VERSION, title: CONNECTEUR.nom }, { instructions: instructions() })
  registerSommaire(server)
  registerChercher(server)
  registerLire(server)
  registerFiltrerTableau(server)
  registerWidget(server)
  return server
}
