const {
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags,
  ComponentType
} = require("discord.js");

module.exports = {
    name: "serverlist",
    category: "Owner",
    aliases: ["slist"],
    description: "View all servers the bot is in",
    args: false,
    usage: "",
    permission: [],
    owner: true,
    execute: async (message, args, client, prefix) => {
        const serverlist = client.guilds.cache.map((guild) => 
            `**${guild.name}**\n> ID: \`${guild.id}\`\n> Members: ${guild.memberCount.toLocaleString()}`
        );
        
        const itemsPerPage = 10;
        const totalPages = Math.ceil(serverlist.length / itemsPerPage);
        let currentPage = 0;

        const generatePageContainer = async (page, isDisabled = false) => {
            const start = page * itemsPerPage;
            const end = Math.min(start + itemsPerPage, serverlist.length);
            const slice = serverlist.slice(start, end);

            const container = new ContainerBuilder();
            
            // Header
            container.addTextDisplayComponents(
                new TextDisplayBuilder().setContent(
                    `## <:warn:1515039763382403296> Server List\n` +
                    `-# Page ${page + 1}/${totalPages} | Total: ${client.guilds.cache.size} servers\n\n` +
                    `${slice.join('\n\n')}`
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
            
            // Footer
            container.addSeparatorComponents(
                new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
            );
            container.addTextDisplayComponents(
                new TextDisplayBuilder().setContent(`-# Requested by ${message.author.username}`)
            );
            
            return container;
        };

        // If only one page, send without collector
        if (totalPages <= 1) {
            const container = await generatePageContainer(0, false);
            return message.channel.send({ components: [container], flags: MessageFlags.IsComponentsV2 });
        }

        // Send with navigation
        const container = await generatePageContainer(currentPage, false);
        const msg = await message.channel.send({ components: [container], flags: MessageFlags.IsComponentsV2 });

        const collector = msg.createMessageComponentCollector({
            filter: (i) => {
                if (i.user.id === message.author.id) return true;
                i.reply({
                    content: `<:kross:1490047587401728182> Only **${message.author.username}** can use this menu.`,
                    flags: MessageFlags.Ephemeral
                });
                return false;
            },
            time: 300000,
            componentType: ComponentType.Button
        });

        collector.on('collect', async (interaction) => {
            if (interaction.customId === 'close') {
                await msg.delete().catch(() => {});
                collector.stop();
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
            try {
                const disabledContainer = await generatePageContainer(currentPage, true);
                await msg.edit({ components: [disabledContainer], flags: MessageFlags.IsComponentsV2 });
            } catch (err) {}
        });
    }
};