const {
  ContainerBuilder,
  TextDisplayBuilder,
  MessageFlags
} = require("discord.js");

module.exports = {
  name: 'move',
  category: 'Music',
  aliases: ['skipto'],
  description: 'Move a track to a new position in the queue.',
  args: true,
  usage: '<track>',
  userPrams: [],
  cooldown: 5,
  botPrams: ['EmbedLinks'],
  owner: false,
  player: true,
  inVoiceChannel: true,
  sameVoiceChannel: true,
  execute: async (message, args, client, prefix) => {
    const player = client.manager.players.get(message.guild.id);

    if (!player || !player.queue.current) {
      const container = new ContainerBuilder();
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> No song is currently playing in this guild.`)
      );
      return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
    }

    const position = Number(args[0]);
    if (!position || position > player.queue.length || position <= 0) {
      const container = new ContainerBuilder();
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`## <:kross:1490047587401728182> Invalid position!`),
        new TextDisplayBuilder().setContent(`Please provide a number between **1** and **${player.queue.length}**`)
      );
      return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
    }

    if (position === 1) {
      player.skip();
      const container = new ContainerBuilder();
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:tikk:1490047533035294800> Track moved to position **${position}**`)
      );
      return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
    }

    const track = player.queue.splice(position - 1, 1)[0];
    player.queue.unshift(track);
    player.skip();

    const container = new ContainerBuilder();
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`<:tikk:1490047533035294800> Track moved to position **${position}**`)
    );

    return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
  },
};