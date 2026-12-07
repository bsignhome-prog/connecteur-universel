/**
 * Lecture d'un classeur Excel au build (SheetJS). Chaque feuille non vide devient une grille de textes
 * dont l'index 0 est la ligne 1 d'Excel : les numéros de ligne cités par le connecteur sont ceux d'Excel.
 *
 * Valeurs : la valeur réelle de la cellule (le résultat d'une formule), pas son affichage.
 * Dates → « 2026-03-15 » ; pourcentages → « 96,5 % » ; nombres → « 1234.5 » (sans séparateur de milliers).
 */
import * as XLSX from 'xlsx/xlsx.mjs'

function texteCellule(c) {
  if (!c || c.v === undefined || c.v === null) return ''
  if (c.t === 'd' && c.v instanceof Date) return c.v.toISOString().slice(0, 10)
  if (c.t === 'n') {
    if (c.z && String(c.z).includes('%')) return `${String(Math.round(c.v * 10000) / 100).replace('.', ',')} %`
    return String(Math.round(c.v * 1e6) / 1e6)
  }
  if (c.t === 'b') return c.v ? 'VRAI' : 'FAUX'
  if (c.t === 'e') return c.w ?? '#ERREUR'
  return String(c.v).replace(/\r\n?/g, '\n').trim()
}

/** @returns {{ nom: string, lignes: string[][], fusions: string[] }[]} */
export function lireClasseur(buffer) {
  const wb = XLSX.read(buffer, { type: 'buffer', cellDates: true, cellFormula: false, cellStyles: false })
  const feuilles = []
  for (const nom of wb.SheetNames) {
    const ws = wb.Sheets[nom]
    if (!ws || !ws['!ref']) continue
    const plage = XLSX.utils.decode_range(ws['!ref'])
    const lignes = []
    for (let r = 0; r <= plage.e.r; r++) {
      const ligne = []
      for (let c = 0; c <= plage.e.c; c++) ligne.push(r < plage.s.r || c < plage.s.c ? '' : texteCellule(ws[XLSX.utils.encode_cell({ r, c })]))
      lignes.push(ligne)
    }
    while (lignes.length && lignes[lignes.length - 1].every((v) => v === '')) lignes.pop()
    if (!lignes.length) continue
    const fusions = (ws['!merges'] ?? []).map((m) => XLSX.utils.encode_range(m))
    feuilles.push({ nom, lignes, fusions })
  }
  return feuilles
}
