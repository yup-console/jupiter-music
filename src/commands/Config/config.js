const { 
  ContainerBuilder, 
  TextDisplayBuilder, 
  SeparatorBuilder, 
  SeparatorSpacingSize,
  MessageFlags 
} = require('discord.js');
const db = require('../../models/prefix');
const { IgnoreChannel } = require('../../database');
const autoreconnect = require('../../models/autoreconnect');
const Setup = require('../../models/setup');

module.exports = {
  name: 'config',
  category: 'Config',
  aliases: ['cfg', 'serverconfig'],
  description: 'Display server configuration',
  args: false,
  usage: '',
  userPerms: [],
  botPerms: [],
  owner: false,
  execute: async (message, args, client, prefix) => {
    
    try {
      const guildId = message.guild.id;
      
      // 1. Get current prefix
      let currentPrefix = prefix;
      const dbPrefix = await db.findOne({ where: { id: guildId } });
      // ✅ FIX: Agar custom prefix set nahi hai to default "." dikhayega
      if (dbPrefix && dbPrefix.prefix) currentPrefix = dbPrefix.prefix;
      if (!currentPrefix) currentPrefix = "&";
      
      // 2. Get ignored channels
      const ignoredChannels = await IgnoreChannel.findAll({ 
        where: { guildId: guildId } 
      });
      
      // 3. Get 24/7 status
      const twentyFourSeven = await autoreconnect.findOne({ where: { Guild: guildId } });
      
      // 4. Get setup status
      const setup = await Setup.findOne({ where: { guildId: guildId } });
      
      // Build container
      const container = new ContainerBuilder();
      
      // Header
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`## <a:config:1510495444957003826> Server Configuration`)
      );
      
      container.addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
      );
      
      // Prefix
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:Glowing_Dot:1489218321290100798> **Prefix** : \`${currentPrefix}\``)
      );
      
      container.addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
      );
      
      // 24/7 Mode
      const twenty247Status = twentyFourSeven ? `<a:enabled:1507426549681361017> Enabled in <#${twentyFourSeven.VoiceId}>` : `<a:disabled:1507427591932481586> Disabled`;
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:Glowing_Dot:1489218321290100798> **24/7 Mode** — ${twenty247Status}`)
      );
      
      container.addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
      );
      
      // Ignored Channels
      let ignoredText = '';
      if (ignoredChannels.length === 0) {
        ignoredText = 'No channels ignored';
      } else {
        ignoredText = ignoredChannels.map(ch => `<#${ch.channelId}>`).join(', ');
      }
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:Glowing_Dot:1489218321290100798> **Ignored Channels** — ${ignoredText}`)
      );
      
      container.addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
      );
      
      // Setup Status
      let setupText = '';
      if (setup && setup.categoryId) {
        const category = message.guild.channels.cache.get(setup.categoryId);
        const textChannel = message.guild.channels.cache.get(setup.textChannelId);
        const voiceChannel = message.guild.channels.cache.get(setup.voiceChannelId);
        
        setupText = `Category: ${category ? category.name : 'Deleted'}\n`;
        setupText += `Text Channel: ${textChannel ? `<#${setup.textChannelId}>` : 'Deleted'}\n`;
        setupText += `Voice Channel: ${voiceChannel ? `<#${setup.voiceChannelId}>` : 'Deleted'}`;
      } else {
        setupText = 'No setup configured. Use `setup create` to create one.';
      }
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:Glowing_Dot:1489218321290100798> **Setup Status** —\n> ${setupText.replace(/\n/g, '\n> ')}`)
      );
      
      container.addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
      );
      
      // Footer
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`-# Requested by ${message.author.username}`)
      );
      
      await message.reply({ 
        components: [container], 
        flags: MessageFlags.IsComponentsV2 
      });
      
    } catch (error) {
      console.error('Config command error:', error);
      
      const errorContainer = new ContainerBuilder();
      errorContainer.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> An error occurred while fetching server configuration.`)
      );
      
      await message.reply({ 
        components: [errorContainer], 
        flags: MessageFlags.IsComponentsV2 
      });
    }
  }
};