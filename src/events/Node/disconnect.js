module.exports = {
    name: "disconnect",
    run: async (client, name, count) => {
        client.logger.log(`Lavalink ${name}: Disconnected. Players affected: ${count}`, "warn");

        if (client.nodeManager) {
            client.nodeManager.startReconnectTimer(name);
        }
    }
};