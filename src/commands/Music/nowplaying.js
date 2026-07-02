const {
  ContainerBuilder,
  TextDisplayBuilder,       
  MediaGalleryBuilder,
  MediaGalleryItemBuilder,
  AttachmentBuilder,
  MessageFlags
} = require("discord.js");
const { MusicCard } = require('../../assets/MusicCard');

module.exports = {
  name: 'nowplaying',
  category: 'Music',
  description: 'Shows the currently playing song in the queue.',
  aliases: ['nowp'],
  args: false,
  usage: '',
  userPrams: [],
  cooldown: 5,
  botPrams: ['EmbedLinks'],
  owner: false,
  player: true,
  inVoiceChannel: true,
  sameVoiceChannel: true,

  execute: async (message, args, client, prefix) => {
    const player = client.manager.players.get(message.guild.id);

    if (!player || !player.queue.current) {
      const container = new ContainerBuilder();
      container.addTextDisplayComponents(
        new TextDisplayBuilder()
          .setContent(`<:kross:1490047587401728182> There is no song currently playing!`)
      );
      return message.reply({
        components: [container],
        flags: MessageFlags.IsComponentsV2
      });
    }

    const track = player.queue.current;

    try {
      // Generate Music Card
      const musicCard = new MusicCard();
      const imageBuffer = await musicCard.generateNowPlayingCard({
        track: track,
        position: player.position || 0
      });

      if (imageBuffer) {
        const attachment = new AttachmentBuilder(imageBuffer, { name: 'nowplaying.png' });
        
        const container = new ContainerBuilder();
        
        // Sirf "Now Playing" heading, kuch extra nahi
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`### <a:nowplaying:1507617144123293747> Now Playing :`)
        );
        
        const mediaGallery = new MediaGalleryBuilder()
          .addItems(new MediaGalleryItemBuilder().setURL('attachment://nowplaying.png').setDescription('Now Playing'));
        
        container.addMediaGalleryComponents(mediaGallery);
        
        return message.reply({
          files: [attachment],
          components: [container],
          flags: MessageFlags.IsComponentsV2
        });
      } else {
        throw new Error('MusicCard generation failed');
      }
      
    } catch (error) {
      console.error('MusicCard error:', error);
      
      // Fallback: simple text with song title and artist
      const container = new ContainerBuilder();
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`## 🎵 Now Playing`),
        new TextDisplayBuilder().setContent(``),
        new TextDisplayBuilder().setContent(`**${track.title || 'Unknown Title'}**`),
        new TextDisplayBuilder().setContent(`*${track.author || 'Unknown Artist'}*`)
      );
      
      return message.reply({
        components: [container],
        flags: MessageFlags.IsComponentsV2
      });
    }
  },
};