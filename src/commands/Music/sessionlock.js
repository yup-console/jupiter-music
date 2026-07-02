const { ContainerBuilder, TextDisplayBuilder, MessageFlags } = require("discord.js");

module.exports = {
  voteOnly: true,
  name: 'sessionlock',
  aliases: ['slock', 'locksession'],
  category: 'Music',
  description: 'Locks the current music session (optional duration in minutes 10-60)',
  args: false,
  usage: '[minutes]',
  userPrams: [],
  botPrams: ['EmbedLinks'],
  owner: false,
  player: true,
  inVoiceChannel: true,
  sameVoiceChannel: true,
  execute: async (message, args, client, prefix) => {
    const player = client.manager.players.get(message.guild.id);
    if (!player) {
      const container = new ContainerBuilder();
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> No active player found.`)
      );
      return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
    }

    const currentLock = player.data.get('sessionLock');
    
    // Unlock logic
    if (currentLock) {
      if (currentLock.userId !== message.author.id && !message.member.permissions.has('ManageGuild')) {
        const container = new ContainerBuilder();
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> The session is currently locked by <@${currentLock.userId}>.`)
        );
        return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
      }
      
      // Unlock the session
      player.data.delete('sessionLock');
      const container = new ContainerBuilder();
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:tikk:1490047533035294800> Music session unlocked!`)
      );
      return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
    }

    // Lock logic
    let durationMinutes = 0; // 0 means indefinitely until unlocked manually
    if (args.length > 0) {
      const parsedDuration = parseInt(args[0]);
      if (isNaN(parsedDuration) || parsedDuration < 10 || parsedDuration > 60) {
        const container = new ContainerBuilder();
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Invalid duration. Please provide a number between 10 and 60 minutes.`)
        );
        return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
      }
      durationMinutes = parsedDuration;
    }

    const expiresAt = durationMinutes > 0 ? Date.now() + durationMinutes * 60 * 1000 : null;

    player.data.set('sessionLock', {
      userId: message.author.id,
      expiresAt: expiresAt
    });

    const lockMessage = durationMinutes > 0 
      ? `Music session locked for **${durationMinutes} minutes** by <@${message.author.id}>.`
      : `Music session locked by <@${message.author.id}>. Run the command again to unlock.`;

    const container = new ContainerBuilder();
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`<:tikk:1490047533035294800> ${lockMessage}`)
    );

    return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
  },
};
