/** "30m" | "6h" | "24h" | "1j" | "1d" -> millisecondes */
function parseDuree(texte, defaut) {
  const m = /^(\d+)\s*(m|h|j|d)?$/i.exec(String(texte || '').trim());
  if (!m) return defaut;
  const unite = (m[2] || 'h').toLowerCase();
  const mult = { m: 60e3, h: 3600e3, j: 86400e3, d: 86400e3 }[unite];
  return Math.max(parseInt(m[1], 10) * mult, 5 * 60e3); // minimum 5 min
}

/** Date du jour + n jours au format YYYY-MM-DD, dans le fuseau donné */
function dateISO(plusJours = 0, fuseau = 'Europe/Paris') {
  const d = new Date(Date.now() + plusJours * 86400e3);
  return d.toLocaleDateString('sv-SE', { timeZone: fuseau }); // sv-SE = format YYYY-MM-DD
}

/** "2026-12-17" -> "mercredi 17 décembre 2026" */
function dateFr(iso) {
  if (!iso) return 'Date inconnue';
  const d = new Date(`${iso}T12:00:00Z`);
  if (isNaN(d)) return iso;
  return d.toLocaleDateString('fr-FR', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  });
}

function tronquer(texte, max) {
  if (!texte) return '';
  return texte.length > max ? texte.slice(0, max - 1).trimEnd() + '…' : texte;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** fetch JSON avec nouvelle tentative en cas de limite de débit (429) ou d'erreur serveur */
async function fetchJson(url, options = {}, essais = 3) {
  for (let i = 1; i <= essais; i++) {
    try {
      const res = await fetch(url, { ...options, signal: AbortSignal.timeout(15000) });
      if (res.ok) return await res.json();
      if ((res.status === 429 || res.status >= 500) && i < essais) {
        await sleep(2000 * i);
        continue;
      }
      const corps = await res.text().catch(() => '');
      throw new Error(`HTTP ${res.status} sur ${new URL(url).pathname} ${corps.slice(0, 150)}`);
    } catch (err) {
      if (i >= essais || err.message.startsWith('HTTP')) throw err;
      await sleep(2000 * i);
    }
  }
}

function log(...args) {
  const heure = new Date().toLocaleString('fr-FR', { timeZone: 'Europe/Paris' });
  console.log(`[${heure}]`, ...args);
}

module.exports = { parseDuree, dateISO, dateFr, tronquer, sleep, fetchJson, log };
