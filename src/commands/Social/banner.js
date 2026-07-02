const { 
  ContainerBuilder, 
  TextDisplayBuilder, 
  SeparatorBuilder, 
  SeparatorSpacingSize, 
  MediaGalleryBuilder,
  MediaGalleryItemBuilder,
  ActionRowBuilder, 
  ButtonBuilder, 
  ButtonStyle, 
  MessageFlags 
} = require("discord.js");
const axios = require('axios');

module.exports = {
  name: "banner",
  category: "Social",
  aliases: ["userbanner"],
  description: "Display user's banner",
  args: false,
  usage: "[user mention/ID]",
  userPerms: [],
  execute: async (message, args, client, prefix) => {
    try {
      // Determine the target user
      let targetMember;
      let user;
      
      if (message.mentions.members.first()) {
        targetMember = message.mentions.members.first();
        user = targetMember.user;
      } else if (args[0] && /^\d{17,19}$/.test(args[0])) {
        try {
          user = await client.users.fetch(args[0]);
          targetMember = await message.guild.members.fetch(args[0]).catch(() => null);
        } catch (error) {
          user = null;
        }
      }
      
      if (!user) {
        user = message.author;
        targetMember = message.member;
      }

      // Get display name
      const displayName = targetMember ? targetMember.displayName : user.displayName || user.username;

      // Fetch user banner from Discord API
      const response = await axios.get(`https://discord.com/api/users/${user.id}`, {
        headers: { Authorization: `Bot ${client.token}` }
      });

      const { banner, banner_color } = response.data;

      // Create main container
      const container = new ContainerBuilder();

      if (banner) {
        const extension = banner.startsWith("a_") ? '.gif' : '.png';
        const bannerURL = `https://cdn.discordapp.com/banners/${user.id}/${banner}${extension}?size=4096`;
        const isAnimated = banner.startsWith("a_");

        // Title with display name
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`# ${displayName}'s Banner`)
        );

        container.addSeparatorComponents(
          new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
        );

        // Media Gallery for Banner Display
        const mediaGallery = new MediaGalleryBuilder()
          .addItems(
            new MediaGalleryItemBuilder()
              .setURL(bannerURL)
              .setDescription(`${displayName}'s Banner`)
          );

        container.addMediaGalleryComponents(mediaGallery);
        container.addSeparatorComponents(
          new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
        );

        // Banner Details
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            `> **Banner Type** — ${isAnimated ? 'GIF (Animated)' : 'Static'}`
          )
        );

        container.addSeparatorComponents(
          new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
        );

        // Download Options
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`**Download Options**`)
        );

        // Create download buttons
        const downloadButtons = [
          new ButtonBuilder()
            .setLabel("PNG")
            .setStyle(ButtonStyle.Link)
            .setURL(bannerURL.replace(extension, '.png')),
          new ButtonBuilder()
            .setLabel("JPG")
            .setStyle(ButtonStyle.Link)
            .setURL(bannerURL.replace(extension, '.jpg')),
          new ButtonBuilder()
            .setLabel("WEBP")
            .setStyle(ButtonStyle.Link)
            .setURL(bannerURL.replace(extension, '.webp'))
        ];

        // Add GIF button only if banner is animated
        if (isAnimated) {
          downloadButtons.push(
            new ButtonBuilder()
              .setLabel("GIF")
              .setStyle(ButtonStyle.Link)
              .setURL(bannerURL)
          );
        }

        const downloadRow = new ActionRowBuilder().addComponents(downloadButtons);
        container.addActionRowComponents(downloadRow);

        container.addSeparatorComponents(
          new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
        );

      } else {
        // No banner
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`# ${displayName}'s Banner`)
        );

        container.addSeparatorComponents(
          new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
        );

        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> **${displayName}** doesn't have a custom banner set.`)
        );

        container.addSeparatorComponents(
          new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
        );
      }

      // Footer - Requested by only
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`-# Requested by ${message.author.username}`)
      );

      // Send response with Components V2
      await message.reply({ 
        components: [container],
        flags: MessageFlags.IsComponentsV2
      });

    } catch (error) {
      console.error('Banner fetch error:', error);
      
      // Error container
      const errorContainer = new ContainerBuilder();
      
      errorContainer.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`# Error`),
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Failed to fetch banner. Please try again later.`)
      );
      
      await message.reply({ 
        components: [errorContainer], 
        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral 
      }).catch(() => {});
    }
  }
};