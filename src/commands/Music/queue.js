const {
  ContainerBuilder,
  TextDisplayBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags
} = require("discord.js");
const { convertTime } = require('../../utils/convert.js');

module.exports = {
  name: 'queue',
  category: 'Music',
  aliases: ['q'],
  description: 'Show the music queue and now playing.',
  args: false,
  usage: '',
  userPrams: [],
  cooldown: 5,
  botPrams: ['EmbedLinks'],
  owner: false,
  player: true,
  inVoiceChannel: false,
  sameVoiceChannel: true,
  execute: async (message, args, client, prefix) => {
    try {
      const player = client.manager.players.get(message.guild.id);

      if (!player || !player.queue.current) {
        const container = new ContainerBuilder();
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> There is no music currently playing. Use the play command to add songs to the queue.`)
        );
        return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
      }

      const totalSongsPerPage = 5;
      const totalPages = Math.ceil(player.queue.length / totalSongsPerPage) || 1;
      let currentPage = 1;
      let collector = null; // Store collector reference

      // Function to create queue container for a specific page
      const createQueueContainer = (page, buttonsDisabled = false) => {
        const start = (page - 1) * totalSongsPerPage;
        const end = page * totalSongsPerPage;
        const tracks = player.queue.slice(start, end);

        let queueContent = `## <:queued:1489229984232112308> Music Queue\n\n`;
        queueContent += `**<a:nowplaying:1507617144123293747> Now Playing:** ${player.queue.current.title}\n\n`;
        queueContent += `-# <:Glowing_Dot:1489218321290100798>  Total ${player.queue.length} songs in queue | Page ${page}/${totalPages}\n\n`;

        if (tracks.length === 0) {
          queueContent += `*No songs in queue*`;
        } else {
          tracks.forEach((track, index) => {
            const duration = track.isStream ? '◉ LIVE' : (convertTime(track.length) || 'Unknown');
            queueContent += `**${start + index + 1}.** ${track.title}\n`;
            queueContent += `-# └ \`${duration}\` | ${track.author || 'Unknown Artist'}\n\n`;
          });
        }

        const container = new ContainerBuilder();
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(queueContent)
        );

        // Add pagination buttons if more than 1 page
        if (totalPages > 1) {
          const prevButton = new ButtonBuilder()
            .setCustomId('queue_prev')
            .setEmoji('<:pr_previous:1507674355306332173>')
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(buttonsDisabled || page === 1);

          const pageButton = new ButtonBuilder()
            .setCustomId('queue_page')
            .setLabel(`${page}/${totalPages}`)
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(true); // Always disabled, just for display

          const nextButton = new ButtonBuilder()
            .setCustomId('queue_next')
            .setEmoji('<:next:1507674302403842091>')
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(buttonsDisabled || page === totalPages);

          const buttonRow = new ActionRowBuilder().addComponents(prevButton, pageButton, nextButton);
          container.addActionRowComponents(buttonRow);
        }

        return container;
      };

      // Send initial message
      const container = createQueueContainer(currentPage, false);
      const msg = await message.reply({
        components: [container],
        flags: MessageFlags.IsComponentsV2
      });

      // If only 1 page, no need for collector
      if (totalPages <= 1) return;

      // Create button collector
      collector = msg.createMessageComponentCollector({
        filter: (interaction) => {
          if (interaction.user.id === message.author.id) return true;
          interaction.reply({
            content: '<:kross:1490047587401728182> Only the command user can use these buttons!',
            flags: MessageFlags.Ephemeral
          });
          return false;
        },
        time: 60000 // 1 minute
      });

      collector.on('collect', async (interaction) => {
        // Prevent double processing
        if (interaction.deferred || interaction.replied) return;
        
        try {
          if (interaction.customId === 'queue_prev' && currentPage > 1) {
            currentPage--;
            const newContainer = createQueueContainer(currentPage, false);
            await interaction.update({
              components: [newContainer],
              flags: MessageFlags.IsComponentsV2
            });
          } else if (interaction.customId === 'queue_next' && currentPage < totalPages) {
            currentPage++;
            const newContainer = createQueueContainer(currentPage, false);
            await interaction.update({
              components: [newContainer],
              flags: MessageFlags.IsComponentsV2
            });
          }
        } catch (err) {
          console.error('Button interaction error:', err);
        }
      });

      collector.on('end', async () => {
        try {
          // Destroy collector to prevent memory leaks
          if (collector) {
            collector.stop();
          }
          
          // Create disabled buttons container - SINGLE CONTAINER, NOT DUPLICATE
          const expiredContainer = createQueueContainer(currentPage, true);
          
          await msg.edit({
            components: [expiredContainer],
            flags: MessageFlags.IsComponentsV2
          });
        } catch (err) {
          console.log('Queue menu cleanup error:', err.message);
        }
      });

    } catch (error) {
      console.error('Queue command error:', error);
      const container = new ContainerBuilder();
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Error loading queue: ${error.message}`)
      );
      return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
    }
  },
};