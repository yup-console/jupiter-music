const { ContainerBuilder, TextDisplayBuilder, SeparatorBuilder, SeparatorSpacingSize, ActionRowBuilder, ButtonBuilder, ButtonStyle, SectionBuilder, ThumbnailBuilder, MessageFlags } = require("discord.js");

module.exports = {
  name: 'invite',
  category: 'General',
  aliases: ['inv'],
  cooldown: 5,
  description: 'Invite the bot to your server',
  args: false,
  usage: '',
  userPrams: [],
  botPrams: [],
  owner: false,
  execute: async (message, args, client, prefix) => {
    
    const container = new ContainerBuilder();
    
    // Section with heading + thumbnail + content (all in one - no gap)
    const section = new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`# <:invites:1515443192063852696> Invite ${client.user.username}`),
        new TextDisplayBuilder().setContent(
          `### <:Glowing_Dot:1489218321290100798> Why choose ${client.user.username}?\n` +
          `> High quality 24/7 music streaming\n` +
          `> Youtube, Spotify & Apple Music support\n` +
          `> Lag-Free music quality`
        )
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(client.user.displayAvatarURL({ dynamic: true, size: 128 })));
    
    container.addSectionComponents(section);
    
    // Separator before buttons
    container.addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small));
    
    // Buttons
    
    const requireBtn = new ButtonBuilder()
      .setStyle(ButtonStyle.Link)
      .setLabel("Invite Me")
      .setURL(`https://discord.com/oauth2/authorize?client_id=${client.user.id}`);
    
    const buttonRow = new ActionRowBuilder().addComponents(requireBtn);
    container.addActionRowComponents(buttonRow);
    
    await message.reply({
      components: [container],
      flags: MessageFlags.IsComponentsV2
    });
  }
};