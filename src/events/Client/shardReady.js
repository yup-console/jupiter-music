const { EmbedBuilder } = require('discord.js');
const sendLog = require('../../utils/sendLog');

module.exports = {
  name: "shardReady",
  run: async (client, id, unavailableGuilds) => {
    client.logger.log(`Shard #${id} Ready`, "ready");

    const embed = new EmbedBuilder()
      .setColor('#00ff00')
      .setAuthor({ name: `Shard #${id} Connected`, iconURL: client.user?.displayAvatarURL() })
      .setDescription(`Shard **#${id}** is now online and ready.${unavailableGuilds?.size ? `\n**Unavailable Guilds:** ${unavailableGuilds.size}` : ''}`)
      .setTimestamp();

    sendLog(client, embed, 'shard');
  }
};
