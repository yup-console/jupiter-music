const { 
  ContainerBuilder, 
  TextDisplayBuilder, 
  SeparatorBuilder, 
  SeparatorSpacingSize,
  MessageFlags 
} = require("discord.js");

module.exports = {
  name: "clean",
  category: "General",
  aliases: ["purgebot", "botpurge"],
  description: "Delete bot's own messages in the channel (max 100)",
  args: false,
  usage: "[amount]",
  userPerms: [],
  botPerms: ['ReadMessageHistory'],  // ✅ Sirf ReadMessageHistory chahiye
  owner: false,
  execute: async (message, args, client, prefix) => {
    
    // Parse amount (default 10, max 100)
    let amount = parseInt(args[0]);
    if (isNaN(amount)) amount = 10;
    if (amount > 100) amount = 100;
    if (amount < 1) amount = 1;

    try {
      // Fetch messages from channel
      const fetchedMessages = await message.channel.messages.fetch({ limit: 100 });
      
      // Filter only bot's own messages
      const botMessages = fetchedMessages.filter(msg => msg.author.id === client.user.id);
      
      // Take only the requested amount
      const messagesToDelete = botMessages.first(amount);
      
      if (messagesToDelete.length === 0) {
        const container = new ContainerBuilder();
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> No bot messages found to delete!`)
        );
        return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
      }
      
      // Delete the messages - bot apne hi messages delete kar raha hai
      const deletedCount = messagesToDelete.length;
      await message.channel.bulkDelete(messagesToDelete, true);
      
      // Send success message and auto-delete after 3 seconds
      const successContainer = new ContainerBuilder();
      successContainer.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:tikk:1490047533035294800> Successfully deleted **${deletedCount}** bot message${deletedCount !== 1 ? 's' : ''}.`)
      );
      
      const successMsg = await message.reply({ components: [successContainer], flags: MessageFlags.IsComponentsV2 });
      
      // Auto-delete success message after 3 seconds
      setTimeout(() => {
        successMsg.delete().catch(() => {});
      }, 3000);
      
    } catch (error) {
      console.error('Clean command error:', error);
      
      let errorMessage = '<:kross:1490047587401728182> Failed to delete messages.';
      if (error.code === 10008) {
        errorMessage = '<:kross:1490047587401728182> Messages may be older than 14 days. Discord does not allow deleting messages older than 14 days.';
      }
      
      const errorContainer = new ContainerBuilder();
      errorContainer.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(errorMessage)
      );
      return message.reply({ components: [errorContainer], flags: MessageFlags.IsComponentsV2 });
    }
  }
};