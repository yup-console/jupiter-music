const { REST } = require("@discordjs/rest");
const db2 = require("../../models/autoreconnect");
const { autoplay } = require("../../utils/functions");

module.exports = {
  name: 'playerEmpty',
  run: async (client, player, message) => {
    try {
      const Setup = require('../../models/setup');
      const setupData = await Setup.findOne({ where: { guildId: player.guildId } });

      // Clean up previous message if it exists
      const previousMessage = player.data.get('message');
      if (previousMessage && previousMessage.deletable) {
        if (setupData && previousMessage.id === setupData.messageId) {
          const { ContainerBuilder, TextDisplayBuilder, SeparatorBuilder, SeparatorSpacingSize, ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags, MediaGalleryBuilder, MediaGalleryItemBuilder } = require('discord.js');

          const like = new ButtonBuilder().setCustomId("like").setEmoji("<:nutzlike:1344297920324702251>").setStyle(ButtonStyle.Secondary);
          const shuffle = new ButtonBuilder().setCustomId("shuffle").setEmoji(`<:nutzshuffle:1344297687373316119>`).setStyle(ButtonStyle.Secondary);
          const pause = new ButtonBuilder().setCustomId("pause").setEmoji(`<:nutzpause:1344299079848693792>`).setStyle(ButtonStyle.Secondary);
          const skip = new ButtonBuilder().setCustomId("skip").setEmoji(`<:nutzskip:1344297399526625291>`).setStyle(ButtonStyle.Secondary);
          const stop = new ButtonBuilder().setCustomId("stop").setEmoji(`<:nutzstop:1344297778565742664>`).setStyle(ButtonStyle.Danger);
          const buttonRow = new ActionRowBuilder().addComponents(like, shuffle, pause, skip, stop);

          const mainContainer = new ContainerBuilder();
          
          const mediaGallery = new MediaGalleryBuilder()
            .addItems(new MediaGalleryItemBuilder().setURL('https://images.unsplash.com/photo-1614680376573-df3480f0c6ff?q=80&w=1000&auto=format&fit=crop').setDescription('Jupiter Music'));
          
          mainContainer.addMediaGalleryComponents(mediaGallery);
          mainContainer.addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small));
          
          mainContainer.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`**No song playing currently**`),
            new TextDisplayBuilder().setContent(`> **Type only song name or URL**`)
          );
          
          mainContainer.addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small));
          mainContainer.addActionRowComponents(buttonRow);
          
          await previousMessage.edit({ 
            embeds: [], 
            components: [mainContainer], 
            files: [],
            flags: MessageFlags.IsComponentsV2 
          }).catch(() => null);
        } else {
          await previousMessage.delete().catch(() => null);
        }
      }

      // Update voice status
      const voiceId = player.voiceId;
      const status = `;`;
      const rest = new REST({ version: '10' }).setToken(client.config.token);
      try {
        await rest.put(`/channels/${voiceId}/voice-status`, {
          body: {
            status: status
          }
        });
      } catch (err) {
        if (err.code !== 50013) {
          console.error('Failed to update voice status:', err);
        }
      }

      // Handle autoplay if enabled
      if (player.data.get("autoplay")) {
        player.previous = player.data.get("autoplaySystem");
        return autoplay(player, client);
      }

      // Get guild information
      let guild = client.guilds.cache.get(player.guildId);
      if (!guild) return;

      // Check for 24/7 mode
      const TwoFourSeven = await db2.findOne({ where: { Guild: guild.id } });

      let content;
      if (TwoFourSeven) {
        // If 24/7 mode is enabled
        content = "<:warn:1515039763382403296> Queue ended. Staying in voice channel (24/7)."
      } else {
        // If 24/7 mode is disabled
        content = "<:warn:1515039763382403296> Queue ended. Disconnecting from voice channel.";

        // Destroy the player since 24/7 mode is not enabled
        await player.destroy();
      }

      // Check if this is the setup channel
      const isSetupChannel = setupData && player.textId === setupData.textChannelId;
      if (!isSetupChannel) {
        // Send the message and delete after 10 seconds ONLY if not setup channel
        await client.channels.cache.get(player.textId)?.send({ content }).then(msg => {
          setTimeout(() => {
            msg.delete().catch(() => null);
          }, 10000);
        });
      }

    } catch (error) {
      console.error('Error in playerEmpty event:', error);
    }
  },
};