const {
  ContainerBuilder,
  TextDisplayBuilder,
  MessageFlags
} = require('discord.js');
const Prefix = require('../../models/prefix');

module.exports = {
  name: 'setprefix',
  category: 'Config',
  aliases: ['prefix'],
  cooldown: 5,
  description: 'Change the prefix for the server.',
  args: false,
  usage: 'prefix <prefix>',
  userPrams: ['ManageGuild'],
  botPrams: [],
  owner: false,
  execute: async (message, args, client, prefix) => {
    let data = await Prefix.findOne({ where: { id: message.guildId } });
    const pre = args.join(' ').trim();
    
    let currentPrefix;
    if (!data || !data.prefix) {
      currentPrefix = client.config.prefix;
    } else {
      currentPrefix = data.prefix;
    }
    
    // If no prefix is provided, show current prefix
    if (!pre) {
      const container = new ContainerBuilder();
      
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`The current prefix for this server is \`${currentPrefix}\``)
      );
      
      return message.channel.send({ 
        components: [container], 
        flags: MessageFlags.IsComponentsV2 
      });
    }
    
    // Check if prefix is too long
    if (pre.length >= 3) {
      const container = new ContainerBuilder();
      
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> The prefix cannot be longer than 2 characters!`)
      );
      
      return message.reply({ 
        components: [container], 
        flags: MessageFlags.IsComponentsV2 
      });
    }
    
    // Check for emoji in the prefix
    const emojiRegex = /(\u00a9|\u00ae|[\u2000-\u3300]|\ud83c[\ud000-\udfff]|\ud83d[\ud000-\udfff]|\ud83e[\ud000-\udfff])/;
    if (emojiRegex.test(pre)) {
      const container = new ContainerBuilder();
      
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Emojis are not allowed in the prefix!`)
      );
      
      return message.reply({ 
        components: [container], 
        flags: MessageFlags.IsComponentsV2 
      });
    }
    
    // Update or create prefix data
    if (data) {
      data.oldPrefix = currentPrefix;
      data.prefix = pre;
      await data.save();
    } else {
      data = await Prefix.create({
        id: message.guildId,
        prefix: pre,
        oldPrefix: currentPrefix,
      });
    }
    
    // Update the prefix in the client's map
    client.prefixes.set(message.guildId, pre);
    
    // Success message - Sirf ye line
    const container = new ContainerBuilder();
    
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`<:tikk:1490047533035294800> My prefix for this guild is updated to: \`${pre}\``)
    );
    
    return message.reply({ 
      components: [container], 
      flags: MessageFlags.IsComponentsV2 
    });
  }
};