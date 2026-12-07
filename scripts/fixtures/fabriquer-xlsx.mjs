/**
 * Fabrique les classeurs d'exemple (données fictives) :
 *   donnees/stocks-entrepot.xlsx        un classeur « fait pour une machine » (deux feuilles propres) ;
 *   scripts/fixtures/stock-mal-fait.xlsx un classeur mis en page pour l'œil, pour tester les avertissements.
 *   node scripts/fixtures/fabriquer-xlsx.mjs
 */
import * as XLSX from 'xlsx/xlsx.mjs'
import { writeFileSync } from 'node:fs'

const d = (s) => new Date(`${s}T00:00:00Z`)
const ecrire = (wb, chemin) => writeFileSync(new URL(chemin, import.meta.url), XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }))

// 1. Le classeur propre : une ligne d'en-têtes, une ligne par article, aucun total.
const stocks = [
  ['reference', 'article', 'categorie', 'entrepot', 'stock', 'stock_securite', 'unite', 'prix_unitaire_eur', 'fournisseur_code', 'derniere_entree'],
  ['A-1001', 'Tôle acier 2 mm', 'Pièces métalliques', 'Entrepôt Nord', 340, 200, 'pièce', 18.4, 'F001', d('2026-11-20')],
  ['A-1002', 'Profilé alu 40×40', 'Pièces métalliques', 'Entrepôt Nord', 95, 120, 'barre', 26.9, 'F002', d('2026-10-30')],
  ['A-1003', 'Carter moulé C12', 'Pièces métalliques', 'Entrepôt Sud', 48, 40, 'pièce', 74.5, 'F021', d('2026-11-05')],
  ['B-2001', 'Capot ABS gris', 'Plasturgie', 'Entrepôt Nord', 610, 400, 'pièce', 3.85, 'F003', d('2026-11-18')],
  ['B-2002', 'Bouchon PE 25 mm', 'Plasturgie', 'Entrepôt Sud', 2400, 3000, 'pièce', 0.12, 'F004', d('2026-09-12')],
  ['C-3001', 'Carte contrôleur v4', 'Composants électroniques', 'Entrepôt Sud', 130, 150, 'pièce', 42.0, 'F007', d('2026-11-02')],
  ['C-3002', 'Capteur de température T9', 'Composants électroniques', 'Entrepôt Sud', 560, 300, 'pièce', 6.75, 'F008', d('2026-08-28')],
  ['D-4001', 'Vis M6×20 inox', 'Visserie et fixations', 'Entrepôt Nord', 18500, 10000, 'pièce', 0.045, 'F010', d('2026-11-25')],
  ['D-4002', 'Écrou frein M8', 'Visserie et fixations', 'Entrepôt Nord', 7200, 8000, 'pièce', 0.07, 'F011', d('2026-10-14')],
  ['E-5001', 'Carton 60×40×40', 'Emballage', 'Entrepôt Sud', 900, 500, 'pièce', 1.35, 'F005', d('2026-11-27')],
  ['E-5002', 'Film étirable 500 mm', 'Emballage', 'Entrepôt Sud', 64, 80, 'rouleau', 14.2, 'F006', d('2026-11-03')],
  ['F-6001', 'Joint torique 32×3', 'Étanchéité', 'Entrepôt Nord', 3100, 1500, 'pièce', 0.22, 'F022', d('2026-10-21')],
  ['G-7001', 'Vérin hydraulique 50 mm', 'Composants hydrauliques', 'Entrepôt Sud', 22, 15, 'pièce', 189.0, 'F019', d('2026-09-30')],
  ['H-8001', 'Gants anti-coupure T9', 'EPI et sécurité', 'Entrepôt Nord', 140, 100, 'paire', 7.9, 'F025', d('2026-11-15')],
]
const commandes = [
  ['numero_commande', 'fournisseur_code', 'date_commande', 'date_prevue', 'montant_eur', 'statut'],
  ['PO-26-0412', 'F001', d('2026-11-24'), d('2026-12-08'), 12450, 'Confirmée'],
  ['PO-26-0415', 'F007', d('2026-11-26'), d('2026-12-24'), 8400, 'Confirmée'],
  ['PO-26-0418', 'F008', d('2026-11-10'), d('2027-01-14'), 23900, 'En transit'],
  ['PO-26-0421', 'F002', d('2026-12-01'), d('2026-12-19'), 3220.5, 'Envoyée'],
  ['PO-26-0423', 'F004', d('2026-12-02'), d('2026-12-23'), 1890, 'Envoyée'],
  ['PO-26-0426', 'F011', d('2026-12-03'), d('2026-12-23'), 640.8, 'Envoyée'],
]
const propre = XLSX.utils.book_new()
XLSX.utils.book_append_sheet(propre, XLSX.utils.aoa_to_sheet(stocks, { cellDates: true }), 'Stocks')
XLSX.utils.book_append_sheet(propre, XLSX.utils.aoa_to_sheet(commandes, { cellDates: true }), 'Commandes ouvertes')
ecrire(propre, '../../donnees/stocks-entrepot.xlsx')

// 2. Le classeur « pour l'œil » : titre, en-têtes sur deux niveaux fusionnés, sous-totaux, texte dans les nombres.
const malFait = [
  ['Valorisation des stocks — clôture novembre 2026 (en €)'],
  ['Préparé par la logistique, ne pas diffuser'],
  [],
  ['', 'Entrepôt Nord', '', 'Entrepôt Sud', '', ''],
  ['Famille', 'Qté', 'Valeur', 'Qté', 'Valeur', 'Écart vs octobre'],
  ['Pièces métalliques', 435, 9813.5, 48, 3576, 0.042],
  ['Plasturgie', 610, 2348.5, 2400, 288, -0.013],
  ['Sous-total Production', 1045, 12162, 2448, 3864, 0.021],
  ['Visserie et fixations', 25700, 1336.5, 0, 0, 0.087],
  ['Emballage', 0, 0, 964, 2123.8, 'à vérifier'],
  ['Étanchéité', 3100, 682, 0, 0, -0.05],
  ['Sous-total Consommables', 28800, 2018.5, 964, 2123.8, 0.031],
  [],
  ['Total général', 29845, 14180.5, 3412, 5987.8, 0.024],
]
const ws = XLSX.utils.aoa_to_sheet(malFait)
ws['!merges'] = [XLSX.utils.decode_range('A1:F1'), XLSX.utils.decode_range('B4:C4'), XLSX.utils.decode_range('D4:E4')]
for (const r of [6, 7, 8, 9, 11, 12, 14]) if (ws[`F${r}`] && ws[`F${r}`].t === 'n') ws[`F${r}`].z = '0.0%'
const mal = XLSX.utils.book_new()
XLSX.utils.book_append_sheet(mal, ws, 'Valorisation')
ecrire(mal, './stock-mal-fait.xlsx')
console.log('Classeurs écrits.')
