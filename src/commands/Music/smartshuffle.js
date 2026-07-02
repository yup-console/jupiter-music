const {
  ContainerBuilder,
  TextDisplayBuilder,
  MessageFlags
} = require("discord.js");

module.exports = {
  voteOnly: true,
  name: 'smartshuffle',
  aliases: ['sshuffle', 'smartsh'],
  category: 'Music',
  description: 'Intelligently shuffles the queue based on artists and requesters',
  args: false,
  usage: '',
  userPrams: [],
  cooldown: 5,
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

    if (!player.queue.current) {
      const container = new ContainerBuilder();
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> No song is currently playing in this guild.`)
      );
      return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
    }

    if (player.queue.length < 3) {
      const container = new ContainerBuilder();
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> There must be at least 3 songs in the queue to use smart shuffle.`)
      );
      return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
    }

    // Smart Shuffle Logic
    // Group songs by artist
    const groups = {};
    for (const track of player.queue) {
      const artist = track.author || 'Unknown';
      if (!groups[artist]) {
        groups[artist] = [];
      }
      groups[artist].push(track);
    }

    // Shuffle within each group first
    for (const artist in groups) {
      groups[artist] = groups[artist].sort(() => Math.random() - 0.5);
    }

    // Interleave groups
    const newQueue = [];
    const keys = Object.keys(groups);
    let keepGoing = true;
    
    while (keepGoing) {
      keepGoing = false;
      // Shuffle the order of artists in this pass
      keys.sort(() => Math.random() - 0.5);
      
      for (const artist of keys) {
        if (groups[artist].length > 0) {
          newQueue.push(groups[artist].shift());
          keepGoing = true;
        }
      }
    }

    // Replace the queue
    player.queue.clear();
    for (const track of newQueue) {
      player.queue.add(track);
    }

    const container = new ContainerBuilder();
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`<:tikk:1490047533035294800> The queue has been **intelligently shuffled**!`)
    );

    return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
  },
};
