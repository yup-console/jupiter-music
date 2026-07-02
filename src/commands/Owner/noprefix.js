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
const NoPrefix = require('../../models/noprefix');

const OwnerPermission = require('../../config.js').ownerID;

const LogConfig = {
  enabled: true,
  channelId: "1513397770147332228"
};

const BADGE_GUILD_ID = "1444717750042890353";
const NOPREFIX_ROLE_ID = "1513494277500702812";

async function syncNoPrefixRole(client, userId, give) {
  try {
    const guild = client.guilds.cache.get(BADGE_GUILD_ID) || await client.guilds.fetch(BADGE_GUILD_ID).catch(() => null);
    if (!guild) return;
    const member = guild.members.cache.get(userId) || await guild.members.fetch(userId).catch(() => null);
    if (!member) return;
    if (give) {
      await member.roles.add(NOPREFIX_ROLE_ID).catch(() => {});
    } else {
      await member.roles.remove(NOPREFIX_ROLE_ID).catch(() => {});
    }
  } catch {}
}

function createLogContainer(client, action, executorId, targetId, targetUsername, durationStr = '') {
  const container = new ContainerBuilder();
  
  let executorUsername = executorId;
  if (executorId !== 'N/A') {
    try {
      const executor = client.users.cache.get(executorId);
      if (executor) executorUsername = executor.username;
    } catch {}
  }
  
  container.addTextDisplayComponents(
    new TextDisplayBuilder().setContent(
      `## <:warn:1515039763382403296> NoPrefix ${action.charAt(0).toUpperCase() + action.slice(1)} Log\n\n` +
      `**Action:** ${action === 'add' ? 'Added to' : 'Removed from'} NoPrefix list\n` +
      `**Target:** ${targetUsername} (${targetId})\n` +
      `**Executed by:** ${executorUsername} (${executorId})\n` +
      `${durationStr ? `**Duration:** ${durationStr}` : ''}`
    )
  );
  container.addSeparatorComponents(
    new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
  );
  container.addTextDisplayComponents(
    new TextDisplayBuilder().setContent(`-# <t:${Math.floor(Date.now() / 1000)}:F>`)
  );
  return container;
}

async function sendLogMessage(client, action, executorId, targetId, targetUsername, durationStr) {
  if (!LogConfig.enabled || !LogConfig.channelId) return;
  try {
    const logChannel = await client.channels.fetch(LogConfig.channelId);
    if (!logChannel) return;
    const container = createLogContainer(client, action, executorId, targetId, targetUsername, durationStr);
    await logChannel.send({ components: [container], flags: MessageFlags.IsComponentsV2 });
  } catch (error) {
    console.error(`[NoPrefix] Failed to send log: ${error.message}`);
  }
}

