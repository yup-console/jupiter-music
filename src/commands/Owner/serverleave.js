const {
  ContainerBuilder,
  TextDisplayBuilder,
  MessageFlags
} = require("discord.js");

module.exports = {
    name: "serverleave",
    category: "Owner",
    aliases: ["sleft", "sleave"],
    description: "Leave a server by ID",
    args: true,
    usage: "<serverID>",
    permission: [],
    owner: true,
    execute: async (message, args, client, prefix) => {
        const id = args[0];
        if (!id) {
            const container = new ContainerBuilder();
            container.addTextDisplayComponents(
                new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Please provide a server ID.`)
            );
            return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
        }

        let guild = await client.guilds.fetch(id).catch(() => null);
        if (!guild) {
            const container = new ContainerBuilder();
            container.addTextDisplayComponents(
                new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Invalid server ID. I couldn't find that server.`)
            );
            return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
        }

        await guild.leave();

        const container = new ContainerBuilder();
        container.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`<:tikk:1490047533035294800> Successfully left server \`${id}\``)
        );
        return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
    }
};