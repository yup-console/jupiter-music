const {
  ContainerBuilder,
  TextDisplayBuilder,
  MessageFlags
} = require("discord.js");

module.exports = {
  name: 'similar',
  category: 'Music',
  aliases: ['recommend'],
  description: 'Recommend and queue a similar song based on the currently playing track.',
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
    try {
      const player = client.manager.players.get(message.guild.id);

      if (!player || !player.queue.current) {
        const container = new ContainerBuilder();
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> There is no music currently playing.`)
        );
        return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
      }

      const currentTrack = player.queue.current;
      const query = `songs like ${currentTrack.title} ${currentTrack.author}`;
      const requester = { id: message.author.id };
      
      const res = await player.search(query, requester);

      if (!res || !res.tracks || res.tracks.length === 0) {
        const container = new ContainerBuilder();
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Could not find any similar songs.`)
        );
        return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
      }

      // Try to find a track that isn't the current track
      const currentTitle = currentTrack.title.toLowerCase();
      const currentAuthor = currentTrack.author.toLowerCase();
      
      const filteredTracks = res.tracks.filter(t => {
        const testTitle = t.title.toLowerCase();
        return (
          testTitle !== currentTitle &&
          !testTitle.includes('live') &&
          !testTitle.includes('cover') &&
          !testTitle.includes('reaction') &&
          !testTitle.includes('remix')
        );
      });

      const tracksToUse = filteredTracks.length > 0 ? filteredTracks : res.tracks;
      const randomIndex = Math.floor(Math.random() * Math.min(tracksToUse.length, 3));
      const selectedTrack = tracksToUse[randomIndex];

      player.queue.add(selectedTrack);

      const trackTitle = selectedTrack.title || "Unknown Title";
      const trackUri = selectedTrack.uri || "#";

      const container = new ContainerBuilder();
      container.addTextDisplayComponents(new TextDisplayBuilder().setContent(`## <:song:1507984306126196808> Similar Track Queued`));
      container.addTextDisplayComponents(new TextDisplayBuilder().setContent(`> <:tikk:1490047533035294800> **[${trackTitle}](${trackUri})** added to queue.`));

      if (!player.playing && !player.paused) {
        try { await player.play(); } catch (e) { console.error("Error starting playback:", e); }
      }

      return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });

    } catch (error) {
      console.error('Similar command error:', error);
      const container = new ContainerBuilder();
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Error finding similar songs: ${error.message}`)
      );
      return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
    }
  },
};
