const {
  ContainerBuilder,
  TextDisplayBuilder,
  MessageFlags
} = require("discord.js");
const { maintainAutoplayQueue, updateAutoplayContext } = require("../../utils/functions");

module.exports = {
  voteOnly: true,
    name: "autoplay",
    aliases: ["ap"],
    category: "Config",
    description: "Toggle music autoplay",
    args: false,
    usage: "",
    userPrams: [],
    cooldown: 4,
    botPrams: ['EmbedLinks'],
    owner: false,
    player: true,
    inVoiceChannel: true,
    sameVoiceChannel: true,
    execute: async (message, args, client, prefix) => {
        const player = client.manager.players.get(message.guild.id);
        
        if (!player) {
            const container = new ContainerBuilder();
            container.addTextDisplayComponents(
                new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> No song/s currently playing within this guild.`)
            );
            return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
        }

        const currentAutoplay = player.data.get("autoplay");
        let newAutoplay = !currentAutoplay;

        if (args.length > 0) {
            const option = args[0].toLowerCase();
            if (option === "on") {
                newAutoplay = true;
            } else if (option === "off") {
                newAutoplay = false;
            }
        }

        if (currentAutoplay === newAutoplay) {
            const container = new ContainerBuilder();
            container.addTextDisplayComponents(
                new TextDisplayBuilder().setContent(`<:tikk:1490047533035294800> Autoplay is already **${newAutoplay ? 'enabled' : 'disabled'}**`)
            );
            return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
        }

        player.data.set("autoplay", newAutoplay);

        // If enabling autoplay, set up the autoplay system data
        if (newAutoplay) {
            const currentTrack = player.queue.current;
            if (currentTrack) {
                updateAutoplayContext(player, currentTrack, currentTrack.requester || message.author);
                
                // Store the requester for autoplay function
                player.data.set("requester", currentTrack.requester || message.author);
                await maintainAutoplayQueue(player, client, {
                    currentTrack,
                    requester: currentTrack.requester || message.author,
                    startPlayback: false
                });
                
                console.log(`✅ Autoplay enabled for: ${currentTrack.title} by ${currentTrack.author}`);
            }
        } else {
            // Clear autoplay data when disabled
            player.data.delete("autoplaySystem");
            player.data.delete("playHistory");
            player.data.delete("artistCooldown");
            player.data.delete("autoplayMaintaining");
            console.log(`❌ Autoplay disabled`);
        }

        const container = new ContainerBuilder();
        container.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`<:tikk:1490047533035294800> Autoplay has been **${newAutoplay ? 'enabled' : 'disabled'}**`)
        );

        return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
    },
};
