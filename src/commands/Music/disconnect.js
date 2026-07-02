const {
  ContainerBuilder,
  TextDisplayBuilder,
  MessageFlags
} = require('discord.js');

module.exports = {
    name: 'disconnect',
    category: 'Music',
    aliases: ["dc", "leave", "quit"],
    description: 'Disconnects the bot from voice channel',
    args: false,
    usage: '',
    userPerms: [],
    cooldown: 3,
    botPerms: ['EmbedLinks'],
    owner: false,
    player: false,
    inVoiceChannel: true,
    sameVoiceChannel: true,
    execute: async (message, args, client, prefix) => {
        try {
            // Get the player
            const player = client.manager.players.get(message.guild.id);
            
            // Check if there's a player
            if (!player) {
                const container = new ContainerBuilder();
                container.addTextDisplayComponents(
                    new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> I'm not connected to any voice channel!`)
                );
                return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
            }
            
            // Get the channel name before destroying the player
            const channelName = message.member.voice.channel.name;
            
            // Stop any playback and clear player state
            player.queue.clear();
            player.queue.current = null;
            player.queue.previous = null;
            player.data.clear();
            
            // Delete from manager manually in case destroy doesn't do it quickly enough
            client.manager.players.delete(message.guild.id);
            
            // Destroy the player
            await player.destroy();
            
            // Force discord voice state disconnect
            try {
                if (message.guild.members.me.voice.channel) {
                    message.guild.members.me.voice.disconnect();
                }
            } catch (e) {
                // Ignore errors from forcing voice disconnect
            }
            
            // Send success message
            const container = new ContainerBuilder();
            container.addTextDisplayComponents(
                new TextDisplayBuilder().setContent(`<:tikk:1490047533035294800> Successfully disconnected from **${channelName}**!`)
            );
            
            return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 }).catch(e => {
                message.channel.send({ components: [container], flags: MessageFlags.IsComponentsV2 }).catch(console.error);
            });
        } catch (error) {
            console.error('Error in disconnect command:', error);
            
            const container = new ContainerBuilder();
            container.addTextDisplayComponents(
                new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> An error occurred while disconnecting. Please try again.`)
            );
            
            return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 }).catch(e => {
                message.channel.send({ components: [container], flags: MessageFlags.IsComponentsV2 }).catch(console.error);
            });
        }
    }
};