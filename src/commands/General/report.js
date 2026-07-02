const { ContainerBuilder, TextDisplayBuilder, SeparatorBuilder, SeparatorSpacingSize, ActionRowBuilder, ButtonBuilder, ButtonStyle, SectionBuilder, ThumbnailBuilder, ModalBuilder, TextInputBuilder, TextInputStyle, MessageFlags } = require("discord.js");

module.exports = {
  name: 'report',
  category: 'General',
  aliases: ['bug', 'issue'],
  cooldown: 500,
  description: 'Report a bug or issue with the bot',
  args: false,
  usage: '',
  userPerms: [],
  botPerms: [],
  owner: false,
  execute: async (message, args, client, prefix) => {
    try {
      // Quick report with args
      if (args.length > 0) {
        const reportText = args.join(' ');
        if (reportText.length < 10) {
          const errorContainer = new ContainerBuilder();
          errorContainer.addTextDisplayComponents(new TextDisplayBuilder().setContent('<:kross:1490047587401728182> Please provide more details (minimum 10 characters).'));
          return message.reply({ components: [errorContainer], flags: MessageFlags.IsComponentsV2 });
        }
        await handleQuickReport(message, reportText, client);
        return;
      }
      
      // Main container
      const container = new ContainerBuilder();
      
      // Section with bot avatar
      const section = new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`# ${client.user.username} Bug Report`),
          new TextDisplayBuilder().setContent(`> Help improve ${client.user.username} by reporting any bugs or issues you encounter!`)
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(client.user.displayAvatarURL({ dynamic: true, size: 128 })));
      
      container.addSectionComponents(section);
      container.addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small));
      
      // How to report
      container.addTextDisplayComponents(new TextDisplayBuilder().setContent(
        `**How to report:**\n` +
        `> • Click the button below\n` +
        `> • Fill in details about the issue you encountered\n` +
        `> • Submit the form to send your report\n\n` +
        `**Quick report:**\n` +
        `> \`${prefix || '&'}report [description of the bug]\``
      ));
      
      container.addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small));
      container.addTextDisplayComponents(new TextDisplayBuilder().setContent(`-# Requested by ${message.author?.username || 'Unknown'}`));
      
      // Button
      const reportBtn = new ButtonBuilder()
        .setCustomId('report_btn')
        .setLabel('Report a Bug')
        .setEmoji('🐛')
        .setStyle(ButtonStyle.Danger);
      
      const buttonRow = new ActionRowBuilder().addComponents(reportBtn);
      container.addActionRowComponents(buttonRow);
      
      const response = await message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
      
      const collector = response.createMessageComponentCollector({ time: 300000 });
      
      collector.on('collect', async (interaction) => {
        if (interaction.customId === 'report_btn' && interaction.user.id === message.author.id) {
          await showReportModal(interaction, client);
        } else if (interaction.user.id !== message.author.id) {
          const errorContainer = new ContainerBuilder();
          errorContainer.addTextDisplayComponents(new TextDisplayBuilder().setContent('<:kross:1490047587401728182> This button is not for you. Please use the `report` command to submit your own report.'));
          await interaction.reply({ components: [errorContainer], flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral });
        }
      });
      
      collector.on('end', async () => {
        try {
          const disabledBtn = new ButtonBuilder()
            .setCustomId('disabled')
            .setLabel('Report Expired')
            .setEmoji('⌛')
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(true);
          
          const disabledRow = new ActionRowBuilder().addComponents(disabledBtn);
          
          const expiredContainer = new ContainerBuilder();
          const expiredSection = new SectionBuilder()
            .addTextDisplayComponents(
              new TextDisplayBuilder().setContent(`# ${client.user.username} Bug Report`),
              new TextDisplayBuilder().setContent(`> Help improve ${client.user.username} by reporting any bugs or issues you encounter!`)
            )
            .setThumbnailAccessory(new ThumbnailBuilder().setURL(client.user.displayAvatarURL({ dynamic: true, size: 128 })));
          
          expiredContainer.addSectionComponents(expiredSection);
          expiredContainer.addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small));
          expiredContainer.addTextDisplayComponents(new TextDisplayBuilder().setContent(
            `**How to report:**\n` +
            `> • Click the button below\n` +
            `> • Fill in details about the issue you encountered\n` +
            `> • Submit the form to send your report\n\n` +
            `**Quick report:**\n` +
            `> \`${prefix || '!'}report [description of the bug]\``
          ));
          expiredContainer.addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small));
          expiredContainer.addTextDisplayComponents(new TextDisplayBuilder().setContent(`-# Requested by ${message.author?.username || 'Unknown'}`));
          expiredContainer.addActionRowComponents(disabledRow);
          
          await response.edit({ components: [expiredContainer], flags: MessageFlags.IsComponentsV2 });
        } catch (err) {
          console.log('Report menu cleanup error:', err.message);
        }
      });
      
    } catch (error) {
      console.error('Error in report command:', error);
      const errorContainer = new ContainerBuilder();
      errorContainer.addTextDisplayComponents(new TextDisplayBuilder().setContent('<:kross:1490047587401728182> An error occurred while processing your report. Please try again later.'));
      await message.reply({ components: [errorContainer], flags: MessageFlags.IsComponentsV2 }).catch(() => {});
    }
  }
};

