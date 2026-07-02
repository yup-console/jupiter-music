const {
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  MessageFlags,
  ComponentType
} = require("discord.js");
const {
  addVoteBypass,
  removeVoteBypass,
  listVoteBypasses
} = require('../../utils/voteCheck');

// Configuration for logging
const LogConfig = {
  enabled: true,
  channelId: "1513398474509516930"
};

// Authorized user IDs who can use this command
const AUTHORIZED_USERS = require('../../config.js').ownerID;

async function sendLogMessage(client, action, executorId, targetId, targetUsername, duration) {
  if (!LogConfig.enabled || !LogConfig.channelId) return;

  try {
    const logChannel = await client.channels.fetch(LogConfig.channelId);
    if (!logChannel) return;

    let executorUsername = executorId;
    if (executorId !== 'N/A') {
      try {
        const executor = client.users.cache.get(executorId);
        if (executor) executorUsername = executor.username;
      } catch {}
    }

    const container = new ContainerBuilder();
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `## <:warn:1515039763382403296> VoteBypass ${action.charAt(0).toUpperCase() + action.slice(1)} Log\n\n` +
        `**Action:** ${action === 'add' ? 'Added to' : 'Removed from'} VoteBypass list\n` +
        `**Target:** ${targetUsername} (${targetId})\n` +
        `**Executed by:** ${executorUsername} (${executorId})\n` +
        `${duration ? `**Duration:** ${duration}` : ''}`
      )
    );
    container.addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
    );
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`-# <t:${Math.floor(Date.now() / 1000)}:F>`)
    );

    await logChannel.send({ components: [container], flags: MessageFlags.IsComponentsV2 });
  } catch (error) {
    console.error(`Failed to send log message: ${error.message}`);
  }
}

function parseDuration(duration) {
  if (!duration || duration.toLowerCase() === 'permanent' || duration.toLowerCase() === 'perm') {
    return { permanent: true, expiresAt: null, display: 'Permanent' };
  }

  const now = new Date();
  let expiresAt;
  let display;

  const match = duration.match(/^(\d+)([smhdwy])$/i);
  if (!match) return { permanent: true, expiresAt: null, display: 'Permanent' };

  const value = parseInt(match[1]);
  const unit = match[2].toLowerCase();
  let ms = 0;

  switch (unit) {
    case 's': ms = value * 1000; display = `${value} second${value > 1 ? 's' : ''}`; break;
    case 'm': ms = value * 60 * 1000; display = `${value} minute${value > 1 ? 's' : ''}`; break;
    case 'h': ms = value * 60 * 60 * 1000; display = `${value} hour${value > 1 ? 's' : ''}`; break;
    case 'd': ms = value * 24 * 60 * 60 * 1000; display = `${value} day${value > 1 ? 's' : ''}`; break;
    case 'w': ms = value * 7 * 24 * 60 * 60 * 1000; display = `${value} week${value > 1 ? 's' : ''}`; break;
    case 'y': ms = value * 365 * 24 * 60 * 60 * 1000; display = `${value} year${value > 1 ? 's' : ''}`; break;
    default: return { permanent: true, expiresAt: null, display: 'Permanent' };
  }

  expiresAt = new Date(now.getTime() + ms);
  return { permanent: false, expiresAt, display };
}

function parseUser(message, userString) {
  if (!userString) return null;

  const mentionMatch = userString.match(/^<@!?(\d+)>$/);
  if (mentionMatch) {
    return message.client.users.cache.get(mentionMatch[1]);
  }

  if (/^\d+$/.test(userString)) {
    return message.client.users.cache.get(userString);
  }

  return null;
}

