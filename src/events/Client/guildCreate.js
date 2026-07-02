const { ChannelType, EmbedBuilder, ButtonBuilder, ButtonStyle, ActionRowBuilder } = require('discord.js');
const blacklistedServerService = require('../../services/blacklistedServerService');
const sendLog = require('../../utils/sendLog');

module.exports = {
  name: "guildCreate",
  run: async (client, guild) => {
    try {
      // Check if the server is blacklisted
      const isBlacklisted = await blacklistedServerService.isBlacklisted(guild.id);
      
      if (isBlacklisted) {
        // If server is blacklisted, leave immediately
        console.log(`Left blacklisted server: ${guild.name} (${guild.id})`);
        return await guild.leave();
      }

      // Continue with welcome message and logging if server isn't blacklisted
      let text;
      guild.channels.cache.forEach(c => {
        if (c.type === ChannelType.GuildText && !text) text = c;
      });
      
      if (!text) {
        console.log(`Joined guild ${guild.name} but couldn't find a text channel`);
        return;
      }
      
      let prefix = client.prefix;
      let links = guild.banner ? `https://cdn.discordapp.com/banners/${guild.id}/${guild.banner}.webp?size=1024` : null;

      const joinembed = new EmbedBuilder()
        .setColor(client.Jupitercolor)
        .setAuthor({ name: `Joined a new server!`, iconURL: client.user.displayAvatarURL({ dynamic: true }) })
        .setDescription(`Name: **${guild.name}**\nId: **${guild.id}**\nMemberCount: **${guild.memberCount}**\nGuild Joined: **<t:${Math.round(guild.joinedTimestamp / 1000)}:R>**`)
        .addFields([
          { name: '**Owner**', value: `Info: **${(await guild.members.fetch(guild.ownerId).catch(() => null))
            ? guild.members.cache.get(guild.ownerId).user.tag
            : "Unknown User"}**\nGuild Created: **<t:${Math.round(guild.createdTimestamp / 1000)}:R>**` },
          { name: `${client.user.username}'s Server Count`, value: `${client.guilds.cache.size} Servers`},
        ]);
      
      if(links) {
        joinembed.setImage(links);
      }
      
      sendLog(client, joinembed, 'guildJoin').catch(console.error);
      
      // ✅ REMOVED: Thanks for adding message (ankush embed + ankush2 buttons)
      // Server me welcome message nahi bhejega ab

      const serverChannel = guild.channels.cache.find(
        (channel) =>
          channel.name.includes("logs") ||
          channel.name.includes("log") ||
          channel.name.includes("setup") ||
          channel.name.includes("bot") ||
          channel.name.includes("bot-logs") ||
          channel.name.includes("music") ||
          channel.name.includes("music-logs") ||
          channel.name.includes("music-req") ||
          channel.name.includes("chat") ||
          channel.name.includes("general") ||
          channel.name.includes("welcome") ||
          channel.name.includes("gen") ||
          channel.name.includes("rank") ||
          channel.name.includes("media") ||
          channel.name.includes("pic") ||
          channel.name.includes("meme")
      );

      // ✅ Channel find wala code hai but usme kuch send nahi kiya
      // Agar serverChannel hai toh bhi kuch nahi bhejega
      
    } catch (error) {
      console.error(`Error in guildCreate event: ${error}`);
    }
  }
};