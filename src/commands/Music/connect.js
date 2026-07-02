const {
  ContainerBuilder,
  TextDisplayBuilder,
  MessageFlags,
  PermissionFlagsBits
} = require("discord.js");

module.exports = {
    name: 'connect',
    aliases: ["join", "j"],
    category: 'Music',
    description: 'Join a voice channel',
    args: false,
    usage: '',
    cooldown: 3,
    userPerms: [],
    botPerms: ['Connect', 'Speak', 'EmbedLinks'],
    owner: false,
    player: false,
    inVoiceChannel: true,
    sameVoiceChannel: false,
    execute: async (message, args, client, prefix) => {
        try {
            const { channel } = message.member.voice;
            
            // Check if user is in a voice channel
            if (!channel) {
                return sendErrorContainer(message, "You need to be in a voice channel to use this command!");
            }

            // Check if bot is already in a voice channel
            if (message.guild.members.me.voice.channel) {
                if (message.guild.members.me.voice.channelId === channel.id) {
                    return sendSuccessContainer(message, "I'm already in your voice channel!");
                } else {
                    return sendErrorContainer(message, `I'm already connected to <#${message.guild.members.me.voice.channelId}>!`);
                }
            }

            // Check permissions
            const permissions = channel.permissionsFor(message.guild.members.me);
            if (!permissions.has(PermissionFlagsBits.Connect) || !permissions.has(PermissionFlagsBits.Speak)) {
                return sendErrorContainer(message, "I don't have permission to join or speak in your voice channel!");
            }

            // Check if channel is full
            if (channel.full && !permissions.has(PermissionFlagsBits.MoveMembers)) {
                return sendErrorContainer(message, "Your voice channel is full! I can't join unless I have permission to move members.");
            }
            
            // Check for music manager availability
            if (!client.manager) {
                return sendErrorContainer(message, "Music system is not initialized.");
            }
            
            try {
                // Check for existing player
                const existingPlayer = client.manager.players.get(message.guild.id);
                
                if (existingPlayer) {
                    // If player exists but is not connected to this channel
                    if (existingPlayer.voiceId !== channel.id) {
                        // We need to destroy and recreate it
                        await existingPlayer.destroy();
                        // Wait to ensure cleanup
                        await new Promise(resolve => setTimeout(resolve, 500));
                    } else {
                        // Player already exists and is in the right channel
                        return sendSuccessContainer(message, `Already connected to <#${channel.id}>!`);
                    }
                }
                
                // Create a new player with specific Kazagumo options
                const player = await client.manager.createPlayer({
                    guildId: message.guild.id,
                    voiceId: channel.id,
                    textId: message.channel.id,
                    shardId: message.guild.shardId || 0,
                    deaf: true
                });
                
                // Verify the connection was successful
                if (!player) {
                    return sendErrorContainer(message, "Failed to create player.");
                }
                
                return sendSuccessContainer(message, `Successfully joined <#${channel.id}>!`);
            } catch (error) {
                console.error('Kazagumo error:', error);
                
                // Handle specific Kazagumo errors
                if (error.message && error.message.includes("Player is already connected")) {
                    return sendSuccessContainer(message, `Already connected to <#${channel.id}>!`);
                }
                
                return sendErrorContainer(message, `Failed to join: ${error.message || "Unknown error"}`);
            }
        } catch (error) {
            console.error('Error in connect command:', error);
            return sendErrorContainer(message, "An unexpected error occurred. Please try again later.");
        }
    }
};

/**
 * Send an error container message
 * @param {Message} message Discord message object
 * @param {string} description Error description
 * @returns {Promise<Message>}
 */
function sendErrorContainer(message, description) {
    const container = new ContainerBuilder();
    container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> ${description}`)
    );
    
    return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 }).catch(() => {
        return message.channel.send({ components: [container] }).catch(console.error);
    });
}

/**
 * Send a success container message
 * @param {Message} message Discord message object
 * @param {string} description Success description
 * @returns {Promise<Message>}
 */
function sendSuccessContainer(message, description) {
    const container = new ContainerBuilder();
    container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:tikk:1490047533035294800> ${description}`)
    );
    
    return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 }).catch(() => {
        return message.channel.send({ components: [container] }).catch(console.error);
    });
}