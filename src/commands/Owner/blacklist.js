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
const BlacklistModel = require('../../models/blacklist');
const sendLog = require('../../utils/sendLog');

// Array of authorized user IDs who can use blacklist commands
const AUTHORIZED_USERS = require('../../config.js').ownerID;

// Special array for users who can use the reset command
const RESET_AUTHORIZED_USERS = require('../../config.js').ownerID;

// Log channel ID
const LOG_CHANNEL_ID = '1516764302240120842';

// Helper function to get user from mention or ID
async function resolveUser(message, arg, client) {
    if (!arg) return null;
    
    const mentionedUser = message.mentions.members?.first();
    if (mentionedUser) return mentionedUser;
    
    if (message.guild) {
        try {
            const userFromGuild = message.guild.members.cache.get(arg);
            if (userFromGuild) return userFromGuild;
            
            try {
                const fetchedMember = await message.guild.members.fetch(arg);
                if (fetchedMember) return fetchedMember;
            } catch (fetchError) {}
        } catch (error) {}
    }
    
    try {
        const user = await client.users.fetch(arg);
        if (user) {
            return {
                id: user.id,
                user: user
            };
        }
    } catch (error) {}
    
    return null;
}

// Send log to channel
async function sendBlacklistLog(client, action, targetUser, executor, details = '') {
    try {
        const logChannel = await client.channels.fetch(LOG_CHANNEL_ID);
        if (!logChannel) return;
        
        const logContainer = new ContainerBuilder();
        logContainer.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `## <:warn:1515039763382403296> Blacklist ${action} Log\n\n` +
                `**Target:** ${targetUser.username} (${targetUser.id})\n` +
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
        console.error('Failed to send blacklist log:', error);
    }
}

// Create container for blacklist operations
function createContainer(client, username, action) {
    const container = new ContainerBuilder();
    container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
            `<:tikk:1490047533035294800> ${username} has been ${action} the blacklist.`
        )
    );
    return container;
}

