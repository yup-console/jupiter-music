const { ContainerBuilder, TextDisplayBuilder, SeparatorBuilder, SeparatorSpacingSize, ActionRowBuilder, ButtonBuilder, ButtonStyle, SectionBuilder, ThumbnailBuilder, MessageFlags } = require("discord.js");

module.exports = {
  name: 'vote',
  category: 'General',
  aliases: [],
  cooldown: 5,
  description: 'Vote for the bot to support its growth',
  args: false,
  usage: '',
  userPerms: [],
  botPerms: [],
  owner: false,
  execute: async (message, args, client, prefix) => {
    
    const container = new ContainerBuilder();
    
    // Ek hi SectionBuilder mein heading + thumbnail + content (jaise profile command)
    const section = new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`# <:Topgg:1515417246179004619> Vote for ${client.user.username}`),
        new TextDisplayBuilder().setContent(
          `### __<:Glowing_Dot:1489218321290100798> Why vote for ${client.user.username}?__\n` +
          `> Help us grow and reach more users\n` +
          `> Help others discover the bot\n` +
          `> Free noprefix for 12 hours!\n-# (Must join the support server for noprefix)`
        )
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(client.user.displayAvatarURL({ dynamic: true, size: 128 })));
    
    container.addSectionComponents(section);
    
    // Separator before buttons
    container.addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small));
    
    // Buttons
    const dblBtn = new ButtonBuilder()
      .setStyle(ButtonStyle.Link)
      .setLabel("Vote on DBL")
      .setURL("https://discord.ly/jupiter-1001");
    
    const topggBtn = new ButtonBuilder()
      .setStyle(ButtonStyle.Link)
      .setLabel("Vote on TopGG")
      .setURL(`https://top.gg/bot/${client.user.id}/vote`);
    
    const buttonRow = new ActionRowBuilder().addComponents(topggBtn);
    container.addActionRowComponents(buttonRow);
    
    await message.reply({
      components: [container],
      flags: MessageFlags.IsComponentsV2
    });
  }
};