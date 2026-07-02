const { MessageEmbed } = require('discord.js');
const { autoplay } = require('../../utils/functions'); // Adjust path to your functions file

module.exports = {
	name: "playerEnd",
	run: async (client, player) => {
		const Setup = require('../../models/setup');
		let setupData = null;
		try {
			setupData = await Setup.findOne({ where: { guildId: player.guildId } });
		} catch (e) {}

		const isSetupChannel = setupData && player.textId === setupData.textChannelId;
		const previousMessage = player.data.get("message");

		if (previousMessage && previousMessage.deletable) {
			if (!isSetupChannel || previousMessage.id !== setupData.messageId) {
				previousMessage.delete().catch(() => null);
			}
		}
		
		let guild = client.guilds.cache.get(player.guildId);
		if (!guild) return;

		// Check if autoplay is enabled
		const autoplayEnabled = player.data.get("autoplay");
		
		if (autoplayEnabled && player.queue.size === 0) {
			try {
				const result = await autoplay(player, client);
			} catch (error) {
				console.error("<:kross:1490047587401728182> Autoplay failed:", error);
				
				if (!isSetupChannel) {
					const channel = guild.channels.cache.get(player.textId);
					if (channel) {
						const { EmbedBuilder } = require('discord.js');
						const embed = new EmbedBuilder()
							.setColor("#ff0000")
							.setDescription("<:kross:1490047587401728182> Autoplay encountered an error. Trying again...")
							.setTimestamp();
						
						channel.send({ embeds: [embed] }).catch(() => null);
					}
				}
			}
		}
	}
};