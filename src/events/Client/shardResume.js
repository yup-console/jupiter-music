const { EmbedBuilder } = require('discord.js');
const sendLog = require('../../utils/sendLog');

module.exports = {
  name: "shardResume",
  run: async (client, id, replayedEvents) => {
    client.logger.log(`Shard #${id} Resumed`, "log");

    const embed = new EmbedBuilder()
      .setColor('#00aaff')
      .setAuthor({ name: `Shard #${id} Resumed`, iconURL: client.user?.displayAvatarURL() })
      .setDescription(`Shard **#${id}** has resumed.\n**Replayed Events:** ${replayedEvents ?? 0}`)
      .setTimestamp();

    sendLog(client, embed, 'shard');
  }
};
