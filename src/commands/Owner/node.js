const {
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  MessageFlags
} = require("discord.js");

module.exports = {
    name: "node",
    category: "Owner",
    description: "View Lavalink node statistics",
    args: false,
    usage: "",
    userPerms: [],
    owner: true,
    execute: async (message, args, client, prefix) => {
        if (args[0] && args[0].toLowerCase() === 'reconnect') {
            const nodeName = args[1];
            if (!nodeName) {
                return message.reply({ content: `<:kross:1490047587401728182> Please provide a node name. Example: \`node reconnect Main\`` });
            }
            if (client.nodeManager) {
                client.nodeManager.forceReconnect(nodeName);
                return message.reply({ content: `<:tikk:1490047533035294800> Forced reconnection attempt for node \`${nodeName}\`.` });
            } else {
                return message.reply({ content: `<:kross:1490047587401728182> Node manager is not initialized.` });
            }
        }

        // Create container with Lavalink info
        const container = new ContainerBuilder();
        
        // Header
        container.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`## <:warn:1515039763382403296> Lavalink Nodes`)
        );
        container.addSeparatorComponents(
            new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
        );

        const nodesConfig = client.config.nodes || [];
        let desc = "";

        if (client.nodeManager && client.nodeManager.musicOffline) {
            desc += "⚠️ **MUSIC SYSTEM IS OFFLINE** ⚠️\n\n";
        }

        if (nodesConfig.length === 0) {
            desc += "No Lavalink nodes are currently configured.";
        } else {
            const nodeDescriptions = nodesConfig.map(nodeConfig => {
                const shoukakuNode = client.manager.shoukaku.nodes.get(nodeConfig.name);
                const stateCode = shoukakuNode ? shoukakuNode.state : 3;
                const stateMap = { 0: "Disconnected", 1: "Connected", 2: "Disconnected", 3: "Disconnected" };
                const status = stateMap[stateCode] || "UNKNOWN";
                
                let nodeInfo = `<:lavalink:1515053067823878365> **${nodeConfig.name || "Music"} Node**\nStatus: ${status}`;
                
                if (status === "Connected" && shoukakuNode.stats) {
                    nodeInfo += 
                        `\nPlayers: ${shoukakuNode.stats.players || 0}` +
                        `\nPlaying Players: ${shoukakuNode.stats.playingPlayers || 0}` +
                        `\nUptime: ${new Date(shoukakuNode.stats.uptime).toISOString().slice(11, 19)}` +
                        `\n\n<:stats:1515052868841766992> **Memory**` +
                        `\nReservable: ${Math.round(shoukakuNode.stats.memory.reservable / 1024 / 1024)} MB` +
                        `\nUsed: ${Math.round(shoukakuNode.stats.memory.used / 1024 / 1024)} MB` +
                        `\nFree: ${Math.round(shoukakuNode.stats.memory.free / 1024 / 1024)} MB` +
                        `\nAllocated: ${Math.round(shoukakuNode.stats.memory.allocated / 1024 / 1024)} MB` +
                        `\n\n<:CPU:1517213596810219752> **CPU**` +
                        `\nCores: ${shoukakuNode.stats.cpu.cores}` +
                        `\nSystem Load: ${(Math.round(shoukakuNode.stats.cpu.systemLoad * 100) / 100).toFixed(2)}%` +
                        `\nLavalink Load: ${(Math.round(shoukakuNode.stats.cpu.lavalinkLoad * 100) / 100).toFixed(2)}%`;
                }
                return nodeInfo;
            });

            // Build description with separators between nodes
            for (let i = 0; i < nodeDescriptions.length; i++) {
                desc += nodeDescriptions[i];
                if (i < nodeDescriptions.length - 1) {
                    desc += '\n';
                }
            }
        }

        container.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(desc)
        );

        // ✅ Separator between nodes - add each node separately with SeparatorBuilder in between
        // Since we can't put SeparatorBuilder inside text, we'll build differently
        // Rebuild container properly with SeparatorBuilder between nodes
        const finalContainer = new ContainerBuilder();
        
        // Header
        finalContainer.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`## <:warn:1515039763382403296> Lavalink Nodes`)
        );
        finalContainer.addSeparatorComponents(
            new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
        );

        if (client.nodeManager && client.nodeManager.musicOffline) {
            finalContainer.addTextDisplayComponents(
                new TextDisplayBuilder().setContent("⚠️ **MUSIC SYSTEM IS OFFLINE** ⚠️")
            );
            finalContainer.addSeparatorComponents(
                new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
            );
        }

        if (nodesConfig.length === 0) {
            finalContainer.addTextDisplayComponents(
                new TextDisplayBuilder().setContent("No Lavalink nodes are currently configured.")
            );
        } else {
            // Add each node with SeparatorBuilder between them
            for (let i = 0; i < nodesConfig.length; i++) {
                const nodeConfig = nodesConfig[i];
                const shoukakuNode = client.manager.shoukaku.nodes.get(nodeConfig.name);
                const stateCode = shoukakuNode ? shoukakuNode.state : 3;
                const stateMap = { 0: "Disconnected", 1: "Connected", 2: "Disconnected", 3: "Disconnected" };
                const status = stateMap[stateCode] || "UNKNOWN";
                
                let nodeInfo = `<:lavalink:1515053067823878365> **${nodeConfig.name || "Music"} Node**\nStatus: ${status}`;
                
                if (status === "Connected" && shoukakuNode.stats) {
                    nodeInfo += 
                        `\nPlayers: ${shoukakuNode.stats.players || 0}` +
                        `\nPlaying Players: ${shoukakuNode.stats.playingPlayers || 0}` +
                        `\nUptime: ${new Date(shoukakuNode.stats.uptime).toISOString().slice(11, 19)}` +
                        `\n\n<:stats:1515052868841766992> **Memory**` +
                        `\nReservable: ${Math.round(shoukakuNode.stats.memory.reservable / 1024 / 1024)} MB` +
                        `\nUsed: ${Math.round(shoukakuNode.stats.memory.used / 1024 / 1024)} MB` +
                        `\nFree: ${Math.round(shoukakuNode.stats.memory.free / 1024 / 1024)} MB` +
                        `\nAllocated: ${Math.round(shoukakuNode.stats.memory.allocated / 1024 / 1024)} MB` +
                        `\n\n<:CPU:1517213596810219752> **CPU**` +
                        `\nCores: ${shoukakuNode.stats.cpu.cores}` +
                        `\nSystem Load: ${(Math.round(shoukakuNode.stats.cpu.systemLoad * 100) / 100).toFixed(2)}%` +
                        `\nLavalink Load: ${(Math.round(shoukakuNode.stats.cpu.lavalinkLoad * 100) / 100).toFixed(2)}%`;
                }
                
                finalContainer.addTextDisplayComponents(
                    new TextDisplayBuilder().setContent(nodeInfo)
                );
                
                // ✅ Separator between nodes (except after last)
                if (i < nodesConfig.length - 1) {
                    finalContainer.addSeparatorComponents(
                        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
                    );
                }
            }
        }

        finalContainer.addSeparatorComponents(
            new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
        );
        finalContainer.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`-# Requested by ${message.author.username}`)
        );

        await message.reply({ components: [finalContainer], flags: MessageFlags.IsComponentsV2 });
    }
};