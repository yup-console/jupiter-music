const { ContainerBuilder, TextDisplayBuilder, SeparatorBuilder, SeparatorSpacingSize, MessageFlags } = require('discord.js');
const { maintainAutoplayQueue, updateAutoplayContext } = require('../../utils/functions');

// Detect Spotify URL type
function getSpotifyType(query) {
  if (!query) return null;
  if (/open\.spotify\.com\/track\//.test(query)) return 'track';
  if (/open\.spotify\.com\/playlist\//.test(query)) return 'playlist';
  if (/open\.spotify\.com\/album\//.test(query)) return 'album';
  return null;
}

module.exports = {
  name: 'play',
  category: 'Music',
  aliases: ['p'],
  description: 'Plays songs from different platforms.',
  args: false,
  cooldown: 3,
  usage: '[song name / link / Spotify track|playlist|album URL]',
  userPrams: [],
  botPrams: [],
  owner: false,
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

    try {
      // Permission checks
      if (!message.guild.members.me.permissions.has(["Speak", "Connect"])) {
        const container = new ContainerBuilder()
          .addTextDisplayComponents(
            new TextDisplayBuilder().setContent("I don't have the necessary permissions to connect or speak in the voice channel.")
          );
        return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
      }

      const { channel } = message.member.voice;
      if (!channel) {
        const container = new ContainerBuilder()
          .addTextDisplayComponents(
            new TextDisplayBuilder().setContent("You need to be in a voice channel to use this command.")
          );
        return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
      }

      if (!message.guild.members.cache.get(client.user.id).permissionsIn(channel).has(["Speak", "Connect"])) {
        const container = new ContainerBuilder()
          .addTextDisplayComponents(
            new TextDisplayBuilder().setContent("I don't have permission to join and speak in your voice channel.")
          );
        return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
      }

      if (channel.full && !message.guild.members.cache.get(client.user.id).permissionsIn(channel).has("MoveMembers")) {
        const container = new ContainerBuilder()
          .addTextDisplayComponents(
            new TextDisplayBuilder().setContent("Your voice channel is full! I can't join unless I have permission to move members.")
          );
        return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
      }

      let query = args.join(' ');

      // Clean SoundCloud URLs with tracking parameters which cause "No results found"
      if (query.includes('soundcloud.com') && query.startsWith('http')) {
        try {
          const urlObj = new URL(query);
          urlObj.search = ''; // Strip all query parameters
          query = urlObj.toString();
        } catch (e) {
          // Ignore invalid URLs
        }
      }

      if (!query) {
        const container = new ContainerBuilder()
          .addTextDisplayComponents(
            new TextDisplayBuilder().setContent("Please provide a song name or link to play.")
          );
        return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
      }

      if (!client.manager) {
        const container = new ContainerBuilder()
          .addTextDisplayComponents(
            new TextDisplayBuilder().setContent("Music manager is not properly initialized. Please contact the bot developer.")
          );
        return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
      }

      const spotifyType = getSpotifyType(query);

      if (spotifyType === 'playlist' || spotifyType === 'album') {
        await message.reply({ content: `Loading Spotify ${spotifyType}, please wait...` });
      }

      let player = client.manager.players.get(message.guild.id);
      let restoredQueue = null;
      let restoredCurrent = null;
      let restoredData = null;

      // Restore connection if a queue exists but the bot was disconnected or player is broken
      if (player && (!message.guild.members.me.voice.channel || (player.shoukaku && player.shoukaku.connection && player.shoukaku.connection.state === 3))) {
        restoredQueue = [...player.queue];
        restoredCurrent = player.queue.current;
        // Clone the data Map
        restoredData = new Map(player.data.entries());

        await player.destroy();
        player = null; // Force creation below
      }

      if (!player) {
        try {
          player = await client.manager.createPlayer({
            guildId: message.guild.id,
            voiceId: message.member.voice.channel.id,
            textId: message.channel.id,
            shardId: message.guild.shardId || 0,
            loadBalancer: true,
            deaf: true,
          });

          // Restore queue and data if we preserved it
          if (restoredQueue) {
            if (restoredCurrent) player.queue.add(restoredCurrent);
            for (const track of restoredQueue) {
              player.queue.add(track);
            }
            const transientKeys = new Set([
              'message',
              'nowPlayingImage',
              'nowPlayingTrack',
              'nowPlayingContent',
              'lastNowPlayingStart',
            ]);
            for (const [key, value] of restoredData.entries()) {
              if (transientKeys.has(key)) continue;
              player.data.set(key, value);
            }
          }
        } catch (error) {
          console.error("Error creating player:", error);
          const container = new ContainerBuilder()
            .addTextDisplayComponents(
              new TextDisplayBuilder().setContent(`Failed to create music player: ${String(error.message)}`)
            );
          return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
        }
      }

      let result;
      try {
        const searcher = spotifyType ? client.manager : player;

        result = await searcher.search(query, {
          requester: message.author
        });

        if (!result || !result.tracks || !result.tracks.length) {
          const container = new ContainerBuilder()
            .addTextDisplayComponents(
              new TextDisplayBuilder().setContent("No results found for your query, try using search command.")
            );
          return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
        }
      } catch (error) {
        console.error("Error searching for tracks:", error);
        const container = new ContainerBuilder()
          .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`Error searching for tracks: ${String(error.message)}`)
          );
        return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
      }

      const MIN_DURATION = 0;

      // Handle PLAYLIST
      if (result.type === 'PLAYLIST') {
        const validTracks = result.tracks.filter(track => track.isStream || track.length >= MIN_DURATION).slice(0, 50);

        if (!validTracks.length) {
          const container = new ContainerBuilder()
            .addTextDisplayComponents(
              new TextDisplayBuilder().setContent("No songs in the playlist/album are streams or longer than 30 seconds.")
            );
          return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
        }

        let addedTrackCount = 0;
        for (const track of validTracks) {
          player.queue.add(track);
          addedTrackCount++;
        }

        const collectionName = (result.playlist && result.playlist.name) ? result.playlist.name : "Unknown Collection";
        const typeLabel = (spotifyType === 'album') ? 'Album' : 'Playlist';

        const container = new ContainerBuilder();
        container.addTextDisplayComponents(new TextDisplayBuilder().setContent(`<:tikk:1490047533035294800> Added ${addedTrackCount} song(s) to the queue.`));

        if (!player.playing && !player.paused) {
          try {
            if (player) await player.play();
          } catch (e) {
            console.error("Error starting playback:", e);
          }
        }

        return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
      }

      // Handle single track (TRACK or SEARCH)
      const track = result.tracks[0];

      if (!track) {
        const container = new ContainerBuilder()
          .addTextDisplayComponents(
            new TextDisplayBuilder().setContent("No valid track found.")
          );
        return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
      }

      if (!track.isStream && track.length < MIN_DURATION) {
        const container = new ContainerBuilder()
          .addTextDisplayComponents(
            new TextDisplayBuilder().setContent("This track is shorter than 0 seconds and cannot be added to the queue.")
          );
        return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
      }

      const wasIdle = !player.playing && !player.paused && !player.queue.current;
      player.queue.add(track);
      updateAutoplayContext(player, track, message.author);

      if (wasIdle) {
        await maintainAutoplayQueue(player, client, {
          currentTrack: track,
          requester: message.author,
          startPlayback: false
        });
      }

      // Safely get track info with fallbacks
      const trackTitle = (track.title && typeof track.title === 'string') ? track.title : "Unknown Title";
      const trackUri = (track.uri && typeof track.uri === 'string') ? track.uri : "#";
      const trackAuthor = (track.author && typeof track.author === 'string') ? track.author : "Unknown Artist";

      const container = new ContainerBuilder();
      container.addTextDisplayComponents(new TextDisplayBuilder().setContent(`<:tikk:1490047533035294800> Added **[${trackTitle}](${trackUri})** to the queue.`));

      if (!player.playing && !player.paused) {
        try {
          if (player) await player.play();
        } catch (e) {
          console.error("Error starting playback:", e);
        }
      }

      return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });

    } catch (mainError) {
      console.error("Main error in play command:", mainError);
      const container = new ContainerBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`An error occurred: ${String(mainError.message)}`)
        );
      return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
    }
  },
};
