/** Mise en forme des réponses des outils : du Markdown court, avec la source de chaque élément. */

export function text(value: string) {
  return { content: [{ type: 'text' as const, text: value }] }
}

export function errorText(value: string) {
  return { content: [{ type: 'text' as const, text: value }], isError: true }
}

const cellule = (s: string) => s.replace(/\|/g, '\\|').replace(/\n+/g, ' ')

/** Un tableau Markdown. */
export function tableMd(entetes: string[], lignes: string[][]): string {
  const tete = `| ${entetes.map(cellule).join(' | ')} |`
  const sep = `| ${entetes.map(() => '---').join(' | ')} |`
  return [tete, sep, ...lignes.map((l) => `| ${l.map(cellule).join(' | ')} |`)].join('\n')
}

/** Le rappel en fin de réponse : d'où viennent les données. */
export function pied(maj: string): string {
  return `Source : les fichiers du connecteur (mis à jour le ${maj}). Cite le fichier et le repère ; ne complète pas avec ce qui n'y figure pas.`
}
