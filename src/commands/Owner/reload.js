const { readdirSync } = require('fs');

module.exports = {
    name: "reload",
    category: "Owner",
    aliases: ["rl"],
    description: "Reload commands and events",
    args: false,
    usage: "[command|events|commands|event <eventName>]",
    permission: [],
    owner: true,
    execute: async (message, args, client, prefix) => {

        try {
            if (!args.length) {
                reloadAllCommands(client);
                reloadAllEvents(client);
                return message.channel.send(`<:tikk:1490047533035294800> Successfully reloaded all commands and events.`);
            }

            const option = args[0].toLowerCase();

            if (option === 'commands') {
                reloadAllCommands(client);
                return message.channel.send(`<:tikk:1490047533035294800> Successfully reloaded all commands.`);
            } else if (option === 'events') {
                reloadAllEvents(client);
                return message.channel.send(`<:tikk:1490047533035294800> Successfully reloaded all events.`);
            } else if (option === 'event') {
                const eventName = args[1];
                if (!eventName) return message.channel.send(`<:kross:1490047587401728182> Please provide an event name.`);
                const success = reloadEvent(client, eventName);
                if (success) {
                    return message.channel.send(`<:tikk:1490047533035294800> Successfully reloaded event \`${eventName}\`.`);
                } else {
                    return message.channel.send(`<:kross:1490047587401728182> Event \`${eventName}\` not found.`);
                }
            } else {
                // reload specific command
                const commandName = option;
                const command = client.commands.get(commandName) || client.commands.find(cmd => cmd.aliases && cmd.aliases.includes(commandName));
                if (!command) return message.channel.send(`<:kross:1490047587401728182> There is no command with name or alias \`${commandName}\`.`);
                
                const fileName = command.fileName || `${command.name}.js`;
                const filePath = `../../commands/${command.category}/${fileName}`;
                const resolvedPath = require.resolve(filePath);
                
                delete require.cache[resolvedPath];
                const newCommand = require(filePath);
                newCommand.fileName = fileName;
                client.commands.set(newCommand.name, newCommand);
                
                return message.channel.send({ content: `<:tikk:1490047533035294800> Successfully reloaded command : \`${newCommand.name}\`` });
            }
        } catch (error) {
            console.error(error);
            return message.channel.send(`<:kross:1490047587401728182> There was an error while reloading:\n\`${error.message}\``);
        }
    }
}

function reloadAllCommands(client) {
    client.commands.clear();
    const categories = readdirSync("./src/commands");
    for (const dir of categories) {
        const commandFiles = readdirSync(`./src/commands/${dir}/`).filter(f => f.endsWith('.js'));
        for (const file of commandFiles) {
            const filePath = `../../commands/${dir}/${file}`;
            const resolvedPath = require.resolve(filePath);
            delete require.cache[resolvedPath];
            const command = require(filePath);
            command.fileName = file;
            client.commands.set(command.name, command);
        }
    }
}

function reloadAllEvents(client) {
    const clientEventFiles = readdirSync("./src/events/Client").filter(f => f.endsWith('.js'));
    const clientEventsNames = new Set();
    for (const file of clientEventFiles) {
        const filePath = `../../events/Client/${file}`;
        const oldEvent = require(filePath);
        if (oldEvent.name) clientEventsNames.add(oldEvent.name);
        delete require.cache[require.resolve(filePath)];
    }
    for (const name of clientEventsNames) {
        client.removeAllListeners(name);
    }
    for (const file of clientEventFiles) {
        const event = require(`../../events/Client/${file}`);
        if (event.name) {
            client.on(event.name, (...args) => event.run(client, ...args));
        }
    }

    if (client.manager && client.manager.shoukaku) {
        const nodeEventFiles = readdirSync("./src/events/Node").filter(f => f.endsWith('.js'));
        const nodeEventsNames = new Set();
        for (const file of nodeEventFiles) {
            const filePath = `../../events/Node/${file}`;
            const oldEvent = require(filePath);
            if (oldEvent.name) nodeEventsNames.add(oldEvent.name);
            delete require.cache[require.resolve(filePath)];
        }
        for (const name of nodeEventsNames) {
            client.manager.shoukaku.removeAllListeners(name);
        }
        for (const file of nodeEventFiles) {
            const event = require(`../../events/Node/${file}`);
            if (event.name) {
                client.manager.shoukaku.on(event.name, (...args) => event.run(client, ...args));
            }
        }
    }

    if (client.manager) {
        const playerEventFiles = readdirSync("./src/events/Players").filter(f => f.endsWith('.js'));
        const playerEventsNames = new Set();
        for (const file of playerEventFiles) {
            const filePath = `../../events/Players/${file}`;
            const oldEvent = require(filePath);
            if (oldEvent.name) playerEventsNames.add(oldEvent.name);
            delete require.cache[require.resolve(filePath)];
        }
        for (const name of playerEventsNames) {
            client.manager.removeAllListeners(name);
        }
        for (const file of playerEventFiles) {
            const event = require(`../../events/Players/${file}`);
            if (event.name) {
                client.manager.on(event.name, (...args) => event.run(client, ...args));
            }
        }
    }
}

function reloadEvent(client, eventName) {
    let reloaded = false;
    const lowerEventName = eventName.toLowerCase();

    // Client events
    const clientEventFiles = readdirSync("./src/events/Client").filter(f => f.endsWith('.js'));
    for (const file of clientEventFiles) {
        const filePath = `../../events/Client/${file}`;
        const oldEvent = require(filePath);
        if (oldEvent.name && oldEvent.name.toLowerCase() === lowerEventName) {
            client.removeAllListeners(oldEvent.name);
            delete require.cache[require.resolve(filePath)];
        }
    }
    for (const file of clientEventFiles) {
        const filePath = `../../events/Client/${file}`;
        const event = require(filePath);
        if (event.name && event.name.toLowerCase() === lowerEventName) {
            client.on(event.name, (...args) => event.run(client, ...args));
            reloaded = true;
        }
    }

    // Node events
    if (client.manager && client.manager.shoukaku) {
        const nodeEventFiles = readdirSync("./src/events/Node").filter(f => f.endsWith('.js'));
        for (const file of nodeEventFiles) {
            const filePath = `../../events/Node/${file}`;
            const oldEvent = require(filePath);
            if (oldEvent.name && oldEvent.name.toLowerCase() === lowerEventName) {
                client.manager.shoukaku.removeAllListeners(oldEvent.name);
                delete require.cache[require.resolve(filePath)];
            }
        }
        for (const file of nodeEventFiles) {
            const filePath = `../../events/Node/${file}`;
            const event = require(filePath);
            if (event.name && event.name.toLowerCase() === lowerEventName) {
                client.manager.shoukaku.on(event.name, (...args) => event.run(client, ...args));
                reloaded = true;
            }
        }
    }

    // Player events
    if (client.manager) {
        const playerEventFiles = readdirSync("./src/events/Players").filter(f => f.endsWith('.js'));
        for (const file of playerEventFiles) {
            const filePath = `../../events/Players/${file}`;
            const oldEvent = require(filePath);
            if (oldEvent.name && oldEvent.name.toLowerCase() === lowerEventName) {
                client.manager.removeAllListeners(oldEvent.name);
                delete require.cache[require.resolve(filePath)];
            }
        }
        for (const file of playerEventFiles) {
            const filePath = `../../events/Players/${file}`;
            const event = require(filePath);
            if (event.name && event.name.toLowerCase() === lowerEventName) {
                client.manager.on(event.name, (...args) => event.run(client, ...args));
                reloaded = true;
            }
        }
    }

    return reloaded;
}