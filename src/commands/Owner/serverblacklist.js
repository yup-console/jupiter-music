const {
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  MessageFlags
} = require("discord.js");
const blacklistedServerService = require('../../services/blacklistedServerService');

const LOG_CHANNEL_ID = '1516764338202087476';

// Authorized users
const AUTHORIZED_USERS = require('../../config.js').ownerID;

// Send log to channel
async function sendServerBlacklistLog(client, action, targetServer, executor, details = '') {
    try {
        const logChannel = await client.channels.fetch(LOG_CHANNEL_ID);
        if (!logChannel) return;
        
        const logContainer = new ContainerBuilder();
        logContainer.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `## <:warn:1515039763382403296> Server Blacklist ${action} Log\n\n` +
                `**Target Server:** ${targetServer.name || targetServer.id} (${targetServer.id})\n` +
                `**Executed by:** ${executor.username} (${executor.id})\n` +
                `${details ? `**Details:** ${details}` : ''}`
            )
        );
        logContainer.addSeparatorComponents(
            new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
        );
        logContainer.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`-# <t:${Math.floor(Date.now() / 1000)}:F>`)
        );
        
        await logChannel.send({ components: [logContainer], flags: MessageFlags.IsComponentsV2 });
    } catch (error) {
        console.error('Failed to send server blacklist log:', error);
    }
}

// Create help container
function createHelpContainer(client, message) {
    const container = new ContainerBuilder();
    container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
            `## <a:stars_star:1489096333859098706> Server Blacklist Command Help\n\n` +
            `> \`sbl add <serverID>\` - Blacklist a server\n` +
            `> \`sbl remove <serverID>\` - Remove a server from blacklist\n` +
            `> \`sbl show\` - Display all blacklisted servers\n` +
            `> \`sbl reset\` - Clear the entire server blacklist (restricted permission)`
        )
    );
    container.addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
    );
    container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`-# Requested by ${message.author.username}`)
    );
    return container;
}

// Helper function to get Discord timestamp
function getDiscordTimestamp(date) {
    if (!date) return 'Unknown date';
    const timestamp = Math.floor(new Date(date).getTime() / 1000);
    return `<t:${timestamp}:f>`;
}

