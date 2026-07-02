const {
  ContainerBuilder,
  TextDisplayBuilder,
  MessageFlags
} = require('discord.js');
const Playlist = require('../../models/playlist');

module.exports = {
  name: 'dislike',
  category: 'Favourite',
  aliases: ['unlike', 'removelike', 'removeliked'],
  cooldown: 3,
  description: 'Remove a song from your favorites by number',
  args: true,
  usage: '<number>',
  userPrams: [],
  botPrams: [],
  owner: false,
  player: false,
  inVoiceChannel: false,
  sameVoiceChannel: false,
  execute: async (message, args, client) => {
    try {
      const Name = "Fav";
      const songNumber = parseInt(args[0]);
      
      // Validate number
      if (isNaN(songNumber) || songNumber < 1) {
        const container = new ContainerBuilder();
        
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Please provide a valid song number!\n> Use \`showliked\` to see your favorites list.`)
        );
        
        return message.reply({
          components: [container],
          flags: MessageFlags.IsComponentsV2
        });
      }

      // Find user's playlist
      let data = await Playlist.findOne({ 
        where: { 
          UserId: message.author.id, 
          PlaylistName: Name 
        } 
      });

      // Check if playlist exists
      if (!data || !data.playlist || data.playlist.length === 0) {
        const container = new ContainerBuilder();
        
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Your favorites playlist is empty!`)
        );
        
        return message.reply({
          components: [container],
          flags: MessageFlags.IsComponentsV2
        });
      }

      // Check if number is valid
      if (songNumber > data.playlist.length) {
        const container = new ContainerBuilder();
        
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Song number \`${songNumber}\` doesn't exist! You have \`${data.playlist.length}\` songs in your favorites.`)
        );
        
        return message.reply({
          components: [container],
          flags: MessageFlags.IsComponentsV2
        });
      }

      // Get the song to remove
      const removedTrack = data.playlist[songNumber - 1];
      const trackTitle = removedTrack.title || 'Unknown Title';
      const trackAuthor = removedTrack.author || 'Unknown Artist';

      // ✅ FIX: Proper way to update playlist
      const updatedPlaylist = data.playlist.filter((_, index) => index !== songNumber - 1);
      
      // ✅ FIX: Use update method instead of save
      await Playlist.update(
        { 
          playlist: updatedPlaylist,
          playlistLength: updatedPlaylist.length 
        },
        { 
          where: { 
            UserId: message.author.id, 
            PlaylistName: Name 
          } 
        }
      );

      // Success container
      const container = new ContainerBuilder();
      
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:tikk:1490047533035294800> Removed **${trackTitle}** by **${trackAuthor}** from your favorites!`)
      );

      return message.reply({
        components: [container],
        flags: MessageFlags.IsComponentsV2
      });

    } catch (error) {
      console.error('Dislike command error:', error);
      
      const container = new ContainerBuilder();
      
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> An error occurred while removing from favorites.`)
      );
      
      return message.reply({
        components: [container],
        flags: MessageFlags.IsComponentsV2
      });
    }
  },
};