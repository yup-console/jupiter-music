const {
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  SectionBuilder,
  ThumbnailBuilder,
  MessageFlags
} = require('discord.js');
const AFK = require('../../models/afk');
const moment = require('moment');

module.exports = {
    name: 'afk',
    aliases: ['away'],
    description: 'Set your AFK status with an optional reason',
    args: false,
    usage: '[reason]',
    cooldown: 10,
    category: 'General',
    execute: async (message, args, client) => {

        // Get the reason from arguments or use default
        const reason = args.length ? args.join(' ') : 'AFK';

        try {
            // Check if user is already AFK
            const existingAfk = await AFK.findOne({ where: { userId: message.author.id } });

            if (existingAfk) {
                // Update existing AFK record
                await existingAfk.update({
                    reason,
                    timestamp: new Date(),
                    mentionCount: 0
                });

                const container = new ContainerBuilder();
                
                // Heading with bold
                container.addTextDisplayComponents(
                    new TextDisplayBuilder().setContent(`<:tikk:1490047533035294800> **AFK Activated**`)
                );
                
                // Separator after heading
                container.addSeparatorComponents(
                    new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
                );
                
                // Section with user avatar in middle
                const section = new SectionBuilder()
                    .addTextDisplayComponents(
                        new TextDisplayBuilder().setContent(`**${message.author.displayName} You're now away from keyboard**\n**__Reason__:** ${reason}`)
                    )
                    .setThumbnailAccessory(
                        new ThumbnailBuilder().setURL(message.author.displayAvatarURL({ dynamic: true, size: 64 }))
                    );
                
                container.addSectionComponents(section);
                
                // Separator before footer
                container.addSeparatorComponents(
                    new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
                );
                
                // Footer
                container.addTextDisplayComponents(
                    new TextDisplayBuilder().setContent(`-# Requested by ${message.author.username}`)
                );

                return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
            } else {
                // Create new AFK record
                await AFK.create({
                    userId: message.author.id,
                    guildId: message.guild.id,
                    reason,
                    timestamp: new Date(),
                    mentionCount: 0
                });

                const container = new ContainerBuilder();
                
                // Heading with bold
                container.addTextDisplayComponents(
                    new TextDisplayBuilder().setContent(`<:tikk:1490047533035294800> **AFK Activated**`)
                );
                
                // Separator after heading
                container.addSeparatorComponents(
                    new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
                );
                
                // Section with user avatar in middle
                const section = new SectionBuilder()
                    .addTextDisplayComponents(
                        new TextDisplayBuilder().setContent(`**${message.author.displayName} You're now away from keyboard**\n**__Reason__:** ${reason}`)
                    )
                    .setThumbnailAccessory(
                        new ThumbnailBuilder().setURL(message.author.displayAvatarURL({ dynamic: true, size: 64 }))
                    );
                
                container.addSectionComponents(section);
                
                // Separator before footer
                container.addSeparatorComponents(
                    new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
                );
                
                // Footer
                container.addTextDisplayComponents(
                    new TextDisplayBuilder().setContent(`-# Requested by ${message.author.username}`)
                );

                return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
            }
        } catch (error) {
            console.error('Error setting AFK status:', error);
            
            const errorContainer = new ContainerBuilder();
            errorContainer.addTextDisplayComponents(
                new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> There was an error setting your AFK status. Please try again later.`)
            );
            
            return message.reply({ components: [errorContainer], flags: MessageFlags.IsComponentsV2 });
        }
    }
};