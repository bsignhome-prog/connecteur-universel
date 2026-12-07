/**
 * Les nombres affichés par le widget : une colonne de montants (nom en eur, €, montant, prix, total, somme,
 * ou une valeur avec décimales) s'affiche avec 2 décimales, à la belge (« 221 980,50 »). Les comptes restent entiers.
 * Affichage seulement : le texte rendu à Claude garde les valeurs telles quelles.
 */

/** Un nombre écrit à la belge, éventuellement suivi de %, € ou EUR. */
export const NOMBRE = /^[-+]?\d[\d\s  ]*([.,]\d+)?\s?(%|€|EUR)?$/
const MONTANT = /eur|€|montant|prix|total|somme/i
const a2Decimales = (v: string) => /[.,]\d+\s?(%|€|EUR)?$/.test(v.trim())

/** Faut-il deux décimales pour cette colonne (ou ce chiffre clé), vu son nom et ses valeurs ? */
export function enMontant(nom: string, valeurs: string[]): boolean {
  const vals = valeurs.map((v) => v.trim()).filter(Boolean)
  if (!vals.length || !vals.every((v) => NOMBRE.test(v))) return false
  return MONTANT.test(nom) || vals.some(a2Decimales)
}

/** « 221 980,5 » → « 221 980,50 » (les décimales au-delà de deux sont gardées). Une valeur non numérique est rendue telle quelle. */
export function deuxDecimales(v: string): string {
  const t = v.trim()
  const m = t.match(NOMBRE)
  if (!m) return v
  const suffixe = m[2] ?? ''
  const brut = t.slice(0, t.length - suffixe.length).replace(/[\s  ]/g, '').replace(',', '.')
  const n = Number(brut)
  if (!Number.isFinite(n)) return v
  const dec = Math.max(2, (brut.split('.')[1] ?? '').length)
  const f = new Intl.NumberFormat('fr-BE', { minimumFractionDigits: 2, maximumFractionDigits: dec }).format(n).replace(/ /g, ' ')
  return suffixe ? `${f}${suffixe === '%' ? ' %' : ` ${suffixe}`}` : f
}

/** Un chiffre clé (« Somme de « achats_2025_eur » », « 1 793 953,8 ») : deux décimales si c'est un montant. */
export const chiffre = (libelle: string, valeur: string) => (enMontant(libelle, [valeur]) ? deuxDecimales(valeur) : valeur)

/** « Somme de « x » : 3 571 186,45 · Nombre de lignes : 25 » : chaque valeur mise en forme. */
export function ensemble(texte: string): string {
  return texte
    .split(' · ')
    .map((morceau) => {
      const i = morceau.lastIndexOf(' : ')
      return i > 0 ? `${morceau.slice(0, i)} : ${chiffre(morceau.slice(0, i), morceau.slice(i + 3))}` : morceau
    })
    .join(' · ')
}
