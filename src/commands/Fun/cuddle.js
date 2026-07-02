const { 
  ContainerBuilder, 
  TextDisplayBuilder, 
  SeparatorBuilder, 
  SeparatorSpacingSize,
  MediaGalleryBuilder,
  MediaGalleryItemBuilder,
  MessageFlags 
} = require("discord.js");
const axios = require("axios");

module.exports = {
  name: "cuddle",
  category: "Fun",
  aliases: [],
  description: "Cuddle someone!",
  args: false,
  usage: "[@user]",
  userPerms: [],
  botPerms: [],
  execute: async (message, args, client, prefix) => {
    
    const target = message.mentions.users.first();
    let actionText = `${message.author.displayName} cuddles`;
    
    if (target && target.id !== message.author.id) {
      actionText += ` ${target.displayName}!`;
    } else {
      actionText += ` the air!`;
    }
    
    try {
      const response = await axios.get(`https://nekos.best/api/v2/cuddle`, {
        headers: { 'User-Agent': 'Jupiter-Discord-Bot/1.0' }
      });
      const image = response.data.results[0].url;
      
      const container = new ContainerBuilder();
      
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(actionText)
      );
      
      container.addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
      );
      
      const mediaGallery = new MediaGalleryBuilder()
        .addItems(new MediaGalleryItemBuilder().setURL(image).setDescription(`Cuddle`));
      
      container.addMediaGalleryComponents(mediaGallery);
      
      await message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
      
    } catch (error) {
      console.error(`Cuddle command error:`, error);
      const errorContainer = new ContainerBuilder();
      errorContainer.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Failed to fetch GIF. Please try again later.`)
      );
      await message.reply({ components: [errorContainer], flags: MessageFlags.IsComponentsV2 });
    }
  }
};