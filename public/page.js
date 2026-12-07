// La page lit la fiche du connecteur (GET /mcp) : nom, description, fichiers. Rien d'autre.
const adresse = `${location.origin}/mcp`
document.getElementById('adresse').textContent = adresse

function copier(bouton, texte) {
  navigator.clipboard.writeText(texte).then(() => {
    const avant = bouton.textContent
    bouton.textContent = 'Copié ✓'
    bouton.classList.add('ok')
    setTimeout(() => {
      bouton.textContent = avant
      bouton.classList.remove('ok')
    }, 1800)
  })
}
document.getElementById('copier').addEventListener('click', (e) => copier(e.currentTarget, adresse))
for (const b of document.querySelectorAll('.prompt .copier')) {
  b.addEventListener('click', () => copier(b, b.closest('.prompt').querySelector('.txt').textContent))
}

function element(tag, classe, texte) {
  const el = document.createElement(tag)
  if (classe) el.className = classe
  if (texte) el.textContent = texte
  return el
}

// Lien vers le dossier donnees du dépôt du participant (écrit au build par generer-contenu.mjs).
fetch('/depot.json')
  .then((r) => (r.ok ? r.json() : Promise.reject(new Error('absent'))))
  .then((d) => {
    if (typeof d.url !== 'string' || !d.url.startsWith('https://github.com/')) return
    document.getElementById('depot').href = d.url
    document.getElementById('depot-note').textContent = d.depot ? 'S\u2019ouvre dans un nouvel onglet. Connectez-vous à GitHub si on vous le demande.' : '(dépôt modèle)'
  })
  .catch(() => {})

fetch('/mcp', { headers: { accept: 'application/json' } })
  .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
  .then((fiche) => {
    document.getElementById('nom').textContent = fiche.nom
    document.getElementById('description').textContent = fiche.description
    document.title = `${fiche.nom} — connecteur pour Claude`
    const n = fiche.fichiers.length
    document.getElementById('etat').textContent = `En ligne · ${n} source${n > 1 ? 's' : ''}, mise${n > 1 ? 's' : ''} à jour le ${fiche.mis_a_jour}`
    const liste = document.getElementById('fichiers')
    liste.replaceChildren()
    for (const f of fiche.fichiers) {
      const li = element('li')
      li.append(element('span', 'format', f.format), element('strong', '', f.chemin), element('span', 'detail', f.format === 'Excel' ? ` — ${f.detail}` : ` — ${f.titre} · ${f.detail}`))
      if (f.avertissement) li.append(element('p', 'alerte', f.avertissement))
      liste.append(li)
    }
    for (const i of fiche.ignores) {
      const li = element('li', 'ignore')
      li.append(element('span', 'format', 'Non lu'), element('strong', '', i.chemin), element('span', 'detail', ` — ${i.raison}`))
      liste.append(li)
    }
    // La base Supabase, si elle est reliée (variables SUPABASE_URL et SUPABASE_KEY dans Netlify).
    const sb = fiche.supabase
    if (sb?.relie) {
      const li = element('li')
      const tables = sb.tables?.length ? ` · tables : ${sb.tables.join(', ')}` : ' · toutes les tables lisibles'
      li.append(element('span', 'format', 'Supabase'), element('strong', '', sb.projet), element('span', 'detail', ` — lue en direct${tables}`))
      if (sb.alerte) li.append(element('p', 'alerte', sb.alerte))
      liste.prepend(li)
    }
    if (!liste.children.length) liste.append(element('li', 'vide', 'Aucun fichier dans le dossier donnees pour l’instant.'))
  })
  .catch(() => {
    document.getElementById('etat').textContent = 'Le connecteur ne répond pas encore : le déploiement est peut-être en cours. Rechargez dans une minute.'
  })
