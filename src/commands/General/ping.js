const { ContainerBuilder, TextDisplayBuilder, SeparatorBuilder, SeparatorSpacingSize, MessageFlags } = require('discord.js');

module.exports = {
  name: 'ping',
  description: 'return websocket ping',
  category: 'General',
  aliases: ['latency'],
  cooldown: 5,
  userPrams: [],
  botPrams: [],

  execute: async (message, args, client, prefix) => {
    const sent = await message.reply({ content: 'Pining...' });
    
    const messageLatency = sent.createdTimestamp - message.createdTimestamp;
    const apiLatency = client.ws.ping;

    // Create container
    const container = new ContainerBuilder();
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent('# <a:ping:1489520041434157259> Pong!')
    );
    container.addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
    );
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`<:white_dot:1489520267423387668> **[ API Latency ] : \`${apiLatency}ms\`\n<:white_dot:1489520267423387668> [ Message Latency ] : \`${messageLatency}ms\`**`)
    );
    container.addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
    );
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`-# <:kerit_cloud:1514956851849203772> Powered by **[Kerit Cloud](https://kerit.cloud)**.`)
    );

    // Send CV2 message
    await sent.edit({
      content: null,
      components: [container],
      flags: MessageFlags.IsComponentsV2
    });
  },
};