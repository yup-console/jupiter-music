const { ContainerBuilder, TextDisplayBuilder, SeparatorBuilder, SeparatorSpacingSize, ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags, MediaGalleryBuilder, MediaGalleryItemBuilder, AttachmentBuilder } = require('discord.js');
const { MusicCard } = require('../../assets/MusicCard');
const { Leaderboard, Nightmode } = require('../../database/index');
const { maintainAutoplayQueue, updateAutoplayContext } = require('../../utils/functions');

module.exports = {
  name: "playerStart",
  run: async (client, player, track) => {
    if (!client || !player || !track) {
      console.error('Missing required parameters');
      return;
    }

    let guild = client.guilds.cache.get(player.guildId);
    if (!guild) return;

    let channel = guild.channels.cache.get(player.textId);
    if (!channel) return;

    const Setup = require('../../models/setup');
    let setupData;
    try {
      setupData = await Setup.findOne({ where: { guildId: player.guildId } });
    } catch (e) {}

    let isSetupChannel = false;
    let setupMsg = null;
    if (setupData && player.textId === setupData.textChannelId && setupData.messageId) {
      isSetupChannel = true;
      try {
        setupMsg = await channel.messages.fetch(setupData.messageId);
      } catch (e) {
        console.error("Could not fetch setup message", e);
      }
    }

    if (track.uri && track.uri.includes("https://cdn.discordapp.com/attachments/")) {
      return;
    }

    const startKey = `${track.identifier || track.uri || track.title}:${track.author || ''}`;
    const lastStart = player.data.get("lastNowPlayingStart");
    if (lastStart && lastStart.key === startKey && Date.now() - lastStart.at < 7000) {
      updateAutoplayContext(player, track, track.requester);
      return;
    }
    player.data.set("lastNowPlayingStart", { key: startKey, at: Date.now() });

    try {
      track.requester = player.previous
        ? player.queue.previous?.requester
        : player.queue.current?.requester;
    } catch (err) {
      console.error(err);
    }

    updateAutoplayContext(player, track, track.requester);
    maintainAutoplayQueue(player, client, {
      currentTrack: track,
      requester: track.requester,
      startPlayback: false
    }).catch(error => console.error('Autoplay queue maintenance failed:', error));

    const author1 = track.author || 'Unknown Artist';
    const trackTitle = track.title || 'Unknown Title';
    const trackUri = track.uri || '#';
    const voiceId = player.voiceId;
    const status = `${author1} - ${trackTitle}`;

    // Leaderboard tracking
    try {
      if (track.requester) {
        await Leaderboard.create({
          guildId: player.guildId,
          userId: track.requester.id || track.requester, // fallback if requester is just an ID
          trackTitle: trackTitle,
          trackAuthor: author1
        });
      }
    } catch (err) {
      console.error('Leaderboard error:', err);
    }

    // Nightmode check
    try {
      const nightmodeData = await Nightmode.findOne({ where: { guildId: player.guildId } });
      if (nightmodeData && nightmodeData.enabled) {
        const currentHour = new Date().getHours();
        // Check if between 22:00 (10 PM) and 06:00 (6 AM)
        if (currentHour >= 22 || currentHour < 6) {
          await player.setVolume(30);
        }
      }
    } catch (err) {
      console.error('Nightmode error:', err);
    }

    try {
      const { REST } = require('discord.js');
      const rest = new REST({ version: '10' }).setToken(client.config.token);
      await rest.put(`/channels/${voiceId}/voice-status`, {
        body: { status: status }
      });
    } catch (err) {
      if (err.code !== 50013) {
        console.error(err);
      }
    }

    const contentText = `**Now Playing**\n> **[${trackTitle}](${trackUri})** - \`${author1}\`\n> Requested by ${track.requester?.username || 'Unknown'}`;
    await player.data.set("nowPlayingContent", contentText);

    // 5 BUTTONS
    const like = new ButtonBuilder()
      .setCustomId("like")
      .setEmoji("<:nutzlike:1344297920324702251>")
      .setStyle(ButtonStyle.Secondary);

    const shuffle = new ButtonBuilder()
      .setCustomId("shuffle")
      .setEmoji(`<:nutzshuffle:1344297687373316119>`)
      .setStyle(ButtonStyle.Secondary);

    const pause = new ButtonBuilder()
      .setCustomId("pause")
      .setEmoji(`<:nutzpause:1344299079848693792>`)
      .setStyle(ButtonStyle.Secondary);

    const skip = new ButtonBuilder()
      .setCustomId("skip")
      .setEmoji(`<:nutzskip:1344297399526625291>`)
      .setStyle(ButtonStyle.Secondary);

    const stop = new ButtonBuilder()
      .setCustomId("stop")
      .setEmoji(`<:nutzstop:1344297778565742664>`)
      .setStyle(ButtonStyle.Danger);

    const buttonRow = new ActionRowBuilder().addComponents(like, shuffle, pause, skip, stop);

    const mainContainer = new ContainerBuilder();
    
    try {
      const musicCard = new MusicCard();
      const imageBuffer = await musicCard.generateNowPlayingCard({
        track: track,
        position: player.position || 0
      });
      
      if (imageBuffer) {
        const attachment = new AttachmentBuilder(imageBuffer, { name: 'nowplaying.png' });
        const mediaGallery = new MediaGalleryBuilder()
          .addItems(new MediaGalleryItemBuilder().setURL('attachment://nowplaying.png').setDescription('Now Playing'));
        mainContainer.addMediaGalleryComponents(mediaGallery);
        mainContainer.addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small));
        mainContainer.addActionRowComponents(buttonRow);
        
        let message;
        if (setupMsg) {
          message = await setupMsg.edit({
            files: [attachment],
            embeds: [],
            components: [mainContainer],
            flags: MessageFlags.IsComponentsV2
          }).catch(console.error);
        } else if (!isSetupChannel) {
          message = await channel.send({
            files: [attachment],
            components: [mainContainer],
            flags: MessageFlags.IsComponentsV2
          });
        }
        
        if (message) {
          await player.data.set("message", message);
          await player.data.set("nowPlayingImage", imageBuffer);
          await player.data.set("nowPlayingTrack", track);
          updateAutoplayContext(player, track, track.requester);
          await player.data.set("requester", track.requester);
        }
        return;
      }
    } catch (err) {
      console.error('MusicCard failed:', err);
    }
    
    // Fallback
    mainContainer.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`**Now Playing**`),
      new TextDisplayBuilder().setContent(`> **[${trackTitle}](${trackUri})** - \`${author1}\``),
      new TextDisplayBuilder().setContent(`> Requested by ${track.requester?.username || 'Unknown'}`)
    );
    mainContainer.addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small));
    mainContainer.addActionRowComponents(buttonRow);

    let message;
    if (setupMsg) {
      message = await setupMsg.edit({
        components: [mainContainer],
        embeds: [],
        files: [],
        flags: MessageFlags.IsComponentsV2
      }).catch(console.error);
    } else if (!isSetupChannel) {
      message = await channel.send({
        components: [mainContainer],
        flags: MessageFlags.IsComponentsV2
      });
    }

    if (message) {
      await player.data.set("message", message);
      await player.data.set("nowPlayingTrack", track);
      updateAutoplayContext(player, track, track.requester);
      await player.data.set("requester", track.requester);
    }
  }
};
