const { EmbedBuilder } = require('discord.js');
const sendLog = require('../../utils/sendLog');

module.exports = {
  name: "shardError",
  run: async (client, error, id) => {
    client.logger.log(`Shard #${id} Errored`, "error");

    const embed = new EmbedBuilder()
      .setColor('#ff0000')
      .setAuthor({ name: `Shard #${id} Error`, iconURL: client.user?.displayAvatarURL() })
      .setDescription(`**Error:** ${error?.message || error}`)
      .setTimestamp();

    sendLog(client, embed, 'shard');
  }
};
