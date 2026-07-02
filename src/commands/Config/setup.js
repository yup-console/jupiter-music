const { 
  EmbedBuilder, 
  ActionRowBuilder, 
  ButtonBuilder, 
  ButtonStyle, 
  PermissionsBitField,
  ChannelType,
  ComponentType
} = require('discord.js');
const Setup = require('../../models/setup');

module.exports = {
  voteOnly: true,
  name: 'setup',
  category: 'Config',
  description: 'Create the setup channels for Jupiter Music.',
  args: false,
  usage: '',
  userPrams: ['ManageGuild'],
  botPrams: ['ManageChannels'],
  owner: false,
  execute: async (message, args, client, prefix) => {
    // Check permission: Administrator or Bot Owner
    const isOwner = client.config.ownerID.includes(message.author.id);
    if (!message.member.permissions.has(PermissionsBitField.Flags.Administrator) && !isOwner) {
      return message.reply({ content: `<:kross:1490047587401728182> You must have Administrator permissions or be a Bot Owner to use this command.` });
    }

    const subCommand = args[0] ? args[0].toLowerCase() : null;

    if (!['create', 'delete'].includes(subCommand)) {
        return message.reply({ content: `<:kross:1490047587401728182> Invalid usage. Please use \`${prefix}setup create\` or \`${prefix}setup delete\`.` });
    }

    if (subCommand === 'delete') {
      let data = await Setup.findOne({ where: { guildId: message.guildId } });
      if (!data) {
        return message.reply({ content: `<:kross:1490047587401728182> There is no setup to delete!` });
      }

      const embed = new EmbedBuilder()
        .setColor('#ff0000')
        .setAuthor({ name: 'Jupiter Music Setup Deletion', iconURL: client.user.displayAvatarURL() })
        .setDescription("Are you sure you want to completely delete the music setup? This will remove the category and channels.");

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId('setup_cancel_del')
          .setLabel('Cancel')
          .setEmoji('❌')
          .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
          .setCustomId('setup_confirm_del')
          .setLabel('Delete Setup')
          .setEmoji('✅')
          .setStyle(ButtonStyle.Danger)
      );

      const replyMsg = await message.reply({ embeds: [embed], components: [row] });

      const collector = replyMsg.createMessageComponentCollector({ 
        filter: i => i.user.id === message.author.id,
        time: 60000,
        componentType: ComponentType.Button
      });

      collector.on('collect', async (interaction) => {
        if (interaction.customId === 'setup_cancel_del') {
          const disabledRow = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId('setup_cancel_del').setLabel('Cancel').setEmoji('❌').setStyle(ButtonStyle.Secondary).setDisabled(true),
            new ButtonBuilder().setCustomId('setup_confirm_del').setLabel('Delete Setup').setEmoji('✅').setStyle(ButtonStyle.Danger).setDisabled(true)
          );
          
          const cancelEmbed = EmbedBuilder.from(embed)
            .setDescription("Deletion cancelled.")
            .setColor('#ff0000');
            
          await interaction.update({ embeds: [cancelEmbed], components: [disabledRow] });
          collector.stop('cancelled');
        } 
        else if (interaction.customId === 'setup_confirm_del') {
          await interaction.deferUpdate();

          try {
            const tc = message.guild.channels.cache.get(data.textChannelId);
            if (tc) await tc.delete().catch(()=>null);
            
            const vc = message.guild.channels.cache.get(data.voiceChannelId);
            if (vc) await vc.delete().catch(()=>null);

            const cat = message.guild.channels.cache.get(data.categoryId);
            if (cat) await cat.delete().catch(()=>null);

            await data.destroy();

            const disabledRow = new ActionRowBuilder().addComponents(
              new ButtonBuilder().setCustomId('setup_cancel_del').setLabel('Cancel').setEmoji('❌').setStyle(ButtonStyle.Secondary).setDisabled(true),
              new ButtonBuilder().setCustomId('setup_confirm_del').setLabel('Delete Setup').setEmoji('✅').setStyle(ButtonStyle.Danger).setDisabled(true)
            );
            
            const successEmbed = new EmbedBuilder()
              .setColor('#00ff00')
              .setDescription("✅ The setup has been successfully deleted.");
              
            await replyMsg.edit({ embeds: [successEmbed], components: [disabledRow] });
            collector.stop('completed');
          } catch (error) {
            console.error('Delete setup error:', error);
            const errorEmbed = new EmbedBuilder()
              .setColor('#ff0000')
              .setDescription(`<:kross:1490047587401728182> An error occurred while deleting the setup.`);
            await replyMsg.edit({ embeds: [errorEmbed], components: [] });
            collector.stop('error');
          }
        }
      });
      return;
    }

    // --- CREATE COMMAND ---
    let data = await Setup.findOne({ where: { guildId: message.guildId } });
    if (data) {
      const cat = message.guild.channels.cache.get(data.categoryId);
      if (cat) {
         return message.reply({ content: `<:kross:1490047587401728182> Setup is already complete for this server!` });
      } else {
         await data.destroy();
      }
    }

    const embed = new EmbedBuilder()
      .setColor(client.Jupitercolor || '#2b2d31')
      .setAuthor({ name: 'Jupiter Music Setup', iconURL: client.user.displayAvatarURL() })
      .setDescription("Before continuing, ensure I have the required permissions (including Manage Channels) and that I am whitelisted in any security or anti-nuke systems.");

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('setup_cancel')
        .setLabel('Cancel')
        .setEmoji('❌')
        .setStyle(ButtonStyle.Secondary),
      new ButtonBuilder()
        .setCustomId('setup_create')
        .setLabel('Create Setup')
        .setEmoji('✅')
        .setStyle(ButtonStyle.Success)
    );

    const replyMsg = await message.reply({ embeds: [embed], components: [row] });

    const collector = replyMsg.createMessageComponentCollector({ 
      filter: i => i.user.id === message.author.id,
      time: 60000,
      componentType: ComponentType.Button
    });

    collector.on('collect', async (interaction) => {
      if (interaction.customId === 'setup_cancel') {
        const disabledRow = new ActionRowBuilder().addComponents(
          new ButtonBuilder().setCustomId('setup_cancel').setLabel('Cancel').setEmoji('❌').setStyle(ButtonStyle.Secondary).setDisabled(true),
          new ButtonBuilder().setCustomId('setup_create').setLabel('Create Setup').setEmoji('✅').setStyle(ButtonStyle.Success).setDisabled(true)
        );
        
        const cancelEmbed = EmbedBuilder.from(embed)
          .setDescription("Setup process has been cancelled.")
          .setColor('#ff0000');
          
        await interaction.update({ embeds: [cancelEmbed], components: [disabledRow] });
        collector.stop('cancelled');
      } 
      else if (interaction.customId === 'setup_create') {
        if (!message.guild.members.me.permissions.has(PermissionsBitField.Flags.ManageChannels)) {
           return interaction.reply({ content: `<:kross:1490047587401728182> I do not have the **Manage Channels** permission!`, ephemeral: true });
        }

        await interaction.deferUpdate();

        try {
          // Create Category
          const category = await message.guild.channels.create({
            name: 'Jupiter Music',
            type: ChannelType.GuildCategory
          });

          // Create Text Channel
          const textChannel = await message.guild.channels.create({
            name: 'jupiter-music-req',
            type: ChannelType.GuildText,
            parent: category.id
          });

          // Create Voice Channel
          const voiceChannel = await message.guild.channels.create({
            name: 'Jupiter Voice',
            type: ChannelType.GuildVoice,
            parent: category.id
          });

          const { ContainerBuilder, TextDisplayBuilder, SeparatorBuilder, SeparatorSpacingSize, ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags, MediaGalleryBuilder, MediaGalleryItemBuilder } = require('discord.js');

          const like = new ButtonBuilder().setCustomId("like").setEmoji("<:nutzlike:1344297920324702251>").setStyle(ButtonStyle.Secondary);
          const shuffle = new ButtonBuilder().setCustomId("shuffle").setEmoji(`<:nutzshuffle:1344297687373316119>`).setStyle(ButtonStyle.Secondary);
          const pause = new ButtonBuilder().setCustomId("pause").setEmoji(`<:nutzpause:1344299079848693792>`).setStyle(ButtonStyle.Secondary);
          const skip = new ButtonBuilder().setCustomId("skip").setEmoji(`<:nutzskip:1344297399526625291>`).setStyle(ButtonStyle.Secondary);
          const stop = new ButtonBuilder().setCustomId("stop").setEmoji(`<:nutzstop:1344297778565742664>`).setStyle(ButtonStyle.Danger);
          const buttonRow = new ActionRowBuilder().addComponents(like, shuffle, pause, skip, stop);

          const mainContainer = new ContainerBuilder();
          
          const mediaGallery = new MediaGalleryBuilder()
            .addItems(new MediaGalleryItemBuilder().setURL('https://images.unsplash.com/photo-1614680376573-df3480f0c6ff?q=80&w=1000&auto=format&fit=crop').setDescription('Jupiter Music'));
          
          mainContainer.addMediaGalleryComponents(mediaGallery);
          mainContainer.addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small));
          
          mainContainer.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`**No song playing currently**`),
            new TextDisplayBuilder().setContent(`> **Type only song name or URL**`)
          );
          
          mainContainer.addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small));
          mainContainer.addActionRowComponents(buttonRow);

          const persistentMsg = await textChannel.send({ 
            components: [mainContainer], 
            flags: MessageFlags.IsComponentsV2 
          });

          // Save to Database
          await Setup.create({
            guildId: message.guildId,
            categoryId: category.id,
            textChannelId: textChannel.id,
            voiceChannelId: voiceChannel.id,
            messageId: persistentMsg.id
          });

          const successEmbed = new EmbedBuilder()
            .setColor(client.Jupitercolor || '#00ff00')
            .setAuthor({ name: 'Setup Completed Successfully!', iconURL: client.user.displayAvatarURL() })
            .setDescription(`All required channels have been set up.\n\n**Category:** ${category}\n**Text Channel:** ${textChannel}\n**Voice Channel:** ${voiceChannel}`);

          await replyMsg.edit({ embeds: [successEmbed], components: [] });
          collector.stop('completed');
        } catch (error) {
          console.error('Setup error:', error);
          const errorEmbed = new EmbedBuilder()
            .setColor('#ff0000')
            .setDescription(`<:kross:1490047587401728182> An error occurred during setup. Please ensure I have sufficient permissions (such as Manage Roles/Manage Channels).`);
          await replyMsg.edit({ embeds: [errorEmbed], components: [] });
          collector.stop('error');
        }
      }
    });

    collector.on('end', async (collected, reason) => {
      if (reason === 'time') {
        const disabledRow = new ActionRowBuilder().addComponents(
          new ButtonBuilder().setCustomId('setup_cancel').setLabel('Cancel').setEmoji('❌').setStyle(ButtonStyle.Secondary).setDisabled(true),
          new ButtonBuilder().setCustomId('setup_create').setLabel('Create Setup').setEmoji('✅').setStyle(ButtonStyle.Success).setDisabled(true)
        );
        const timeoutEmbed = EmbedBuilder.from(embed)
          .setDescription("Setup timed out.");
        await replyMsg.edit({ embeds: [timeoutEmbed], components: [disabledRow] }).catch(() => {});
      }
    });
  }
};
