// Films et séries via The Movie Database (TMDB)
const { config } = require('./config');
const { fetchJson, dateISO } = require('./utils');

const BASE = 'https://api.themoviedb.org/3';
const IMG = 'https://image.tmdb.org/t/p/w500';

async function tmdb(chemin, params = {}) {
  const url = new URL(BASE + chemin);
  url.searchParams.set('language', 'fr-FR');
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);

  const options = {};
  if (config.tmdbKey.startsWith('eyJ')) {
    options.headers = { Authorization: `Bearer ${config.tmdbKey}` }; // jeton v4
  } else {
    url.searchParams.set('api_key', config.tmdbKey); // clé v3
  }
  return fetchJson(url.toString(), options);
}

// ─── Genres (mis en cache) ─────────────────────────────────
const cacheGenres = {};
async function genres(type) {
  if (!cacheGenres[type]) {
    const data = await tmdb(`/genre/${type}/list`);
    cacheGenres[type] = Object.fromEntries(data.genres.map((g) => [g.id, g.name]));
  }
  return cacheGenres[type];
}

// ─── Films ─────────────────────────────────────────────────
async function filmsASortir() {
  const debut = dateISO(0, config.fuseau);
  const fin = dateISO(config.joursAVenir, config.fuseau);
  const listeGenres = await genres('movie');

  const data = await tmdb('/discover/movie', {
    region: 'FR',
    'release_date.gte': debut,
    'release_date.lte': fin,
    with_release_type: '2|3', // sorties en salle
    sort_by: 'popularity.desc',
    include_adult: 'false',
    page: 1,
  });

  return data.results
    .slice(0, config.topFilms)
    .map((f) => ({
      cle: `film-${f.id}`,
      type: 'film',
      etiquette: '🎬 Au cinéma',
      titre: f.title,
      titreOriginal: f.original_title !== f.title ? f.original_title : null,
      date: f.release_date,
      image: f.poster_path ? IMG + f.poster_path : null,
      synopsis: f.overview,
      genres: (f.genre_ids || []).map((id) => listeGenres[id]).filter(Boolean),
      note: f.vote_count >= 20 ? f.vote_average : null,
      lien: `https://www.themoviedb.org/movie/${f.id}`,
      source: 'TMDB',
      // Récupère la vraie date de sortie en salle en France
      enrichir: async function () {
        try {
          const rd = await tmdb(`/movie/${f.id}/release_dates`);
          const fr = rd.results.find((r) => r.iso_3166_1 === 'FR');
          const salle = fr?.release_dates.find((d) => d.type === 3) || fr?.release_dates.find((d) => d.type === 2);
          if (salle) this.date = salle.release_date.slice(0, 10);
        } catch { /* on garde la date d'origine */ }
      },
    }));
}

// ─── Séries ────────────────────────────────────────────────
async function nouvellesSeries() {
  const debut = dateISO(0, config.fuseau);
  const fin = dateISO(config.joursAVenir, config.fuseau);
  const listeGenres = await genres('tv');

  const data = await tmdb('/discover/tv', {
    'first_air_date.gte': debut,
    'first_air_date.lte': fin,
    sort_by: 'popularity.desc',
    include_adult: 'false',
    include_null_first_air_dates: 'false',
    page: 1,
  });

  return data.results.map((s) => ({
    cle: `serie-${s.id}`,
    type: 'serie',
    etiquette: '📺 Nouvelle série',
    titre: s.name,
    titreOriginal: s.original_name !== s.name ? s.original_name : null,
    date: s.first_air_date,
    image: s.poster_path ? IMG + s.poster_path : null,
    synopsis: s.overview,
    genres: (s.genre_ids || []).map((id) => listeGenres[id]).filter(Boolean),
    note: null,
    popularite: s.popularity,
    lien: `https://www.themoviedb.org/tv/${s.id}`,
    source: 'TMDB',
  }));
}

async function nouvellesSaisons() {
  const debut = dateISO(0, config.fuseau);
  const fin = dateISO(config.joursAVenir, config.fuseau);
  const listeGenres = await genres('tv');
  const resultats = [];

  // Séries qui diffusent un épisode dans les 7 prochains jours (2 pages = 40 séries)
  const enCours = [];
  for (const page of [1, 2]) {
    const data = await tmdb('/tv/on_the_air', { page });
    enCours.push(...data.results);
  }

  for (const s of enCours) {
    const detail = await tmdb(`/tv/${s.id}`);
    // On cherche un épisode 1 d'une saison > 1 qui sort dans la fenêtre
    const candidats = [detail.next_episode_to_air, detail.last_episode_to_air].filter(Boolean);
    const premier = candidats.find(
      (ep) => ep.episode_number === 1 && ep.season_number > 1 && ep.air_date >= debut && ep.air_date <= fin
    );
    if (!premier) continue;

    const saison = (detail.seasons || []).find((x) => x.season_number === premier.season_number);
    const poster = saison?.poster_path || detail.poster_path;

    resultats.push({
      cle: `serie-${s.id}-s${premier.season_number}`,
      type: 'serie',
      etiquette: `📺 Saison ${premier.season_number}`,
      titre: `${detail.name} — Saison ${premier.season_number}`,
      titreOriginal: null,
      date: premier.air_date,
      image: poster ? IMG + poster : null,
      synopsis: saison?.overview || detail.overview,
      genres: (detail.genres || []).map((g) => g.name),
      note: detail.vote_count >= 50 ? detail.vote_average : null,
      popularite: detail.popularity,
      lien: `https://www.themoviedb.org/tv/${s.id}/season/${premier.season_number}`,
      source: 'TMDB',
    });
  }
  return resultats;
}

async function seriesASortir() {
  const liste = await nouvellesSeries();
  if (config.inclureSaisons) liste.push(...(await nouvellesSaisons()));
  return liste.sort((a, b) => (b.popularite || 0) - (a.popularite || 0)).slice(0, config.topSeries);
}

module.exports = { filmsASortir, seriesASortir };
