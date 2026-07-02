
module.exports = {
    name: "playerException",
    run: async (client, player, reason) => {
        const util = require('util');
        client.logger.log(`Player Get exception ${util.inspect(reason)}`, "error");
        const guild = client.guilds.cache.get(player.guildId);
        if(!guild) return;
        await player.destroy(guild);
    }
};