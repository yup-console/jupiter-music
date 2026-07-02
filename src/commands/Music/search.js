const {
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  ActionRowBuilder,
  MessageFlags,
  ComponentType
} = require('discord.js');
const { convertTime } = require('../../utils/convert.js');

module.exports = {
  name: 'search',
  aliases: [],
  category: 'Music',
  description: 'Search a song based on your interest!',
  args: false,
  usage: '<song name, song link, artist name>',
  userPrams: [],
  cooldown: 5,
  botPrams: ['EmbedLinks'],
  dj: false,
  owner: false,
  player: false,
  inVoiceChannel: true,
  sameVoiceChannel: true,
  execute: async (message, args, client, prefix) => {
    await message.channel.sendTyping();
    const query = args.join(' ');
    
    if (!query || query.trim() === '') {
      const container = new ContainerBuilder();
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Please provide a search query`)
      );
      return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
    }
    
    const player = await client.manager.createPlayer({
      guildId: message.guild.id,
      voiceId: message.member.voice.channel.id,
      textId: message.channel.id,
      deaf: true,
      loadBalancer: true,
    });
    
    const searchQuery = `${query} song`;
    const result = await player.search(searchQuery, { requester: message.author });
    
    if (!result.tracks || !result.tracks.length) {
      const container = new ContainerBuilder();
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> No Results Found For \`${query}\``)
      );
      return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
    }

    try {
      // Filter out shorts (under 60 seconds)
      let filteredTracks = result.tracks.filter(track => {
        const duration = track.length || 0;
        return duration >= 60000;
      });
      if (filteredTracks.length === 0) filteredTracks = result.tracks;
      const topTracks = filteredTracks.slice(0, 10);
      
      const select = new StringSelectMenuBuilder()
        .setCustomId("search_select")
        .setPlaceholder("🎵 Select a track to play");
      
      const tracksMap = new Map();
      
      for (let i = 0; i < topTracks.length; i++) {
        const track = topTracks[i];
        let title = track.title.replace(/[^\x00-\x7F]/g, '').replace(/\s+/g, ' ').trim();
        if (title.length > 85) title = title.substring(0, 82) + '...';
        let artist = (track.author || 'Unknown').replace(/[^\x00-\x7F]/g, '').trim();
        if (artist.length > 35) artist = artist.substring(0, 32) + '...';
        const duration = track.length ? convertTime(track.length) : 'Live';
        
        let label = `${i+1}. ${title}`;
        if (label.length > 100) label = label.substring(0, 97) + '...';
        let description = `🎤 ${artist} | ⏱️ ${duration}`;
        if (description.length > 100) description = description.substring(0, 97) + '...';
        
        const value = `t_${i}`;
        tracksMap.set(value, track);
        select.addOptions(
          new StringSelectMenuOptionBuilder()
            .setLabel(label)
            .setDescription(description)
            .setValue(value)
        );
      }
      
      // Build container - Search Results
      const container = new ContainerBuilder();
      
      // Heading
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`## <a:Search:1507966248418283600> Search Results`)
      );
      
      // Separator - heading ke NICHE
      container.addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
      );
      
      // Query and results info
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`**Query:** \`${query}\``),
        new TextDisplayBuilder().setContent(`**Results:** ${topTracks.length} tracks found`),
        new TextDisplayBuilder().setContent(`-# Select a track to add to the queue`)
      );
      
      // Separator - dropdown ke UPER
      container.addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
      );
      
      // Dropdown menu
      const row = new ActionRowBuilder().addComponents(select);
      container.addActionRowComponents(row);
      
      const msg = await message.channel.send({
        components: [container],
        flags: MessageFlags.IsComponentsV2
      });
      
      const filter = (i) => i.user.id === message.author.id;
      const collector = msg.createMessageComponentCollector({
        filter,
        componentType: ComponentType.StringSelect,
        time: 30000,
      });
      
      collector.on('collect', async (i) => {
        if (i.customId === 'search_select') {
          const selectedValue = i.values[0];
          const selectedTrack = tracksMap.get(selectedValue);
          if (!selectedTrack) {
            return i.reply({
              content: '<:kross:1490047587401728182> Failed to load the track.',
              flags: MessageFlags.Ephemeral
            });
          }
          if (!i.member.voice.channelId) {
            return i.reply({
              content: '<:kross:1490047587401728182> You are not in a voice channel!',
              flags: MessageFlags.Ephemeral
            });
          }
          if (i.member.voice.channelId !== player.voiceId) {
            return i.reply({
              content: '<:kross:1490047587401728182> You must be in the same voice channel as me!',
              flags: MessageFlags.Ephemeral
            });
          }
          const queuePosition = player.queue.length + 1;
          player.queue.add(selectedTrack);
          if (!player.playing && !player.paused) player.play();
          
          const successContainer = new ContainerBuilder();
          
          // Heading
          successContainer.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`## <:song:1507984306126196808> Song Added`)
          );
          
          // Separator - heading ke NICHE
          successContainer.addSeparatorComponents(
            new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
          );
          
          // Song info
          successContainer.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`<:tikk:1490047533035294800> **[${selectedTrack.title}](${selectedTrack.uri || '#'})**`),
            new TextDisplayBuilder().setContent(`**Artist:** ${selectedTrack.author || 'Unknown'}`),
            new TextDisplayBuilder().setContent(`**Position:** #${queuePosition}`)
          );
          
          // ✅ Separator - Requested by ke UPER
          successContainer.addSeparatorComponents(
            new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
          );
          
          // Requested by
          successContainer.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`**Requested by:** ${i.user.username}`)
          );
          
          await i.update({
            components: [successContainer],
            flags: MessageFlags.IsComponentsV2
          });
        }
      });
      
      collector.on('end', async (collected) => {
        if (collected.size === 0) {
          const fallbackSelect = new StringSelectMenuBuilder()
            .setCustomId('expired')
            .setPlaceholder('⏰ Menu Expired')
            .setDisabled(true)
            .addOptions({ label: 'Expired', value: 'x' });
          const disabledRow = new ActionRowBuilder().addComponents(fallbackSelect);
          
          const timeoutContainer = new ContainerBuilder();
          
          // Heading
          timeoutContainer.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`## ⏰ Selection Timed Out`)
          );
          
          // Separator - heading ke NICHE
          timeoutContainer.addSeparatorComponents(
            new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
          );
          
          // Timeout message
          timeoutContainer.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> You took too long to respond.`),
            new TextDisplayBuilder().setContent(`-# Run \`${prefix}search ${query}\` again`)
          );
          
          // Separator - dropdown ke UPER
          timeoutContainer.addSeparatorComponents(
            new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
          );
          
          timeoutContainer.addActionRowComponents(disabledRow);
          
          await msg.edit({
            components: [timeoutContainer],
            flags: MessageFlags.IsComponentsV2
          });
        }
      });
      
    } catch (error) {
      console.error('Search error:', error);
      const errorContainer = new ContainerBuilder();
      errorContainer.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Error: ${error.message.substring(0, 100)}`)
      );
      return message.reply({ components: [errorContainer], flags: MessageFlags.IsComponentsV2 });
    }
  }
};