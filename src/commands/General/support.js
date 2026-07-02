const { ContainerBuilder, TextDisplayBuilder, SeparatorBuilder, SeparatorSpacingSize, ActionRowBuilder, ButtonBuilder, ButtonStyle, SectionBuilder, ThumbnailBuilder, MessageFlags } = require("discord.js");

module.exports = {
  name: 'support',
  category: 'General',
  aliases: ['supp'],
  cooldown: 5,
  description: 'Get support server invitation',
  args: false,
  usage: '',
  userPerms: [],
  botPerms: [],
  owner: false,
  execute: async (message, args, client, prefix) => {
    try {
      const supportServerLink = 'https://discord.gg/F8KT45yxqN';
      
      const container = new ContainerBuilder();
      
      // Section with heading + thumbnail + content (all in one - no gap)
      const section = new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`# <:icon_support_team:1515058295054925904> ${client.user.username} Support`),
          new TextDisplayBuilder().setContent(
            `### <:Glowing_Dot:1489218321290100798> Hey __${message.author.username}__, need help?\n\n` +
            `> Get bot related updates\n` +
            `> Get instant support\n` +
            `> Connect with our community`
          )
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(client.user.displayAvatarURL({ dynamic: true, size: 128 })));
      
      container.addSectionComponents(section);
      
      // Separator before button
      container.addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small));
      
      // Button
      const supportBtn = new ButtonBuilder()
        .setLabel('Join Support Server')
        .setStyle(ButtonStyle.Link)
        .setURL(supportServerLink);
      
      const buttonRow = new ActionRowBuilder().addComponents(supportBtn);
      container.addActionRowComponents(buttonRow);
      
      await message.reply({
        components: [container],
        flags: MessageFlags.IsComponentsV2
      });
      
    } catch (error) {
      console.error('Error in support command:', error);
      const errorContainer = new ContainerBuilder();
      errorContainer.addTextDisplayComponents(new TextDisplayBuilder().setContent('<:kross:1490047587401728182> An error occurred. Please try again later.'));
      await message.reply({ components: [errorContainer], flags: MessageFlags.IsComponentsV2 }).catch(() => {});
    }
  }
};