/**
 * Le cas d'usage d'un participant : il dépose des fichiers dans donnees/, le build repasse, et le connecteur
 * les sert sans qu'une ligne de code change. Ici : un .md, un CSV enregistré en Windows-1252 (export Excel
 * classique) et un .xlsx mis en page pour l'œil. Ils sont retirés à la fin, et le build relancé.
 */
import { execFileSync } from 'node:child_process'
import { copyFileSync, rmSync, writeFileSync } from 'node:fs'

const racine = new URL('..', import.meta.url)
const MD = new URL('donnees/zz-test-ajout.md', racine)
const CSV = new URL('donnees/zz-test-windows.csv', racine)
const XLSX = new URL('donnees/zz-test-mal-fait.xlsx', racine)

const build = () => execFileSync('node', ['scripts/generer-contenu.mjs'], { cwd: racine, stdio: 'pipe' })

/** netlify dev recharge la fonction quand contenu.json change : on attend qu'elle le voie. */
async function attendre(appeler, condition, maxMs = 60_000) {
  const t0 = Date.now()
  while (Date.now() - t0 < maxMs) {
    const r = await appeler('sommaire', {}).catch(() => null)
    if (r && condition(r.texte)) return { ok: true, ms: Date.now() - t0, texte: r.texte }
    await new Promise((res) => setTimeout(res, 1000))
  }
  return { ok: false, ms: maxMs, texte: '' }
}

export async function testerAjouts(url, appeler, check) {
  writeFileSync(MD, '---\ndescription: Note ajoutée par le test.\n---\n\n# Note de test\n\n## Code secret\n\nLe mot de passe du coffre est zorglub-quartz.\n')
  // « Société;Ville / Électro Liège;Liège » encodé en Windows-1252, comme le fait Excel « CSV (séparateur : point-virgule) ».
  writeFileSync(CSV, Buffer.from('Société;Ville;Montant\nÉlectro Liège;Liège;1 250,75\nGaraïa;Mons;300\n', 'latin1'))
  copyFileSync(new URL('scripts/fixtures/stock-mal-fait.xlsx', racine), XLSX)
  build()
  const vu = await attendre(appeler, (t) => /zz-test-ajout\.md/.test(t) && /zz-test-mal-fait\.xlsx/.test(t))
  check('fichiers ajoutés visibles dans sommaire après rebuild, sans changer le code', vu.ok, `${vu.ms} ms`)

  const md = await appeler('chercher', { requete: 'zorglub quartz' })
  check('chercher trouve le .md ajouté', /zz-test-ajout\.md\*\*, section « Note de test › Code secret »/.test(md.texte))

  const cp = await appeler('chercher', { requete: 'electro liege' })
  check('CSV Windows-1252 : accents relus correctement', /Électro Liège/.test(cp.texte) && /zz-test-windows\.csv\*\*, ligne 2/.test(cp.texte))
  const somme = await appeler('filtrer_tableau', { fichier: 'zz-test-windows', agregats: [{ fonction: 'somme', colonne: 'montant' }] })
  check('CSV Windows-1252 : somme « 1 250,75 » + « 300 »', /1 550,75/.test(somme.texte))

  const t = vu.texte
  const alerte = t.split('zz-test-mal-fait.xlsx')[1] ?? ''
  check('xlsx mal fait : avertissement en une phrase', /⚠ Cette feuille risque d'être mal comprise/.test(alerte))
  check('xlsx mal fait : fusions, titre, en-têtes en double', /cellules fusionnées/.test(alerte) && /au-dessus des en-têtes/.test(alerte) && /en double \(Qté, Valeur\)/.test(alerte))
  check('xlsx mal fait : sous-totaux, texte dans les nombres, lignes vides', /sous-total \(lignes 8, 12, 14\)/.test(alerte) && /« à vérifier »/.test(alerte) && /lignes vides au milieu/.test(alerte))
  const f = await appeler('filtrer_tableau', {
    fichier: 'zz-test-mal-fait',
    filtres: [{ colonne: 'Famille', operateur: 'ne_contient_pas', valeur: 'total' }],
    agregats: [{ fonction: 'somme', colonne: 'Valeur' }],
  })
  check('xlsx mal fait : interrogeable sans planter (sous-totaux exclus)', !f.erreur && /5 ligne\(s\) sur 8/.test(f.texte) && /14 180,5/.test(f.texte), f.texte.split('\n')[0])

  rmSync(MD)
  rmSync(CSV)
  rmSync(XLSX)
  build()
  const parti = await attendre(appeler, (t) => !/zz-test/.test(t))
  check('fichiers retirés : sommaire revenu à l’état initial', parti.ok && /6 source\(s\)/.test(parti.texte), `${parti.ms} ms`)
}
