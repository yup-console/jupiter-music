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
  name: "serverbanner",
  category: "Social",
  aliases: ["sbanner"],
  description: "Display server banner with download options",
  args: false,
  usage: "",
  userPerms: [],
  execute: async (message, args, client, prefix) => {
    try {
      const guild = message.guild;
      
      // Fetch full guild data to get banner
      const fullGuild = await guild.fetch();
      
      // Check if server has a banner
      if (!fullGuild.banner) {
        const errorContainer = new ContainerBuilder();
        errorContainer.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`# Server Banner`),
          new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> This server does not have a banner!`)
        );
        return await message.reply({ 
          components: [errorContainer], 
          flags: MessageFlags.IsComponentsV2 
        });
      }

      // Generate banner URLs
      const bannerURLs = {
        png: fullGuild.bannerURL({ format: "png", size: 4096 }),
        jpg: fullGuild.bannerURL({ format: "jpg", size: 4096 }),
        webp: fullGuild.bannerURL({ format: "webp", size: 4096 })
      };

      const displayBannerURL = fullGuild.bannerURL({ dynamic: true, size: 4096 });

      const container = new ContainerBuilder();

      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`# ${guild.name}'s Server Banner`)
      );

      container.addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
      );

      const mediaGallery = new MediaGalleryBuilder()
        .addItems(
          new MediaGalleryItemBuilder()
            .setURL(displayBannerURL)
            .setDescription(`${guild.name}'s Server Banner`)
        );

      container.addMediaGalleryComponents(mediaGallery);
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
          .setURL(bannerURLs.png),
        new ButtonBuilder()
          .setLabel("JPG")
          .setStyle(ButtonStyle.Link)
          .setURL(bannerURLs.jpg),
        new ButtonBuilder()
          .setLabel("WEBP")
          .setStyle(ButtonStyle.Link)
          .setURL(bannerURLs.webp)
      ];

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
      console.error('Error in serverbanner command:', error);
      
      const errorContainer = new ContainerBuilder();
      errorContainer.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`# Error`),
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Unable to fetch server banner. Please try again later.`)
      );
      
      await message.reply({ 
        components: [errorContainer], 
        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral 
      }).catch(() => {});
    }
  }
};