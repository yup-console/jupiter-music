const {
    ContainerBuilder,
    TextDisplayBuilder,
    SeparatorBuilder,
    SeparatorSpacingSize,
    MessageFlags,
    PermissionsBitField,
} = require('discord.js');
const { fetchImageBuffer, isValidImageUrl } = require('../../utils/imageToBuffer');

module.exports = {
  voteOnly: true,
    name: 'setbanner',
    category: 'Customisation',
    aliases: ['serverbanner', 'setguildbanner'],
    description: "Set a custom bot banner for this server only using Discord's per-guild profile feature.",
    usage: 'setbanner <image URL | attachment>',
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

        // ── Resolve image URL ─────────────────────────────────────────────
        let imageUrl = args[0] || null;
        const attachment = message.attachments.first();
        if (attachment) imageUrl = attachment.url;

        if (!imageUrl) {
            const container = new ContainerBuilder();
            container.addTextDisplayComponents(
                new TextDisplayBuilder().setContent(`# Set Server Bot Banner`)
            );
            container.addSeparatorComponents(
                new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
            );
            container.addTextDisplayComponents(
                new TextDisplayBuilder().setContent(
                    `Set a custom bot profile banner that only appears in **this server** using Discord's native per-guild profile feature.\n\n` +
                    `**Usage**\n` +
                    `> \`${prefix}setbanner <image URL>\`\n` +
                    `> \`${prefix}setbanner\` *(with an attached image)*\n\n` +
                    `**Supported formats:** PNG, JPG, GIF, WEBP — max 10 MB\n` +
                    `**Recommended size:** 600×240 px (5:2 ratio)`
                )
            );
            container.addSeparatorComponents(
                new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
            );
            container.addTextDisplayComponents(
                new TextDisplayBuilder().setContent(`-# Requested by ${message.author.username}`)
            );
            return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
        }

        // Basic URL sanity check
        if (!isValidImageUrl(imageUrl)) {
            const container = new ContainerBuilder();
            container.addTextDisplayComponents(
                new TextDisplayBuilder().setContent(
                    `<:kross:1490047587401728182> That doesn't look like a valid image URL. Supported formats: \`png\`, \`jpg\`, \`jpeg\`, \`gif\`, \`webp\`.`
                )
            );
            return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
        }

        // ── Fetch image ───────────────────────────────────────────────────
        const loadingMsg = await message.reply({ content: '<a:loading:1489520041434157259> Fetching image…' });

        let imageBuffer;
        try {
            const result = await fetchImageBuffer(imageUrl);
            imageBuffer = result.buffer;
        } catch (err) {
            await loadingMsg.delete().catch(() => {});
            const container = new ContainerBuilder();
            container.addTextDisplayComponents(
                new TextDisplayBuilder().setContent(
                    `<:kross:1490047587401728182> Failed to fetch the image: \`${err.message}\``
                )
            );
            return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
        }

        // ── Apply via Discord's per-guild profile API ─────────────────────
        try {
            await message.guild.members.editMe({ banner: imageBuffer });

            await loadingMsg.delete().catch(() => {});

            const container = new ContainerBuilder();
            container.addTextDisplayComponents(
                new TextDisplayBuilder().setContent(`# <:tikk:1490047533035294800> Server Banner Updated`)
            );
            container.addSeparatorComponents(
                new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
            );
            container.addTextDisplayComponents(
                new TextDisplayBuilder().setContent(
                    `*Use \`${prefix}resetbanner\` to revert back to the default banner in this server.*`
                )
            );
            container.addSeparatorComponents(
                new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
            );
            container.addTextDisplayComponents(
                new TextDisplayBuilder().setContent(`-# Set by ${message.author.username}`)
            );
            return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });

        } catch (err) {
            await loadingMsg.delete().catch(() => {});
            console.error('[setbanner] Discord API error:', err);

            let hint = err.message || 'Unknown error.';
            if (err.code === 50035) hint = 'The image format or size was rejected by Discord. Try a smaller PNG or JPG.';
            if (err.code === 50013) hint = 'The bot is missing permissions to edit its own guild profile.';

            const container = new ContainerBuilder();
            container.addTextDisplayComponents(
                new TextDisplayBuilder().setContent(
                    `<:kross:1490047587401728182> Failed to update the server banner: \`${hint}\``
                )
            );
            return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
        }
    },
};
