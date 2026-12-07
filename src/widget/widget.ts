/**
 * Le widget du connecteur (MCP Apps) : Claude l'affiche dans le chat avec la réponse d'un outil.
 * Il reçoit la « vue » (structuredContent) et la met en forme aux couleurs de theme/theme.json.
 * Autonome : rien n'est chargé d'Internet, les liens sont ouverts par Claude.
 * Compilé en une page HTML par scripts/generer-widget.mjs.
 */
import { App } from '@modelcontextprotocol/ext-apps'
import type { Vue } from '../lib/vues.js'
import { brancher, el, entete, pied, pluriel, THEME } from './dom.js'
import { rendreChercher, rendreDocument, rendreSommaire, rendreTableau } from './rendus.js'

// autoResize : le widget mesure sa hauteur et prévient Claude, aussi quand un document se déplie.
const app = new App({ name: THEME.nom_affiche || THEME.nom_connecteur || 'Connecteur', version: '1.0.0' }, {}, { autoResize: true })
brancher(app)
const contenu = document.getElementById('contenu')!
const attente = document.getElementById('attente')!

function sousTitre(v: Vue): string {
  switch (v.vue) {
    case 'sommaire': return `${pluriel(v.fichiers.length, 'source')} · mises à jour le ${v.mis_a_jour}`
    case 'chercher': return `Recherche « ${v.requete} » · ${pluriel(v.total, 'passage')}`
    case 'tableau': return v.fichier
    case 'document': return `${v.fichier} · ${v.repere}`
  }
}

function afficher(v: Vue | undefined, texte: string) {
  contenu.replaceChildren()
  if (v?.vue) {
    entete(v.connecteur, sousTitre(v))
    if (v.vue === 'sommaire') rendreSommaire(v, contenu)
    else if (v.vue === 'chercher') rendreChercher(v, contenu)
    else if (v.vue === 'tableau') rendreTableau(v, contenu)
    else rendreDocument(v, contenu)
  } else {
    // Une erreur (fichier ou colonne introuvable…) : Claude l'explique dans la conversation.
    entete('', 'Pas de résultat à afficher')
    contenu.append(el('p', 'bandeau', texte.split('\n')[0] || 'La réponse est dans la conversation.'))
  }
  pied(v?.mis_a_jour)
  attente.hidden = true
  contenu.hidden = false
}

entete('', '')
app.ontoolresult = (r) => {
  const t = r.content?.find((c: { type: string }) => c.type === 'text')
  afficher(r.structuredContent as Vue | undefined, t && 'text' in t ? String(t.text) : '')
}
app.connect().catch(() => {
  attente.textContent = 'Ce widget s’affiche dans Claude, avec la réponse du connecteur.'
})
