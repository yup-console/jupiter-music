const {
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  MediaGalleryBuilder,
  MediaGalleryItemBuilder,
  MessageFlags
} = require("discord.js");
const gif = require("image-cord");

module.exports = {
  name: "blush",
  category: "Fun",
  aliases: [],
  description: "Blush!",
  args: false,
  usage: "",
  userPerms: [],
  botPerms: [],
  execute: async (message, args, client, prefix) => {

    try {
      const image = await gif.Blush();

      const container = new ContainerBuilder();

      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`${message.author.displayName} blushes!`)
      );

      container.addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
      );

      const mediaGallery = new MediaGalleryBuilder()
        .addItems(new MediaGalleryItemBuilder().setURL(image).setDescription(`Blush`));

      container.addMediaGalleryComponents(mediaGallery);

      await message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });

    } catch (error) {
      console.error(`Blush command error:`, error);
      const errorContainer = new ContainerBuilder();
      errorContainer.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Failed to fetch GIF. Please try again later.`)
      );
      await message.reply({ components: [errorContainer], flags: MessageFlags.IsComponentsV2 });
    }
  }
};