module.exports = {
  name: 'votebypass',
  aliases: ['vb', 'bypass', 'vbp'],
  category: 'Owner',
  description: 'Manage global vote bypasses for users',
  usage: 'votebypass <add|remove|list|reset> [options]',
  permissions: [],

  async execute(message, args, client, prefix) {
    if (!AUTHORIZED_USERS.includes(message.author.id)) {
      return message.reply({ content: `<:kross:1490047587401728182> You don't have permission to use this command.` });
    }

    if (args.length === 0) {
      const guide = new ContainerBuilder();
      guide.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          `## <a:stars_star:1489096333859098706> VoteBypass Command Help\n\n` +
          `> \`vb add <user> [duration]\` - Add a user to vote bypass list\n` +
          `> \`vb remove <user>\` - Remove a user from vote bypass list\n` +
          `> \`vb list\` - Show all users in vote bypass database\n` +
          `> \`vb reset\` - Clear entire vote bypass database`
        )
      );
      guide.addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
      );
      guide.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`-# Requested by ${message.author.username}`)
      );
      return message.channel.send({ components: [guide], flags: MessageFlags.IsComponentsV2 });
    }

    const subcommand = args[0].toLowerCase();

    try {
      switch (subcommand) {
        case 'add':
          await handleAddBypass(message, args.slice(1), client);
          break;
        case 'remove':
          await handleRemoveBypass(message, args.slice(1), client);
          break;
        case 'list':
          await handleListBypasses(message, args.slice(1), client);
          break;
        case 'reset':
          await handleResetBypasses(message, client);
          break;
        default:
          await message.reply({ content: `<:kross:1490047587401728182> Invalid subcommand. Use \`${prefix}votebypass\` for usage information.` });
      }
    } catch (error) {
      console.error('Error in votebypass command:', error);
      await message.reply({ content: `<:kross:1490047587401728182> An error occurred while processing your request: ${error.message}` });
    }
  }
};

