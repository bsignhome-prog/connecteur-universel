/**
 * Recherche plein texte, pensée pour des questions en français : sans accents ni majuscules,
 * sans mots vides, par début de mot (« négocier » trouve « négociation »).
 */

const MOTS_VIDES = new Set(
  `le la les l de des du d un une et ou en a au aux pour par sur avec sans qui que quoi quel quelle quels quelles
  est sont il elle on y ce cet cette ces se sa son ses leur leurs mon ma mes nous vous ils elles dans entre chez
  plus moins tres bien comment quand combien pourquoi me te moi je tu s n ne pas tout tous toute toutes
  the of and or to in for on with is are`.split(/\s+/),
)

/** Minuscules, sans accents, ponctuation remplacée par des espaces. */
export function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’'`]/g, ' ')
    .replace(/[^a-z0-9%€\s.,-]/g, ' ')
    .replace(/(?<!\d)[.,]|[.,](?!\d)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Racine grossière : pluriel retiré, six lettres au plus. */
function racine(mot: string): string {
  const m = mot.length > 4 ? mot.replace(/(s|x)$/, '') : mot
  return m.length > 6 ? m.slice(0, 6) : m
}

/** Les racines des mots porteurs de sens de la requête (huit au plus). */
export function racines(requete: string): string[] {
  const mots = norm(requete)
    .split(/[\s-]+/)
    .filter((w) => w.length >= 2 && !MOTS_VIDES.has(w))
  return [...new Set(mots.map(racine))].slice(0, 8)
}

const echapper = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Le mot apparaît-il dans le texte normalisé ? Mot entier s'il est court (« IA », « TVA »), début de mot sinon. */
export function contient(texteNorm: string, r: string): boolean {
  const re = r.length <= 3 ? new RegExp(`(^|[\\s-])${echapper(r)}($|[\\s-])`) : new RegExp(`(^|[\\s-])${echapper(r)}`)
  return re.test(texteNorm)
}

export interface Note {
  trouves: number
  score: number
}

/**
 * Note d'un passage : combien de mots de la requête il contient, pondérés (2 dans un titre, 1 dans le texte),
 * plus un bonus si la requête entière y figure telle quelle.
 */
export function noter(titreNorm: string, texteNorm: string, rs: string[], requeteNorm: string): Note {
  let trouves = 0
  let score = 0
  for (const r of rs) {
    if (contient(titreNorm, r)) {
      trouves++
      score += 2
    } else if (contient(texteNorm, r)) {
      trouves++
      score += 1
    }
  }
  if (trouves > 0 && requeteNorm.length > 3 && texteNorm.includes(requeteNorm)) score += 3
  return { trouves, score }
}

/** Un extrait lisible : le passage entier s'il est court, sinon une fenêtre autour du premier mot trouvé. */
export function extrait(texte: string, rs: string[], max = 360): string {
  const propre = texte.replace(/\s+/g, ' ').trim()
  if (propre.length <= max) return propre
  const n = norm(propre)
  let pos = -1
  for (const r of rs) {
    const i = n.search(new RegExp(`(^|[\\s-])${echapper(r)}`))
    if (i >= 0 && (pos < 0 || i < pos)) pos = i
  }
  // La normalisation garde à peu près les positions : un décalage de quelques caractères est sans conséquence.
  const debut = Math.max(0, Math.min(pos - 80, propre.length - max))
  const morceau = propre.slice(debut, debut + max)
  return `${debut > 0 ? '…' : ''}${morceau}${debut + max < propre.length ? '…' : ''}`
}
