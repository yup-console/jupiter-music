const {
  ContainerBuilder,
  TextDisplayBuilder,
  MessageFlags
} = require("discord.js");

module.exports = {
  name: 'remove',
  category: 'Music',
  aliases: ['rm'],
  description: 'Remove a song from the queue.',
  args: false,
  usage: '<Number of song in queue>',
  userPrams: [],
  cooldown: 3,
  botPrams: ['EmbedLinks'],
  owner: false,
  player: true,
  inVoiceChannel: true,
  sameVoiceChannel: true,
  execute: async (message, args, client, prefix) => {
      // Session Lock Check
      const playerForLock = client.manager.players.get(message.guild.id);
      if (playerForLock) {
        const lock = playerForLock.data.get('sessionLock');
        if (lock) {
          if (lock.expiresAt && Date.now() > lock.expiresAt) {
            playerForLock.data.delete('sessionLock');
          } else if (lock.userId !== message.author.id && !message.member.permissions.has('ManageGuild')) {
            const container = new (require('discord.js').ContainerBuilder)();
            container.addTextDisplayComponents(
              new (require('discord.js').TextDisplayBuilder)().setContent(`<:kross:1490047587401728182> The music session is currently locked by <@${lock.userId}>.`)
            );
            return message.reply({ components: [container], flags: require('discord.js').MessageFlags.IsComponentsV2 });
          }
        }
      }

    const player = client.manager.players.get(message.guild.id);

    if (!player || !player.queue.current) {
      const container = new ContainerBuilder();
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> No song/s currently playing within this guild.`)
      );
      return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
    }

    if (!args[0] || isNaN(args[0])) {
      const container = new ContainerBuilder();
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Invalid input! Please provide the number of the song to remove from the queue. Usage: \`${prefix}remove <queue number>\`.`)
      );
      return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
    }

    const position = Number(args[0]) - 1;

    if (position < 0 || position >= player.queue.length) {
      const container = new ContainerBuilder();
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Invalid position! Please provide a number between 1 and ${player.queue.length}.`)
      );
      return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
    }

    const song = player.queue[position];
    player.queue.splice(position, 1);

    const songTitle = song.title.length > 50 ? `${song.title.slice(0, 50)}...` : song.title;
    
    const container = new ContainerBuilder();
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`<:tikk:1490047533035294800> Removed **${songTitle}** from the queue.`)
    );

    return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
  },
};