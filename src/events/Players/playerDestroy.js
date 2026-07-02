const { EmbedBuilder, ButtonBuilder, ButtonStyle, ActionRowBuilder } = require("discord.js");
const db2 = require("../../models/autoreconnect");
const sendLog = require("../../utils/sendLog");
module.exports = {
    name: "playerDestroy",
    run: async (client, player) => {

        let name = client.guilds.cache.get(player.guildId).name;
        const embed2 = new EmbedBuilder()
    .setColor(client.Jupitercolor)
    .setAuthor({name: `Player Destroy` , iconURL: client.user.displayAvatarURL()})
    .setDescription(`**Server Name:** ${name}\n**Server Id:** ${player.guildId}`)
        sendLog(client, embed2, 'playerDelete');
    
        client.logger.log(`Player Destroy in ${name} [ ${player.guildId} ]`, "log");

        const previousMessage = player.data.get('message');
        if (previousMessage && previousMessage.deletable) {
            const Setup = require('../../models/setup');
            const setupData = await Setup.findOne({ where: { guildId: player.guildId } });
            if (setupData && previousMessage.id === setupData.messageId) {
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
                
                await previousMessage.edit({ 
                  embeds: [], 
                  components: [mainContainer], 
                  files: [],
                  flags: MessageFlags.IsComponentsV2 
                }).catch(() => null);
            } else {
                await previousMessage.delete().catch(() => null);
            }
        }

        if (player.data.get("autoplay")) try { player.data.delete("autoplay") } catch (err) { client.logger.log(err.stack ? err.stack : err, "log") };

        let guild = client.guilds.cache.get(player.guild);
        if (!guild) return;
        let channel = guild.channels.cache.get(data.Channel);
        if (!channel) return;
    }

};
