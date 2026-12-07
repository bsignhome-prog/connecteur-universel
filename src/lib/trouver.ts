/**
 * Retrouver le fichier (ou la feuille Excel) que Claude désigne : nom complet, sans extension,
 * titre, ou morceau de nom, sans tenir compte des accents ni des majuscules. Si plusieurs
 * correspondent (un classeur à plusieurs feuilles), on le dit plutôt que de choisir au hasard.
 */
import { norm } from './texte.js'
import type { Fichier } from './types.js'

const cle = (s: string) => norm(s.replace(/\.(md|markdown|txt|csv|json|xlsx|xlsm)\b/gi, ''))

export function listeFichiers(liste: Fichier[]): string {
  return liste.map((f) => `« ${f.chemin} »`).join(', ') || '(aucun fichier)'
}

export function trouver<T extends Fichier>(nom: string, liste: T[]): { fichier: T } | { erreur: string } {
  // « classeur › Feuille » (ou « classeur > Feuille ») : chaque partie est cherchée de son côté.
  const parties = nom.split(/\s*[›>]\s*/)
  if (parties.length === 2 && parties[0] && parties[1]) {
    const [c, fe] = parties.map(cle)
    const feuilles = liste.filter((f) => f.chemin.includes(' › ') && cle(f.chemin.split(' › ')[0]).includes(c))
    const choix = feuilles.filter((f) => cle(f.chemin.split(' › ')[1]) === fe)
    const proches = choix.length ? choix : feuilles.filter((f) => cle(f.chemin.split(' › ')[1]).includes(fe))
    if (proches.length === 1) return { fichier: proches[0] }
  }
  const n = cle(nom.trim().replace(/^donnees\//, ''))
  const exacts = liste.filter((f) => cle(f.chemin) === n || cle(f.chemin.split('/').pop()!) === n || norm(f.titre) === n)
  if (exacts.length === 1) return { fichier: exacts[0] }
  const candidats = exacts.length ? exacts : liste.filter((f) => cle(f.chemin).includes(n) || norm(f.titre).includes(n))
  if (candidats.length === 1) return { fichier: candidats[0] }
  if (candidats.length > 1) {
    return { erreur: `« ${nom} » correspond à plusieurs fichiers ou feuilles : ${listeFichiers(candidats)}. Redemande avec le nom complet.` }
  }
  return { erreur: `Aucun fichier ne correspond à « ${nom} ». Disponibles : ${listeFichiers(liste)}.` }
}
