const { ContainerBuilder, TextDisplayBuilder, MessageFlags } = require("discord.js");
const { Nightmode } = require("../../database/index");

module.exports = {
  voteOnly: true,
  name: 'nightmode',
  aliases: ['nm'],
  category: 'Music',
  description: 'Toggles late-night automatic volume reduction for the server',
  args: false,
  usage: '',
  userPrams: ['ManageGuild'],
  botPrams: ['EmbedLinks'],
  owner: false,
  player: false,
  inVoiceChannel: false,
  sameVoiceChannel: false,
  execute: async (message, args, client, prefix) => {
    try {
      let nightmodeData = await Nightmode.findOne({ where: { guildId: message.guild.id } });
      
      let newStatus = true;
      if (nightmodeData) {
        newStatus = !nightmodeData.enabled;
        await nightmodeData.update({ enabled: newStatus });
      } else {
        await Nightmode.create({ guildId: message.guild.id, enabled: newStatus });
      }

      const container = new ContainerBuilder();
      if (newStatus) {
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`<:tikk:1490047533035294800> **Nightmode Enabled!** Volume will automatically decrease during late-night hours (10 PM - 6 AM).`)
        );
      } else {
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`<:tikk:1490047533035294800> **Nightmode Disabled.** Volume will remain unchanged regardless of the time.`)
        );
      }

      return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
    } catch (err) {
      console.error(err);
      const container = new ContainerBuilder();
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> An error occurred while toggling nightmode.`)
      );
      return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
    }
  },
};
