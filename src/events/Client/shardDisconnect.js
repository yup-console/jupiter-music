const { EmbedBuilder } = require('discord.js');
const sendLog = require('../../utils/sendLog');

module.exports = {
  name: "shardDisconnect",
  run: async (client, event, id) => {
    client.logger.log(`Shard #${id} Disconnected`, "warn");

    const embed = new EmbedBuilder()
      .setColor('#ff0000')
      .setAuthor({ name: `Shard #${id} Disconnected`, iconURL: client.user?.displayAvatarURL() })
      .setDescription(`**Code:** ${event?.code ?? 'Unknown'}\n**Reason:** ${event?.reason || 'No reason provided'}`)
      .setTimestamp();

    sendLog(client, embed, 'shard');
  }
};
