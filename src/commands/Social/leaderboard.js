const { ContainerBuilder, TextDisplayBuilder, SeparatorBuilder, SeparatorSpacingSize, MessageFlags } = require("discord.js");
const { Leaderboard } = require("../../database/index");
const { Op } = require("sequelize");

module.exports = {
  name: 'leaderboard',
  aliases: ['lb', 'top'],
  category: 'Social',
  description: 'Displays a weekly server music summary',
  args: false,
  usage: '',
  userPrams: [],
  botPrams: ['EmbedLinks'],
  owner: false,
  player: false,
  inVoiceChannel: false,
  sameVoiceChannel: false,
  execute: async (message, args, client, prefix) => {
    try {
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      const records = await Leaderboard.findAll({
        where: {
          guildId: message.guild.id,
          timestamp: {
            [Op.gte]: sevenDaysAgo
          }
        }
      });

      if (!records || records.length === 0) {
        const container = new ContainerBuilder();
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> No music has been played in the last 7 days.`)
        );
        return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
      }

      // Calculate Top Played Songs
      const songCounts = {};
      const userCounts = {};
      
      records.forEach(record => {
        const songKey = `${record.trackAuthor} - ${record.trackTitle}`;
        songCounts[songKey] = (songCounts[songKey] || 0) + 1;
        userCounts[record.userId] = (userCounts[record.userId] || 0) + 1;
      });

      const topSongs = Object.entries(songCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5);

      // Top 3 listeners
      const topUsers = Object.entries(userCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3);

      // Custom emojis for top 5 songs
      const songEmojis = {
        0: '<:C4Top1:1515630540961742979>',
        1: '<:C4Top2:1515630586658820248>',
        2: '<:C4Top3:1515630601552531520>',
        3: '<:C4Top4:1515630628169580706>',
        4: '<:C4Top5:1515630649686360065>'
      };

      // Custom emojis for top 3 listeners
      const listenerEmojis = {
        0: '<:Top1:1515630328319053955>',
        1: '<:top2:1515630340880732190>',
        2: '<:Top3:1515630352809459803>'
      };

      // Top Played Songs text
      let topSongsText = `### <:Glowing_Dot:1489218321290100798>  Top Played Songs (Past 7 Days):\n`;
      topSongs.forEach((song, index) => {
        const title = song[0].length > 60 ? song[0].substring(0, 57) + "..." : song[0];
        topSongsText += `${songEmojis[index]} **${title}** (${song[1]} plays)\n`;
      });

      // Top Listeners text - bina ">" ke
      let topUsersText = `### <:Glowing_Dot:1489218321290100798> Top Listeners:\n`;
      for (let i = 0; i < topUsers.length; i++) {
        const userId = topUsers[i][0];
        const count = topUsers[i][1];
        try {
          const user = await client.users.fetch(userId);
          topUsersText += `${listenerEmojis[i]} ${user.username} (${count} songs)\n`;
        } catch (e) {
          topUsersText += `${listenerEmojis[i]} <@${userId}> (${count} songs)\n`;
        }
      }

      const container = new ContainerBuilder();
      
      // Heading
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`## <:lista:1515631107385724958> Weekly Server Music Summary`)
      );
      
      // Separator after heading
      container.addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
      );
      
      // Top Played Songs
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(topSongsText)
      );
      
      // Separator after top songs
      container.addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
      );
      
      // Top Listeners - bina ">" ke
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(topUsersText)
      );
      
      // Separator after top listeners
      container.addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
      );
      
      // Footer - Requested by
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`-# Requested by ${message.author.username}`)
      );

      return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
    } catch (err) {
      console.error(err);
      const container = new ContainerBuilder();
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> An error occurred while fetching the leaderboard.`)
      );
      return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
    }
  },
};