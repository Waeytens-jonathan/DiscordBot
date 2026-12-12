const { Client, GatewayIntentBits, Events } = require('discord.js');
const { config, verifierConfig } = require('./config');
const { filmsASortir, seriesASortir } = require('./tmdb');
const { jeuxASortir } = require('./igdb');
const { creerEmbed } = require('./embeds');
const state = require('./state');
const { sleep, log, dateFr } = require('./utils');

const DRY_RUN = process.argv.includes('--dry-run');
const UNE_FOIS = process.argv.includes('--once'); // mode GitHub Actions : un passage puis arrêt

// ─── Tâches ────────────────────────────────────────────────
const TACHES = [
  {
    nom: 'Films & séries',
    salon: () => config.salonFilmsSeries,
    intervalle: () => config.intervalleFilmsSeries,
    sources: [filmsASortir, seriesASortir],
  },
  {
    nom: 'Jeux vidéo',
    salon: () => config.salonJeux,
    intervalle: () => config.intervalleJeux,
    sources: [jeuxASortir],
  },
];

async function collecter(tache) {
  const items = [];
  for (const source of tache.sources) {
    try {
      items.push(...(await source()));
    } catch (err) {
      log(`⚠️  [${tache.nom}] erreur ${source.name} : ${err.message}`);
    }
  }
  // Seulement ce qui n'a pas encore été publié, trié par date de sortie
  const nouveaux = items.filter((i) => !state.dejaPublie(i.cle));
  for (const i of nouveaux) if (i.enrichir) await i.enrichir();
  return nouveaux.sort((a, b) => (a.date || '').localeCompare(b.date || ''));
}

async function executer(client, tache) {
  if (tache.enCours) return; // évite deux exécutions simultanées
  tache.enCours = true;
  try {
    const nouveaux = await collecter(tache);
    log(`[${tache.nom}] ${nouveaux.length} nouveauté(s) à publier`);
    if (!nouveaux.length) return;

    const salon = await client.channels.fetch(tache.salon());
    if (!salon?.isTextBased()) throw new Error(`Salon ${tache.salon()} introuvable ou non textuel`);

    for (const item of nouveaux) {
      try {
        await salon.send({ embeds: [creerEmbed(item)] });
        state.marquer(item.cle);
        state.sauvegarder();
        log(`   ✅ ${item.titre} (${item.date})`);
      } catch (err) {
        log(`   ❌ ${item.titre} : ${err.message}`);
      }
      await sleep(1500); // reste sous les limites de Discord
    }
  } catch (err) {
    log(`⚠️  [${tache.nom}] ${err.message}`);
  } finally {
    tache.enCours = false;
  }
}

// ─── Mode test : affiche dans la console sans rien publier ──
async function modeTest() {
  verifierConfig({ avecDiscord: false });
  state.charger();
  for (const tache of TACHES) {
    console.log(`\n══════ ${tache.nom} ══════`);
    const items = await collecter(tache);
    if (!items.length) console.log('(aucune nouveauté)');
    for (const i of items) {
      console.log(`${i.etiquette} | ${i.titre} | ${dateFr(i.date)} | ${i.image ? '🖼️ image OK' : 'pas d\'image'}`);
    }
  }
  console.log('\nTest terminé : rien n\'a été publié ni enregistré.');
}

// ─── Démarrage du bot ──────────────────────────────────────
async function demarrer() {
  verifierConfig({ avecDiscord: true });
  state.charger();

  const client = new Client({ intents: [GatewayIntentBits.Guilds] });

  client.once(Events.ClientReady, async (c) => {
    log(`🤖 Connecté en tant que ${c.user.tag}`);

    if (UNE_FOIS) {
      for (const tache of TACHES) await executer(client, tache);
      state.sauvegarder();
      log('✔️  Passage terminé');
      await client.destroy();
      process.exit(0);
    }

    for (const tache of TACHES) {
      const minutes = Math.round(tache.intervalle() / 60e3);
      log(`⏱️  [${tache.nom}] vérification toutes les ${minutes} min`);
      executer(client, tache); // première vérification immédiate
      setInterval(() => executer(client, tache), tache.intervalle());
    }
  });

  client.on(Events.Error, (err) => log('Erreur Discord :', err.message));

  const arreter = () => {
    log('Arrêt du bot…');
    state.sauvegarder();
    client.destroy();
    process.exit(0);
  };
  process.on('SIGINT', arreter);
  process.on('SIGTERM', arreter);

  await client.login(config.discordToken);
}

(DRY_RUN ? modeTest() : demarrer()).catch((err) => {
  console.error('Erreur fatale :', err);
  process.exit(1);
});
