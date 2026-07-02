const archiver = require('archiver');
const path = require('path');
const fs = require('fs');
const os = require('os');

const BACKUP_CHANNEL_ID = '1513398804785922074';
const INTERVAL_MS = 60 * 60 * 1000; // 1 hour

// Project root: src/events/Client → go up 3 levels
const PROJECT_ROOT = path.resolve(__dirname, '..', '..', '..');

/**
 * Creates a zip of the project source and sends it to the backup channel.
 */
async function runBackup(client, triggeredBy = 'Auto') {
  const now = new Date();

  // Format: YYYY-MM-DD_HH-MM-SS  (safe for filenames)
  const timestamp = now
    .toISOString()
    .replace('T', '_')
    .replace(/:/g, '-')
    .split('.')[0];

  const zipName = `backup_${timestamp}.zip`;
  const tmpPath = path.join(os.tmpdir(), zipName);

  try {
    // ── Build the zip ──────────────────────────────────────────────
    await new Promise((resolve, reject) => {
      const output = fs.createWriteStream(tmpPath);
      const archive = archiver('zip', { zlib: { level: 6 } });

      output.on('close', resolve);
      archive.on('error', reject);
      archive.pipe(output);

      // Only backup: src/, index.js, package.json
      archive.directory(path.join(PROJECT_ROOT, 'src'), 'src');
      const rootFiles = ['index.js', 'package.json'];
      for (const file of rootFiles) {
        const filePath = path.join(PROJECT_ROOT, file);
        if (fs.existsSync(filePath)) archive.file(filePath, { name: file });
      }

      archive.finalize();
    });

    // ── Send to Discord channel ────────────────────────────────────
    const channel = client.channels.cache.get(BACKUP_CHANNEL_ID);
    if (!channel) {
      console.error(`[Backup] Channel ${BACKUP_CHANNEL_ID} not found or not cached.`);
      return;
    }

    const stats = fs.statSync(tmpPath);
    const sizeMB = (stats.size / (1024 * 1024)).toFixed(2);

    await channel.send({
      content: `📦 **${triggeredBy} Backup** — \`${timestamp}\`\n📏 Size: **${sizeMB} MB**`,
      files: [{ attachment: tmpPath, name: zipName }],
    });

    console.log(`[Backup] ✅ Sent ${zipName} (${sizeMB} MB) → channel ${BACKUP_CHANNEL_ID}`);
  } catch (err) {
    console.error('[Backup] ❌ Failed:', err);
  } finally {
    if (fs.existsSync(tmpPath)) {
      try { fs.unlinkSync(tmpPath); } catch (_) { }
    }
  }
}

module.exports = {
  name: 'ready',
  runBackup, // export so the manual command can reuse the same function
  run: async (client) => {
    console.log('[Backup] Scheduler started — sending first backup now...');

    // Fire immediately on startup, then every hour
    await runBackup(client, 'Auto (Startup)');

    setInterval(() => runBackup(client, 'Auto'), INTERVAL_MS);
  },
};
