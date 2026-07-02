const {
  ContainerBuilder,
  TextDisplayBuilder,
  MessageFlags
} = require("discord.js");

module.exports = {
    name: "dm",
    category: "Owner",
    description: "Sends a direct message to a specified user",
    args: true,
    usage: "<user_mention/user_id> <message>",
    userPerms: [],
    owner: true,
    execute: async (message, args, client) => {
        const ownerIds = require('../../config.js').ownerID;
        if (!ownerIds.includes(message.author.id)) return;

        let userId = args[0];
        
        if (message.mentions.users.size > 0) {
            userId = message.mentions.users.first().id;
        } else {
            userId = userId.replace(/[<@!>]/g, '');
        }

        const dmMessage = args.slice(1).join(" ");

        if (!userId || !dmMessage) {
            const errorContainer = new ContainerBuilder();
            errorContainer.addTextDisplayComponents(
                new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Please provide a valid user mention or ID and message.`)
            );
            return message.reply({ components: [errorContainer], flags: MessageFlags.IsComponentsV2 });
        }

        const targetUser = await client.users.fetch(userId).catch(() => null);
        
        if (!targetUser) {
            const errorContainer = new ContainerBuilder();
            errorContainer.addTextDisplayComponents(
                new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Could not find a user with that mention/ID.`)
            );
            return message.reply({ components: [errorContainer], flags: MessageFlags.IsComponentsV2 });
        }

        try {
            await targetUser.send(dmMessage);
            
            const successContainer = new ContainerBuilder();
            successContainer.addTextDisplayComponents(
                new TextDisplayBuilder().setContent(`<:tikk:1490047533035294800> Successfully sent a DM to ${targetUser.username}`)
            );
            await message.reply({ components: [successContainer], flags: MessageFlags.IsComponentsV2 });
            
        } catch (error) {
            const errorContainer = new ContainerBuilder();
            errorContainer.addTextDisplayComponents(
                new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Couldn't send DM. Their DMs might be disabled or they have blocked the bot.`)
            );
            await message.reply({ components: [errorContainer], flags: MessageFlags.IsComponentsV2 });
        }
    },
};