function parseDuration(duration) {
  if (!duration || duration === 'permanent' || duration === 'perm') {
    return { permanent: true, expiresAt: null, display: 'Permanent' };
  }

  const now = new Date();
  let expiresAt = null;
  let display = '';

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

function getUser(message, args) {
  if (message.mentions.members.first()) {
    const user = message.mentions.members.first();
    return { user, ID: user.id };
  }
  if (args[0] && /^\d{17,19}$/.test(args[0])) {
    return { user: message.guild.members.cache.get(args[0]) || null, ID: args[0] };
  }
  return { user: message.member, ID: message.member.id };
}

module.exports = {
  name: 'noprefix',
  category: 'Owner',
  aliases: ["np"],
  cooldown: 5,
  description: 'Manage users who can use commands without prefix',
  args: false,
  usage: 'noprefix <add/remove/list/reset> [user] [duration]',
  userPerms: [],
  botPerms: [],
  owner: true,
  player: false,
  inVoiceChannel: false,
  sameVoiceChannel: false,

  execute: async (message, args, client, prefix) => {
    if (!OwnerPermission.includes(message.author.id)) {
      return message.channel.send({ content: `<:kross:1490047587401728182> You don't have permission to use this command.` });
    }

    const subcommand = args[0]?.toLowerCase();

    const guide = new ContainerBuilder();
    guide.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `## <a:stars_star:1489096333859098706> NoPrefix Command Help\n\n` +
        `> \`np add <user> [duration]\` - Add a user to noprefix (duration: 1m, 1h, 1d, 1w, 1y)\n` +
        `> \`np remove <user>\` - Remove a user from noprefix\n` +
        `> \`np list\` - Show all noprefix users\n` +
        `> \`np reset\` - Clear entire noprefix database`
      )
    );
    guide.addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
    );
    guide.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`-# Requested by ${message.author.username}`)
    );

    if (!subcommand) return message.channel.send({ components: [guide], flags: MessageFlags.IsComponentsV2 });

    switch (subcommand) {

      case 'add': {
        if (!args[1]) return message.channel.send({ content: `<:kross:1490047587401728182> Provide a Member or a valid User ID.` });

        const { ID } = getUser(message, args.slice(1));

        let userObject;
        try {
          userObject = await client.users.fetch(ID);
        } catch (error) {
          return message.channel.send({ content: `<:kross:1490047587401728182> Error fetching user with ID ${ID}: ${error.message}` });
        }

        const existing = await NoPrefix.findOne({ where: { userId: ID } });
        if (existing) {
          return message.channel.send({ content: `<:kross:1490047587401728182> Already added no prefix to \`${userObject.username}\`.` });
        }

        const durationArg = args[2];
        const parsed = parseDuration(durationArg);

        if (durationArg && parsed && !parsed.permanent) {
          await NoPrefix.create({ userId: ID, permanent: parsed.permanent, expiresAt: parsed.expiresAt });
          await syncNoPrefixRole(client, ID, true);
          await sendLogMessage(client, 'add', message.author.id, ID, userObject.username, parsed.display);

          const container = new ContainerBuilder();
          container.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
              `<:tikk:1490047533035294800> Added no prefix to \`${userObject.username}\`\n` +
              `<a:duration:1517098081806581801> **Duration:** ${parsed.display}`
            )
          );
          container.addSeparatorComponents(
            new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
          );
          container.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`-# Requested by ${message.author.username}`)
          );
          return message.channel.send({ components: [container], flags: MessageFlags.IsComponentsV2 });
        }

        const durationMenu = new StringSelectMenuBuilder()
          .setCustomId('np_duration')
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
            `## <a:stars_star:1489096333859098706> Select Duration for ${userObject.username}\n\n` +
            `Please select the duration for NoPrefix access.`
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
          if (interaction.customId === 'np_duration') {
            const selected = interaction.values[0];
            const { permanent, expiresAt, display } = parseDuration(selected);

            await NoPrefix.create({ userId: ID, permanent, expiresAt });
            await syncNoPrefixRole(client, ID, true);
            await sendLogMessage(client, 'add', message.author.id, ID, userObject.username, display);

            const successContainer = new ContainerBuilder();
            successContainer.addTextDisplayComponents(
              new TextDisplayBuilder().setContent(
                `<:tikk:1490047533035294800> Added no prefix to \`${userObject.username}\`\n` +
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
              .setCustomId('np_duration_disabled')
              .setPlaceholder('⌛ Selection Expired')
              .setDisabled(true)
              .addOptions({ label: 'Expired', value: 'expired' });
            const disabledRow = new ActionRowBuilder().addComponents(disabledMenu);
            timeoutContainer.addActionRowComponents(disabledRow);
            await durationMsg.edit({ components: [timeoutContainer], flags: MessageFlags.IsComponentsV2 }).catch(() => {});
          }
        });

        break;
      }

      case 'remove': {
        if (!args[1]) return message.channel.send({ content: `<:kross:1490047587401728182> Provide a member mention or a valid User ID.` });

        const { ID } = getUser(message, args.slice(1));

        let userObject;
        try {
          userObject = await client.users.fetch(ID);
        } catch (error) {
          return message.channel.send({ content: `<:kross:1490047587401728182> Error fetching user with ID ${ID}: ${error.message}` });
        }

        const existing = await NoPrefix.findOne({ where: { userId: ID } });
        if (!existing) {
          return message.channel.send({ content: `<:kross:1490047587401728182> \`${userObject.username}\` was not in the no-prefix list.` });
        }

        await NoPrefix.destroy({ where: { userId: ID } });
        await syncNoPrefixRole(client, ID, false);
        await sendLogMessage(client, 'remove', message.author.id, ID, userObject.username);

        const container = new ContainerBuilder();
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`<:tikk:1490047533035294800> Removed no-prefix from \`${userObject.username}\`.`)
        );
        return message.channel.send({ components: [container], flags: MessageFlags.IsComponentsV2 });
      }

      case 'list': {
        const rawData = await NoPrefix.findAll();
        const validData = [];
        const now = new Date();

        for (const entry of rawData) {
          if (!entry.permanent && entry.expiresAt && now > entry.expiresAt) {
            await entry.destroy();
            await syncNoPrefixRole(client, entry.userId, false);
          } else {
            validData.push(entry);
          }
        }

        if (!validData.length) return message.channel.send({ content: `<:kross:1490047587401728182> Nothing to Show` });

        const itemsPerPage = 10;
        const totalPages = Math.ceil(validData.length / itemsPerPage);
        let currentPage = 0;

        const generatePageContainer = async (page, isDisabled = false) => {
          const start = page * itemsPerPage;
          const end = Math.min(start + itemsPerPage, validData.length);
          const slice = validData.slice(start, end);

          const lines = await Promise.all(slice.map(async (entry, i) => {
            const userId = entry.userId;
            const duration = entry.permanent ? 'Permanent' : `Until <t:${Math.floor(new Date(entry.expiresAt).getTime() / 1000)}:f>`;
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
              `## <:warn:1515039763382403296> NoPrefix Users List\n` +
              `-# Page ${page + 1}/${totalPages} | Total: ${validData.length}\n\n` +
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

        break;
      }

      case 'reset': {
        const listData = await NoPrefix.findAll();
        if (!listData.length) return message.channel.send({ content: `<:kross:1490047587401728182> No one is in No Prefix Database.` });

        const userIds = listData.map(e => e.userId);
        await NoPrefix.destroy({ where: {} });

        for (const userId of userIds) {
          await syncNoPrefixRole(client, userId, false);
        }

        await sendLogMessage(client, 'reset', message.author.id, 'N/A', 'All Users', `Removed ${userIds.length} users`);

        return message.channel.send({ content: `<:tikk:1490047533035294800> Reset NoPrefix database. Removed ${userIds.length} users.` });
      }

      default:
        return message.channel.send({ components: [guide], flags: MessageFlags.IsComponentsV2 });
    }
  }
};