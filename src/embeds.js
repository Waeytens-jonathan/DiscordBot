const { EmbedBuilder } = require('discord.js');
const { dateFr, tronquer } = require('./utils');

const COULEURS = { film: 0xe50914, serie: 0x7b2ff7, jeu: 0x00b386 };

function creerEmbed(item) {
  const e = new EmbedBuilder()
    .setColor(COULEURS[item.type] || 0x5865f2)
    .setAuthor({ name: item.etiquette })
    .setTitle(tronquer(item.titre, 256))
    .addFields({ name: '📅 Sortie', value: dateFr(item.date), inline: true });

  if (item.lien) e.setURL(item.lien);
  if (item.image) e.setImage(item.image);

  const desc = [];
  if (item.titreOriginal) desc.push(`*${item.titreOriginal}*`);
  if (item.synopsis) desc.push(tronquer(item.synopsis, 350));
  if (desc.length) e.setDescription(desc.join('\n\n'));

  if (item.plateformes?.length) {
    e.addFields({ name: '🕹️ Plateformes', value: tronquer(item.plateformes.join(', '), 1024), inline: true });
  }
  if (item.genres?.length) {
    e.addFields({ name: '🏷️ Genres', value: tronquer(item.genres.join(', '), 1024), inline: true });
  }
  if (item.note) {
    const valeur = typeof item.note === 'number' ? `${item.note.toFixed(1)}/10` : item.note;
    e.addFields({ name: '⭐ Note', value: valeur, inline: true });
  }

  e.setFooter({ text: `Source : ${item.source}` });
  return e;
}

module.exports = { creerEmbed };
