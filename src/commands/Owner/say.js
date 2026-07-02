module.exports = {
    name: "say",
    category: "Owner",
    aliases: [],
    description: "Make the bot say something",
    args: false,
    usage: "<message>",
    userPerms: [],
    owner: true,
    execute: async (message, args, client, prefix) => {
        let devz = require('../../config.js').ownerID;
        if (!devz.includes(message.author.id)) return;

        const sayMessage = args.join(' ');
        if (!sayMessage) return;

        // Send the message first
        await message.channel.send({ content: sayMessage });

        // Try to delete the command message - silently ignore if fails
        try {
            await message.delete();
        } catch (error) {
            // Silently ignore - do nothing
        }
    },
};