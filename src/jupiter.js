const Prefix = require('./models/prefix');
const Setup = require('./models/setup');
// Load prefix data into client.prefixes Map
async function loadPrefixes(client) {
  const prefixes = await Prefix.findAll();
  client.prefixes = new Map();
  prefixes.forEach(prefixRecord => {
      client.prefixes.set(prefixRecord.id, prefixRecord.prefix);
  });
}
const { initializeDatabase } = require('./database');
const MusicBot = require("./structures/MusicClient");
const client = new MusicBot();

module.exports = client;

async function initializeBot() {
  await initializeDatabase(); // Ensure database is initialized and tables are synced
  await loadPrefixes(client);
  client._loadPlayer();
  client._loadClientEvents();
  client._loadNodeEvents();
  client._loadPlayerEvents();
  client._loadCommands();
  client._loadSlashCommands();
  client.connect();
}

const delayedWarnings = [];
const originalEmitWarning = process.emitWarning;
process.emitWarning = function(warning, ...args) {
    if (!client.isReady) {
        delayedWarnings.push({ warning, args });
        return;
    }
    return originalEmitWarning.call(process, warning, ...args);
};

setInterval(() => {
    if (client.isReady && delayedWarnings.length > 0) {
        const warningsToPrint = [...delayedWarnings];
        delayedWarnings.length = 0;
        setTimeout(() => {
            warningsToPrint.forEach(w => originalEmitWarning.call(process, w.warning, ...w.args));
        }, 3500); // Wait until after ready logs and Kazagumo logs
    }
}, 1000);

initializeBot();

const { EmbedBuilder } = require('discord.js');
const sendLog = require('./utils/sendLog');

function handleError(err, origin) {
  if (err && (err.code === 50013 || (err.message && err.message.includes('Missing Permissions')))) return;
  
  console.error(`[${origin}]`, err);
  if (!client.isReady) return;

  try {
    const embed = new EmbedBuilder()
      .setColor('Red')
      .setTitle(`Error: ${origin}`)
      .setDescription(`\`\`\`js\n${err.stack ? err.stack.slice(0, 4000) : err.message || err}\n\`\`\``)
      .setTimestamp();
      
    sendLog(client, embed, 'error');
  } catch (e) {
    console.error('Failed to send error log:', e);
  }
}

process.on('unhandledRejection', (reason, p) => handleError(reason, 'unhandledRejection'));
process.on('uncaughtException', (err, origin) => handleError(err, 'uncaughtException'));
