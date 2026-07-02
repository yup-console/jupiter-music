const { ActivityType, EmbedBuilder } = require("discord.js");
const NoPrefixes = require('../../models/noprefix');
const Blacklist = require('../../models/blacklist');
const { Op } = require('sequelize');
const startStatsServer = require('../../api/statsServer');
const axios = require('axios');
const { API_TOKEN } = require('../../utils/voteCheck');

// Add this global variable (needs to be accessible from both files)
global.isReady = false;

module.exports = {
    name: "ready",
    run: async (client) => {
        client.isReady = true;
        client.logger.log(`${client.user.username} online!`, "ready");
        client.logger.log(`Ready on ${client.guilds.cache.size} servers, for a total of ${client.guilds.cache.reduce((a, g) => a + g.memberCount, 0)} users`, "ready");

        // Start the lightweight Express stats API (Pterodactyl port 5005)
        startStatsServer(client, 9056);
        
        // Top.gg Stats Auto-Updater
        const updateStats = async () => {
            try {
                await axios.post(`https://top.gg/api/bots/${client.user.id}/stats`, {
                    server_count: client.guilds.cache.size
                }, {
                    headers: {
                        'Authorization': API_TOKEN
                    }
                });
                console.log("Top.gg stats updated successfully.");
            } catch (err) {
                console.error("Top.gg stats update failed:", err.message);
            }
        };

        updateStats(); // Initial update on startup
        setInterval(updateStats, 30 * 60 * 1000); // And every 30 mins after
        
        let statuses = [`${client.prefix}help`, `${client.prefix}play`];
        setInterval(() => {
            let status = statuses[Math.floor(Math.random() * statuses.length)];
            client.user.setPresence({
                activities: [{ name: status, type: ActivityType.Listening }],
                status: "dnd"
            });
        }, 5000);
        
        // Auto-unblacklist worker
        setInterval(async () => {
            try {
                const expiredBlacklists = await Blacklist.findAll({
                    where: {
                        expiresAt: {
                            [Op.lt]: new Date()
                        },
                        unblacklistDmSent: false
                    }
                });
                
                for (const bl of expiredBlacklists) {
                    try {
                        const user = await client.users.fetch(bl.userId);
                        if (user) {
                            const dmEmbed = new EmbedBuilder()
                                .setColor('#00ff00')
                                .setTitle('Temporary Blacklist Lifted')
                                .setDescription('Your temporary blacklist has expired. You may now use bot commands again.')
                                .setTimestamp();
                            await user.send({ embeds: [dmEmbed] });
                        }
                    } catch (err) {
                        // user might have DMs closed or left all servers
                    }
                    
                    await bl.update({ unblacklistDmSent: true });
                }
            } catch (err) {
                console.error("Auto-unblacklist worker error:", err);
            }
        }, 60 * 1000);
        
        // Booster checking logic
        const supportGuild = client.guilds.cache.get("1221909487472869619");
        if (!supportGuild) return console.log("Guild not found!");
        const role = supportGuild.roles.premiumSubscriberRole;
        if (!role) return console.log("Premium role not found!");
        
        try {
            await supportGuild.members.fetch();
            const boosters = supportGuild.members.cache.filter(member => member.roles.cache.has(role.id));
            console.log(`Found ${boosters.size} boosters.`);
            
            for (const booster of boosters.values()) {
                const existing = await NoPrefixes.findOne({ where: { userId: booster.id } });
                if (!existing) {
                    await NoPrefixes.create({ userId: booster.id });
                    console.log(`Auto NoPrefix given to ${booster.user.tag}`);
                    await client.channels.cache.get("1364788828514287646")?.send(
                        `<:tikk:1490047533035294800> Auto NoPrefix Added to \`${booster.user.tag}\` for \`Already Boosting The Server\``
                    );
                }
            }
        } catch (error) {
            console.error("Error fetching or processing boosters:", error);
        }
        
        console.log("Finished checking boosters.");
        
        // Add delay before enabling guild leave tracking
        setTimeout(() => {
            global.isReady = true;
            console.log('Bot is now ready to track guild leave events');
        }, 10000); // 10-second delay to ensure all guilds are properly cached
    }
};