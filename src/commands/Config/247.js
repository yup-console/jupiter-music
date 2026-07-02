const {
    ContainerBuilder,
    TextDisplayBuilder,
    MessageFlags
} = require("discord.js");
const db = require("../../models/autoreconnect");

module.exports = {
  voteOnly: true,
    name: '247',
    category: 'Config',
    aliases: ["alwayson"],
    description: 'Joins the voice channel for 24/7.',
    args: false,
    usage: '',
    userPrams: [],
    cooldown: 5,
    botPrams: ['EmbedLinks'],
    owner: false,
    player: false,
    inVoiceChannel: true,
    sameVoiceChannel: true,
    execute: async (message, args, client, prefix) => {
        const player = client.manager.players.get(message.guild.id);

        try {
            let data = await db.findOne({ where: { Guild: message.guild.id } });

            if (data) {
                // If 24/7 mode exists, disable it
                await data.destroy();

                const container = new ContainerBuilder();
                container.addTextDisplayComponents(
                    new TextDisplayBuilder().setContent(`<a:disabled:1507427591932481586> 24/7 mode has been **disabled**`)
                );

                return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
            } else {
                // If 24/7 mode doesn't exist, enable it
                const guildId = message.guild.id;
                const voiceId = player?.voiceId || message.member.voice.channel.id;
                const textId = player?.textId || message.channel.id;

                data = await db.create({
                    Guild: guildId,
                    TextId: textId,
                    VoiceId: voiceId
                });

                const container = new ContainerBuilder();
                container.addTextDisplayComponents(
                    new TextDisplayBuilder().setContent(`<a:enabled:1507426549681361017> 24/7 mode has been enabled in <#${voiceId}>`)
                );

                return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
            }
        } catch (error) {
            console.error('24/7 mode error:', error);

            const container = new ContainerBuilder();
            container.addTextDisplayComponents(
                new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> An error occurred while toggling 24/7 mode.`)
            );
            return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
        }
    }
};