// Function to show the report modal
async function showReportModal(interaction, client) {
  try {
    const modal = new ModalBuilder().setCustomId('report_modal').setTitle('Bug Report Form');

    const titleInput = new TextInputBuilder()
      .setCustomId('report_title')
      .setLabel('Title')
      .setPlaceholder('Brief description of the bug')
      .setStyle(TextInputStyle.Short)
      .setMaxLength(100)
      .setRequired(true);
      
    const descriptionInput = new TextInputBuilder()
      .setCustomId('report_description')
      .setLabel('Description')
      .setPlaceholder('Please describe the bug in detail')
      .setStyle(TextInputStyle.Paragraph)
      .setMaxLength(1000)
      .setRequired(true);
      
    const stepsInput = new TextInputBuilder()
      .setCustomId('additional_info')
      .setLabel('Steps to Reproduce')
      .setPlaceholder('List the steps to reproduce this bug')
      .setStyle(TextInputStyle.Paragraph)
      .setMaxLength(1000)
      .setRequired(false);

    modal.addComponents(
      new ActionRowBuilder().addComponents(titleInput),
      new ActionRowBuilder().addComponents(descriptionInput),
      new ActionRowBuilder().addComponents(stepsInput)
    );

    await interaction.showModal(modal);

    const filter = (i) => i.customId === 'report_modal';
    interaction.awaitModalSubmit({ filter, time: 600000 })
      .then(async (modalInteraction) => {
        const title = modalInteraction.fields.getTextInputValue('report_title') || 'No title';
        const description = modalInteraction.fields.getTextInputValue('report_description') || 'No description';
        const steps = modalInteraction.fields.getTextInputValue('additional_info') || 'Not provided';
        const reportId = generateReportId();
        
        const confirmContainer = new ContainerBuilder();
        confirmContainer.addTextDisplayComponents(new TextDisplayBuilder().setContent(
          `# Bug Report Submitted\n` +
          `Thank you for your bug report! Your feedback helps improve the bot.\n` +
          `> **Report ID** — #${reportId}\n` +
          `> **Title** — ${title}`
        ));
        confirmContainer.addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small));
        confirmContainer.addTextDisplayComponents(new TextDisplayBuilder().setContent(`-# Submitted by ${modalInteraction.user?.username || 'Unknown'}`));

        await modalInteraction.reply({ components: [confirmContainer], flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral });
        await sendReportToDevs(modalInteraction.user, { title, description, steps, reportType: 'Bug Report', reportId }, client);
      })
      .catch(error => console.error('Modal interaction error:', error));
      
  } catch (error) {
    console.error('Error showing report modal:', error);
    const errorContainer = new ContainerBuilder();
    errorContainer.addTextDisplayComponents(new TextDisplayBuilder().setContent('<:kross:1490047587401728182> Failed to open the report form. Please try again later.'));
    await interaction.reply({ components: [errorContainer], flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral }).catch(() => {});
  }
}

