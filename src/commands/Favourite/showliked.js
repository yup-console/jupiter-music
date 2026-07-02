const {
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  ActionRowBuilder,
  MessageFlags,
  ComponentType
} = require('discord.js');
const FavPlay = require('../../models/playlist');

module.exports = {
  name: 'showliked',
  aliases: ['liked', 'favorites', 'favourites', 'fav'],
  category: 'Favourite',
  description: 'Show all songs in your favorites playlist',
  args: false,
  cooldown: 5,
  usage: '[page]',
  userParams: [],
  botParams: [],
  owner: false,
  player: false,
  inVoiceChannel: false,
  sameVoiceChannel: false,
  execute: async (message, args, client) => {
    try {
      const Name = "Fav";
      
      // Get user's favorites playlist
      const data = await FavPlay.findOne({ 
        where: { 
          userId: message.author.id, 
          playlistName: Name 
        } 
      });

      // Check if playlist exists
      if (!data) {
        const container = new ContainerBuilder();
        
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> You don't have a favorites playlist yet! Use the \`like\` command while a song is playing to add it to your favorites.`)
        );
        
        return message.reply({ 
          components: [container], 
          flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral 
        });
      }

      // Check if playlist is empty
      if (!data.playlist || data.playlist.length === 0) {
        const container = new ContainerBuilder();
        
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Your favorites playlist is empty! Use the \`like\` command while a song is playing to add it to your favorites.`)
        );
        
        return message.reply({ 
          components: [container], 
          flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral 
        });
      }

      // Pagination settings
      const songsPerPage = 10;
      const playlist = data.playlist;
      const totalPages = Math.ceil(playlist.length / songsPerPage);
      let page = args[0] ? parseInt(args[0]) : 1;
      
      // Validate page number
      if (isNaN(page) || page < 1) page = 1;
      if (page > totalPages) page = totalPages;

      // Calculate start and end indices for current page
      const startIndex = (page - 1) * songsPerPage;
      const endIndex = Math.min(startIndex + songsPerPage, playlist.length);
      const currentPageSongs = playlist.slice(startIndex, endIndex);

      // Create container for current page
      const container = new ContainerBuilder();
      
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`# ${message.author.username}'s Favorite Songs`)
      );
      
      container.addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
      );
      
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`Showing page **${page}** of **${totalPages}** (${playlist.length} total songs)`)
      );
      
      container.addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
      );

      // Add songs to container
      currentPageSongs.forEach((song, index) => {
        const songNumber = startIndex + index + 1;
        
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            `**${songNumber}. ${song.title}**\n` +
            `-# Artist: ${song.author} • Duration: ${formatDuration(song.duration)}`
          )
        );
        
        // Add small separator between songs
        if (index < currentPageSongs.length - 1) {
          container.addSeparatorComponents(
            new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
          );
        }
      });

      container.addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
      );
      
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`-# Page ${page}/${totalPages} • Requested by ${message.author.username}`)
      );

      // Create pagination components if needed
      let components = [];
      if (totalPages > 1) {
        const row = new ActionRowBuilder();
        
        // Create dropdown menu for page selection
        const pageSelect = new StringSelectMenuBuilder()
          .setCustomId('page_select')
          .setPlaceholder(`Page ${page} of ${totalPages}`)
          .setMinValues(1)
          .setMaxValues(1);
        
        // Add options for each page (up to 25 which is Discord's limit)
        const maxPageOptions = Math.min(totalPages, 25);
        for (let i = 1; i <= maxPageOptions; i++) {
          pageSelect.addOptions(
            new StringSelectMenuOptionBuilder()
              .setLabel(`Page ${i}`)
              .setDescription(`${songsPerPage * (i-1) + 1}-${Math.min(songsPerPage * i, playlist.length)} of ${playlist.length} songs`)
              .setValue(`${i}`)
              .setDefault(i === page)
          );
        }
        
        row.addComponents(pageSelect);
        components.push(row);
        container.addActionRowComponents(row);
      }

      // Send the initial message with page selector
      const response = await message.reply({
        components: [container],
        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
      });

      // Set up collector for page selection
      if (totalPages > 1) {
        const collector = response.createMessageComponentCollector({
          componentType: ComponentType.StringSelect,
          filter: (i) => i.user.id === message.author.id && i.customId === 'page_select',
          time: 120000
        });

        collector.on('collect', async (interaction) => {
          const newPage = parseInt(interaction.values[0]);
          
          // Calculate new page content
          const newStartIndex = (newPage - 1) * songsPerPage;
          const newEndIndex = Math.min(newStartIndex + songsPerPage, playlist.length);
          const newPageSongs = playlist.slice(newStartIndex, newEndIndex);

          // Create new container
          const newContainer = new ContainerBuilder();
          
          newContainer.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`# ${message.author.username}'s Favorite Songs`)
          );
          
          newContainer.addSeparatorComponents(
            new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
          );
          
          newContainer.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`Showing page **${newPage}** of **${totalPages}** (${playlist.length} total songs)`)
          );
          
          newContainer.addSeparatorComponents(
            new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
          );

          // Add songs to new container
          newPageSongs.forEach((song, index) => {
            const songNumber = newStartIndex + index + 1;
            
            newContainer.addTextDisplayComponents(
              new TextDisplayBuilder().setContent(
                `**${songNumber}. ${song.title}**\n` +
                `-# Artist: ${song.author} • Duration: ${formatDuration(song.duration)}`
              )
            );
            
            if (index < newPageSongs.length - 1) {
              newContainer.addSeparatorComponents(
                new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
              );
            }
          });

          newContainer.addSeparatorComponents(
            new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
          );
          
          newContainer.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`-# Page ${newPage}/${totalPages} • Requested by ${message.author.username}`)
          );

          // Update pagination dropdown menu
          const newRow = new ActionRowBuilder();
          const newPageSelect = new StringSelectMenuBuilder()
            .setCustomId('page_select')
            .setPlaceholder(`Page ${newPage} of ${totalPages}`)
            .setMinValues(1)
            .setMaxValues(1);
          
          const maxPageOptions = Math.min(totalPages, 25);
          for (let i = 1; i <= maxPageOptions; i++) {
            newPageSelect.addOptions(
              new StringSelectMenuOptionBuilder()
                .setLabel(`Page ${i}`)
                .setDescription(`${songsPerPage * (i-1) + 1}-${Math.min(songsPerPage * i, playlist.length)} of ${playlist.length} songs`)
                .setValue(`${i}`)
                .setDefault(i === newPage)
            );
          }
          
          newRow.addComponents(newPageSelect);
          newContainer.addActionRowComponents(newRow);

          // Update message
          await interaction.update({
            components: [newContainer],
            flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
          });
        });

        collector.on('end', async () => {
          // Remove dropdown when collector expires, keep the content
          const expiredContainer = new ContainerBuilder();
          
          expiredContainer.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`# ${message.author.username}'s Favorite Songs`)
          );
          
          expiredContainer.addSeparatorComponents(
            new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
          );
          
          expiredContainer.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`Showing page **${page}** of **${totalPages}** (${playlist.length} total songs)`)
          );
          
          expiredContainer.addSeparatorComponents(
            new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
          );

          currentPageSongs.forEach((song, index) => {
            const songNumber = startIndex + index + 1;
            
            expiredContainer.addTextDisplayComponents(
              new TextDisplayBuilder().setContent(
                `**${songNumber}. ${song.title}**\n` +
                `-# Artist: ${song.author} • Duration: ${formatDuration(song.duration)}`
              )
            );
            
            if (index < currentPageSongs.length - 1) {
              expiredContainer.addSeparatorComponents(
                new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
              );
            }
          });

          expiredContainer.addSeparatorComponents(
            new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
          );
          
          expiredContainer.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`-# Menu expired • Page ${page}/${totalPages}`)
          );

          await response.edit({
            components: [expiredContainer],
            flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
          }).catch(() => {});
        });
      }
    } catch (error) {
      console.error('Show liked command error:', error);
      
      const errorContainer = new ContainerBuilder();
      
      errorContainer.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> An error occurred while processing your request.`)
      );
      
      return message.reply({ 
        components: [errorContainer], 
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