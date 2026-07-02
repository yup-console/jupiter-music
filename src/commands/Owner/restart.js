const {
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags
} = require('discord.js');

module.exports = {
  name: 'restart',
  category: 'Owner',
  description: 'Restart the bot and show active players before confirming',
  owner: true,

  execute: async (message, args, client, prefix) => {
    // 1. Command sends a V2 component with two buttons: Restart, Cancel
    const container1 = new ContainerBuilder();
    container1.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `## <:warn:1515039763382403296> Bot Restart\n\n` +
        `Are you sure you want to restart the bot?`
      )
    );
    container1.addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
    );
    
    const row1 = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('restart_init').setLabel('Restart').setStyle(ButtonStyle.Danger),
      new ButtonBuilder().setCustomId('restart_cancel').setLabel('Cancel').setStyle(ButtonStyle.Secondary)
    );
    container1.addActionRowComponents(row1);
    
    container1.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`-# Requested by ${message.author.username}`)
    );

    const msg = await message.reply({ components: [container1], flags: MessageFlags.IsComponentsV2 });

    const filter = i => i.user.id === message.author.id;
    const collector = msg.createMessageComponentCollector({ filter, time: 60000 });

    collector.on('collect', async i => {
      if (i.customId === 'restart_cancel') {
        collector.stop('cancelled');
        const cancelContainer = new ContainerBuilder();
        cancelContainer.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Restart cancelled.`)
        );
        await i.update({ components: [cancelContainer], flags: MessageFlags.IsComponentsV2 });
      } else if (i.customId === 'restart_init') {
        // 2. If Restart is clicked: Show currently playing players
        let activePlayersDesc = '';
        if (client.manager && client.manager.players && client.manager.players.size > 0) {
            let count = 0;
            for (const player of client.manager.players.values()) {
                const guild = client.guilds.cache.get(player.guildId);
                if (guild && player.playing) {
                    const membersCount = guild.memberCount;
                    activePlayersDesc += `> **${guild.name}** - Members: ${membersCount}\n`;
                    count++;
                }
            }
            if (count === 0) activePlayersDesc = '> No active players currently playing.\n';
        } else {
            activePlayersDesc = '> No active players.\n';
        }

        const container2 = new ContainerBuilder();
        container2.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            `## <:warn:1515039763382403296> Bot Restart - Confirmation\n\n` +
            `Are you absolutely sure you want to restart? This will stop music in the following servers:\n\n` +
            `${activePlayersDesc}`
          )
        );
        container2.addSeparatorComponents(
          new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
        );
        
        const row2 = new ActionRowBuilder().addComponents(
          new ButtonBuilder().setCustomId('restart_confirm').setLabel('Confirm').setStyle(ButtonStyle.Danger),
          new ButtonBuilder().setCustomId('restart_cancel').setLabel('Cancel').setStyle(ButtonStyle.Secondary)
        );
        container2.addActionRowComponents(row2);
        
        container2.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`-# Requested by ${message.author.username}`)
        );

        await i.update({ components: [container2], flags: MessageFlags.IsComponentsV2 });
      } else if (i.customId === 'restart_confirm') {
        // 3. If Confirm is clicked: Restart the bot/process
        collector.stop('confirmed');
        const confirmContainer = new ContainerBuilder();
        confirmContainer.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`<:tikk:1490047533035294800> Restarting...`)
        );
        await i.update({ components: [confirmContainer], flags: MessageFlags.IsComponentsV2 });
        process.exit(0);
      }
    });

    collector.on('end', (collected, reason) => {
      if (reason === 'time') {
        const timeoutContainer = new ContainerBuilder();
        timeoutContainer.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Restart cancelled (timeout).`)
        );
        msg.edit({ components: [timeoutContainer], flags: MessageFlags.IsComponentsV2 }).catch(() => {});
      }
    });
  }
};