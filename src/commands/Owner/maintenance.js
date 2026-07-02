const {
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  MessageFlags
} = require('discord.js');
const Maintenance = require('../../models/maintenance');

module.exports = {
    name: 'maintenance',
    category: 'Owner',
    aliases: ["mt"],
    description: 'Toggle maintenance mode for the bot.',
    usage: '[on/off] [reason]',
    args: true,
    owner: true,
    async execute(message, args, client) {
        const allowedUsers = require('../../config.js').ownerID;

        if (!allowedUsers.includes(message.author.id)) {
            const container = new ContainerBuilder();
            container.addTextDisplayComponents(
                new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> You do not have permission to use this command.`)
            );
            return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
        }

        const action = args[0].toLowerCase();
        const reason = args.slice(1).join(' ') || 'No reason provided';

        if (action !== 'on' && action !== 'off') {
            const container = new ContainerBuilder();
            container.addTextDisplayComponents(
                new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Please specify \`on\` or \`off\` to toggle maintenance mode.`)
            );
            return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
        }

        let maintenance = await Maintenance.findOne();
        if (!maintenance) {
            maintenance = await Maintenance.create({
                isActive: false,
                reason: null,
                updatedBy: null
            });
        }

        if (action === 'on') {
            if (maintenance.isActive) {
                const container = new ContainerBuilder();
                container.addTextDisplayComponents(
                    new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> The bot is already in maintenance mode.`)
                );
                return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
            }

            await maintenance.update({
                isActive: true,
                reason: reason,
                updatedBy: message.author.id
            });

            const container = new ContainerBuilder();
            container.addTextDisplayComponents(
                new TextDisplayBuilder().setContent(
                    `## <:warn:1515039763382403296> Maintenance Mode Enabled\n\n` +
                    `Maintenance mode has been enabled.\n**Reason:** ${reason}`
                )
            );
            container.addSeparatorComponents(
                new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
            );
            container.addTextDisplayComponents(
                new TextDisplayBuilder().setContent(`-# Requested by ${message.author.username}`)
            );
            return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
        } else {
            if (!maintenance.isActive) {
                const container = new ContainerBuilder();
                container.addTextDisplayComponents(
                    new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> The bot is not in maintenance mode.`)
                );
                return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
            }

            await maintenance.update({
                isActive: false,
                reason: null,
                updatedBy: message.author.id
            });

            const container = new ContainerBuilder();
            container.addTextDisplayComponents(
                new TextDisplayBuilder().setContent(
                    `<:tikk:1490047533035294800> Maintenance mode has been **disabled**.`
                )
            );
            container.addSeparatorComponents(
                new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
            );
            container.addTextDisplayComponents(
                new TextDisplayBuilder().setContent(`-# Requested by ${message.author.username}`)
            );
            return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
        }
    }
};