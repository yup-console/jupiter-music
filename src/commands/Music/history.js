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
  name: 'history',
  category: 'Music',
  aliases: ['recent', 'h'],
  description: 'Show the recently played songs.',
  args: false,
  usage: '',
  userPrams: [],
  cooldown: 5,
  botPrams: ['EmbedLinks'],
  owner: false,
  player: true,
  inVoiceChannel: false,
  sameVoiceChannel: false,
  execute: async (message, args, client, prefix) => {
    try {
      const player = client.manager.players.get(message.guild.id);

      if (!player) {
        const container = new ContainerBuilder();
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> There is no music currently playing.`)
        );
        return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
      }

      // Check Kazagumo previous queue
      const history = player.queue.previous;
      if (!history || history.length === 0) {
        const container = new ContainerBuilder();
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> There are no recently played songs in the history.`)
        );
        return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
      }

      const totalSongsPerPage = 5;
      const totalPages = Math.ceil(history.length / totalSongsPerPage) || 1;
      let currentPage = 1;
      let collector = null;

      const createHistoryContainer = (page, buttonsDisabled = false) => {
        const start = (page - 1) * totalSongsPerPage;
        const end = page * totalSongsPerPage;
        const tracks = history.slice(start, end);

        let historyContent = `## <:queued:1489229984232112308> Play History\n\n`;
        historyContent += `-# <:Glowing_Dot:1489218321290100798> Total ${history.length} songs in history | Page ${page}/${totalPages}\n\n`;

        tracks.forEach((track, index) => {
          const duration = track.isStream ? '◉ LIVE' : (convertTime(track.length) || 'Unknown');
          historyContent += `**${start + index + 1}.** ${track.title}\n`;
          historyContent += `-# └ \`${duration}\` | ${track.author || 'Unknown Artist'}\n\n`;
        });

        const container = new ContainerBuilder();
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(historyContent)
        );

        if (totalPages > 1) {
          const prevButton = new ButtonBuilder()
            .setCustomId('history_prev')
            .setEmoji('<:pr_previous:1507674355306332173>')
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(buttonsDisabled || page === 1);

          const pageButton = new ButtonBuilder()
            .setCustomId('history_page')
            .setLabel(`${page}/${totalPages}`)
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(true);

          const nextButton = new ButtonBuilder()
            .setCustomId('history_next')
            .setEmoji('<:next:1507674302403842091>')
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(buttonsDisabled || page === totalPages);

          const buttonRow = new ActionRowBuilder().addComponents(prevButton, pageButton, nextButton);
          container.addActionRowComponents(buttonRow);
        }

        return container;
      };

      const container = createHistoryContainer(currentPage, false);
      const msg = await message.reply({
        components: [container],
        flags: MessageFlags.IsComponentsV2
      });

      if (totalPages <= 1) return;

      collector = msg.createMessageComponentCollector({
        filter: (interaction) => {
          if (interaction.user.id === message.author.id) return true;
          interaction.reply({
            content: '<:kross:1490047587401728182> Only the command user can use these buttons!',
            flags: MessageFlags.Ephemeral
          });
          return false;
        },
        time: 60000
      });

      collector.on('collect', async (interaction) => {
        if (interaction.deferred || interaction.replied) return;
        
        try {
          if (interaction.customId === 'history_prev' && currentPage > 1) {
            currentPage--;
            const newContainer = createHistoryContainer(currentPage, false);
            await interaction.update({
              components: [newContainer],
              flags: MessageFlags.IsComponentsV2
            });
          } else if (interaction.customId === 'history_next' && currentPage < totalPages) {
            currentPage++;
            const newContainer = createHistoryContainer(currentPage, false);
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
          if (collector) collector.stop();
          const expiredContainer = createHistoryContainer(currentPage, true);
          await msg.edit({
            components: [expiredContainer],
            flags: MessageFlags.IsComponentsV2
          });
        } catch (err) {
          console.log('History menu cleanup error:', err.message);
        }
      });

    } catch (error) {
      console.error('History command error:', error);
      const container = new ContainerBuilder();
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Error loading history: ${error.message}`)
      );
      return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
    }
  },
};
