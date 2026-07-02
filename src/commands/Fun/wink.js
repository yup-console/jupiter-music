const {
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  MediaGalleryBuilder,
  MediaGalleryItemBuilder,
  MessageFlags
} = require("discord.js");

const axios = require('axios');

module.exports = {
  name: "wink",
  category: "Fun",
  description: "😉",
  args: false,
  usage: "",
  userPerms: [],
  botPerms: [],
  execute: async (message, args, client, prefix) => {
    try {
      const response = await axios.get('https://nekos.best/api/v2/wink', {
        headers: { 'User-Agent': 'Jupiter-Discord-Bot/1.0' }
      });
      const image = response.data.results[0].url;

      const container = new ContainerBuilder();
      container.addTextDisplayComponents(new TextDisplayBuilder().setContent(`${message.author.displayName} winks!`));
      container.addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small));
      const mediaGallery = new MediaGalleryBuilder()
        .addItems(new MediaGalleryItemBuilder().setURL(image).setDescription("Wink"));
      container.addMediaGalleryComponents(mediaGallery);
      await message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
    } catch (error) {
      console.error("Wink command error:", error);
      const errorContainer = new ContainerBuilder();
      errorContainer.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> GIF laane mein problem. Thodi der baad try kar.`)
      );
      await message.reply({ components: [errorContainer], flags: MessageFlags.IsComponentsV2 });
    }
  }
};