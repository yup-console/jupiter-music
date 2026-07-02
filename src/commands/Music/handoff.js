const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

module.exports = {
  name: 'handoff',
  category: 'Music',
  description: 'Sends you a direct link and QR code to continue playing the current track on another device.',
  args: false,
  usage: '',
  userPrams: [],
  botPrams: ['SendMessages', 'EmbedLinks'],
  owner: false,
  inVoiceChannel: true,
  sameVoiceChannel: true,
  execute: async (message, args, client, prefix) => {
    const player = client.manager.players.get(message.guild.id);

    if (!player || !player.queue.current) {
      return message.reply({ content: '<:warn:1515039763382403296> There is no music playing in this server right now.' });
    }

    const currentTrack = player.queue.current;
    
    // Safety check for uri
    if (!currentTrack.uri) {
      return message.reply({ content: '<:warn:1515039763382403296> The current track does not have a valid link.' });
    }

    const trackTitle = currentTrack.title || 'Unknown Title';
    const trackAuthor = currentTrack.author || 'Unknown Artist';
    const trackUri = currentTrack.uri;

    const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(trackUri)}`;

    const dmEmbed = new EmbedBuilder()
      .setTitle('🎵 Music Handoff')
      .setDescription(`Scan the QR code or click the button below to resume listening on your phone or PC.\n\n**[${trackTitle}](${trackUri})**\nby ${trackAuthor}`)
      .setImage(qrCodeUrl)
      .setColor(client.config.Jupitercolor || '#2F3136')
      .setTimestamp();

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setLabel('Open Link')
        .setStyle(ButtonStyle.Link)
        .setURL(trackUri)
    );

    try {
      await message.author.send({ embeds: [dmEmbed], components: [row] });
      return message.reply({ content: '<:tikk:1490047533035294800> I have sent you a DM with the handoff link and QR code!' });
    } catch (error) {
      return message.reply({ content: '<:warn:1515039763382403296> I was unable to send you a DM. Please check your privacy settings.' });
    }
  }
};
