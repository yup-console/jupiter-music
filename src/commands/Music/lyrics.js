const {
  ContainerBuilder,
  TextDisplayBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags
} = require("discord.js");
// Multi-API fallback system: LRCLIB -> Kazagumo Clean -> Lyrics.ovh -> Popcat
async function getLyrics(query, client, requester) {
  try {
    let title = query;
    let artist = "Unknown Artist";
    let url = "https://lrclib.net/";

    // 1. Fetch lyrics from LRCLIB API using raw query
    const searchResponse = await fetch(`https://lrclib.net/api/search?q=${encodeURIComponent(query)}`);
    if (searchResponse.ok) {
      const data = await searchResponse.json();
      if (data && data.length > 0) {
        const track = data.find(t => t.plainLyrics) || data[0];
        if (track && track.plainLyrics) {
          return { lyrics: track.plainLyrics.trim(), title: track.trackName, artist: track.artistName, url: 'https://lrclib.net/' };
        }
      }
    }
    
    // 2. Fetch metadata from Kazagumo for deeper searches
    const searchRes = await client.manager.search(query, requester);
    if (searchRes && searchRes.tracks && searchRes.tracks.length > 0) {
      const track = searchRes.tracks[0];
      const cleanTitle = track.title.replace(/ *\([^)]*\) */g, "").replace(/ *\[[^\]]*\] */g, "").replace(/ - Audio/i, "").trim();
      const cleanArtist = track.author.replace(/ - Topic/g, "").trim();
      
      // 2a. Retry LRCLIB with clean Kazagumo metadata
      const retryResponse = await fetch(`https://lrclib.net/api/search?q=${encodeURIComponent(cleanTitle + ' ' + cleanArtist)}`);
      if (retryResponse.ok) {
        const retryData = await retryResponse.json();
        if (retryData && retryData.length > 0) {
          const retryTrack = retryData.find(t => t.plainLyrics) || retryData[0];
          if (retryTrack && retryTrack.plainLyrics) {
            return { lyrics: retryTrack.plainLyrics.trim(), title: retryTrack.trackName, artist: retryTrack.artistName, url: track.uri || url };
          }
        }
      }

      // 3. Lyrics.ovh Fallback
      const ovhResponse = await fetch(`https://api.lyrics.ovh/v1/${encodeURIComponent(cleanArtist)}/${encodeURIComponent(cleanTitle)}`);
      if (ovhResponse.ok) {
        const ovhData = await ovhResponse.json();
        if (ovhData && ovhData.lyrics) {
          return { lyrics: ovhData.lyrics.trim(), title: cleanTitle, artist: cleanArtist, url: track.uri || url };
        }
      }
    }
    
    // 4. Popcat Fallback
    const popResponse = await fetch(`https://api.popcat.xyz/lyrics?song=${encodeURIComponent(query)}`);
    if (popResponse.ok) {
      const popData = await popResponse.json();
      if (popData && popData.lyrics) {
        return { lyrics: popData.lyrics.trim(), title: popData.title || query, artist: popData.artist || "Unknown", url: 'https://popcat.xyz/' };
      }
    }

    return { error: `Lyrics not found for **${query}**.` };
  } catch (error) {
    console.error("Lyrics fetch error:", error);
    return { error: "An error occurred while fetching lyrics." };
  }
}

// Function to chunk string into max length arrays without breaking words/lines abruptly
function chunkString(str, length) {
  const chunks = [];
  let currentChunk = "";
  const lines = str.split('\n');

  for (const line of lines) {
    if ((currentChunk.length + line.length + 1) <= length) {
      currentChunk += (currentChunk.length > 0 ? '\n' : '') + line;
    } else {
      if (currentChunk.length > 0) chunks.push(currentChunk);

      // If a single line is longer than max length (rare for lyrics, but possible)
      if (line.length > length) {
        let remaining = line;
        while (remaining.length > 0) {
          chunks.push(remaining.substring(0, length));
          remaining = remaining.substring(length);
        }
        currentChunk = "";
      } else {
        currentChunk = line;
      }
    }
  }

  if (currentChunk.length > 0) chunks.push(currentChunk);
  return chunks;
}

module.exports = {
  name: 'lyrics',
  category: 'Music',
  aliases: ['ly'],
  description: 'Fetch and display lyrics using the Genius API.',
  args: false,
  usage: '[song name]',
  userPrams: [],
  cooldown: 5,
  botPrams: ['EmbedLinks'],
  owner: false,
  player: false,
  inVoiceChannel: false,
  sameVoiceChannel: false,
  execute: async (message, args, client, prefix) => {
    try {
      let query = args.join(' ');

      if (!query) {
        const player = client.manager?.players?.get(message.guild.id);
        if (player && player.queue.current) {
          query = `${player.queue.current.title} ${player.queue.current.author}`;
        } else {
          const container = new ContainerBuilder();
          container.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Please provide a song name or play a song to get lyrics.`)
          );
          return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
        }
      }

      await message.channel.sendTyping();

      const result = await getLyrics(query, client, { id: message.author.id });

      if (result.error) {
        const container = new ContainerBuilder();
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> ${result.error}`)
        );
        return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
      }

      const MAX_LENGTH = 1800; // Keep under 2000 for safety
      const chunks = chunkString(result.lyrics, MAX_LENGTH);

      const totalPages = chunks.length;
      let currentPage = 1;
      let collector = null;

      const createLyricsContainer = (page, buttonsDisabled = false) => {
        let content = `## <:song:1507984306126196808> Lyrics: ${result.title} by ${result.artist}\n\n`;
        content += chunks[page - 1];
        content += `\n\n-# <:Glowing_Dot:1489218321290100798> Page ${page}/${totalPages}`;

        const container = new ContainerBuilder();
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(content)
        );

        if (totalPages > 1) {
          const prevButton = new ButtonBuilder()
            .setCustomId('lyrics_prev')
            .setEmoji('<:pr_previous:1507674355306332173>')
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(buttonsDisabled || page === 1);

          const pageButton = new ButtonBuilder()
            .setCustomId('lyrics_page')
            .setLabel(`${page}/${totalPages}`)
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(true);

          const nextButton = new ButtonBuilder()
            .setCustomId('lyrics_next')
            .setEmoji('<:next:1507674302403842091>')
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(buttonsDisabled || page === totalPages);

          const buttonRow = new ActionRowBuilder().addComponents(prevButton, pageButton, nextButton);
          container.addActionRowComponents(buttonRow);
        }

        return container;
      };

      const container = createLyricsContainer(currentPage, false);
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
        time: 120000 // 2 minutes
      });

      collector.on('collect', async (interaction) => {
        if (interaction.deferred || interaction.replied) return;

        try {
          if (interaction.customId === 'lyrics_prev' && currentPage > 1) {
            currentPage--;
            const newContainer = createLyricsContainer(currentPage, false);
            await interaction.update({
              components: [newContainer],
              flags: MessageFlags.IsComponentsV2
            });
          } else if (interaction.customId === 'lyrics_next' && currentPage < totalPages) {
            currentPage++;
            const newContainer = createLyricsContainer(currentPage, false);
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
          const expiredContainer = createLyricsContainer(currentPage, true);
          await msg.edit({
            components: [expiredContainer],
            flags: MessageFlags.IsComponentsV2
          });
        } catch (err) {
          console.log('Lyrics menu cleanup error:', err.message);
        }
      });

    } catch (error) {
      console.error('Lyrics command error:', error);
      const container = new ContainerBuilder();
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Error loading lyrics: ${error.message}`)
      );
      return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
    }
  },
};
