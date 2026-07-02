const {
  ContainerBuilder,
  TextDisplayBuilder,
  MessageFlags
} = require("discord.js");

module.exports = {
  name: "seek",
  category: "Music",
  description: "Seek to a specific timestamp in the current track",
  args: true,
  usage: "<time in seconds or mm:ss>",
  userPrams: [],
  cooldown: 5,
  botPrams: ["EmbedLinks"],
  owner: false,
  player: true,
  inVoiceChannel: true,
  sameVoiceChannel: true,
  execute: async (message, args, client, prefix) => {
    // Session Lock Check
    const playerForLock = client.manager.players.get(message.guild.id);
    if (playerForLock) {
      const lock = playerForLock.data.get('sessionLock');
      if (lock) {
        if (lock.expiresAt && Date.now() > lock.expiresAt) {
          playerForLock.data.delete('sessionLock');
        } else if (lock.userId !== message.author.id && !message.member.permissions.has('ManageGuild')) {
          const container = new ContainerBuilder();
          container.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> The music session is currently locked by <@${lock.userId}>.`)
          );
          return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
        }
      }
    }

    const player = client.manager.players.get(message.guild.id);

    if (!player || !player.queue.current) {
      const container = new ContainerBuilder();
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> No song is currently playing in this guild.`)
      );
      return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
    }

    if (player.queue.current.isStream) {
      const container = new ContainerBuilder();
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> You cannot seek a live stream.`)
      );
      return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
    }

    let timeString = args[0];
    let timeMs = 0;

    if (timeString.includes(":")) {
      const parts = timeString.split(":");
      if (parts.length === 2) { // MM:SS
        timeMs = (parseInt(parts[0]) * 60 + parseInt(parts[1])) * 1000;
      } else if (parts.length === 3) { // HH:MM:SS
        timeMs = (parseInt(parts[0]) * 3600 + parseInt(parts[1]) * 60 + parseInt(parts[2])) * 1000;
      }
    } else {
      timeMs = parseInt(timeString) * 1000; // Assume seconds
    }

    if (isNaN(timeMs) || timeMs < 0) {
      const container = new ContainerBuilder();
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Invalid time format. Please use \`seconds\` or \`mm:ss\`.`)
      );
      return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
    }

    if (timeMs >= player.queue.current.length) {
      const container = new ContainerBuilder();
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> The time specified exceeds the track's duration.`)
      );
      return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
    }

    // Try player.shoukaku.seekTo first, fallback to player.seek if undefined
    if (typeof player.shoukaku?.seekTo === 'function') {
      await player.shoukaku.seekTo(timeMs);
    } else if (typeof player.seek === 'function') {
      await player.seek(timeMs);
    }

    const container = new ContainerBuilder();
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`<:tikk:1490047533035294800> Seeked to **${timeString}**.`)
    );
    return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
  }
};
