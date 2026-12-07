/**
 * Vérifications du widget (MCP Apps), appelées par test-mcp.mjs : la ressource ui:// est listée et lisible,
 * les quatre outils la désignent, et chaque outil rend une vue pour le widget en plus de son texte.
 */
const MIME = 'text/html;profile=mcp-app'

export async function testerWidget(client, check) {
  const { resources } = await client.listResources()
  const ui = resources.filter((r) => r.uri.startsWith('ui://'))
  check('widget : une ressource ui:// listée', ui.length === 1 && ui[0].mimeType === MIME, ui.map((r) => `${r.uri} (${r.mimeType})`).join(', '))
  if (!ui.length) return
  const uri = ui[0].uri

  const lu = await client.readResource({ uri })
  const html = lu.contents?.[0]?.text ?? ''
  check(
    'widget : page lisible, autonome, avec logo et couleurs',
    lu.contents?.[0]?.mimeType === MIME && /<script>/.test(html) && /data:image\//.test(html) && /--principal: #/.test(html) && !/<script[^>]+src=|<link[^>]+href=/.test(html),
    `${Math.round(html.length / 1024)} Ko`,
  )
  const ancienne = await client.readResource({ uri: 'ui://connecteur/reponse-0000000000.html' }).catch(() => null)
  check('widget : une ancienne adresse sert la version actuelle', ancienne?.contents?.[0]?.text === html)

  const { tools } = await client.listTools()
  const lies = tools.filter((t) => t._meta?.ui?.resourceUri === uri)
  check('widget : tous les outils le désignent', lies.length === tools.length && lies.length >= 4, lies.map((t) => t.name).join(', '))

  const CAS = [
    ['sommaire', {}, (v) => v.vue === 'sommaire' && v.fichiers.length === 6],
    ['chercher', { requete: 'seuils validation' }, (v) => v.vue === 'chercher' && v.passages.length > 0 && v.mots.includes('seuil')],
    ['filtrer_tableau', { fichier: 'fournisseurs', grouper_par: 'categorie', agregats: [{ fonction: 'somme', colonne: 'achats_2025_eur' }] }, (v) => v.vue === 'tableau' && v.groupes?.lignes.length > 3 && /3 571 186,45/.test(v.groupes.ensemble)],
    ['lire', { fichier: 'procedure-achat.md', section: 'seuils' }, (v) => v.vue === 'document' && /100 000 €/.test(v.markdown)],
  ]
  for (const [name, args, ok] of CAS) {
    const r = await client.callTool({ name, arguments: args })
    const v = r.structuredContent
    check(`widget : vue de ${name}`, !!v && v.connecteur === 'Achats Exemplia (exemple fictif)' && !!v.mis_a_jour && ok(v), v ? `vue ${v.vue}` : 'aucune vue')
  }
}
