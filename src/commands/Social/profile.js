const { ContainerBuilder, TextDisplayBuilder, SeparatorBuilder, SeparatorSpacingSize, ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags, ModalBuilder, TextInputBuilder, TextInputStyle, SectionBuilder, ThumbnailBuilder } = require('discord.js');
const User = require('../../schema/User');
const NoPrefix = require('../../models/noprefix');

module.exports = {
  name: 'profile',
  category: 'Social',
  aliases: ['pf', 'pr'],
  cooldown: 5,
  description: 'View your profile or someone else\'s profile',
  args: false,
  usage: '[user mention or ID]',
  userPrams: [],
  botPrams: [],
  owner: false,
  execute: async (message, args, client, prefix) => {
    await message.channel.sendTyping();
    
    let targetUser;
    if (args[0]) {
      if (message.mentions.members.size > 0) {
        targetUser = message.mentions.members.first();
      } 
      else if (/^\d{17,19}$/.test(args[0])) {
        try {
          targetUser = await message.guild.members.fetch(args[0]);
        } catch {
          const errContainer = new ContainerBuilder()
            .addTextDisplayComponents(new TextDisplayBuilder().setContent('<:kross:1490047587401728182> Could not find a user with that ID!'));
          return message.channel.send({ components: [errContainer], flags: MessageFlags.IsComponentsV2, allowedMentions: { parse: [] } });
        }
      } 
      else {
        const errContainer = new ContainerBuilder()
          .addTextDisplayComponents(new TextDisplayBuilder().setContent('<:kross:1490047587401728182> Please provide a valid user mention or ID!'));
        return message.channel.send({ components: [errContainer], flags: MessageFlags.IsComponentsV2, allowedMentions: { parse: [] } });
      }
    }
    if (!targetUser) targetUser = message.member;
    const isOwnProfile = targetUser.id === message.author.id;
    
    // Badges - Role connected
    const guildd = await client.guilds.fetch("1444717750042890353");
    const sus = await guildd.members.fetch(targetUser.id).catch(() => null);
    let badges = [];
    if (sus) {
      // Role IDs mapping - Tu apni role IDs yahan daal
      const roleIds = {
        developers: "1513238742037434580",
        owners: "1513238757216747751",
        executive: "1513238771523518464",
        seniorManager: "1513238787633971302",
        management: "1513238802565562479",
        coreTeam: "1513927023695892681",
        seniorAdmin: "1513238817501347891",
        admin: "1513238833393565696",
        headMod: "1513238884815999136",
        seniorMod: "1513239347514572973",
        mod: "1513239330272051200",
        trialStaff: "1513239362266071182",
        partners: "1513239455744393246",
        vip: "1513239375738044566",
        boosters: "1449283795323719691",
        friends: "1513239423821549752",
        bugHunters: "1513926153855963237",
        noPrefixBadge: "1513494277500702812",
        members: "1513239471095808182"
      };
      
      // Badges in exact order as requested
      if (sus.roles.cache.has(roleIds.developers)) badges.push('<:Developer:1490551284531466271> **• Developers**');
      if (sus.roles.cache.has(roleIds.owners)) badges.push('<:owner:1490551367532544034> **• Owners**');
      if (sus.roles.cache.has(roleIds.executive)) badges.push('<:Executive:1513936050110857377> **• Executive**');
      if (sus.roles.cache.has(roleIds.seniorManager)) badges.push('<:manager:1513936171489693757> **• Senior Manager**');
      if (sus.roles.cache.has(roleIds.management)) badges.push('<:management:1513936295062274290> **• Management**');
      if (sus.roles.cache.has(roleIds.coreTeam)) badges.push('<:teamuser:1513936932218994921> **• Core Team**');
      if (sus.roles.cache.has(roleIds.seniorAdmin)) badges.push('<:senior_admin:1513937116441088293> **• Senior Admin**');
      if (sus.roles.cache.has(roleIds.admin)) badges.push('<:Admin:1490551529738862742> **• Admin**');
      if (sus.roles.cache.has(roleIds.headMod)) badges.push('<:Head_mod:1513937233604903164> **• Head Mod**');
      if (sus.roles.cache.has(roleIds.seniorMod)) badges.push('<:Head_Mod:1513937268359041158> **• Senior Mod**');
      if (sus.roles.cache.has(roleIds.mod)) badges.push('<:moderator:1490551699721683134> **• Mod**');
      if (sus.roles.cache.has(roleIds.trialStaff)) badges.push('<:Head_Moderator:1513937294573179000> **• Trial Staff**');
      if (sus.roles.cache.has(roleIds.partners)) badges.push('<:partners:1513937523716657263> **• Partners**');
      if (sus.roles.cache.has(roleIds.vip)) badges.push('<:VIP:1490551760677376172> **• ViP**');
      if (sus.roles.cache.has(roleIds.boosters)) badges.push('<:boosters:1513940786478317711> **• Boosters**');
      if (sus.roles.cache.has(roleIds.friends)) badges.push('<:friends:1508332911278166107> **• Friends**');
      if (sus.roles.cache.has(roleIds.bugHunters)) badges.push('<:bughuntersari:1513940292808478776> **• Bug Hunters**');
      if (sus.roles.cache.has(roleIds.noPrefixBadge)) badges.push('<:noprefix:1490552209320972428> **• NoPrefix Users**');
      if (sus.roles.cache.has(roleIds.members)) badges.push('<:users:1490552311687155904> **• Jupiter Family**');
    }
    
    User.findById(targetUser.id, async (err, u) => {
      if (err) console.error(err);
      if (!u) {
        const newUser = new User({ _id: targetUser.id });
        await newUser.save().catch(e => console.error(e));
      }
      let bio = u?.bio || 'No bio set.';
      let noPrefixStatus = 'Disabled';
      try {
        const np = await NoPrefix.findOne({ where: { userId: targetUser.id } });
        const hasNoPrefixRole = targetUser.roles?.cache.has("1513494277500702812");
        if (np || hasNoPrefixRole) noPrefixStatus = 'Enabled';
      } catch {}
      const createdTimestamp = Math.floor(targetUser.user.createdAt / 1000);
      const commandsUsed = u?.commandsUsed || 0;
      const avatarUrl = targetUser.user.displayAvatarURL({ dynamic: true, size: 512 });
      const displayName = targetUser.displayName || targetUser.user.username;
      
      let currentPage = 'general';
      let currentMsg = null;
      
      const buildContainer = (page, isOwn, isExpired) => {
        const container = new ContainerBuilder();
        
        // Prepare content based on page
        let contentText = '';
        if (page === 'general') {
          contentText = `> <:Glowing_Dot:1489218321290100798> **Bio** : ${bio}\n> <:Glowing_Dot:1489218321290100798> **User ID** : ${targetUser.id}\n> <:Glowing_Dot:1489218321290100798> **Account Created** : <t:${createdTimestamp}:R>`;
        } else if (page === 'achievements') {
          contentText = badges.length ? `**__Achievements__**\n\n${badges.join('\n')}` : 'No badges yet. Join our [Support Server](https://discord.gg/F8KT45yxqN) to get badges!';
        } else if (page === 'statistics') {
          contentText = `> <:Glowing_Dot:1489218321290100798> **Commands Used** : ${commandsUsed}\n> <:Glowing_Dot:1489218321290100798> **No Prefix** : ${noPrefixStatus}`;
        }
        
        // SINGLE SectionBuilder with heading + content + thumbnail
        const section = new SectionBuilder()
          .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`# ${displayName}'s Profile`),
            new TextDisplayBuilder().setContent(contentText)
          )
          .setThumbnailAccessory(new ThumbnailBuilder().setURL(avatarUrl));
        container.addSectionComponents(section);
        
        // Separator before buttons
        container.addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small));
        
        // Buttons
        const buttons = [];
        const generalBtn = new ButtonBuilder().setCustomId('page_general').setLabel('General').setStyle(ButtonStyle.Secondary).setDisabled(page === 'general');
        const achBtn = new ButtonBuilder().setCustomId('page_achievements').setLabel('Achievements').setStyle(ButtonStyle.Secondary).setDisabled(page === 'achievements');
        const statBtn = new ButtonBuilder().setCustomId('page_statistics').setLabel('Statistics').setStyle(ButtonStyle.Secondary).setDisabled(page === 'statistics');
        buttons.push(generalBtn, achBtn, statBtn);
        if (isOwn && page === 'general' && !isExpired) {
          buttons.push(new ButtonBuilder().setCustomId('edit_bio').setLabel('Edit Bio').setStyle(ButtonStyle.Secondary));
        }
        container.addActionRowComponents(new ActionRowBuilder().addComponents(buttons));
        
        // Footer
        container.addTextDisplayComponents(new TextDisplayBuilder().setContent(`-# Requested by ${message.author.username}`));
        
        return container;
      };
      
      const initialContainer = buildContainer('general', isOwnProfile, false);
      const msg = await message.channel.send({ components: [initialContainer], flags: MessageFlags.IsComponentsV2, allowedMentions: { parse: [] } });
      currentMsg = msg;
      
      const collector = msg.createMessageComponentCollector({ filter: i => i.user.id === message.author.id, time: 120000 });
      
      const modalHandler = async (interaction) => {
        if (!interaction.isModalSubmit() || interaction.customId !== 'bio_modal') return;
        if (interaction.user.id !== message.author.id) return;
        
        let newBio = interaction.fields.getTextInputValue('bio_input');
        newBio = newBio.replace(/<@&(\d+)>/g, '');
        newBio = newBio.replace(/@everyone/gi, '');
        newBio = newBio.replace(/@here/gi, '');
        newBio = newBio.trim();
        if (!newBio) newBio = 'No bio set.';
        
        const userData = await User.findById(message.author.id);
        if (userData) {
          userData.bio = newBio;
          await userData.save();
        } else {
          const newUser = new User({ _id: message.author.id, bio: newBio });
          await newUser.save();
        }
        if (targetUser.id === message.author.id) {
          bio = newBio;
          const updatedContainer = buildContainer(currentPage, isOwnProfile, false);
          await currentMsg.edit({ components: [updatedContainer], flags: MessageFlags.IsComponentsV2, allowedMentions: { parse: [] } }).catch(() => {});
        }
        await interaction.reply({ content: '<:tikk:1490047533035294800> Bio updated!', ephemeral: true });
      };
      client.on('interactionCreate', modalHandler);
      
      collector.on('collect', async (interaction) => {
        if (interaction.customId === 'edit_bio') {
          const modal = new ModalBuilder().setCustomId('bio_modal').setTitle('Edit Your Bio');
          const bioInput = new TextInputBuilder().setCustomId('bio_input').setLabel('Enter your new bio').setStyle(TextInputStyle.Paragraph).setPlaceholder('Write something about yourself...').setRequired(false).setMaxLength(1000);
          modal.addComponents(new ActionRowBuilder().addComponents(bioInput));
          await interaction.showModal(modal);
          return;
        }
        if (interaction.customId === 'page_general') currentPage = 'general';
        else if (interaction.customId === 'page_achievements') currentPage = 'achievements';
        else if (interaction.customId === 'page_statistics') currentPage = 'statistics';
        const newContainer = buildContainer(currentPage, isOwnProfile, false);
        await interaction.update({ components: [newContainer], flags: MessageFlags.IsComponentsV2, allowedMentions: { parse: [] } });
      });
      
      collector.on('end', async () => {
        client.off('interactionCreate', modalHandler);
        try {
          const expired = buildContainer(currentPage, isOwnProfile, true);
          await msg.edit({ components: [expired], flags: MessageFlags.IsComponentsV2, allowedMentions: { parse: [] } });
        } catch {}
      });
    });
  }
};