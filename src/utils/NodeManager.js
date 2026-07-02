const { EmbedBuilder } = require('discord.js');

class NodeManager {
    constructor(client) {
        this.client = client;
        this.intervals = new Map();
        this.musicOffline = false;
        this.dmsSent = false;
    }

    startReconnectTimer(nodeName) {
        if (this.intervals.has(nodeName)) return;

        let intervalTime = 15 * 1000; // 15 seconds
        let maxRetries = (10 * 60 * 1000) / intervalTime;
        let retries = 0;

        this.client.logger.log(`Starting 10m reconnect timer for node ${nodeName}`, "warn");

        const interval = setInterval(() => {
            const shoukaku = this.client.manager.shoukaku;
            const node = shoukaku.nodes.get(nodeName);
            
            // If the node is already connected, stop the timer
            if (node && node.state === 1) {
                this.client.logger.log(`Successfully reconnected to Lavalink node ${nodeName}`, "ready");
                this.stopReconnectTimer(nodeName);
                return;
            }

            retries++;
            if (retries > maxRetries) {
                this.client.logger.log(`Failed to reconnect to node ${nodeName} after 10 minutes. Giving up.`, "error");
                this.stopReconnectTimer(nodeName);
                return;
            }

            this.client.logger.log(`Attempting to reconnect to Lavalink node ${nodeName} (Attempt ${retries}/${maxRetries})...`, "log");
            this.forceReconnect(nodeName);
        }, intervalTime);

        this.intervals.set(nodeName, interval);
    }

    stopReconnectTimer(nodeName) {
        if (this.intervals.has(nodeName)) {
            clearInterval(this.intervals.get(nodeName));
            this.intervals.delete(nodeName);
            this.client.logger.log(`Stopped reconnect timer for node ${nodeName}`, "log");
        }
    }

    forceReconnect(nodeName) {
        const shoukaku = this.client.manager.shoukaku;
        const node = shoukaku.nodes.get(nodeName);
        
        if (node) {
            try {
                node.connect();
            } catch (e) {
                this.client.logger.log(`Failed to connect node ${nodeName}: ${e.message}`, "error");
            }
        } else {
            const nodeConfig = this.client.config.nodes.find(n => n.name === nodeName);
            if (nodeConfig) {
                shoukaku.addNode(nodeConfig);
            }
        }
    }

    async sendOwnerDM(message) {
        const owners = this.client.config.ownerID;
        for (const ownerId of owners) {
            try {
                const user = await this.client.users.fetch(ownerId);
                if (user) {
                    await user.send({
                        embeds: [
                            new EmbedBuilder()
                                .setTitle("⚠️ Lavalink System Alert")
                                .setDescription(message)
                                .setColor("#ff0000")
                                .setTimestamp()
                        ]
                    });
                }
            } catch (err) {
                this.client.logger.log(`Failed to send DM to owner ${ownerId}`, "error");
            }
        }
    }
}

module.exports = NodeManager;
