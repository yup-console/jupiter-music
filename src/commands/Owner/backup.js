const archiver = require('archiver');
const path = require('path');
const fs = require('fs');
const os = require('os');

const BACKUP_CHANNEL_ID = '1513398804785922074';
const DEV_IDS = require('../../config.js').ownerID;

// Project root: src/commands/Dev → go up 3 levels
const PROJECT_ROOT = path.resolve(__dirname, '..', '..', '..');

module.exports = {
  name: "backup",
  category: "Owner",
  aliases: [],
  description: "Manually trigger a source code backup to the backup channel",
  args: false,
  usage: "",
  userPerms: [],
  owner: true,
  execute: async (message, args, client, prefix) => {
    if (!DEV_IDS.includes(message.author.id)) return;

    const now = new Date();
    const timestamp = now
      .toISOString()
      .replace('T', '_')
      .replace(/:/g, '-')
      .split('.')[0];

    const zipName = `backup_${timestamp}.zip`;
    const tmpPath = path.join(os.tmpdir(), zipName);

    // Processing message
    const statusMsg = await message.reply({ content: 'Creating backup... Please wait.' });

    try {
      // ── Build zip ──────────────────────────────────────────────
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

      const stats = fs.statSync(tmpPath);
      const sizeMB = (stats.size / (1024 * 1024)).toFixed(2);

      // ── Send to backup channel (FULL MESSAGE with details) ────
      const channel = client.channels.cache.get(BACKUP_CHANNEL_ID);
      if (!channel) throw new Error(`Backup channel (${BACKUP_CHANNEL_ID}) not found or not cached.`);

      await channel.send({
        content: `📦 **Manual Backup** by **${message.author.username}** — \`${timestamp}\`\n📏 Size: **${sizeMB} MB**`,
        files: [{ attachment: tmpPath, name: zipName }],
      });

      // ── Send to user's DM (ONLY FILE, no extra text) ─────────
      try {
        await message.author.send({
          files: [{ attachment: tmpPath, name: zipName }],
        });
      } catch (dmError) {
        console.error('Could not send DM:', dmError.message);
      }

      // ── Update status message ──────────────────────────────────
      await statusMsg.edit({ 
        content: `<:tikk:1490047533035294800> Backup sent to your dm and <#${BACKUP_CHANNEL_ID}>` 
      });

    } catch (error) {
      console.error('[Backup Command] Error:', error);
      await statusMsg.edit({ 
        content: `<:kross:1490047587401728182> Backup failed: ${error.message}` 
      });
    } finally {
      if (fs.existsSync(tmpPath)) {
        try { fs.unlinkSync(tmpPath); } catch (_) {}
      }
    }
  },
};