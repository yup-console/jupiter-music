const {
  ContainerBuilder,
  TextDisplayBuilder,
  MessageFlags
} = require("discord.js");

module.exports = {
  name: 'removedupes',
  category: 'Music',
  description: 'Remove duplicate songs from the queue.',
  aliases: ['removedp', 'removeduplicate', 'remdupe'],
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
    const player = client.manager.players.get(message.guild.id);

    if (!player || !player.queue.current) {
      const container = new ContainerBuilder();
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> No song/s currently playing within this guild.`)
      );
      return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
    }

    const tracks = player.queue;
    const uniqueTracks = [];

    for (const track of tracks) {
      if (!uniqueTracks.some((t) => t.uri === track.uri)) {
        uniqueTracks.push(track);
      }
    }

    const removedCount = tracks.length - uniqueTracks.length;

    player.queue.clear();
    for (const track of uniqueTracks) {
      player.queue.add(track);
    }

    const container = new ContainerBuilder();
    
    if (removedCount > 0) {
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:tikk:1490047533035294800> Removed **${removedCount}** duplicate song(s) from the queue.`)
      );
    } else {
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> No duplicate songs found in the queue.`)
      );
    }

    return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
  },
};