async function handleAddBypass(message, args, client) {
  if (args.length < 1) {
    return await message.reply({ content: `<:kross:1490047587401728182> Usage: \`votebypass add <@user|userID> [duration]\`` });
  }

  const userString = args[0];
  let user = parseUser(message, userString);
  if (!user) {
    try {
      const userId = userString.replace(/[<@!>]/g, '');
      user = await client.users.fetch(userId);
    } catch (error) {
      return await message.reply({ content: `<:kross:1490047587401728182> Invalid user. Please mention a user or provide a valid user ID.` });
    }
  }

  const durationArg = args[1];
  const parsed = parseDuration(durationArg);

  if (durationArg && parsed && !parsed.permanent) {
    const result = await addVoteBypass(user.id, message.author.id, {
      guildId: null,
      reason: null,
      permanent: parsed.permanent,
      expiresAt: parsed.expiresAt
    });

    if (!result.success) {
      return await message.reply({ content: `<:kross:1490047587401728182> Failed to add bypass: ${result.error}` });
    }

    await sendLogMessage(client, 'add', message.author.id, user.id, user.username, parsed.display);

    const container = new ContainerBuilder();
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `<:tikk:1490047533035294800> Added global vote bypass for \`${user.username}\`\n` +
        `<a:duration:1517098081806581801> **Duration:** ${parsed.display}`
      )
    );
    container.addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
    );
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`-# Requested by ${message.author.username}`)
    );
    return await message.channel.send({ components: [container], flags: MessageFlags.IsComponentsV2 });
  }

  const durationMenu = new StringSelectMenuBuilder()
    .setCustomId('vb_duration')
    .setPlaceholder('Select duration')
    .addOptions([
      { label: '1 Hour', description: 'Access for 1 hour', value: '1h' },
      { label: '1 Day', description: 'Access for 1 day', value: '1d' },
      { label: '1 Week', description: 'Access for 1 week', value: '1w' },
      { label: '1 Month', description: 'Access for 1 month', value: '1m' },
      { label: '1 Year', description: 'Access for 1 year', value: '1y' },
      { label: 'Permanent', description: 'Never expires', value: 'permanent' }
    ]);

  const row = new ActionRowBuilder().addComponents(durationMenu);

  const selectContainer = new ContainerBuilder();
  selectContainer.addTextDisplayComponents(
    new TextDisplayBuilder().setContent(
      `## <a:stars_star:1489096333859098706> Select Duration for ${user.username}\n\n` +
      `Please select the duration for VoteBypass access.`
    )
  );
  selectContainer.addSeparatorComponents(
    new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
  );
  selectContainer.addActionRowComponents(row);
  selectContainer.addTextDisplayComponents(
    new TextDisplayBuilder().setContent(`-# Requested by ${message.author.username}`)
  );

  const durationMsg = await message.channel.send({ components: [selectContainer], flags: MessageFlags.IsComponentsV2 });

  const collector = durationMsg.createMessageComponentCollector({
    filter: (i) => i.user.id === message.author.id,
    componentType: ComponentType.StringSelect,
    time: 60000
  });

  collector.on('collect', async (interaction) => {
    if (interaction.customId === 'vb_duration') {
      const selected = interaction.values[0];
      const { permanent, expiresAt, display } = parseDuration(selected);

      const result = await addVoteBypass(user.id, message.author.id, {
        guildId: null,
        reason: null,
        permanent,
        expiresAt
      });

      if (!result.success) {
        const errorContainer = new ContainerBuilder();
        errorContainer.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Failed to add bypass: ${result.error}`)
        );
        return await interaction.update({ components: [errorContainer], flags: MessageFlags.IsComponentsV2 });
      }

      await sendLogMessage(client, 'add', message.author.id, user.id, user.username, display);

      const successContainer = new ContainerBuilder();
      successContainer.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          `<:tikk:1490047533035294800> Added global vote bypass for \`${user.username}\`\n` +
          `<a:duration:1517098081806581801> **Duration:** ${display}`
        )
      );
      successContainer.addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
      );
      successContainer.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`-# Requested by ${message.author.username}`)
      );

      await interaction.update({ components: [successContainer], flags: MessageFlags.IsComponentsV2 });
      collector.stop();
    }
  });

  collector.on('end', async (collected) => {
    if (collected.size === 0) {
      const timeoutContainer = new ContainerBuilder();
      timeoutContainer.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Selection timed out. Please run the command again.`)
      );
      const disabledMenu = new StringSelectMenuBuilder()
        .setCustomId('vb_duration_disabled')
        .setPlaceholder('⌛ Selection Expired')
        .setDisabled(true)
        .addOptions({ label: 'Expired', value: 'expired' });
      const disabledRow = new ActionRowBuilder().addComponents(disabledMenu);
      timeoutContainer.addActionRowComponents(disabledRow);
      await durationMsg.edit({ components: [timeoutContainer], flags: MessageFlags.IsComponentsV2 }).catch(() => {});
    }
  });
}

async function handleRemoveBypass(message, args, client) {
  if (args.length < 1) {
    return await message.reply({ content: `<:kross:1490047587401728182> Usage: \`votebypass remove <@user|userID>\`` });
  }

  const userString = args[0];
  let user = parseUser(message, userString);
  if (!user) {
    try {
      const userId = userString.replace(/[<@!>]/g, '');
      user = await client.users.fetch(userId);
    } catch (error) {
      return await message.reply({ content: `<:kross:1490047587401728182> Invalid user. Please mention a user or provide a valid user ID.` });
    }
  }

  const result = await removeVoteBypass(user.id, null);

  if (!result.success) {
    return await message.reply({ content: `<:kross:1490047587401728182> Failed to remove bypass: ${result.error || 'No bypass found for this user'}` });
  }

  if (!result.removed) {
    return await message.reply({ content: `<:kross:1490047587401728182> No global vote bypass found for \`${user.username}\`` });
  }

  await sendLogMessage(client, 'remove', message.author.id, user.id, user.username);

  // ✅ Sirf removed text, no "Requested by" in remove message
  const container = new ContainerBuilder();
  container.addTextDisplayComponents(
    new TextDisplayBuilder().setContent(`<:tikk:1490047533035294800> Removed global vote bypass from \`${user.username}\``)
  );
  return await message.channel.send({ components: [container], flags: MessageFlags.IsComponentsV2 });
}

