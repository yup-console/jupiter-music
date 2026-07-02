const {
  ContainerBuilder,
  TextDisplayBuilder,
  MessageFlags
} = require("discord.js");

module.exports = {
  name: 'volume',
  aliases: ['vol'],
  category: 'Music',
  description: 'Adjust the player volume (0-150%)',
  args: false,
  usage: '[volume]',
  userPrams: [],
  cooldown: 5,
  botPrams: ['EmbedLinks'],
  dj: false,
  owner: false,
  player: false,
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
            const container = new (require('discord.js').ContainerBuilder)();
            container.addTextDisplayComponents(
              new (require('discord.js').TextDisplayBuilder)().setContent(`<:kross:1490047587401728182> The music session is currently locked by <@${lock.userId}>.`)
            );
            return message.reply({ components: [container], flags: require('discord.js').MessageFlags.IsComponentsV2 });
          }
        }
      }

    try {
      // Get the player instance for this guild
      const player = client.manager.players.get(message.guild.id);
      
      // Check if player exists
      if (!player) {
        const container = new ContainerBuilder();
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> There is no active player in this server. Please use the join command first.`)
        );
        return message.channel.send({ components: [container], flags: MessageFlags.IsComponentsV2 });
      }

      // If no volume argument is provided, display current volume
      if (!args[0]) {
        let volumeEmoji = '🔇';
        if (player.volume > 70) volumeEmoji = '🔊';
        else if (player.volume > 30) volumeEmoji = '🔉';
        else if (player.volume > 0) volumeEmoji = '🔈';
        
        return message.channel.send({
          content: `Current volume: **${player.volume}%**`
        });
      }

      // Parse the volume argument
      const volume = parseInt(args[0]);
      
      // Validate volume range
      if (isNaN(volume) || volume < 0 || volume > 150) {
        const container = new ContainerBuilder();
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Please provide a valid volume between **0** and **150%**.`)
        );
        return message.channel.send({ components: [container], flags: MessageFlags.IsComponentsV2 });
      }

      // Check if the new volume is the same as current volume
      if (player.volume === volume) {
        let volumeEmoji = '🔇';
        if (volume > 70) volumeEmoji = '🔊';
        else if (volume > 30) volumeEmoji = '🔉';
        else if (volume > 0) volumeEmoji = '🔈';
        
        const container = new ContainerBuilder();
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Volume is already set to **${volume}%**`)
        );
        return message.channel.send({ components: [container], flags: MessageFlags.IsComponentsV2 });
      }

      // Set the new volume
      await player.setVolume(volume);
      
      // Create emoji based on volume level
      let volumeEmoji = '🔇';
      if (volume > 70) volumeEmoji = '🔊';
      else if (volume > 30) volumeEmoji = '🔉';
      else if (volume > 0) volumeEmoji = '🔈';
      
      // Send success message
      const container = new ContainerBuilder();
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:tikk:1490047533035294800> Volume set to **${volume}%**`)
      );
        
      return message.channel.send({ components: [container], flags: MessageFlags.IsComponentsV2 });
      
    } catch (error) {
      console.error(`Volume command error: ${error.message}`);
      
      const container = new ContainerBuilder();
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Error: ${error.message}`)
      );
      return message.channel.send({ components: [container], flags: MessageFlags.IsComponentsV2 });
    }
  }
};