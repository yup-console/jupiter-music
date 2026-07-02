const { 
  ContainerBuilder, 
  TextDisplayBuilder, 
  SeparatorBuilder, 
  SeparatorSpacingSize, 
  MessageFlags 
} = require('discord.js');
const { IgnoreChannel } = require('../../database');
const { hasVotePermission } = require('../../utils/voteCheck');

module.exports = {
  voteOnly: true,
  name: 'ignore',
  category: "Config",
  aliases: ['ig'],
  description: 'Manage channels where bot commands are ignored',
  usage: '<add/remove/list>',
  args: true,
  userPrams: ['ManageGuild'],
  botPrams: [],
  
  async execute(message, args, client, prefix) {
    // DM Check - Taki bot crash na ho
    if (!message.guild) return message.reply("<:kross:1490047587401728182> This command can only be used in a server.");

    // Check if user has voted
    const hasVoted = await hasVotePermission(message.author.id, client);
    if (!hasVoted) {
      const container = new ContainerBuilder();
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`# Vote Required`),
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> This command requires you to vote for the bot! Use the \`vote\` command to learn more.`)
      );
      return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
    }
    
    const subCommand = args[0]?.toLowerCase();
    
    if (!['add', 'remove', 'list'].includes(subCommand)) {
      const container = new ContainerBuilder();
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`# Ignore Channel Command`)
      );
      container.addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
      );
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`Configure channels where the bot will ignore commands.`)
      );
      container.addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
      );
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          `**Usage**\n` +
          `> \`${prefix}ig <add/remove/list> [channel]\`\n\n` +
          `**Examples**\n` +
          `> \`${prefix}ignore add #general\` — Ignore commands in #general\n` +
          `> \`${prefix}ignore remove #general\` — Stop ignoring commands in #general\n` +
          `> \`${prefix}ignore list\` — List all ignored channels`
        )
      );
      container.addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
      );
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`-# Requested by ${message.author.username}`)
      );
      
      return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
    }

    // List all ignored channels
    if (subCommand === 'list') {
      const ignoredChannels = await IgnoreChannel.findAll({
        where: { guildId: message.guild.id }
      });
      
      const container = new ContainerBuilder();
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`# Ignored Channels`)
      );
      container.addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
      );
      
      if (ignoredChannels.length === 0) {
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`There are no ignored channels in this server.`)
        );
      } else {
        const channelList = ignoredChannels.map(ch => `> <#${ch.channelId}>`).join('\n');
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`Commands are ignored in the following channels:\n${channelList}`)
        );
      }
      
      container.addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
      );
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`-# Requested by ${message.author.username}`)
      );
      
      return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
    }
    
    // 🔥 FIXED: Better way to extract channel ID whether they mention or paste ID
    const targetId = args[1] ? args[1].replace(/[<#>]/g, '') : null;
    const channel = message.mentions.channels.first() || message.guild.channels.cache.get(targetId);
    
    if (!channel) {
      const container = new ContainerBuilder();
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`# Channel Not Found`),
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Please mention a valid channel or provide a valid channel ID.`)
      );
      return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
    }
    
    // Add channel to ignored list
    if (subCommand === 'add') {
      const existing = await IgnoreChannel.findOne({
        where: { 
          guildId: message.guild.id,
          channelId: channel.id
        }
      });
      
      const container = new ContainerBuilder();
      
      if (existing) {
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`# Channel Already Ignored`),
          new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> <#${channel.id}> is already in the ignored channels list.`)
        );
      } else {
        await IgnoreChannel.create({
          guildId: message.guild.id,
          channelId: channel.id
        });
        
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`# Channel Added`),
          new TextDisplayBuilder().setContent(`<:tikk:1490047533035294800> <#${channel.id}> has been added to the ignored channels list.`)
        );
      }
      
      container.addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
      );
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`-# Requested by ${message.author.username}`)
      );
      
      return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
    }
    
    // Remove channel from ignored list
    if (subCommand === 'remove') {
      const existing = await IgnoreChannel.findOne({
        where: { 
          guildId: message.guild.id,
          channelId: channel.id
        }
      });
      
      const container = new ContainerBuilder();
      
      if (!existing) {
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`# Channel Not Ignored`),
          new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> <#${channel.id}> is not in the ignored channels list.`)
        );
      } else {
        await IgnoreChannel.destroy({
          where: { 
            guildId: message.guild.id,
            channelId: channel.id
          }
        });
        
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`# Channel Removed`),
          new TextDisplayBuilder().setContent(`<:tikk:1490047533035294800> <#${channel.id}> has been removed from the ignored channels list.`)
        );
      }
      
      container.addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
      );
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`-# Requested by ${message.author.username}`)
      );
      
      return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
    }
  }
};