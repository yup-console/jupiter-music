const { ContainerBuilder, TextDisplayBuilder, SeparatorBuilder, SeparatorSpacingSize, MessageFlags } = require('discord.js');

module.exports = {
  name: 'uptime',
  category: 'General',
  description: 'Displays the bot\'s uptime.',
  args: false,
  cooldown: 5,
  usage: '',
  userPrams: [],
  botPrams: [],
  owner: false,
  execute: async (message, args, client, prefix) => {
    // Get the bot's uptime in milliseconds
    const uptime = client.uptime;

    // Convert milliseconds to a more readable format
    const days = Math.floor(uptime / (1000 * 60 * 60 * 24));
    const hours = Math.floor((uptime % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((uptime % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((uptime % (1000 * 60)) / 1000);

    // Create formatted string
    const uptimeString = `${days}d ${hours}h ${minutes}m ${seconds}s`;

    // Create container - EK EK KARKE ADD KARO
    const container = new ContainerBuilder();
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent('# <a:online:1489476263738347661> Jupiter Uptime')
    );
    container.addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
    );
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`I have been online for **${uptimeString}**.`)
    );
    container.addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
    );
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`-# <:kerit_cloud:1514956851849203772> Powered by **[Kerit Cloud](https://kerit.cloud)**.`)
    );

    // Send CV2 message
    await message.reply({
      components: [container],
      flags: MessageFlags.IsComponentsV2
    });
  },
};