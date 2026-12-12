// Mémorise les titres déjà publiés pour ne jamais les reposter
const fs = require('fs');
const path = require('path');

const FICHIER = path.join(__dirname, '..', 'data', 'state.json');
const CONSERVATION_MS = 180 * 86400e3; // on oublie les entrées de plus de 6 mois

let publies = {};

function charger() {
  try {
    publies = JSON.parse(fs.readFileSync(FICHIER, 'utf8')).publies || {};
  } catch {
    publies = {};
  }
  // Nettoyage des vieilles entrées
  const limite = Date.now() - CONSERVATION_MS;
  for (const [cle, ts] of Object.entries(publies)) if (ts < limite) delete publies[cle];
}

function sauvegarder() {
  fs.mkdirSync(path.dirname(FICHIER), { recursive: true });
  const tmp = FICHIER + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify({ publies }, null, 2));
  fs.renameSync(tmp, FICHIER); // écriture atomique
}

const dejaPublie = (cle) => cle in publies;
const marquer = (cle) => { publies[cle] = Date.now(); };

module.exports = { charger, sauvegarder, dejaPublie, marquer };
