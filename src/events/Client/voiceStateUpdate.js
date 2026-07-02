const { Client, VoiceState } = require("discord.js");
const { KazagumoPlayer } = require("kazagumo");
const reconnect = require("../../models/autoreconnect");
const delay = require("delay");
const { REST } = require("@discordjs/rest");

/**
 * @param {Client} client
 * @param {VoiceState} oldState
 * @param {VoiceState} newState
 * @param {KazagumoPlayer} player
 * @returns {Promise<void>}
 */

module.exports = {
    name: "voiceStateUpdate",
    run: async (client, oldState, newState) => {
        let guildId = newState.guild.id;
        const player = client.manager.players.get(guildId);
        const reconnectAuto = await reconnect.findOne({ where: { Guild: newState.guild.id } });

        // Return if no player
        if (!player) return;

        // Check if bot is manually disconnected
        if (oldState.id === client.user.id && oldState.channelId && !newState.channelId) {
            if (reconnectAuto) return;
            const text = player.textId;

            // Completely destroy the connection and reset player state
            player.queue.clear();
            if (player.queue) {
                player.queue.current = null;
                player.queue.previous = null;
            }
            if (player.data) player.data.clear();
            
            client.manager.players.delete(guildId);
            player.destroy();

            // Delete the voice adapter guild cache to prevent "already joined" errors
            try {
                oldState.guild.voiceStates.cache.delete(client.user.id);
                // In case @discordjs/voice is caching it
                const { getVoiceConnection } = require('@discordjs/voice');
                const connection = getVoiceConnection(guildId);
                if (connection) connection.destroy();
            } catch (e) {}

            // Send normal disconnect message instead of embed
            const channel = client.channels.cache.get(text);
            if (channel) {
                channel.send({ content: '<:warn:1515039763382403296> I have been disconnected from the voice channel. Player cleared.' }).then(msg => {
                    setTimeout(() => {
                        msg.delete().catch(() => {});
                    }, 5000);
                });
            }
            return;
        }

        // Auto-stop logic for voice channel inactivity
        if (oldState.channelId && oldState.channelId === player.voiceId) {
            // Check if someone left or moved from the bot's channel
            if (!newState.channelId || newState.channelId !== oldState.channelId) {
                const voiceChannel = oldState.channel || client.channels.cache.get(oldState.channelId);
                if (!voiceChannel) return;
                
                const members = voiceChannel.members.filter(m => !m.user.bot);
                
                if (members.size === 0) {
                    // Everyone left vc
                    const textId = player.textId;
                    const isPlaying = player.queue.current;
                    
                    if (isPlaying) {
                        player.queue.clear();
                        player.data.delete("autoplaySystem");
                        player.data.delete("autoplay");
                        player.loop = 'none';
                        player.playing = false;
                        player.paused = false;
                        player.skip();
                        
                        const channel = client.channels.cache.get(textId);
                        if (channel) {
                            channel.send({ content: '<:warn:1515039763382403296> Everyone left vc, stopping the music.' }).catch(() => {});
                        }
                    }
                    
                    if (!reconnectAuto) {
                        player.destroy(); // Destroys the connection and clears player if 24/7 is disabled
                    }
                }
            }
        }
    }
};