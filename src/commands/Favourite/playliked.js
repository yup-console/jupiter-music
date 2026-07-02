const {
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  MessageFlags
} = require('discord.js');
const Playlist = require('../../models/playlist');

module.exports = {
  name: 'playliked',
  category: 'Favourite',
  description: 'Play songs from your favorites playlist',
  args: false,
  cooldown: 5,
  usage: '',
  userParams: [],
  botParams: [],
  owner: false,
  player: false,
  inVoiceChannel: true,
  sameVoiceChannel: true,
  execute: async (message, args, client) => {
    try {
      const Name = "Fav";
      
      // Find user's playlist
      const data = await Playlist.findOne({ 
        where: { 
          UserId: message.author.id, 
          PlaylistName: Name 
        } 
      });

      // Check if playlist exists
      if (!data || !data.playlist || data.playlist.length === 0) {
        const container = new ContainerBuilder();
        
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> You don't have any liked songs in your favorites!`)
        );
        
        return message.reply({
          components: [container],
          flags: MessageFlags.IsComponentsV2
        });
      }

      // Create player
      const player = await client.manager.createPlayer({
        guildId: message.guild.id,
        voiceId: message.member.voice.channel.id,
        textId: message.channel.id,
        deaf: true,
      });

      if (!player) {
        const container = new ContainerBuilder();
        
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Failed to create music player!`)
        );
        
        return message.reply({
          components: [container],
          flags: MessageFlags.IsComponentsV2
        });
      }

      // Send initial loading message
      const loadingContainer = new ContainerBuilder();
      
      loadingContainer.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`🎵 Loading your favorite tracks...`)
      );
      
      const loadingMessage = await message.reply({
        components: [loadingContainer],
        flags: MessageFlags.IsComponentsV2
      });

      let successCount = 0;
      let failedCount = 0;

      // Process each track in the playlist
      for (const track of data.playlist) {
        try {
          const searchResult = await player.search(
            track.uri ? track.uri : track.title, 
            { requester: message.author }
          );

          switch (searchResult.type) {
            case "TRACK":
            case "SEARCH":
            case "PLAYLIST":
              if (searchResult.tracks && searchResult.tracks[0]) {
                player.queue.add(searchResult.tracks[0]);
                if (!player.playing && !player.paused) {
                  await player.play();
                }
                successCount++;
              } else {
                failedCount++;
              }
              break;
            default:
              failedCount++;
              break;
          }
        } catch (error) {
          console.error(`Error loading track: ${track.title}`, error);
          failedCount++;
        }

        // Update loading message periodically
        if ((successCount + failedCount) % 5 === 0) {
          const updateContainer = new ContainerBuilder();
          
          updateContainer.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`🎵 Loading tracks... ${successCount + failedCount}/${data.playlist.length}`)
          );
          
          await loadingMessage.edit({
            components: [updateContainer],
            flags: MessageFlags.IsComponentsV2
          }).catch(() => {});
        }
      }

      // Handle results
      if (successCount === 0) {
        if (player && !player.queue.current) {
          player.destroy();
        }
        
        const errorContainer = new ContainerBuilder();
        
        errorContainer.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Failed to load any tracks from your favorites.`)
        );
        
        return await loadingMessage.edit({
          components: [errorContainer],
          flags: MessageFlags.IsComponentsV2
        });
      }

      // Create success container
      const successContainer = new ContainerBuilder();
      
      successContainer.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`# 🎵 Playing Favorites`)
      );
      
      successContainer.addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
      );
      
      successContainer.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:tikk:1490047533035294800> Successfully loaded **${successCount}** tracks from your favorites!`)
      );
      
      successContainer.addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
      );
      
      successContainer.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          `> **Loaded Tracks** — ${successCount}/${data.playlist.length}\n` +
          `> **Failed Tracks** — ${failedCount}\n` +
          `> **Queue Length** — ${player.queue.length}`
        )
      );
      
      successContainer.addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
      );
      
      successContainer.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`-# Requested by ${message.author.username}`)
      );

      return await loadingMessage.edit({
        components: [successContainer],
        flags: MessageFlags.IsComponentsV2
      });

    } catch (error) {
      console.error('Playliked command error:', error);
      
      const errorContainer = new ContainerBuilder();
      
      errorContainer.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> An error occurred while playing your favorites.`)
      );
      
      return message.reply({
        components: [errorContainer],
        flags: MessageFlags.IsComponentsV2
      });
    }
  },
};