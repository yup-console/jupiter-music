module.exports = {
    name: "serverinvite",
    category: "Owner",
    aliases: ["sinv"],
    description: "Get invite link for a specified server",
    args: true,
    usage: "<server_id>",
    permission: [],
    owner: true,

    execute: async (message, args, client, prefix) => {
        const authorizedUsers = require('../../config.js').ownerID;

        if (!authorizedUsers.includes(message.author.id)) {
            return message.channel.send(`<:kross:1490047587401728182> You are not authorized to use this command!`);
        }

        if (!args.length) {
            return message.channel.send(`<:kross:1490047587401728182> Please provide a server ID!`);
        }

        const serverID = args[0];
        const guild = client.guilds.cache.get(serverID);

        if (!guild) {
            return message.channel.send(`<:kross:1490047587401728182> I couldn't find a server with ID: ${serverID}`);
        }

        try {
            const channel = guild.channels.cache.find(
                channel => channel.type === 0 && channel.permissionsFor(guild.members.me).has(['CreateInstantInvite'])
            );

            if (!channel) {
                return message.channel.send(`<:kross:1490047587401728182> I don't have permission to create invites in any channel of that server!`);
            }

            // ✅ Invite: 1 use only, expires in 10 minutes
            const invite = await channel.createInvite({
                maxAge: 600, // 10 minutes
                maxUses: 1,
                reason: `Invite requested by ${message.author.tag}`
            });

            // ✅ Simple format: ServerName - link
            message.channel.send({
                content: `${guild.name} - ${invite.url}`
            });

        } catch (error) {
            console.error(error);
            message.channel.send(`<:kross:1490047587401728182> There was an error creating the invite: \`${error.message}\``);
        }
    }
};