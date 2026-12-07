/** Le rendu de chaque vue : sommaire (cartes), chercher (extraits surlignés), tableau (chiffres et lignes), document. */
import type { VueChercher, VueDocument, VueSommaire, VueTableau } from '../lib/vues.js'
import { el, MAX_LIGNES, pluriel, tableau } from './dom.js'
import { markdown } from './markdown.js'
import { chiffre, ensemble } from './nombres.js'

export function rendreSommaire(v: VueSommaire, cible: HTMLElement) {
  if (v.description) cible.append(el('p', 'intro', v.description))
  if (!v.fichiers.length) cible.append(el('p', 'vide', 'Aucun fichier dans le dossier donnees pour l’instant.'))
  const grille = el('div', 'fichiers')
  for (const f of v.fichiers) {
    const carte = el('article', `fichier ${f.sorte}`)
    const haut = el('div', 'haut')
    haut.append(el('span', `pastille ${f.sorte}`, f.format), el('span', 'detail', f.detail))
    carte.append(haut, el('h3', '', f.titre), el('span', 'chemin mono', f.chemin))
    if (f.description) carte.append(el('p', 'desc', f.description))
    if (f.avertissement) carte.append(el('p', 'avis', `⚠ ${f.avertissement}`))
    grille.append(carte)
  }
  cible.append(grille)
  if (v.ignores.length) cible.append(el('p', 'note', `Non lus : ${v.ignores.map((i) => `${i.chemin} (${i.raison})`).join(' ; ')}.`))
}

const sansAccents = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

/** Le texte, avec les mots cherchés surlignés (même règle que le serveur : début de mot, mot entier si court). */
function surligner(texte: string, mots: string[]): (Node | string)[] {
  return texte.split(/([\p{L}\p{N}%€]+)/u).map((morceau, i) => {
    if (i % 2 === 0) return morceau
    const n = sansAccents(morceau)
    return mots.some((m) => (m.length <= 3 ? n === m : n.startsWith(m))) ? el('mark', '', morceau) : morceau
  })
}

export function rendreChercher(v: VueChercher, cible: HTMLElement) {
  if (!v.passages.length) {
    cible.append(el('p', 'bandeau', `Aucun passage ne contient « ${v.requete} ». L’information n’est probablement pas dans les fichiers.`))
    return
  }
  if (v.partiel) cible.append(el('p', 'avis', 'Aucun passage ne contient tous les mots de la recherche : résultats partiels, à vérifier.'))
  const liste = el('div', 'passages')
  for (const p of v.passages) {
    const bloc = el('article', 'passage')
    const source = el('div', 'source')
    source.append(el('span', 'fichier-nom', p.fichier), el('span', 'repere', p.repere))
    bloc.append(source)
    // Une ligne de tableau entière (« colonne : valeur · … ») : une valeur par colonne.
    const ligneEntiere = /^(ligne|élément) \d+$/.test(p.repere) && !/^…|…$/.test(p.extrait)
    if (ligneEntiere) {
      const d = el('p', 'cellules')
      for (const paire of p.extrait.split(' · ')) {
        const k = paire.indexOf(' : ')
        const s = el('span')
        if (k > 0) s.append(el('b', '', paire.slice(0, k)))
        s.append(...surligner(k > 0 ? paire.slice(k + 3) : paire, v.mots))
        d.append(s)
      }
      bloc.append(d)
    } else {
      const t = el('p')
      t.append(...surligner(p.extrait, v.mots))
      bloc.append(t)
    }
    liste.append(bloc)
  }
  cible.append(liste)
  if (v.total > v.passages.length) cible.append(el('p', 'note', `${v.passages.length} passages affichés sur ${v.total}.`))
}

export function rendreTableau(v: VueTableau, cible: HTMLElement) {
  cible.append(el('p', 'bandeau', v.resume))
  if (v.avertissement) cible.append(el('p', 'avis', `⚠ ${v.avertissement}`))
  if (v.chiffres?.length) {
    const g = el('div', 'chiffres')
    for (const c of v.chiffres) {
      const d = el('div', 'chiffre')
      d.append(el('div', 'libelle', c.libelle), el('div', 'valeur', chiffre(c.libelle, c.valeur)))
      g.append(d)
    }
    cible.append(g)
  }
  if (v.groupes) {
    const reste = v.groupes.reste + Math.max(0, v.groupes.lignes.length - MAX_LIGNES)
    cible.append(tableau(v.groupes.entetes, v.groupes.lignes.slice(0, MAX_LIGNES), false))
    if (reste) cible.append(el('p', 'note', `${pluriel(reste, 'autre groupe')} non affiché${reste > 1 ? 's' : ''}.`))
    cible.append(el('p', 'ensemble', `Ensemble : ${ensemble(v.groupes.ensemble)}`))
  }
  if (v.lignes) {
    if (v.chiffres || v.groupes) cible.append(el('h2', 'partie', 'Les lignes concernées'))
    const reste = v.lignes.reste + Math.max(0, v.lignes.lignes.length - MAX_LIGNES)
    cible.append(tableau(v.lignes.entetes, v.lignes.lignes.slice(0, MAX_LIGNES), true))
    if (reste) cible.append(el('p', 'note', `${pluriel(reste, 'autre ligne')} non affichée${reste > 1 ? 's' : ''}.`))
  }
  if (!v.lignes && !v.chiffres?.length && !v.groupes) cible.append(el('p', 'vide', 'Aucune ligne ne correspond.'))
  if (v.notes?.length) cible.append(el('p', 'note', `À noter : ${v.notes.join(' ; ')}.`))
}

export function rendreDocument(v: VueDocument, cible: HTMLElement) {
  const doc = el('div', 'doc')
  doc.append(...markdown(v.markdown))
  cible.append(doc)
  if (v.coupe) cible.append(el('p', 'note', 'Document long : seul le début est affiché ici.'))
  // Un long document est replié ; un bouton le déplie (la hauteur du widget suit).
  requestAnimationFrame(() => {
    if (doc.scrollHeight < 560) return
    doc.classList.add('replie')
    const b = el('button', 'deplier', 'Lire tout le document')
    b.type = 'button'
    b.addEventListener('click', () => {
      const replie = doc.classList.toggle('replie')
      b.textContent = replie ? 'Lire tout le document' : 'Replier'
    })
    doc.after(b)
  })
}
