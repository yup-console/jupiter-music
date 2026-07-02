const { ContainerBuilder, TextDisplayBuilder, MessageFlags } = require("discord.js");

module.exports = {
  name: 'musicinvite',
  aliases: ['minvite', 'invitemusic'],
  category: 'Music',
  description: 'Invites a friend to listen to music with you',
  args: true,
  usage: '<@user>',
  userPrams: [],
  botPrams: ['EmbedLinks', 'CreateInstantInvite'],
  owner: false,
  player: false,
  inVoiceChannel: true,
  sameVoiceChannel: true,
  execute: async (message, args, client, prefix) => {
    try {
      const targetUser = message.mentions.users.first() || await client.users.fetch(args[0]).catch(() => null);

      if (!targetUser) {
        const container = new ContainerBuilder();
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Please mention a valid user to invite.`)
        );
        return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
      }

      if (targetUser.bot) {
        const container = new ContainerBuilder();
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> You cannot invite bots.`)
        );
        return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
      }

      // Check if user is already in the same voice channel
      const voiceChannel = message.member.voice.channel;
      const targetMember = message.guild.members.cache.get(targetUser.id);
      
      if (targetMember && targetMember.voice.channelId === voiceChannel.id) {
        const container = new ContainerBuilder();
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> **${targetUser.displayName}** (${targetUser.username}) is already in the same voice channel!`)
        );
        return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
      }
      
      // Create an invite to the voice channel
      const invite = await voiceChannel.createInvite({
        maxAge: 3600,
        maxUses: 1,
        unique: true,
        reason: `Music invite by ${message.author.tag}`
      });

      // Send DM with displayName and username
      try {
        await targetUser.send(`**${message.author.displayName}** (${message.author.username}) invited you to listen to music together in **${message.guild.name}**!\nClick here to join: ${invite.url}`);
        
        const container = new ContainerBuilder();
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`<:tikk:1490047533035294800> Successfully sent a music invite to **${targetUser.displayName}** (${targetUser.username})!`)
        );
        return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
      } catch (dmError) {
        const container = new ContainerBuilder();
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Could not send a DM to **${targetUser.displayName}** (${targetUser.username}). They might have DMs disabled.`)
        );
        return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
      }
    } catch (err) {
      console.error(err);
      const container = new ContainerBuilder();
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> An error occurred while creating the invite.`)
      );
      return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
    }
  },
};