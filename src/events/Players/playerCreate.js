const { EmbedBuilder } = require("discord.js");
const { KazagumoPlayer } = require("kazagumo");
const sendLog = require("../../utils/sendLog");

module.exports = {
    name: "playerCreate",

    /**
     * @param {import('discord.js').Client} client
     * @param {KazagumoPlayer} player
     */
    run: async (client, player) => {
        let name = client.guilds.cache.get(player.guildId)?.name || player.guildId;

        const embed = new EmbedBuilder()
            .setColor(client.Jupitercolor)
            .setAuthor({ name: `Player Started`, iconURL: client.user.displayAvatarURL() })
            .setDescription(`**Server Name:** ${name}\n**Server Id:** ${player.guildId}`)
            .setTimestamp();

        sendLog(client, embed, 'playerCreate');
        client.logger.log(`Player Create in ${name} [ ${player.guildId} ]`, "log");
    }
};
