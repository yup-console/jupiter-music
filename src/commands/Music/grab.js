const { EmbedBuilder } = require("discord.js");

module.exports = {
  name: 'grab',
  category: 'Music',
  description: 'Sends the current playing song to your DM',
  aliases: [],
  args: false,
  usage: '',
  userPrams: [],
  cooldown: 5,
  botPrams: ['EmbedLinks'],
  dj: false,
  owner: false,
  player: true,
  inVoiceChannel: true,
  sameVoiceChannel: true,
  execute: async (message, args, client, prefix) => {
    const player = client.manager.players.get(message.guild.id);

    if (!player || !player.queue.current) {
      const container = new ContainerBuilder();
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> There is no player for this guild. Please connect by using join command.`)
      );
      return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
    }

    const msg = await message.channel.send({
      content: "🔄 Trying to send...",
    });

    try {
      const song = player.queue.current;
      
      // Get thumbnail from song
      const thumbnail = song.thumbnail || 
                        (song.identifier ? `https://img.youtube.com/vi/${song.identifier}/hqdefault.jpg` : 
                        'https://cdn.discordapp.com/attachments/xxx/xxx/music_thumbnail.png');
      
      // Use song's actual URL
      const songUrl = song.uri || song.url || `https://youtube.com/watch?v=${song.identifier}`;
      
      const embed = new EmbedBuilder()
        .setColor(client.Jupitercolor || '#00ff00')
        .setTitle(`<:grabsyou:1507603462924402818> Grabbed the current playing song!`)
        .setDescription(`<:titles:1507603292635529307> **Title**: [**${song.title}**](${songUrl})\n<:author:1507603227477016698> **Author**: ${song.author}`)
        .setThumbnail(thumbnail)
        .setFooter({ text: `Requested by ${message.author.tag}` })
        .setTimestamp();

      await message.author.send({ embeds: [embed] });
      
      await msg.edit({ 
        content: "<:tikk:1490047533035294800> Message sent successfully to your DM!",
      });
      
    } catch (error) {
      console.error('Grab command error:', error);
      
      let errorMsg = "<:kross:1490047587401728182> Couldn't send you a DM. ";
      if (error.code === 50007) {
        errorMsg += "Your DMs are closed. Please enable DMs from server members.";
      } else {
        errorMsg += "Make sure your DMs are open and try again.";
      }
      
      await msg.edit({ content: errorMsg });
    }
  }
};