// Create help container
function createHelpContainer(client, message) {
    const container = new ContainerBuilder();
    container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
            `## <a:stars_star:1489096333859098706> Blacklist Command Help\n\n` +
            `> \`blacklist add <@user|userID>\` - Add a user to blacklist\n` +
            `> \`blacklist remove <@user|userID>\` - Remove a user from blacklist\n` +
            `> \`blacklist show\` - Display all blacklisted users\n` +
            `> \`blacklist reset\` - Clear the entire blacklist (restricted permission)`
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

// Create pagination dropdown
function createPaginationDropdown(totalPages, disabled = false) {
    const menu = new StringSelectMenuBuilder()
        .setCustomId('pagination')
        .setPlaceholder('Select a page')
        .setDisabled(disabled);
    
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
    
    return new ActionRowBuilder().addComponents(menu);
}

module.exports = {
    name: 'blacklist',
    category: 'Owner',
    aliases: ['bl'],
    description: 'Manage blacklisted users',
    usage: '<add/remove/show/reset> [@user|userID]',
    userPerms: [],
    botPerms: [],
    owner: true,
    guildOnly: false,

    execute: async (message, args, client) => {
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
                    const targetUser = await resolveUser(message, args[1], client);
                    if (!targetUser) {
                        return message.reply({ content: `<:kross:1490047587401728182> Please mention a user or provide a valid user ID.` });
                    }

                    const [blacklist, created] = await BlacklistModel.findOrCreate({
                        where: { userId: targetUser.id }
                    });

                    // Send log
                    await sendBlacklistLog(client, 'Add', targetUser.user, message.author);

                    const container = createContainer(
                        client,
                        targetUser.user.username,
                        created ? 'added to' : 'already in'
                    );
                    return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
                }

                case 'remove': {
                    const targetUser = await resolveUser(message, args[1], client);
                    if (!targetUser) {
                        return message.reply({ content: `<:kross:1490047587401728182> Please mention a user or provide a valid user ID.` });
                    }

                    const deleted = await BlacklistModel.destroy({
                        where: { userId: targetUser.id }
                    });

                    // Send log
                    if (deleted) {
                        await sendBlacklistLog(client, 'Remove', targetUser.user, message.author);
                    }

                    const container = createContainer(
                        client,
                        targetUser.user.username,
                        deleted ? 'removed from' : 'not found in'
                    );
                    return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
                }

                case 'show': {
                    const blacklistedUsers = await BlacklistModel.findAll();
                    if (!blacklistedUsers.length) {
                        return message.reply({ content: `<:kross:1490047587401728182> No users are currently blacklisted.` });
                    }

                    let currentPage = 0;
                    const itemsPerPage = 10;
                    const totalPages = Math.ceil(blacklistedUsers.length / itemsPerPage);

                    const generatePageContainer = async (page, isDisabled = false) => {
                        const start = page * itemsPerPage;
                        const end = Math.min(start + itemsPerPage, blacklistedUsers.length);
                        const users = blacklistedUsers.slice(start, end);

                        const userList = await Promise.all(users.map(async (entry, index) => {
                            try {
                                const user = await client.users.fetch(entry.userId);
                                return `\`${start + index + 1}.\` ${user.username} (ID: ${user.id})`;
                            } catch {
                                return `\`${start + index + 1}.\` Unknown User (ID: ${entry.userId})`;
                            }
                        }));

                        const container = new ContainerBuilder();
                        container.addTextDisplayComponents(
                            new TextDisplayBuilder().setContent(
                                `## <:warn:1515039763382403296> Blacklisted Users List\n` +
                                `-# Page ${page + 1}/${totalPages}\n\n` +
                                `${userList.join('\n')}`
                            )
                        );
                        container.addSeparatorComponents(
                            new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
                        );
                        
                        // Add dropdown (disabled if isDisabled is true)
                        const dropdown = createPaginationDropdown(totalPages, isDisabled);
                        container.addActionRowComponents(dropdown);
                        
                        container.addSeparatorComponents(
                            new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
                        );
                        container.addTextDisplayComponents(
                            new TextDisplayBuilder().setContent(`-# Requested by ${message.author.username}`)
                        );
                        return container;
                    };

                    const container = await generatePageContainer(currentPage, false);
                    const dropdown = createPaginationDropdown(totalPages, false);
                    // Note: dropdown is already added inside generatePageContainer

                    const msg = await message.channel.send({
                        components: [container],
                        flags: MessageFlags.IsComponentsV2
                    });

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
                        // ✅ FIX: Container rahega, sirf dropdown disable hoga
                        const disabledContainer = await generatePageContainer(currentPage, true);
                        await msg.edit({
                            components: [disabledContainer],
                            flags: MessageFlags.IsComponentsV2
                        }).catch(() => {});
                    });
                    break;
                }

                case 'reset': {
                    if (!RESET_AUTHORIZED_USERS.includes(message.author.id)) {
                        return message.reply({ content: `<:kross:1490047587401728182> You don't have permission to reset the blacklist.` });
                    }

                    const count = await BlacklistModel.count();
                    if (count === 0) {
                        return message.reply({ content: `<:kross:1490047587401728182> The blacklist is already empty.` });
                    }

                    // Send log before reset
                    await sendBlacklistLog(client, 'Reset All', { username: 'All Users', id: 'N/A' }, message.author, `Removed ${count} users`);

                    await BlacklistModel.destroy({ where: {} });
                    return message.reply({ content: `<:tikk:1490047533035294800> Successfully cleared the blacklist (removed ${count} users).` });
                }

                default: {
                    const helpContainer = createHelpContainer(client, message);
                    return message.channel.send({ components: [helpContainer], flags: MessageFlags.IsComponentsV2 });
                }
            }
        } catch (error) {
            console.error('Blacklist command error:', error);
            return message.reply({ content: `<:kross:1490047587401728182> An error occurred while processing the command.` });
        }
    }
};