module.exports = {
    name: "serverblacklist",
    aliases: ["sbl"],
    category: "Owner",
    description: "Manage blacklisted servers",
    usage: "<add/remove/show/reset> <serverID>",
    owner: true,
    execute: async (message, args, client, prefix) => {
        // Check if user is authorized
        if (!AUTHORIZED_USERS.includes(message.author.id)) {
            return message.reply({ content: `<:kross:1490047587401728182> You don't have permission to use this command.` });
        }

        const subcommand = args[0]?.toLowerCase();

        // Show help if no subcommand
        if (!subcommand) {
            const helpContainer = createHelpContainer(client, message);
            return message.channel.send({ components: [helpContainer], flags: MessageFlags.IsComponentsV2 });
        }

        try {
            switch (subcommand) {
                case 'add': {
                    const serverId = args[1];
                    if (!serverId) {
                        return message.reply({ content: `<:kross:1490047587401728182> Please provide a valid server ID.` });
                    }

                    let guild = await client.guilds.fetch(serverId).catch(() => null);
                    if (!guild) {
                        return message.reply({ content: `<:kross:1490047587401728182> I couldn't find a server with that ID or I'm not in that server.` });
                    }

                    const isBlacklisted = await blacklistedServerService.isBlacklisted(serverId);
                    if (isBlacklisted) {
                        return message.reply({ content: `<:kross:1490047587401728182> Server "${guild.name}" is already blacklisted.` });
                    }

                    const success = await blacklistedServerService.addToBlacklist(serverId, message.author.id);
                    if (!success) {
                        return message.reply({ content: `<:kross:1490047587401728182> An error occurred while adding the server to blacklist.` });
                    }

                    await sendServerBlacklistLog(client, 'Add', { id: serverId, name: guild.name }, message.author);
                    await guild.leave().catch(() => {});

                    const container = new ContainerBuilder();
                    container.addTextDisplayComponents(
                        new TextDisplayBuilder().setContent(
                            `<:tikk:1490047533035294800> Server **"${guild.name}"** (${serverId}) has been blacklisted and the bot has left the server.`
                        )
                    );
                    return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
                }

                case 'remove': {
                    const serverId = args[1];
                    if (!serverId) {
                        return message.reply({ content: `<:kross:1490047587401728182> Please provide a valid server ID.` });
                    }

                    const isBlacklisted = await blacklistedServerService.isBlacklisted(serverId);
                    if (!isBlacklisted) {
                        return message.reply({ content: `<:kross:1490047587401728182> Server ${serverId} is not blacklisted.` });
                    }

                    let serverName = serverId;
                    const guild = await client.guilds.fetch(serverId).catch(() => null);
                    if (guild) serverName = guild.name;

                    const success = await blacklistedServerService.removeFromBlacklist(serverId);
                    if (!success) {
                        return message.reply({ content: `<:kross:1490047587401728182> An error occurred while removing the server from blacklist.` });
                    }

                    await sendServerBlacklistLog(client, 'Remove', { id: serverId, name: serverName }, message.author);

                    const container = new ContainerBuilder();
                    container.addTextDisplayComponents(
                        new TextDisplayBuilder().setContent(
                            `<:tikk:1490047533035294800> Server **"${serverName}"** (${serverId}) has been removed from the blacklist.`
                        )
                    );
                    return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
                }

                case 'show': {
                    const blacklistedServers = await blacklistedServerService.getAllBlacklistedServers?.() || 
                                               await blacklistedServerService.getBlacklistedServers?.() || [];

                    if (!Array.isArray(blacklistedServers) || blacklistedServers.length === 0) {
                        return message.reply({ content: `<:kross:1490047587401728182> No servers are currently blacklisted.` });
                    }

                    const itemsPerPage = 10;
                    const totalPages = Math.ceil(blacklistedServers.length / itemsPerPage);
                    let currentPage = 0;

                    const generatePageContainer = async (page, isDisabled = false) => {
                        const start = page * itemsPerPage;
                        const end = Math.min(start + itemsPerPage, blacklistedServers.length);
                        const servers = blacklistedServers.slice(start, end);

                        const serverList = servers.map((server, index) => {
                            const serverId = server.server_id || server.guildId || server.guild_id || server.id;
                            const blacklistedBy = server.blacklisted_by || server.blacklistedBy || server.whitelisted_by || 'Unknown';
                            const blacklistedAtRaw = server.blacklisted_at || server.blacklistedAt || server.createdAt || server.timestamp;
                            
                            // ✅ Convert to Discord timestamp format
                            const blacklistedAt = blacklistedAtRaw ? getDiscordTimestamp(blacklistedAtRaw) : 'Unknown date';
                            
                            return `\`${start + index + 1}.\` **Server ID:** ${serverId}\n> Blacklisted by: <@${blacklistedBy}>\n> Blacklisted at: ${blacklistedAt}`;
                        }).join('\n\n');

                        const container = new ContainerBuilder();
                        container.addTextDisplayComponents(
                            new TextDisplayBuilder().setContent(
                                `## <:warn:1515039763382403296> Blacklisted Servers List\n` +
                                `-# Page ${page + 1}/${totalPages} | Total: ${blacklistedServers.length}\n\n` +
                                `${serverList}`
                            )
                        );
                        container.addSeparatorComponents(
                            new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
                        );

                        if (totalPages > 1) {
                            const menu = new StringSelectMenuBuilder()
                                .setCustomId('sbl_pagination')
                                .setPlaceholder('Select a page')
                                .setDisabled(isDisabled);
                            
                            for (let i = 0; i < totalPages; i++) {
                                menu.addOptions(
                                    new StringSelectMenuOptionBuilder()
                                        .setLabel(`Page ${i + 1}`)
                                        .setDescription(`Go to page ${i + 1}`)
                                        .setValue(`page_${i}`)
                                );
                            }
                            
                            menu.addOptions(
                                new StringSelectMenuOptionBuilder()
                                    .setLabel('Close')
                                    .setDescription('Close this menu')
                                    .setValue('close')
                            );
                            
                            container.addActionRowComponents(new ActionRowBuilder().addComponents(menu));
                        }

                        container.addSeparatorComponents(
                            new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
                        );
                        container.addTextDisplayComponents(
                            new TextDisplayBuilder().setContent(`-# Requested by ${message.author.username}`)
                        );
                        
                        return container;
                    };

                    const container = await generatePageContainer(currentPage, false);
                    const msg = await message.reply({
                        components: [container],
                        flags: MessageFlags.IsComponentsV2
                    });

                    if (totalPages <= 1) return;

                    const collector = msg.createMessageComponentCollector({
                        filter: (i) => i.user.id === message.author.id,
                        time: 300000
                    });

                    collector.on('collect', async (interaction) => {
                        const selectedValue = interaction.values[0];
                        
                        if (selectedValue === 'close') {
                            await msg.delete().catch(() => {});
                            return;
                        }
                        
                        currentPage = parseInt(selectedValue.split('_')[1]);
                        const newContainer = await generatePageContainer(currentPage, false);
                        await interaction.update({
                            components: [newContainer],
                            flags: MessageFlags.IsComponentsV2
                        }).catch(() => {});
                    });

                    collector.on('end', async () => {
                        const disabledContainer = await generatePageContainer(currentPage, true);
                        await msg.edit({
                            components: [disabledContainer],
                            flags: MessageFlags.IsComponentsV2
                        }).catch(() => {});
                    });
                    break;
                }

                case 'reset': {
                    if (!AUTHORIZED_USERS.includes(message.author.id)) {
                        return message.reply({ content: `<:kross:1490047587401728182> You don't have permission to reset the server blacklist.` });
                    }

                    const allServers = await blacklistedServerService.getAllBlacklistedServers?.() || 
                                      await blacklistedServerService.getBlacklistedServers?.() || [];

                    if (!Array.isArray(allServers) || allServers.length === 0) {
                        return message.reply({ content: `<:kross:1490047587401728182> The server blacklist is already empty.` });
                    }

                    await sendServerBlacklistLog(client, 'Reset All', { id: 'N/A', name: 'All Servers' }, message.author, `Removed ${allServers.length} servers`);

                    const count = allServers.length;
                    for (const server of allServers) {
                        const serverId = server.server_id || server.guildId || server.guild_id || server.id;
                        await blacklistedServerService.removeFromBlacklist(serverId);
                    }

                    return message.reply({ content: `<:tikk:1490047533035294800> Successfully cleared the server blacklist (removed ${count} servers).` });
                }

                default: {
                    const helpContainer = createHelpContainer(client, message);
                    return message.channel.send({ components: [helpContainer], flags: MessageFlags.IsComponentsV2 });
                }
            }
        } catch (error) {
            console.error('Server blacklist command error:', error);
            return message.reply({ content: `<:kross:1490047587401728182> An error occurred while processing the command.` });
        }
    }
};