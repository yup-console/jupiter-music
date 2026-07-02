const { EmbedBuilder } = require('discord.js');
const sendLog = require('../../utils/sendLog');

module.exports = {
  name: "shardReconnecting",
  run: async (client, id) => {
    client.logger.log(`Shard #${id} Reconnecting`, "log");

    const embed = new EmbedBuilder()
      .setColor('#ffaa00')
      .setAuthor({ name: `Shard #${id} Reconnecting`, iconURL: client.user?.displayAvatarURL() })
      .setDescription(`Shard **#${id}** is attempting to reconnect...`)
      .setTimestamp();

    sendLog(client, embed, 'shard');
  }
};
