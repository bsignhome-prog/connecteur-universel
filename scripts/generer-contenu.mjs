/**
 * Lancé par Netlify à chaque déploiement (commande de build) et par `npm run build`.
 * Relit connecteur.md et TOUT le dossier donnees/ (sous-dossiers compris), puis écrit
 * src/generated/contenu.json, que le connecteur embarque. Ajouter un fichier dans donnees/
 * suffit : aucun code à toucher.
 *
 * Les classeurs Excel (.xlsx) sont lus ici, au build : chaque feuille devient une grille de cellules.
 * Tolérant : un CSV enregistré par Excel en « Windows-1252 » est relu correctement,
 * un fichier illisible est signalé et ignoré, jamais bloquant.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { extname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { lireClasseur } from './lire-xlsx.mjs'

const RACINE = fileURLToPath(new URL('..', import.meta.url))
const DONNEES = join(RACINE, 'donnees')
const SORTIE = join(RACINE, 'src', 'generated', 'contenu.json')

const LUS = { '.md': 'md', '.markdown': 'md', '.txt': 'md', '.csv': 'csv', '.json': 'json', '.xlsx': 'xlsx', '.xlsm': 'xlsx' }
const TAILLE_MAX = 5 * 1024 * 1024

/** UTF-8 si possible (BOM retiré), sinon Windows-1252 (export Excel « CSV séparateur point-virgule »). */
function decoder(buffer) {
  let texte
  let encodage = 'UTF-8'
  try {
    texte = new TextDecoder('utf-8', { fatal: true }).decode(buffer)
  } catch {
    texte = new TextDecoder('windows-1252').decode(buffer)
    encodage = 'Windows-1252 (converti)'
  }
  return { texte: texte.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'), encodage }
}

function parcourir(dossier) {
  if (!existsSync(dossier)) return []
  return readdirSync(dossier)
    .filter((nom) => !nom.startsWith('.'))
    .sort((a, b) => a.localeCompare(b, 'fr'))
    .flatMap((nom) => {
      const chemin = join(dossier, nom)
      return statSync(chemin).isDirectory() ? parcourir(chemin) : [chemin]
    })
}

const fichiers = []
const ignores = []
for (const chemin of parcourir(DONNEES)) {
  const nom = relative(DONNEES, chemin).split(sep).join('/')
  const type = LUS[extname(chemin).toLowerCase()]
  const taille = statSync(chemin).size
  if (!type) {
    ignores.push({ chemin: nom, raison: 'format non lu (accepté : .md, .txt, .csv, .json, .xlsx)' })
    continue
  }
  if (taille > TAILLE_MAX) {
    ignores.push({ chemin: nom, raison: `trop gros (${Math.round(taille / 1024 / 1024)} Mo, maximum 5 Mo)` })
    continue
  }
  if (nom.split('/').pop().startsWith('~$')) continue // fichier de verrou d'Excel
  if (type === 'xlsx') {
    try {
      fichiers.push({ chemin: nom, type, feuilles: lireClasseur(readFileSync(chemin)) })
    } catch (e) {
      ignores.push({ chemin: nom, raison: `classeur illisible (${e.message})` })
    }
    continue
  }
  const { texte, encodage } = decoder(readFileSync(chemin))
  let typeFinal = type
  if (type === 'json') {
    try {
      JSON.parse(texte)
    } catch (e) {
      typeFinal = 'md'
      console.warn(`! ${nom} : JSON invalide (${e.message}), lu comme du texte.`)
    }
  }
  if (encodage !== 'UTF-8') console.warn(`! ${nom} : encodage ${encodage}.`)
  fichiers.push({ chemin: nom, type: typeFinal, contenu: texte })
}

const connecteurPath = join(RACINE, 'connecteur.md')
const connecteur = existsSync(connecteurPath) ? decoder(readFileSync(connecteurPath)).texte : ''

mkdirSync(join(RACINE, 'src', 'generated'), { recursive: true })
writeFileSync(SORTIE, JSON.stringify({ genere_le: new Date().toISOString(), connecteur, fichiers, ignores }))

// Lien vers le dossier donnees du dépôt du participant : Netlify fournit REPOSITORY_URL (et BRANCH) au build.
// Hors Netlify (essai local), la page retombe sur le dépôt modèle.
function lienDepot() {
  const brut = (process.env.REPOSITORY_URL || '').trim()
  const ssh = brut.match(/^git@github\.com:(.+?)(?:\.git)?\/?$/)
  const https = brut.match(/^https:\/\/(?:[^@/]+@)?github\.com\/(.+?)(?:\.git)?\/?$/)
  const chemin = ssh?.[1] ?? https?.[1]
  if (!chemin) return { depot: false, url: 'https://github.com/dlegrain/connecteur-universel/tree/main/donnees' }
  const branche = (process.env.BRANCH || 'main').trim() || 'main'
  return { depot: true, url: `https://github.com/${chemin}/tree/${branche.split('/').map(encodeURIComponent).join('/')}/donnees` }
}
const lien = lienDepot()
mkdirSync(join(RACINE, 'public'), { recursive: true })
writeFileSync(join(RACINE, 'public', 'depot.json'), JSON.stringify(lien))

console.log(`Dossier donnees sur GitHub : ${lien.url}${lien.depot ? '' : ' (dépôt modèle)'}`)
console.log(`Connecteur : ${fichiers.length} fichier(s) embarqué(s) depuis donnees/`)
for (const f of fichiers) {
  const feuilles = f.feuilles ? ` : ${f.feuilles.map((x) => x.nom).join(', ')}` : ''
  console.log(`  - ${f.chemin} (${f.type}${feuilles})`)
}
for (const i of ignores) console.warn(`  ! ignoré : ${i.chemin} — ${i.raison}`)
if (!connecteur) console.warn('! connecteur.md absent : nom et instructions par défaut.')
