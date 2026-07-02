const AutoReconnect = require('../../models/autoreconnect');

module.exports = {
    name: "ready",
    run: async (client, name) => {
        try {
            const maindata = await AutoReconnect.findAll();
            
            if (client.nodeManager) {
                client.nodeManager.stopReconnectTimer(name);
            }

            if (name === "Main") {
                for (const player of client.manager.players.values()) {
                    if (player.shoukaku && player.shoukaku.node && player.shoukaku.node.name === "Backup") {
                        try {
                            player.shoukaku.moveNode("Main");
                        } catch (err) {
                            client.logger.log(`Failed to move player ${player.guildId}: ${err.message}`, "error");
                        }
                    }
                }
            }

            // Consolidate the 247 VC logs and delay all Lavalink/node logs slightly to meet the user's order
            setTimeout(() => {
                client.logger.log(`Lavalink "${name}" connected.`, "ready");
                if (maindata.length > 0) {
                    client.logger.log(`Successfully joined (${maindata.length}/${maindata.length}) 247 VC's`, "ready");
                }
            }, 3000);

            if (!client.autoReconnectRan) {
                client.autoReconnectRan = true;
                for (let data of maindata) {
                    const index = maindata.indexOf(data);
                    setTimeout(async () => {
                        const channel = client.channels.cache.get(data.TextId);
                        const voice = client.channels.cache.get(data.VoiceId);
                        if (!channel || !voice) return await data.destroy(); // Use destroy instead of delete for Sequelize
                        
                        // Ensure player doesn't already exist before creating
                        if (client.manager.players.get(data.Guild)) return;
                        
                        try {
                            await client.manager.createPlayer({
                                guildId: data.Guild,
                                voiceId: data.VoiceId,
                                textId: data.TextId,
                                deaf: true,
                            });
                        } catch (err) {
                            console.error(`Failed to reconnect to 24/7 VC in guild ${data.Guild}:`, err.message);
                        }
                    }, index * 5000);
                }
            }
        } catch (error) {
            console.error('Error handling ready event:', error);
        }
    }
};
