const { 
  ContainerBuilder, 
  TextDisplayBuilder, 
  SeparatorBuilder, 
  SeparatorSpacingSize, 
  MediaGalleryBuilder,
  MediaGalleryItemBuilder,
  ActionRowBuilder, 
  ButtonBuilder, 
  ButtonStyle, 
  MessageFlags,
  ComponentType
} = require("discord.js");

module.exports = {
  name: "avatar",
  category: "Social",
  aliases: ["av", "pfp"],
  description: "Display user avatar with download options",
  args: false,
  usage: "[user mention/ID]",
  userPerms: [],
  execute: async (message, args, client, prefix) => {
    try {
      // Determine the target user
      let targetMember;
      let user;
      
      if (message.mentions.members.first()) {
        targetMember = message.mentions.members.first();
        user = targetMember.user;
      } else if (args[0] && /^\d{17,19}$/.test(args[0])) {
        try {
          user = await client.users.fetch(args[0]);
          targetMember = await message.guild.members.fetch(args[0]).catch(() => null);
        } catch (error) {
          user = null;
        }
      }
      
      if (!user) {
        user = message.author;
        targetMember = message.member;
      }

      // Get display name
      const displayName = targetMember ? targetMember.displayName : user.displayName || user.username;

      // Check if user has animated avatar (global)
      const isAnimatedGlobal = user.avatar?.startsWith('a_');
      
      // Check if user has server avatar (custom server profile)
      const hasServerAvatar = targetMember && targetMember.avatar;
      const isAnimatedServer = hasServerAvatar && targetMember.avatar?.startsWith('a_');

      // Generate avatar URLs
      const globalAvatarURL = user.displayAvatarURL({ dynamic: true, size: 4096 });
      const serverAvatarURL = hasServerAvatar ? targetMember.avatarURL({ dynamic: true, size: 4096 }) : null;
      
      // Generate download URLs for global avatar
      const globalAvatarURLs = {
        png: user.displayAvatarURL({ format: "png", dynamic: false, size: 4096 }),
        jpg: user.displayAvatarURL({ format: "jpg", dynamic: false, size: 4096 }),
        webp: user.displayAvatarURL({ format: "webp", dynamic: false, size: 4096 }),
        gif: isAnimatedGlobal ? user.displayAvatarURL({ format: "gif", dynamic: true, size: 4096 }) : null
      };
      
      // Generate download URLs for server avatar (if exists)
      const serverAvatarURLs = hasServerAvatar ? {
        png: targetMember.avatarURL({ format: "png", size: 4096 }),
        jpg: targetMember.avatarURL({ format: "jpg", size: 4096 }),
        webp: targetMember.avatarURL({ format: "webp", size: 4096 }),
        gif: isAnimatedServer ? targetMember.avatarURL({ format: "gif", size: 4096 }) : null
      } : null;

      let currentAvatar = 'global'; // 'global' or 'server'
      let currentAvatarURL = globalAvatarURL;
      let currentIsAnimated = isAnimatedGlobal;
      let currentDownloadURLs = globalAvatarURLs;

      // Function to build container
      const buildContainer = (avatarType) => {
        const container = new ContainerBuilder();
        
        // Title
        const titleText = avatarType === 'global' 
          ? `# ${displayName}'s Global Avatar`
          : `# ${displayName}'s Server Avatar`;
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(titleText)
        );
        
        container.addSeparatorComponents(
          new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
        );
        
        // Media Gallery for Avatar Display
        const currentURL = avatarType === 'global' ? globalAvatarURL : serverAvatarURL;
        const mediaGallery = new MediaGalleryBuilder()
          .addItems(
            new MediaGalleryItemBuilder()
              .setURL(currentURL)
              .setDescription(`${displayName}'s Avatar`)
          );
        container.addMediaGalleryComponents(mediaGallery);
        container.addSeparatorComponents(
          new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
        );
        
        // Avatar Details
        const isAnimated = avatarType === 'global' ? isAnimatedGlobal : isAnimatedServer;
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            `> **Avatar Type** — ${isAnimated ? 'GIF (Animated)' : 'Static'}`
          )
        );
        
        container.addSeparatorComponents(
          new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
        );
        
        // Download Options
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`**Download Options**`)
        );
        
        // Download buttons
        const currentDownloads = avatarType === 'global' ? globalAvatarURLs : serverAvatarURLs;
        const downloadButtons = [
          new ButtonBuilder()
            .setLabel("PNG")
            .setStyle(ButtonStyle.Link)
            .setURL(currentDownloads.png),
          new ButtonBuilder()
            .setLabel("JPG")
            .setStyle(ButtonStyle.Link)
            .setURL(currentDownloads.jpg),
          new ButtonBuilder()
            .setLabel("WEBP")
            .setStyle(ButtonStyle.Link)
            .setURL(currentDownloads.webp)
        ];
        
        if (currentDownloads.gif) {
          downloadButtons.push(
            new ButtonBuilder()
              .setLabel("GIF")
              .setStyle(ButtonStyle.Link)
              .setURL(currentDownloads.gif)
          );
        }
        
        const downloadRow = new ActionRowBuilder().addComponents(downloadButtons);
        container.addActionRowComponents(downloadRow);
        
        container.addSeparatorComponents(
          new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
        );
        
        // Toggle Button (only if server avatar exists)
        if (hasServerAvatar) {
          const toggleButton = new ButtonBuilder()
            .setCustomId('toggle_avatar')
            .setLabel(avatarType === 'global' ? 'Switch to Server Avatar' : 'Switch to Global Avatar')
            .setStyle(ButtonStyle.Primary);
          const toggleRow = new ActionRowBuilder().addComponents(toggleButton);
          container.addActionRowComponents(toggleRow);
          
          container.addSeparatorComponents(
            new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
          );
        }
        
        // Footer
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`-# Requested by ${message.author.username}`)
        );
        
        return container;
      };
      
      // Send initial message
      const initialContainer = buildContainer('global');
      const msg = await message.reply({ 
        components: [initialContainer],
        flags: MessageFlags.IsComponentsV2
      });
      
      // If no server avatar, no collector needed
      if (!hasServerAvatar) return;
      
      // Create collector for toggle button
      const collector = msg.createMessageComponentCollector({
        filter: (interaction) => {
          if (interaction.user.id === message.author.id) return true;
          const errorContainer = new ContainerBuilder();
          errorContainer.addTextDisplayComponents(
            new TextDisplayBuilder().setContent('<:kross:1490047587401728182> Only you can use this button!')
          );
          interaction.reply({
            components: [errorContainer],
            flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
          });
          return false;
        },
        time: 60000,
        componentType: ComponentType.Button
      });
      
      collector.on('collect', async (interaction) => {
        if (interaction.customId === 'toggle_avatar') {
          currentAvatar = currentAvatar === 'global' ? 'server' : 'global';
          const newContainer = buildContainer(currentAvatar);
          await interaction.update({
            components: [newContainer],
            flags: MessageFlags.IsComponentsV2
          });
        }
      });
      
      collector.on('end', async () => {
        try {
          const disabledContainer = buildContainer(currentAvatar);
          // Disable the toggle button
          const finalContainer = new ContainerBuilder();
          const titleText = currentAvatar === 'global' 
            ? `# ${displayName}'s Global Avatar`
            : `# ${displayName}'s Server Avatar`;
          finalContainer.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(titleText)
          );
          finalContainer.addSeparatorComponents(
            new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
          );
          
          const currentURL = currentAvatar === 'global' ? globalAvatarURL : serverAvatarURL;
          const mediaGallery = new MediaGalleryBuilder()
            .addItems(new MediaGalleryItemBuilder().setURL(currentURL).setDescription(`${displayName}'s Avatar`));
          finalContainer.addMediaGalleryComponents(mediaGallery);
          finalContainer.addSeparatorComponents(
            new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
          );
          
          const isAnimated = currentAvatar === 'global' ? isAnimatedGlobal : isAnimatedServer;
          finalContainer.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`> **Avatar Type** — ${isAnimated ? 'GIF (Animated)' : 'Static'}`)
          );
          finalContainer.addSeparatorComponents(
            new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
          );
          
          finalContainer.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`**Download Options**`)
          );
          
          const currentDownloads = currentAvatar === 'global' ? globalAvatarURLs : serverAvatarURLs;
          const downloadButtons = [
            new ButtonBuilder().setLabel("PNG").setStyle(ButtonStyle.Link).setURL(currentDownloads.png),
            new ButtonBuilder().setLabel("JPG").setStyle(ButtonStyle.Link).setURL(currentDownloads.jpg),
            new ButtonBuilder().setLabel("WEBP").setStyle(ButtonStyle.Link).setURL(currentDownloads.webp)
          ];
          if (currentDownloads.gif) {
            downloadButtons.push(new ButtonBuilder().setLabel("GIF").setStyle(ButtonStyle.Link).setURL(currentDownloads.gif));
          }
          finalContainer.addActionRowComponents(new ActionRowBuilder().addComponents(downloadButtons));
          finalContainer.addSeparatorComponents(
            new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
          );
          
          // Disabled toggle button
          if (hasServerAvatar) {
            const disabledToggle = new ButtonBuilder()
              .setCustomId('disabled_toggle')
              .setLabel(currentAvatar === 'global' ? 'Switch to Server Avatar' : 'Switch to Global Avatar')
              .setStyle(ButtonStyle.Primary)
              .setDisabled(true);
            finalContainer.addActionRowComponents(new ActionRowBuilder().addComponents(disabledToggle));
            finalContainer.addSeparatorComponents(
              new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
            );
          }
          
          finalContainer.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`-# Requested by ${message.author.username}`)
          );
          
          await msg.edit({ components: [finalContainer], flags: MessageFlags.IsComponentsV2 });
        } catch (err) {}
      });
      
    } catch (error) {
      console.error('Error in avatar command:', error);
      
      const errorContainer = new ContainerBuilder();
      errorContainer.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`# Error`),
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Unable to fetch user avatar. Please check the user ID or mention and try again.`)
      );
      
      await message.reply({ 
        components: [errorContainer], 
        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral 
      }).catch(() => {});
    }
  }
};