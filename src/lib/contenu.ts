/**
 * Le contenu du connecteur, embarqué au bundle (src/generated/contenu.json, écrit au build depuis donnees/).
 * Lu une fois au démarrage de la fonction, puis gardé en mémoire : aucune lecture réseau.
 */
import brut from '../generated/contenu.json' with { type: 'json' }
import { lireCsv, NOM_SEPARATEUR } from './csv.js'
import { enTete, premierParagraphe, sections } from './markdown.js'
import type { ClasseurBrut, Connecteur, ContenuBrut, Fichier, FichierBrut, Ignore, Tableau } from './types.js'
import { tableauJson } from './json.js'
import { examinerLignes, grilleEnTableau, nommerColonnes, phrase } from './diagnostic.js'

const BRUT = brut as unknown as ContenuBrut

/** « procedure-achat.md » → « Procedure achat ». */
function titreDuNom(chemin: string): string {
  const base = chemin.split('/').pop()!.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim()
  return base.charAt(0).toUpperCase() + base.slice(1)
}

function decrireTableau(t: Omit<Tableau, 'description'>, extra = ''): string {
  const cols = t.colonnes.slice(0, 40).join(', ') + (t.colonnes.length > 40 ? ', …' : '.')
  return `Tableau de ${t.lignes.length} ligne(s) et ${t.colonnes.length} colonne(s)${extra} : ${cols}`
}

/** Un classeur Excel : une feuille = un tableau, nommé « classeur.xlsx › Feuille ». */
function lireClasseur(f: ClasseurBrut): Tableau[] {
  return f.feuilles.map((feuille) => {
    const { colonnes, lignes, avertissement } = grilleEnTableau(feuille.lignes, feuille.fusions)
    const base = {
      sorte: 'tableau' as const,
      chemin: `${f.chemin} › ${feuille.nom}`,
      format: 'Excel',
      titre: `${titreDuNom(f.chemin)} › ${feuille.nom}`,
      colonnes,
      lignes,
      repere: 'ligne' as const,
      avertissement,
    }
    return { ...base, description: decrireTableau(base, `, feuille « ${feuille.nom} »`) }
  })
}

function lireFichier(f: FichierBrut): Fichier[] {
  if (f.type === 'xlsx') return lireClasseur(f)
  if (f.type === 'csv') {
    const lu = lireCsv(f.contenu)
    const problemes: string[] = []
    const colonnes = nommerColonnes(lu.colonnes, problemes)
    examinerLignes(colonnes, lu.lignes, problemes)
    const base = { sorte: 'tableau' as const, chemin: f.chemin, format: 'CSV', titre: titreDuNom(f.chemin), colonnes, lignes: lu.lignes, repere: 'ligne' as const, avertissement: phrase(problemes)?.replace('Cette feuille', 'Ce tableau') }
    return [{ ...base, description: decrireTableau(base, `, séparateur ${NOM_SEPARATEUR[lu.separateur] ?? lu.separateur}`) }]
  }
  if (f.type === 'json') {
    const t = tableauJson(f.chemin, f.contenu, titreDuNom(f.chemin))
    return ['colonnes' in t ? { ...t, description: decrireTableau(t) } : t]
  }
  const { meta, decalage, corps } = enTete(f.contenu)
  const h1 = corps.match(/^#\s+(.+)$/m)?.[1]?.trim()
  const titre = meta.titre ?? meta.title ?? h1 ?? titreDuNom(f.chemin)
  return [{
    sorte: 'document',
    chemin: f.chemin,
    format: f.chemin.toLowerCase().endsWith('.txt') ? 'texte' : 'Markdown',
    titre,
    description: meta.description ?? premierParagraphe(corps.replace(/^#\s+.+$/m, '')),
    sections: sections(corps, titre, decalage),
    lignes: f.contenu.split('\n'),
  }]
}

export const FICHIERS: Fichier[] = BRUT.fichiers.flatMap(lireFichier)
export const IGNORES: Ignore[] = BRUT.ignores
export const TABLEAUX = FICHIERS.filter((f): f is Tableau => f.sorte === 'tableau')

/** Date de mise à jour (le dernier build), en clair : « 6 décembre 2026 ». */
export const MIS_A_JOUR = new Intl.DateTimeFormat('fr-BE', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Brussels' }).format(
  new Date(BRUT.genere_le),
)

function lireConnecteur(texte: string): Connecteur {
  const { meta, corps } = enTete(texte)
  return {
    nom: meta.nom || 'Mon connecteur',
    description: meta.description || 'Des informations tirées de fichiers choisis par le propriétaire de ce connecteur.',
    // Les commentaires <!-- … --> sont des notes pour le propriétaire, pas des consignes pour Claude.
    consignes: corps.replace(/<!--[\s\S]*?-->/g, '').trim(),
  }
}

export const CONNECTEUR = lireConnecteur(BRUT.connecteur)
