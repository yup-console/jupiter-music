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

module.exports = {
  name: "servericon",
  category: "Social",
  aliases: ["sicon"],
  description: "Display server icon with download options",
  args: false,
  usage: "",
  userPerms: [],
  execute: async (message, args, client, prefix) => {
    try {
      const guild = message.guild;
      
      // Check if server has an icon
      if (!guild.icon) {
        const errorContainer = new ContainerBuilder();
        errorContainer.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`# Server Icon`),
          new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> This server does not have an icon!`)
        );
        return await message.reply({ 
          components: [errorContainer], 
          flags: MessageFlags.IsComponentsV2 
        });
      }

      // Check if icon is animated
      const isAnimated = guild.icon?.startsWith('a_');

      // Generate icon URLs
      const iconURLs = {
        png: guild.iconURL({ format: "png", size: 4096 }),
        jpg: guild.iconURL({ format: "jpg", size: 4096 }),
        webp: guild.iconURL({ format: "webp", size: 4096 }),
        gif: isAnimated ? guild.iconURL({ format: "gif", size: 4096 }) : null
      };

      const displayIconURL = guild.iconURL({ dynamic: true, size: 4096 });

      const container = new ContainerBuilder();

      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`# ${guild.name}'s Server Icon`)
      );

      container.addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
      );

      const mediaGallery = new MediaGalleryBuilder()
        .addItems(
          new MediaGalleryItemBuilder()
            .setURL(displayIconURL)
            .setDescription(`${guild.name}'s Server Icon`)
        );

      container.addMediaGalleryComponents(mediaGallery);
      container.addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
      );

      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          `> **Icon Type** — ${isAnimated ? 'GIF (Animated)' : 'Static'}`
        )
      );

      container.addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
      );

      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`**Download Options**`)
      );

      const downloadButtons = [
        new ButtonBuilder()
          .setLabel("PNG")
          .setStyle(ButtonStyle.Link)
          .setURL(iconURLs.png),
        new ButtonBuilder()
          .setLabel("JPG")
          .setStyle(ButtonStyle.Link)
          .setURL(iconURLs.jpg),
        new ButtonBuilder()
          .setLabel("WEBP")
          .setStyle(ButtonStyle.Link)
          .setURL(iconURLs.webp)
      ];

      if (isAnimated) {
        downloadButtons.push(
          new ButtonBuilder()
            .setLabel("GIF")
            .setStyle(ButtonStyle.Link)
            .setURL(iconURLs.gif)
        );
      }

      const downloadRow = new ActionRowBuilder().addComponents(downloadButtons);
      container.addActionRowComponents(downloadRow);

      container.addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
      );

      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`-# Requested by ${message.author.username}`)
      );

      await message.reply({ 
        components: [container],
        flags: MessageFlags.IsComponentsV2
      });

    } catch (error) {
      console.error('Error in servericon command:', error);
      
      const errorContainer = new ContainerBuilder();
      errorContainer.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`# Error`),
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Unable to fetch server icon. Please try again later.`)
      );
      
      await message.reply({ 
        components: [errorContainer], 
        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral 
      }).catch(() => {});
    }
  }
};