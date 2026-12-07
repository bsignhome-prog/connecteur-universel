/**
 * Lire une cellule comme un nombre ou une date, à la belge : « 1 234,50 € », « 96,5 % », « 1.234.567 »,
 * « 15/03/2026 » ou « 2026-03-15 ». Et rendre un nombre lisible : « 1 234,5 ».
 */

/** Un nombre, ou null si la cellule n'en est pas un. */
export function nombre(brut: string): number | null {
  let s = brut.trim().replace(/[\s\u00a0\u202f]/g, '').replace(/[€$£%]/g, '').replace(/^(EUR|USD)|(EUR|USD)$/i, '')
  if (!s || !/^[-+]?[\d.,]+$/.test(s) || !/\d/.test(s)) return null
  const virgules = (s.match(/,/g) ?? []).length
  const points = (s.match(/\./g) ?? []).length
  if (virgules && points) {
    // Le dernier signe est la décimale : « 1.234,50 » ou « 1,234.50 ».
    s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '')
  } else if (virgules > 1) s = s.replace(/,/g, '')
  else if (virgules === 1) s = s.replace(',', '.')
  else if (points > 1) s = s.replace(/\./g, '')
  const n = Number(s)
  return Number.isFinite(n) ? n : null
}

/** Une date (en millisecondes), ou null : « 2026-03-15 », « 15/03/2026 », « 15-03-2026 », « 15.03.2026 ». */
export function date(brut: string): number | null {
  const s = brut.trim()
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ].*)?$/)
  if (m) return Date.UTC(+m[1], +m[2] - 1, +m[3])
  m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/)
  if (m) return Date.UTC(+m[3], +m[2] - 1, +m[1])
  return null
}

const FORMAT = new Intl.NumberFormat('fr-BE', { maximumFractionDigits: 2 })

/** « 1 234,5 » (espaces normales, plus simples à recopier qu'une espace fine). */
export function formaterNombre(n: number): string {
  return FORMAT.format(n).replace(/[\u00a0\u202f]/g, ' ')
}

export function formaterDate(ms: number): string {
  const d = new Date(ms)
  const p = (x: number) => String(x).padStart(2, '0')
  return `${p(d.getUTCDate())}/${p(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`
}
