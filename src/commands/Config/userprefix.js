const { EmbedBuilder } = require('discord.js');
const { UserPrefix } = require('../../database');

module.exports = {
  name: 'userprefix',
  category: 'Config',
  description: 'Set your own custom prefix that overrides the server prefix for you.',
  args: false,
  usage: '[prefix]',
  voteOnly: true,
  execute: async (message, args, client, prefix) => {
    const newPrefix = args[0];
    const userPrefixDb = await UserPrefix.findOne({ where: { userId: message.author.id } });

    if (!newPrefix) {
      if (userPrefixDb && userPrefixDb.prefix) {
        return message.reply({ content: `Your current custom prefix is \`${userPrefixDb.prefix}\`. To change it, use \`${prefix}userprefix [new prefix]\`. To reset it, use \`${prefix}userprefix reset\`.` });
      }
      return message.reply({ content: `You don't have a custom prefix set. Use \`${prefix}userprefix [new prefix]\` to set one.` });
    }

    if (newPrefix.toLowerCase() === 'reset') {
      if (userPrefixDb) {
        await userPrefixDb.destroy();
        return message.reply({ content: `<:tikk:1490047533035294800> Your custom prefix has been reset. You will now use the server prefix.` });
      }
      return message.reply({ content: `You don't have a custom prefix to reset.` });
    }

    if (newPrefix.length > 5) {
      return message.reply({ content: `<:warn:1515039763382403296> Your custom prefix cannot exceed 5 characters.` });
    }

    if (userPrefixDb) {
      await userPrefixDb.update({ prefix: newPrefix, oldPrefix: userPrefixDb.prefix });
    } else {
      await UserPrefix.create({ userId: message.author.id, prefix: newPrefix, oldPrefix: prefix });
    }

    return message.reply({ content: `<:tikk:1490047533035294800> Your custom prefix has been set to \`${newPrefix}\`. This will override the server prefix for you.` });
  }
};
