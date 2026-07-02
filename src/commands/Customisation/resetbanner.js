const {
    ContainerBuilder,
    TextDisplayBuilder,
    SeparatorBuilder,
    SeparatorSpacingSize,
    MessageFlags,
    PermissionsBitField,
} = require('discord.js');

module.exports = {
  voteOnly: true,
    name: 'resetbanner',
    category: 'Customisation',
    aliases: ['clearbanner', 'clearserverbanner'],
    description: "Reset the bot's server-specific banner back to the global default.",
    usage: 'resetbanner',
    args: false,
    cooldown: 15,
    userPrams: [],   // permission checked manually below
    botPrams: [],
    owner: false,

    execute: async (message, args, client, prefix) => {
        // ── Permission check ──────────────────────────────────────────────
        const isOwner = client.config.ownerID.includes(message.author.id);
        const isGuildOwner = message.guild.ownerId === message.author.id;
        const hasManage = message.member.permissions.has(PermissionsBitField.Flags.ManageGuild);

        if (!isOwner && !isGuildOwner && !hasManage) {
            const container = new ContainerBuilder();
            container.addTextDisplayComponents(
                new TextDisplayBuilder().setContent(
                    `<:kross:1490047587401728182> You need the **Manage Server** permission (or be the server owner) to use this command.`
                )
            );
            return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
        }

        // ── Reset via Discord's per-guild profile API (null = clear override) ──
        try {
            await message.guild.members.editMe({ banner: null });

            const container = new ContainerBuilder();
            container.addTextDisplayComponents(
                new TextDisplayBuilder().setContent(`# <:tikk:1490047533035294800> Server Banner Reset`)
            );
            container.addSeparatorComponents(
                new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
            );
            container.addTextDisplayComponents(
                new TextDisplayBuilder().setContent(
                    `*Use \`${prefix}setbanner\` to set a new custom banner at any time.*`
                )
            );
            container.addSeparatorComponents(
                new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
            );
            container.addTextDisplayComponents(
                new TextDisplayBuilder().setContent(`-# Reset by ${message.author.username}`)
            );
            return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });

        } catch (err) {
            console.error('[resetbanner] Discord API error:', err);
            const container = new ContainerBuilder();
            container.addTextDisplayComponents(
                new TextDisplayBuilder().setContent(
                    `<:kross:1490047587401728182> Failed to reset the server banner: \`${err.message || 'Unknown error.'}\``
                )
            );
            return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
        }
    },
};
