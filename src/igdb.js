// Jeux vidéo via IGDB (base de données de Twitch)
const { config } = require('./config');
const { fetchJson, dateISO, log } = require('./utils');

const API = 'https://api.igdb.com/v4';
const IMG = 'https://images.igdb.com/igdb/image/upload/t_cover_big_2x';

// Correspondance nom simple -> ID de plateformes IGDB
const PLATEFORMES = {
  pc: [6],                    // PC (Windows)
  playstation: [167, 48],     // PS5, PS4
  xbox: [169, 49],            // Xbox Series X|S, Xbox One
  nintendo: [508, 130],       // Switch 2, Switch
};

// ─── Jeton Twitch (obtenu et renouvelé automatiquement) ────
let jeton = null;
let expiration = 0;

async function obtenirJeton() {
  if (jeton && Date.now() < expiration - 3600e3) return jeton; // marge d'1 h
  const url = new URL('https://id.twitch.tv/oauth2/token');
  url.searchParams.set('client_id', config.twitchClientId);
  url.searchParams.set('client_secret', config.twitchClientSecret);
  url.searchParams.set('grant_type', 'client_credentials');
  const data = await fetchJson(url.toString(), { method: 'POST' });
  jeton = data.access_token;
  expiration = Date.now() + data.expires_in * 1000;
  log('🔑 Jeton Twitch/IGDB obtenu');
  return jeton;
}

async function igdb(endpoint, requete) {
  const token = await obtenirJeton();
  return fetchJson(`${API}/${endpoint}`, {
    method: 'POST',
    headers: {
      'Client-ID': config.twitchClientId,
      Authorization: `Bearer ${token}`,
      'Content-Type': 'text/plain',
    },
    body: requete,
  });
}

// ─── Jeux à venir ──────────────────────────────────────────
function idsPlateformes() {
  return config.plateformesJeux
    .toLowerCase()
    .split(',')
    .flatMap((nom) => PLATEFORMES[nom.trim()] || []);
}

async function jeuxASortir() {
  const debut = Math.floor(new Date(`${dateISO(0, config.fuseau)}T00:00:00`).getTime() / 1000);
  const fin = Math.floor(new Date(`${dateISO(config.joursAVenir, config.fuseau)}T23:59:59`).getTime() / 1000);

  const filtres = [`first_release_date >= ${debut}`, `first_release_date <= ${fin}`, 'version_parent = null'];
  const plateformes = idsPlateformes();
  if (plateformes.length) filtres.push(`platforms = (${plateformes.join(',')})`);

  const champs =
    'fields name, slug, url, summary, first_release_date, hypes, total_rating, total_rating_count,' +
    ' cover.image_id, genres.name, platforms.name, platforms.abbreviation;';

  // Jeux principaux, remakes, remasters, versions étendues et portages (pas les DLC ni les mods)
  const filtreType = 'game_type = (0,8,9,10,11)';
  const construire = (avecType) =>
    `${champs} where ${[...filtres, ...(avecType ? [filtreType] : [])].join(' & ')}; sort hypes desc; limit 100;`;

  let jeux;
  try {
    jeux = await igdb('games', construire(true));
  } catch (err) {
    // Si IGDB refuse le filtre de type (changement d'API), on réessaie sans
    if (!err.message.startsWith('HTTP 400')) throw err;
    jeux = await igdb('games', construire(false));
  }

  return jeux
    .sort((a, b) => (b.hypes || 0) - (a.hypes || 0))
    .slice(0, config.topJeux)
    .map((j) => ({
      cle: `jeu-${j.id}`,
      type: 'jeu',
      etiquette: '🎮 Jeu vidéo',
      titre: j.name,
      titreOriginal: null,
      date: new Date(j.first_release_date * 1000).toLocaleDateString('sv-SE', { timeZone: config.fuseau }),
      image: j.cover?.image_id ? `${IMG}/${j.cover.image_id}.jpg` : null,
      synopsis: j.summary || null,
      genres: (j.genres || []).map((g) => g.name),
      plateformes: (j.platforms || []).map((p) => p.abbreviation || p.name),
      note: j.total_rating_count >= 5 ? `${Math.round(j.total_rating)}/100` : null,
      lien: j.url || `https://www.igdb.com/games/${j.slug}`,
      source: 'IGDB',
    }));
}

module.exports = { jeuxASortir };
