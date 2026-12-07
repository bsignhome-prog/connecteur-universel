/**
 * Fabrique le widget : l'affichage des réponses du connecteur dans Claude (couleurs, logo, mise en page).
 * Lancé à chaque déploiement, après generer-contenu.mjs, et par `npm run build`.
 *
 * 1. Lit theme/theme.json et le logo (theme/logo.png par défaut). Une valeur invalide n'arrête rien :
 *    elle est remplacée par la valeur par défaut, avec un avertissement dans le journal de Netlify.
 * 2. Compile src/widget/ (TypeScript) en une seule page HTML autonome : script, styles, couleurs et logo
 *    sont DANS la page, rien n'est chargé d'Internet quand Claude l'affiche.
 * 3. Écrit src/generated/widget.json : la page et son adresse « ui:// ». L'adresse change avec le contenu,
 *    pour que Claude ne garde pas en cache l'ancienne version après un changement de couleurs.
 */
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { HEX, lisibleSurBlanc, texteSur } from './couleurs.mjs'

const RACINE = fileURLToPath(new URL('..', import.meta.url))
const THEME = join(RACINE, 'theme')
const WIDGET = join(RACINE, 'src', 'widget')
const SORTIE = join(RACINE, 'src', 'generated', 'widget.json')

const DEFAUT = {
  nom_affiche: '',
  surtitre: 'Connecteur',
  couleur_principale: '#223F93',
  couleur_secondaire: '#F19108',
  couleur_titres: '#003366',
  couleur_texte: '#333333',
  police: "'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
  logo: 'logo.png',
  texte_logo: '',
  pied: '',
  lien_pied: '',
}
const TYPES_LOGO = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.gif': 'image/gif' }
const LOGO_MAX = 500 * 1024
const avertir = (m) => console.warn(`! theme : ${m}`)

function lireTheme() {
  const chemin = join(THEME, 'theme.json')
  if (!existsSync(chemin)) {
    avertir('theme/theme.json absent, couleurs par défaut.')
    return { ...DEFAUT }
  }
  let brut
  try {
    brut = JSON.parse(readFileSync(chemin, 'utf8').replace(/^﻿/, ''))
  } catch (e) {
    avertir(`theme.json illisible (${e.message}) : couleurs par défaut. Vérifiez les guillemets et les virgules.`)
    return { ...DEFAUT }
  }
  const theme = { ...DEFAUT }
  for (const cle of Object.keys(DEFAUT)) {
    const v = brut[cle]
    if (v === undefined || v === null) continue
    if (typeof v !== 'string') { avertir(`« ${cle} » doit être un texte entre guillemets, ignoré.`); continue }
    const t = v.trim()
    if (cle.startsWith('couleur_') && !HEX.test(t)) { avertir(`« ${cle} » : « ${t} » n'est pas une couleur #RRGGBB, ignorée.`); continue }
    if (cle === 'police' && /[;{}<>]/.test(t)) { avertir('« police » contient un caractère interdit, ignorée.'); continue }
    if (cle === 'lien_pied' && t && !/^https:\/\//.test(t)) { avertir('« lien_pied » doit commencer par https://, ignoré.'); continue }
    theme[cle] = t
  }
  return theme
}

/** Le logo en « data: » (intégré à la page), ou null s'il manque ou ne convient pas. */
function lireLogo(nom) {
  if (!nom) return null
  const chemin = join(THEME, nom.replace(/^\.?\/*(theme\/)?/, ''))
  const type = TYPES_LOGO[extname(chemin).toLowerCase()]
  if (!existsSync(chemin)) { avertir(`logo « ${nom} » introuvable dans le dossier theme : widget sans logo.`); return null }
  if (!type) { avertir(`logo « ${nom} » : format non lu (png, jpg, svg, webp, gif) : widget sans logo.`); return null }
  if (statSync(chemin).size > LOGO_MAX) { avertir(`logo « ${nom} » trop lourd (500 Ko au plus) : widget sans logo.`); return null }
  return `data:${type};base64,${readFileSync(chemin).toString('base64')}`
}

const theme = lireTheme()
const logo = lireLogo(theme.logo)

// Les couleurs dérivées : texte sur la couleur principale, versions lisibles en texte sur fond blanc.
const variables = {
  '--principal': theme.couleur_principale,
  '--sur-principal': texteSur(theme.couleur_principale),
  '--principal-texte': lisibleSurBlanc(theme.couleur_principale),
  '--secondaire': theme.couleur_secondaire,
  '--secondaire-texte': lisibleSurBlanc(theme.couleur_secondaire),
  '--titres': lisibleSurBlanc(theme.couleur_titres),
  '--texte': lisibleSurBlanc(theme.couleur_texte),
  '--police': theme.police,
}
const css = `:root { ${Object.entries(variables).map(([k, v]) => `${k}: ${v};`).join(' ')} }\n` + readFileSync(join(WIDGET, 'widget.css'), 'utf8')

const compile = await build({
  entryPoints: [join(WIDGET, 'widget.ts')],
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'es2020',
  platform: 'browser',
  charset: 'utf8',
  write: false,
  logLevel: 'warning',
})
// « </script » dans le code ou les données fermerait la balise : on l'échappe.
const sansFin = (s) => s.replace(/<\/script/gi, '<\\/script')
const js = sansFin(compile.outputFiles[0].text)
// Le nom du connecteur (connecteur.md) : affiché tant que la réponse n'est pas arrivée, ou si elle est une erreur.
const carte = existsSync(join(RACINE, 'connecteur.md')) ? readFileSync(join(RACINE, 'connecteur.md'), 'utf8') : ''
const nomConnecteur = carte.match(/^nom\s*:\s*(.+)$/m)?.[1]?.trim().replace(/^["']|["']$/g, '') ?? ''
const donneesTheme = sansFin(JSON.stringify({
  nom_affiche: theme.nom_affiche,
  nom_connecteur: nomConnecteur,
  surtitre: theme.surtitre,
  texte_logo: theme.texte_logo,
  pied: theme.pied,
  lien_pied: theme.lien_pied,
  logo,
}))

// Remplacement par fonction : avec une chaîne, « $& » ou « $' » dans le code minifié seraient interprétés.
const html = readFileSync(join(WIDGET, 'widget.html'), 'utf8')
  .replace('<!--STYLES-->', () => `<style>${css}</style>`)
  .replace('<!--THEME-->', () => `<script type="application/json" id="theme">${donneesTheme}</script>`)
  .replace('<!--SCRIPT-->', () => `<script>${js}</script>`)

const version = createHash('sha256').update(html).digest('hex').slice(0, 10)
const uri = `ui://connecteur/reponse-${version}.html`
mkdirSync(join(RACINE, 'src', 'generated'), { recursive: true })
writeFileSync(SORTIE, JSON.stringify({ uri, html }))

console.log(`Widget : ${(html.length / 1024).toFixed(0)} Ko, ${uri}`)
console.log(`  couleurs ${theme.couleur_principale} / ${theme.couleur_secondaire}, logo ${logo ? theme.logo : '(aucun)'}`)
