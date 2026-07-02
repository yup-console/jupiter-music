const {
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  MessageFlags
} = require('discord.js');
const FavPlay = require('../../models/playlist');

module.exports = {
  name: 'like',
  category: 'Favourite',
  description: 'Save the current playing song to your favorites playlist',
  args: false,
  cooldown: 5,
  usage: '',
  userParams: [],
  botParams: [],
  owner: false,
  player: true,
  inVoiceChannel: true,
  sameVoiceChannel: true,
  execute: async (message, args, client) => {
    try {
      // Get the player instance
      const player = client.manager.players.get(message.guild.id);
      if (!player?.queue?.current) {
        const container = new ContainerBuilder();
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> There is no music playing right now!`)
        );
        return message.reply({ 
          components: [container], 
          flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral 
        });
      }

      const Name = "Fav";
      // Get user's playlist data
      let data = await FavPlay.findAll({ 
        where: { 
          userId: message.author.id, 
          playlistName: Name 
        } 
      });

      // Create new playlist if doesn't exist
      if (data.length <= 0) {
        try {
          await FavPlay.create({
            userName: message.author.username,
            userId: message.author.id,
            playlistName: Name,
            playlist: [],
          });
          
          data = await FavPlay.findAll({ 
            where: { 
              userId: message.author.id, 
              playlistName: Name 
            } 
          });
        } catch (error) {
          console.error('Playlist creation error:', error);
          const container = new ContainerBuilder();
          container.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Failed to create your favorites playlist.`)
          );
          return message.reply({ 
            components: [container], 
            flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral 
          });
        }
      }

      // Check playlist limit
      const userData = await FavPlay.findAll({
        where: { userId: message.author.id },
      });

      if (userData.length >= 10) {
        const container = new ContainerBuilder();
        
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`# <:kross:1490047587401728182> Playlist Limit Reached`)
        );
        
        container.addSeparatorComponents(
          new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
        );
        
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`You have reached the maximum limit of 10 playlists.`)
        );
        
        return message.reply({ 
          components: [container], 
          flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral 
        });
      }

      // Get current song
      const song = player.queue.current;
      
      // Check if song already exists in playlist
      const existingPlaylist = data[0]?.playlist || [];
      const songExists = existingPlaylist.some(track => track.uri === song.uri);
      
      if (songExists) {
        const container = new ContainerBuilder();
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> This song is already in your liked songs.`)
        );
        return message.reply({ 
          components: [container], 
          flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral 
        });
      }

      // Add new song
      const newSong = {
        title: song.title,
        uri: song.uri,
        author: song.author,
        duration: song.length,
        addedAt: new Date().toISOString()
      };

      const updatedPlaylist = [...existingPlaylist, newSong];

      // Update database
      try {
        await FavPlay.update(
          { playlist: updatedPlaylist },
          {
            where: {
              userId: message.author.id,
              playlistName: Name,
            },
          }
        );

        // Create success container
        const container = new ContainerBuilder();
        
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`# <:tikk:1490047533035294800> Added to Favorites`)
        );
        
        container.addSeparatorComponents(
          new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
        );
        
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`Successfully added **${song.title}** to your favorites!`)
        );
        
        container.addSeparatorComponents(
          new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
        );
        
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            `**Title:** ${song.title}\n` +
            `**Artist:** ${song.author}\n` +
            `**Duration:** ${formatDuration(song.length)}`
          )
        );
        
        return message.reply({ 
          components: [container], 
          flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral 
        });

      } catch (error) {
        console.error('Playlist update error:', error);
        const container = new ContainerBuilder();
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Failed to add song to your favorites.`)
        );
        return message.reply({ 
          components: [container], 
          flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral 
        });
      }
    } catch (error) {
      console.error('Like command error:', error);
      const container = new ContainerBuilder();
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> An error occurred while processing your request.`)
      );
      return message.reply({ 
        components: [container], 
        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral 
      });
    }
  }
};

// Helper function to format duration
function formatDuration(ms) {
  const minutes = Math.floor(ms / 60000);
  const seconds = ((ms % 60000) / 1000).toFixed(0);
  return `${minutes}:${seconds.padStart(2, '0')}`;
}