async function handleListBypasses(message, args, client) {
  const bypasses = await listVoteBypasses(null);

  if (!bypasses || bypasses.length === 0) {
    return message.channel.send({ content: `<:kross:1490047587401728182> Nothing to Show` });
  }

  const itemsPerPage = 10;
  const totalPages = Math.ceil(bypasses.length / itemsPerPage);
  let currentPage = 0;

  const generatePageContainer = async (page, isDisabled = false) => {
    const start = page * itemsPerPage;
    const end = Math.min(start + itemsPerPage, bypasses.length);
    const slice = bypasses.slice(start, end);

    const lines = await Promise.all(slice.map(async (bypass, i) => {
      const userId = bypass.userId;
      const duration = bypass.permanent ? 'Permanent' : `Until <t:${Math.floor(new Date(bypass.expiresAt).getTime() / 1000)}:f>`;
      try {
        const u = await client.users.fetch(userId);
        return `\`${start + i + 1}.\` **${u.username}** (${userId})\n> Duration: ${duration}`;
      } catch {
        return `\`${start + i + 1}.\` Unknown User (${userId})\n> Duration: ${duration}`;
      }
    }));

    const container = new ContainerBuilder();
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `## <:warn:1515039763382403296> VoteBypass Users List\n` +
        `-# Page ${page + 1}/${totalPages} | Total: ${bypasses.length}\n\n` +
        `${lines.join('\n\n')}`
      )
    );
    container.addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
    );

    // Navigation buttons
    const buttons = [];
    
    const prevBtn = new ButtonBuilder()
      .setCustomId('prev_page')
      .setEmoji('<:pr_previous:1507674355306332173>')
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(page === 0 || isDisabled);
    
    const nextBtn = new ButtonBuilder()
      .setCustomId('next_page')
      .setEmoji('<:next:1507674302403842091>')
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(page === totalPages - 1 || isDisabled);
    
    buttons.push(prevBtn, nextBtn);
    
    const closeBtn = new ButtonBuilder()
      .setCustomId('close')
      .setLabel('✖')
      .setStyle(ButtonStyle.Danger)
      .setDisabled(isDisabled);
    buttons.push(closeBtn);
    
    const buttonRow = new ActionRowBuilder().addComponents(buttons);
    container.addActionRowComponents(buttonRow);
    
    // ✅ Single separator before footer
    container.addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
    );
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`-# Requested by ${message.author.username}`)
    );
    
    return container;
  };

  const container = await generatePageContainer(currentPage, false);
  const msg = await message.channel.send({ components: [container], flags: MessageFlags.IsComponentsV2 });

  if (totalPages <= 1) return;

  const collector = msg.createMessageComponentCollector({
    filter: (i) => i.user.id === message.author.id,
    time: 120000
  });

  collector.on('collect', async (interaction) => {
    if (interaction.customId === 'close') {
      await msg.delete().catch(() => {});
      return;
    }
    
    if (interaction.customId === 'prev_page') {
      currentPage = Math.max(0, currentPage - 1);
    } else if (interaction.customId === 'next_page') {
      currentPage = Math.min(totalPages - 1, currentPage + 1);
    }
    
    const newContainer = await generatePageContainer(currentPage, false);
    await interaction.update({ components: [newContainer], flags: MessageFlags.IsComponentsV2 });
  });

  collector.on('end', async () => {
    const disabledContainer = await generatePageContainer(currentPage, true);
    await msg.edit({ components: [disabledContainer], flags: MessageFlags.IsComponentsV2 });
  });
}

async function handleResetBypasses(message, client) {
  const bypasses = await listVoteBypasses(null);

  if (!bypasses || bypasses.length === 0) {
    return message.channel.send({ content: `<:kross:1490047587401728182> No users in VoteBypass database.` });
  }

  const count = bypasses.length;

  const { VoteBypass } = require('../../database/index');
  await VoteBypass.destroy({ where: {} });

  await sendLogMessage(client, 'reset', message.author.id, 'N/A', 'All Users', `Removed ${count} users`);

  return message.channel.send({ content: `<:tikk:1490047533035294800> Reset VoteBypass database. Removed ${count} users.` });
}