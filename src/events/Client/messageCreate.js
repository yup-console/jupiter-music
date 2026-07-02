const { EmbedBuilder, ActionRowBuilder, ButtonStyle, ButtonBuilder, PermissionsBitField, ChannelType } = require('discord.js');
const {
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  SectionBuilder,
  ThumbnailBuilder,
  MessageFlags
} = require('discord.js');
const Maintenance = require('../../models/maintenance');
const { IgnoreChannel } = require('../../database');
const db = require('../../models/prefix');
const { UserPrefix } = require('../../database');
const { cooldown } = require("../../handlers/functions.js");
const sendLog = require("../../utils/sendLog");
const NoPrefix = require('../../models/noprefix');
const Blacklist = require('../../models/blacklist');
const { RateLimitManager } = require("@sapphire/ratelimits");
const AFK = require('../../models/afk');
const moment = require('moment');
const User = require('../../schema/User');

const spamRateLimitManager = new RateLimitManager(10000, 7);
const commandRateLimitManager = new RateLimitManager(10000, 8);

const userReactions = {
  '622786214776406017': ['<:developerss:1508049333776547950>'],
};

module.exports = {
  name: 'messageCreate',
  run: async (client, message) => {
    if (message.author.bot || message.webhookId || !message.guild || !message.channel) return;
    if (!message.guild) return;
    if (message.channel.type == ChannelType.DM || message.channel.type == ChannelType.GuildForum) return;
    if (message.partial) await message.fetch();
    
    // ===== SETUP SYSTEM REQUESTS =====
    try {
      const Setup = require('../../models/setup');
      const setupData = await Setup.findOne({ where: { guildId: message.guildId } });
      if (setupData && message.channel.id === setupData.textChannelId) {
        // Automatically delete user's message after 5 seconds
        setTimeout(() => {
          message.delete().catch(() => null);
        }, 5000);

        if (!message.member.voice.channel) {
          return;
        }

        if (!message.member.voice.channel.permissionsFor(client.user).has([PermissionsBitField.Flags.Speak, PermissionsBitField.Flags.Connect])) {
          return;
        }

        if (message.guild.members.me.voice.channel && message.guild.members.me.voice.channelId !== message.member.voice.channelId) {
          return;
        }

        let player = client.manager.players.get(message.guildId);
        
        if (!player) {
          player = await client.manager.createPlayer({
            guildId: message.guild.id,
            voiceId: setupData.voiceChannelId,
            textId: setupData.textChannelId,
            deaf: true,
          });
        } else {
          // If player exists, bind its text channel to the setup channel for future events
          player.textId = setupData.textChannelId;
        }

        // --- SILENT SEARCH & PLAY ---
        try {
            const query = message.content;
            const res = await player.search(query, { requester: message.author });
            
            if (res && res.tracks && res.tracks.length > 0) {
                if (res.type === 'PLAYLIST') {
                    for (const track of res.tracks) {
                        player.queue.add(track);
                    }
                } else {
                    player.queue.add(res.tracks[0]);
                }
                
                if (!player.playing && !player.paused) {
                    player.play();
                }
            }
        } catch (err) {
            console.error("Silent search error:", err);
        }

        return; // Stop further execution for this message
      }
    } catch (e) {
      console.error('Setup System Auto-Process Error:', e);
    }
    // ===== SETUP SYSTEM END =====
    
    // ===== AFK SYSTEM START =====
    try {
      const afkAuthor = await AFK.findOne({ where: { userId: message.author.id } });
      
      if (afkAuthor) {
        var prefix = client.prefix;
        const dbPrefix = await db.findOne({ where: { id: message.guildId } });
        if (dbPrefix && dbPrefix.prefix) prefix = dbPrefix.prefix;
        
        if (message.content.toLowerCase().startsWith(`${prefix}afk`) || 
            message.content.toLowerCase().startsWith(`${prefix}away`)) {
          // Do nothing
        } else {
          const afkTime = moment(afkAuthor.timestamp).fromNow(true);
          const mentions = afkAuthor.mentionCount || 0;
          
          await afkAuthor.destroy();
          
          // ✅ AFK remove message - EMBED (default color, no custom color set)
          const welcomeBackEmbed = new EmbedBuilder()
            .setDescription(`Welcome back <@${message.author.id}>, I have removed your AFK.`);
          
          const welcomeBack = await message.reply({ embeds: [welcomeBackEmbed] });
          
          setTimeout(() => {
            welcomeBack.delete().catch(e => console.error('Could not delete AFK welcome back message:', e));
          }, 10000);
        }
      }
      
      // Check for mentions of AFK users - ✅ EMBED (default color, no custom color set)
      if (message.mentions.users.size > 0) {
        const mentionedUsers = message.mentions.users;
        
        for (const [userId, user] of mentionedUsers) {
          if (userId === message.author.id) continue;
          
          const afkUser = await AFK.findOne({ where: { userId } });
          
          if (afkUser) {
            await afkUser.update({ mentionCount: (afkUser.mentionCount || 0) + 1 });
            
            const reason = afkUser.reason || 'No reason provided';
            
            const afkPingEmbed = new EmbedBuilder()
              .setDescription(`<@${userId}> is currently AFK with reason: ${reason}`);
            
            await message.reply({ embeds: [afkPingEmbed] });
          }
        }
      }
    } catch (error) {
      console.error('Error in AFK handling:', error);
    }
    // ===== AFK SYSTEM END =====
    
    // User-specific mention reaction system
    const mentionedUsers = message.mentions.users;
    if (mentionedUsers.size > 0 && !message.reference) {
      for (const [userId, user] of mentionedUsers) {
        if (userReactions[userId]) {
          try {
            for (const reaction of userReactions[userId]) {
              await message.react(reaction);
              await new Promise(resolve => setTimeout(resolve, 500));
            }
          } catch (reactionError) {
            console.error(`Error adding reactions for user ${userId}:`, reactionError);
          }
        }
      }
    }

    // Owner mention reaction system
    if (client.config.ownerID.some(ownerId => message.content.includes(`<@${ownerId}>`)) && !message.reference) {
      try {
        const ownerMentionReactions = ['<:developerss:1508049333776547950>'];
        for (const reaction of ownerMentionReactions) {
          await message.react(reaction);
          await new Promise(resolve => setTimeout(resolve, 500));
        }
      } catch (reactionError) {
        console.error('Error adding reactions:', reactionError);
      }
    }
    
    if (message.content.toLowerCase().includes(`jsk`)) {
      client.dokdo.run(message);
    }

    let [owner] = await Promise.all([
      await client.config.ownerID.find((x) => x === message.author.id)
    ]);
    
    let blacklistUser = await Blacklist.findOne({ where: { userId: message.author.id } });
    if (blacklistUser && blacklistUser.expiresAt && blacklistUser.expiresAt < new Date()) {
      blacklistUser = null;
    }
    if (owner) blacklistUser = false;

    const maintenance = await Maintenance.findOne();
    const isMaintenanceActive = maintenance ? maintenance.isActive : false;
    const maintenanceReason = maintenance ? maintenance.reason : 'No reason provided';
    
    const prefixMatch = "239496212699545601";
    var prefix = client.prefix;
    const dbPrefix = await db.findOne({ where: { id: message.guildId } });

    if (dbPrefix && dbPrefix.prefix) prefix = dbPrefix.prefix;

    const userPrefixDb = await UserPrefix.findOne({ where: { userId: message.author.id } });
    if (userPrefixDb && userPrefixDb.prefix) prefix = userPrefixDb.prefix;

    const mentionRegex = RegExp(`^<@!?${client.user.id}>$`);
    if (message.content.match(mentionRegex)) {
      const mentionRlBucket = spamRateLimitManager.acquire(`${message.author.id}`);
      if (mentionRlBucket.limited && !owner) {
        await Blacklist.create({ userId: message.author.id, notified: true });
        const blacklistContainer = new ContainerBuilder();
        blacklistContainer.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> You have been blacklisted due to excessive mentions.`)
        );
        return message.reply({ components: [blacklistContainer], flags: MessageFlags.IsComponentsV2 });
      }
      try {
        mentionRlBucket.consume();
      } catch (e) {}

      const container = new ContainerBuilder();
      
      // Heading line
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:LN_hipikaboo:1507995748489236481> **Hey! ${message.author.displayName} , I am ${client.user.username}!**`)
      );
      
      // Separator after heading
      container.addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
      );
      
      // Section with user avatar in middle
      const section = new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`> - **Tuned for crystal clear clarity and rich, enhanced music.**\n> - **My prefix for this server is \`${prefix}\`**\n> - **[Enhance your music by adding me to your server.](https://discord.com/oauth2/authorize?client_id=1507040610375307274)**`)
        )
        .setThumbnailAccessory(
          new ThumbnailBuilder().setURL(message.author.displayAvatarURL({ dynamic: true, size: 128 }))
        );
      
      container.addSectionComponents(section);
      
      // Separator before try command
      container.addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
      );
      
      // Try command
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`-# <:kerit_cloud:1514956851849203772> Powered by **[Kerit Cloud](https://kerit.cloud)**.`)
      );

      return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
    }

    async function getNoPrefixList(client) {
      const data = await NoPrefix.findAll();
      const validIds = [];
      const now = new Date();
      for (const entry of data) {
        if (!entry.permanent && entry.expiresAt && now > entry.expiresAt) {
          await entry.destroy();
        } else {
          validIds.push(entry.userId);
        }
      }
      return validIds;
    }
    
    const noprefix = await getNoPrefixList(client);
    
    const NO_PREFIX_ROLE_ID = "1513494277500702812";
    const hasNoPrefixRole = message.member?.roles?.cache.has(NO_PREFIX_ROLE_ID) || false;

    if ((noprefix.includes(message.author.id) || hasNoPrefixRole) && !message.content.startsWith(prefix)) {
      prefix = "";
    }

    const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const prefixRegex = new RegExp(`^(<@!?${client.user.id}>|${escapeRegex(prefix)})\\s*`);
    if (!prefixRegex.test(message.content)) return;
    
    const [matchedPrefix] = message.content.match(prefixRegex);
    const args = message.content.slice(matchedPrefix.length).trim().split(/ +/);
    const commandName = args.shift().toLowerCase();

    const command = client.commands.get(commandName) ||
      client.commands.find((cmd) => cmd.aliases && cmd.aliases.includes(commandName));

    if (!command) return;

    // ========== MENTION GUARD ==========
    const mentionGuardPatterns = [
      /<@&\d+>/,
      /@everyone/,
      /@here/
    ];
    const rawArgs = message.content.slice(matchedPrefix.length).trim();
    const hasMention = mentionGuardPatterns.some(pattern => pattern.test(rawArgs));
    if (hasMention) {
      return message.reply({
        content: `<:kross:1490047587401728182> You can't use mentions in command arguments.`,
        allowedMentions: { repliedUser: false }
      });
    }
    // ========== END MENTION GUARD ==========

    // Block commands during maintenance - ✅ Components v2
    if (isMaintenanceActive && command.name !== 'maintenance' && !owner) {
      const maintenanceContainer = new ContainerBuilder();
      maintenanceContainer.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          `## <:warn:1515039763382403296> Maintenance Mode Active\n\n` +
          `The bot is currently under maintenance.\n**Reason:** ${maintenanceReason}\n\n` +
          `We apologize for the inconvenience and appreciate your patience.`
        )
      );
      maintenanceContainer.addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
      );
      maintenanceContainer.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`-# Please try again later.`)
      );
      return message.reply({ components: [maintenanceContainer], flags: MessageFlags.IsComponentsV2 });
    }
      
    // ========== IGNORE CHANNEL CHECK ==========
    const ignoredChannel = await IgnoreChannel.findOne({ 
      where: { 
        guildId: message.guild.id, 
        channelId: message.channel.id 
      } 
    });
    
    if (ignoredChannel) {
      const isOwner = client.config.ownerID.includes(message.author.id);
      if (!isOwner) {
        const warningMsg = await message.reply({
          content: `<:kross:1490047587401728182> This channel is set to ignore bot commands. Please use a different channel.`,
          allowedMentions: { repliedUser: false }
        });
        setTimeout(() => {
          warningMsg.delete().catch(() => {});
        }, 5000);
        return;
      }
    }
    // ========== END IGNORE CHANNEL CHECK ==========
    
    if (blacklistUser) {
      if (!blacklistUser.notified) {
        await blacklistUser.update({ notified: true });
        return message.reply({ content: `<:kross:1490047587401728182> You are blacklisted and can't use my commands.` });
      }
      return;
    }

    // Check for command spam/abuse
    if (!owner) {
      const commandRateBucket = commandRateLimitManager.acquire(`${message.author.id}`);
      
      if (commandRateBucket.limited) {
        await Blacklist.create({ 
          userId: message.author.id,
          reason: "Automatic blacklist due to excessive command usage",
          date: new Date(),
          notified: true
        });
        
        const blacklistLogEmbed = new EmbedBuilder()
          .setColor('#ff0000')
          .setTitle('Auto-Blacklist System')
          .setDescription(`User <@${message.author.id}> (${message.author.tag}) has been auto-blacklisted for excessive command usage.`)
          .addFields([
            { name: 'User ID', value: message.author.id, inline: true },
            { name: 'Server', value: message.guild.name, inline: true },
            { name: 'Channel', value: message.channel.name, inline: true },
            { name: 'Trigger Command', value: commandName, inline: true },
            { name: 'Time', value: new Date().toISOString(), inline: true }
          ])
          .setTimestamp();
        
        sendLog(client, blacklistLogEmbed);
        
        return message.reply({ content: `<:kross:1490047587401728182> You have been blacklisted for excessive command usage.` });
      }
      
      try {
        commandRateBucket.consume();
      } catch (e) {}
    }
    
    // Permission checks - NORMAL TEXT
    if (!message.guild.members.me.permissions.has(PermissionsBitField.resolve('SendMessages'))) {
      return message.author.send({ content: `<:kross:1490047587401728182> I need Send Messages permission to function properly.` }).catch(() => {});
    }

    if (!message.guild.members.me.permissions.has(PermissionsBitField.resolve('ViewChannel'))) return;
    
    if (!message.guild.members.me.permissions.has(PermissionsBitField.resolve('EmbedLinks'))) {
      return message.channel.send({ content: `<:kross:1490047587401728182> I need Embed Links permission to function properly.` });
    }

    if (!message.guild.members.me.permissions.has(PermissionsBitField.resolve('ReadMessageHistory'))) {
      return message.channel.send({ content: `<:kross:1490047587401728182> I need Read Message History permission to function properly.` });
    }

    if (!message.guild.members.me.permissions.has(PermissionsBitField.resolve('UseExternalEmojis'))) {
      return message.channel.send({ content: `<:kross:1490047587401728182> I need Use External Emojis permission to function properly.` });
    }

    // User permissions check
    if (command.userPrams) {
      if (!message.member.permissions.has(PermissionsBitField.resolve(command.userPrams || []))) {
        const warningMsg = await message.channel.send({ content: `<:kross:1490047587401728182> You are missing the following permissions: ${command.userPrams.join(', ')}` });
        setTimeout(() => { warningMsg.delete().catch(e => null); }, 5000);
        return;
      }
    }

    // Bot permissions check
    if (command.botPrams) {
      if (!message.channel.permissionsFor(client.user.id).has(PermissionsBitField.resolve(command.botPrams || []))) {
        const warningMsg = await message.channel.send({ content: `<:kross:1490047587401728182> I am missing the following permissions: ${command.botPrams.join(', ')}` });
        setTimeout(() => { warningMsg.delete().catch(e => null); }, 5000);
        return;
      }
    }

    // Owner command check
    if (command.owner) {
      if (client.owner) {
        const owner = client.owner.find((x) => x === message.author.id);
        if (!owner) return;
      }
    }

    // Cooldown check
    const cooldownTime = cooldown(message, command);
    if (cooldownTime && !client.owner.includes(message.author.id)) {
      if (!client.cooldownSpam) client.cooldownSpam = new Map();
      const userId = message.author.id;
      let userSpam = client.cooldownSpam.get(userId) || { count: 0, resetTimer: null };
      userSpam.count += 1;
      
      if (userSpam.resetTimer) clearTimeout(userSpam.resetTimer);
      userSpam.resetTimer = setTimeout(() => {
        client.cooldownSpam.delete(userId);
      }, 10000);
      
      client.cooldownSpam.set(userId, userSpam);
      
      if (userSpam.count >= 4) {
         client.cooldownSpam.delete(userId);
         let blRecord = await Blacklist.findOne({ where: { userId } });
         let offenseCount = blRecord ? blRecord.offenseCount + 1 : 1;
         
         const durationMinutes = 30 * Math.pow(2, offenseCount - 1);
         const expiresAt = new Date(Date.now() + durationMinutes * 60 * 1000);
         
         if (blRecord) {
           await blRecord.update({ expiresAt, offenseCount, unblacklistDmSent: false, reason: "Command spam abuse during cooldown", notified: true });
         } else {
           await Blacklist.create({ userId, expiresAt, offenseCount, unblacklistDmSent: false, reason: "Command spam abuse during cooldown", notified: true });
         }
         
         try {
           const dmEmbed = new EmbedBuilder()
             .setColor('#ff0000')
             .setTitle('Temporary Blacklist Notice')
             .setDescription(`You have been temporarily blacklisted for **${durationMinutes} minutes** due to command spam abuse during cooldown.\n\nRepeated offenses will result in longer durations.`)
             .setTimestamp();
           await message.author.send({ embeds: [dmEmbed] });
         } catch(e) {}
         
         return message.reply({ content: `<:kross:1490047587401728182> You have been temporarily blacklisted for **${durationMinutes} minutes** for command spam abuse.` });
      }
      
      return message.reply({ content: `<:kross:1490047587401728182> You are on cooldown, wait **${cooldownTime.toFixed()}** seconds to use this command again.` });
    }

    // Vote Only check
    if (command.voteOnly) {
      const { hasVotePermission, handleVoteCheck } = require('../../utils/voteCheck');
      const hasPerm = await hasVotePermission(message.author.id, client, message.guildId);
      if (!hasPerm) {
        return await handleVoteCheck(message, client);
      }
    }

    // Player checks
    const player = client.manager.players.get(message.guild.id);
    if (command.player && !player) {
      return message.reply({ content: `<:kross:1490047587401728182> There is no music playing in this server.` });
    }

    if (command.inVoiceChannel && !message.member.voice.channelId) {
      return message.reply({ content: `<:kross:1490047587401728182> You need to be in a voice channel to use this command.`, allowedMentions: { repliedUser: false } });
    }

    if (command.sameVoiceChannel && message.guild.members.me.voice.channel) {
      if (message.guild.members.me.voice.channelId !== message.member.voice.channelId) {
        return message.reply({ content: `<:kross:1490047587401728182> You need to be in the same voice channel as me to use this command.` });
      }
    }

    // Execute command
    try {
      command.execute(message, args, client, prefix);
      User.findById(message.author.id, (err, user) => {
        if (!err && user) {
          user.commandsUsed = (user.commandsUsed || 0) + 1;
          user.save().catch(() => {});
        }
      });
    } catch (error) {
      console.log(error);
      return message.channel.send({ content: `<:kross:1490047587401728182> There was an error executing that command.` });
    }
  }
};