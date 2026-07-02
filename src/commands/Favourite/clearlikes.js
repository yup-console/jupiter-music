const {
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  StringSelectMenuBuilder,
  ActionRowBuilder,
  MessageFlags,
  ComponentType
} = require('discord.js');
const FavPlay = require('../../models/playlist');

module.exports = {
  name: 'clearlikes',
  category: 'Favourite',
  description: 'Clear all songs from your favorites playlist',
  args: false,
  cooldown: 10,
  usage: '',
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
          new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> You don't have a favorites playlist yet!`)
        );
        
        return message.reply({ 
          components: [container], 
          flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral 
        });
      }

      // Check if playlist is already empty
      if (!data.playlist || data.playlist.length === 0) {
        const container = new ContainerBuilder();
        
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Your favorites playlist is already empty!`)
        );
        
        return message.reply({ 
          components: [container], 
          flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral 
        });
      }

      // Create dropdown menu for confirmation
      const selectMenu = new StringSelectMenuBuilder()
        .setCustomId('clear_favorites_confirmation')
        .setPlaceholder('Please select an option')
        .addOptions([
          {
            label: 'Yes, clear all favorites',
            description: `Clear all ${data.playlist.length} songs from favorites`,
            value: 'confirm',
            emoji: '<:tikk:1490047533035294800>'
          },
          {
            label: 'No, keep my favorites',
            description: 'Cancel this operation',
            value: 'cancel',
            emoji: '<:kross:1490047587401728182>'
          }
        ]);

      const row = new ActionRowBuilder().addComponents(selectMenu);

      // Create confirmation container
      const container = new ContainerBuilder();
      
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`# ⚠️ Clear Favorites Confirmation`)
      );
      
      container.addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
      );
      
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`Are you sure you want to clear all **${data.playlist.length}** songs from your favorites?`)
      );
      
      container.addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
      );
      
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`-# Select an option from the dropdown menu below (expires in 30 seconds)`)
      );
      
      container.addActionRowComponents(row);

      // Send the message with dropdown
      const confirmMsg = await message.reply({ 
        components: [container],
        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
      });

      // Create collector for dropdown interaction
      const collector = confirmMsg.createMessageComponentCollector({ 
        componentType: ComponentType.StringSelect,
        time: 30000,
        max: 1
      });

      collector.on('collect', async (interaction) => {
        if (interaction.user.id !== message.author.id) {
          const errorContainer = new ContainerBuilder();
          
          errorContainer.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> This confirmation is not for you!`)
          );
          
          return interaction.reply({
            components: [errorContainer],
            flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
          });
        }

        if (interaction.values[0] === 'confirm') {
          // Update database with empty playlist
          try {
            await FavPlay.update(
              { playlist: [] },
              {
                where: {
                  userId: message.author.id,
                  playlistName: Name,
                },
              }
            );

            // Create success container
            const successContainer = new ContainerBuilder();
            
            successContainer.addTextDisplayComponents(
              new TextDisplayBuilder().setContent(`# <:tikk:1490047533035294800> Favorites Cleared`)
            );
            
            successContainer.addSeparatorComponents(
              new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
            );
            
            successContainer.addTextDisplayComponents(
              new TextDisplayBuilder().setContent(`Successfully cleared all songs from your favorites playlist!`)
            );

            // Update the original message
            await interaction.update({ 
              components: [successContainer],
              flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
            });
          } catch (error) {
            console.error('Clear favorites error:', error);
            
            const errorContainer = new ContainerBuilder();
            
            errorContainer.addTextDisplayComponents(
              new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Failed to clear your favorites playlist.`)
            );
            
            await interaction.update({ 
              components: [errorContainer],
              flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
            });
          }
        } else {
          // User cancelled
          const cancelContainer = new ContainerBuilder();
          
          cancelContainer.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`# <:kross:1490047587401728182> Action Cancelled`)
          );
          
          cancelContainer.addSeparatorComponents(
            new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
          );
          
          cancelContainer.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`Your favorites playlist remains unchanged.`)
          );

          await interaction.update({ 
            components: [cancelContainer],
            flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
          });
        }
      });

      collector.on('end', (collected) => {
        if (collected.size === 0) {
          const timeoutContainer = new ContainerBuilder();
          
          timeoutContainer.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`# <:kross:1490047587401728182> Confirmation Timeout`)
          );
          
          timeoutContainer.addSeparatorComponents(
            new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
          );
          
          timeoutContainer.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`You took too long to confirm. Your favorites playlist remains unchanged.`)
          );

          // Update the original message if no interaction happened
          confirmMsg.edit({ 
            components: [timeoutContainer],
            flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
          }).catch(e => console.error('Failed to update timeout message:', e));
        }
      });
    } catch (error) {
      console.error('Clear likes command error:', error);
      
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