// Function to handle quick reports
async function handleQuickReport(message, reportText, client) {
  try {
    const reportId = generateReportId();
    
    const confirmContainer = new ContainerBuilder();
    confirmContainer.addTextDisplayComponents(new TextDisplayBuilder().setContent(
      `# Report Submitted\n` +
      `Thank you for your report! Your feedback helps improve the bot.\n` +
      `> **Report ID** — #${reportId}`
    ));
    confirmContainer.addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small));
    confirmContainer.addTextDisplayComponents(new TextDisplayBuilder().setContent(`-# Submitted by ${message.author?.username || 'Unknown'}`));

    await message.reply({ components: [confirmContainer], flags: MessageFlags.IsComponentsV2 });
    await sendReportToDevs(message.author, { 
      title: (reportText.split('\n')[0] || 'Quick Report').substring(0, 100), 
      description: reportText || 'No description', 
      steps: 'Not provided', 
      reportType: 'Quick Report', 
      reportId 
    }, client);
    
  } catch (error) {
    console.error('Error processing quick report:', error);
    const errorContainer = new ContainerBuilder();
    errorContainer.addTextDisplayComponents(new TextDisplayBuilder().setContent('<:kross:1490047587401728182> An error occurred while submitting your report. Please try again later.'));
    await message.reply({ components: [errorContainer], flags: MessageFlags.IsComponentsV2 }).catch(() => {});
  }
}

// Function to send report to developers
async function sendReportToDevs(user, reportInfo, client) {
  try {
    const reportType = reportInfo.reportType || 'Report';
    const reportId = reportInfo.reportId || '000000';
    const title = (reportInfo.title || 'No title').substring(0, 100);
    const description = (reportInfo.description || 'No description').substring(0, 1000);
    const steps = (reportInfo.steps || 'Not provided').substring(0, 1000);
    const userTag = user?.tag || 'Unknown User';
    const userId = user?.id || 'Unknown';
    const timestamp = Math.floor(Date.now() / 1000);
    
    const reportContainer = new ContainerBuilder();
    
    // Pehla TextDisplay
    reportContainer.addTextDisplayComponents(new TextDisplayBuilder().setContent(
      `# ${reportType} #${reportId}\n` +
      `A new ${reportType.toLowerCase()} has been submitted.`
    ));
    
    // Separator
    reportContainer.addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small));
    
    // Doosra TextDisplay - Details
    reportContainer.addTextDisplayComponents(new TextDisplayBuilder().setContent(
      `> **Title** — ${title}\n` +
      `> **Description** — ${description}\n` +
      `> **Steps to Reproduce** — ${steps}`
    ));
    
    // Separator
    reportContainer.addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small));
    
    // Teesra TextDisplay - Reporter
    reportContainer.addTextDisplayComponents(new TextDisplayBuilder().setContent(
      `> **Reporter** — ${userTag} (${userId})\n` +
      `> **Timestamp** — <t:${timestamp}:F>\n` +
      `-# Report ID: ${reportId}`
    ));
    
    // Send to channel
    const channelId = client.config?.bugReportChannel;
    if (channelId) {
      const channel = client.channels.cache.get(channelId);
      if (channel) {
        await channel.send({ components: [reportContainer], flags: MessageFlags.IsComponentsV2, allowedMentions: { parse: [] } });
      }
    }
    
  } catch (error) {
    console.error('Error sending report:', error);
  }
}

// Generate unique report ID
function generateReportId() {
  const timestamp = Date.now().toString(36).substring(4);
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${random}-${timestamp}`;
}