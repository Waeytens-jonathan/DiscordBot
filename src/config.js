require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const { parseDuree } = require('./utils');

const env = process.env;

function entier(valeur, defaut) {
  const n = parseInt(valeur, 10);
  return Number.isFinite(n) && n > 0 ? n : defaut;
}

const config = {
  discordToken: env.DISCORD_TOKEN,
  salonFilmsSeries: env.SALON_FILMS_SERIES,
  salonJeux: env.SALON_JEUX,

  tmdbKey: env.TMDB_API_KEY,
  twitchClientId: env.TWITCH_CLIENT_ID,
  twitchClientSecret: env.TWITCH_CLIENT_SECRET,

  intervalleFilmsSeries: parseDuree(env.INTERVALLE_FILMS_SERIES, 24 * 3600e3),
  intervalleJeux: parseDuree(env.INTERVALLE_JEUX, 12 * 3600e3),

  joursAVenir: entier(env.JOURS_A_VENIR, 7),
  topFilms: entier(env.TOP_FILMS, 10),
  topSeries: entier(env.TOP_SERIES, 8),
  topJeux: entier(env.TOP_JEUX, 10),
  inclureSaisons: (env.INCLURE_NOUVELLES_SAISONS ?? 'true').toLowerCase() !== 'false',
  plateformesJeux: (env.PLATEFORMES_JEUX || '').replace(/\s/g, ''),
  fuseau: env.FUSEAU || 'Europe/Paris',
};

function verifierConfig({ avecDiscord }) {
  const manquants = [];
  if (avecDiscord) {
    if (!config.discordToken) manquants.push('DISCORD_TOKEN');
    if (!config.salonFilmsSeries) manquants.push('SALON_FILMS_SERIES');
    if (!config.salonJeux) manquants.push('SALON_JEUX');
  }
  if (!config.tmdbKey) manquants.push('TMDB_API_KEY');
  if (!config.twitchClientId) manquants.push('TWITCH_CLIENT_ID');
  if (!config.twitchClientSecret) manquants.push('TWITCH_CLIENT_SECRET');
  if (manquants.length) {
    console.error(`❌ Variables manquantes dans .env : ${manquants.join(', ')}`);
    process.exit(1);
  }
}

module.exports = { config, verifierConfig };
