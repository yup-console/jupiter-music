const { ContainerBuilder, TextDisplayBuilder, SeparatorBuilder, SeparatorSpacingSize, ActionRowBuilder, StringSelectMenuBuilder, StringSelectMenuOptionBuilder, SectionBuilder, ThumbnailBuilder, MessageFlags } = require('discord.js');
const os = require('os');
const process = require('process');

module.exports = {
  name: 'stats',
  category: 'General',
  aliases: ['st', 'bi', 'status', 'botinfo'],
  cooldown: 5,
  description: 'Displays comprehensive bot statistics',
  args: false,
  usage: '',
  userPerms: [],
  botPerms: [],
  owner: false,
  execute: async (message, args, client, prefix) => {
    
    // Create dropdown menu
    const viewSelect = new StringSelectMenuBuilder()
      .setCustomId('stats_view')
      .setPlaceholder('Select information to view')
      .addOptions([
        new StringSelectMenuOptionBuilder().setLabel('Bot Info').setDescription('View bot statistics').setValue('bot'),
        new StringSelectMenuOptionBuilder().setLabel('System Info').setDescription('View system information').setValue('system'),
        new StringSelectMenuOptionBuilder().setLabel('Lavalink Info').setDescription('View Lavalink nodes status').setValue('lavalink'),
        new StringSelectMenuOptionBuilder().setLabel('Team Info').setDescription('View development team').setValue('team')
      ]);
    
    const selectRow = new ActionRowBuilder().addComponents(viewSelect);
    
    let currentView = 'bot';
    
    // Function to create container based on view
    const createContainer = async (viewType, isExpired = false) => {
      const container = new ContainerBuilder();
      
      // Add Section with bot avatar as thumbnail
      const section = new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`# ${client.user.username} Statistics`),
          new TextDisplayBuilder().setContent(`-# Your Personal Music Companion~`)
        )
        .setThumbnailAccessory(
          new ThumbnailBuilder().setURL(client.user.displayAvatarURL({ dynamic: true, size: 128 }))
        );
      
      container.addSectionComponents(section);
      container.addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
      );
      
      if (viewType === 'bot') {
        const serverCount = client.guilds.cache.size;
        const totalMembers = client.guilds.cache.reduce((acc, guild) => acc + guild.memberCount, 150000);
        const channels = client.channels.cache.size;
        const shardCount = client.ws?.shards?.size || 1;
        const uptimeTimestamp = Math.floor((Date.now() - client.uptime) / 1000);
        
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`<:bot_astroz:1515052942376304806> **Bot Information**\n> **Servers** — ${serverCount.toLocaleString()}\n> **Users** — ${totalMembers.toLocaleString()}\n> **Channels** — ${channels.toLocaleString()}\n> **Shards** — ${shardCount}\n> **Ping** — ${client.ws.ping}ms\n> **Uptime** — <t:${uptimeTimestamp}:R>`)
        );
        
      } else if (viewType === 'system') {
        const memoryUsage = process.memoryUsage();
        const totalMemory = os.totalmem();
        const freeMemory = os.freemem();
        const usedMemory = totalMemory - freeMemory;
        const memoryPercent = (usedMemory / totalMemory * 100).toFixed(1);
        
        const cpus = os.cpus();
        const cpuModel = cpus && cpus.length > 0 ? cpus[0].model.trim() : 'Unknown CPU';
        const cpuCores = cpus ? cpus.length : 0;
        
        // Better CPU usage calculation
        const cpuUsage = process.cpuUsage();
        const cpuUsagePercent = ((cpuUsage.user + cpuUsage.system) / (cpuCores * 1e6)) * 100;
        const cpuPercent = cpuUsagePercent.toFixed(1);
        
        let discordJSVersion = 'Unknown';
        try {
          discordJSVersion = require('discord.js').version;
        } catch (e) {}
        
        // All system info in single block - no extra separators
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            `<:stats:1515052868841766992> **Hardware**\n> **CPU** — ${cpuModel}\n> **Cores** — ${cpuCores}\n> **CPU Usage** — ${cpuPercent}%\n> **Platform** — ${os.platform()} ${os.arch()}\n\n` +
            `<:stats:1515052868841766992> **Memory**\n> **Total RAM** — ${(totalMemory / 1024 / 1024 / 1024).toFixed(2)} GB\n> **Used RAM** — ${(usedMemory / 1024 / 1024 / 1024).toFixed(2)} GB (${memoryPercent}%)\n> **Free RAM** — ${(freeMemory / 1024 / 1024 / 1024).toFixed(2)} GB\n> **Heap Used** — ${(memoryUsage.heapUsed / 1024 / 1024).toFixed(2)} MB\n> **Heap Total** — ${(memoryUsage.heapTotal / 1024 / 1024).toFixed(2)} MB\n\n` +
            `<:stats:1515052868841766992> **Versions**\n> **Node.js** — ${process.version}\n> **Discord.js** — v${discordJSVersion}`
          )
        );
        
      } else if (viewType === 'lavalink') {
        const nodes = client.manager ? [...client.manager.shoukaku.nodes.values()] : [];
        
        if (nodes.length === 0) {
          container.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`No Lavalink nodes are currently configured.`)
          );
        } else {
          for (const node of nodes) {
            const identifier = node.options?.identifier || "<:lavalink:1515053067823878365> Node";
            const players = node.stats?.players || 0;
            const playingPlayers = node.stats?.playingPlayers || 0;
            const uptime = node.stats?.uptime ? formatTime(node.stats.uptime) : 'Unknown';
            const reservableMem = node.stats?.memory?.reservable ? (node.stats.memory.reservable / 1024 / 1024).toFixed(0) : 0;
            const usedMem = node.stats?.memory?.used ? (node.stats.memory.used / 1024 / 1024).toFixed(0) : 0;
            const cpuCores = node.stats?.cpu?.cores || 0;
            const systemLoad = node.stats?.cpu?.systemLoad ? (node.stats.cpu.systemLoad * 100).toFixed(2) : 0;
            const lavalinkLoad = node.stats?.cpu?.lavalinkLoad ? (node.stats.cpu.lavalinkLoad * 100).toFixed(2) : 0;
            
            // Fix: Get actual connection state
            let state = 'Disconnected';
            if (node.state === 1) state = 'Connected';
            else if (node.state === 0) state = 'Disconnected';
            else if (node.state === 2) state = 'Disconnected';
            
            container.addTextDisplayComponents(
              new TextDisplayBuilder().setContent(`**${identifier}**\n> **Status** — ${state}\n> **Players** — ${players} (${playingPlayers} playing)\n> **Uptime** — ${uptime}\n> **Memory** — ${usedMem}MB / ${reservableMem}MB\n> **CPU** — ${lavalinkLoad}% (Lavalink) | ${systemLoad}% (System)\n> **Cores** — ${cpuCores}`)
            );
          }
        }
        
      } else if (viewType === 'team') {
        const configOwners = require('../../config.js').ownerID;
        const ownerLinks = configOwners.map((id, index) => {
            const names = ['Karan', '! Console..'];
            return `> **[${names[index] || 'Developer'}](https://discord.com/users/${id})** — Main Developer & Owner`;
        }).join('\n');
        
        // Team info - no extra separators
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`<:icon_support_team:1515058295054925904> **Owner & Developer**\n${ownerLinks}\n\n<:icon_support_team:1515058295054925904> **Contributors**\n> **[KEED™](https://discord.com/users/871321517504475157)** — Core Team\n> **[Aizen ?!!](https://discord.com/users/970989037424902184)** — Website Developer\n\n<:icon_support_team:1515058295054925904> **Community**\n> Join our [Support Server](https://discord.gg/F8KT45yxqN) to get help!\n> Join [Kerit Cloud Discord Server](https://discord.gg/keritcloud) for free & premium hosting!`)
        );
      }
      
      // Add separator before footer
      container.addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
      );
      
      // Footer - Powered by Kerit Cloud (replaced requested by)
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`-# <:kerit_cloud:1514956851849203772> Powered by **[Kerit Cloud](https://kerit.cloud)**`)
      );
      
      // Add dropdown menu inside container (disabled if expired)
      if (isExpired) {
        const disabledSelect = new StringSelectMenuBuilder()
          .setCustomId('disabled')
          .setPlaceholder('⌛ Menu Expired')
          .setDisabled(true)
          .addOptions(new StringSelectMenuOptionBuilder().setLabel('Expired').setValue('expired'));
        const disabledRow = new ActionRowBuilder().addComponents(disabledSelect);
        container.addActionRowComponents(disabledRow);
      } else {
        container.addActionRowComponents(selectRow);
      }
      
      return container;
    };
    
    // Send initial message
    const initialContainer = await createContainer(currentView, false);
    
    const msg = await message.reply({
      components: [initialContainer],
      flags: MessageFlags.IsComponentsV2
    });
    
    // Create collector for dropdown menu
    const collector = msg.createMessageComponentCollector({
      filter: (interaction) => {
        if (interaction.user.id === message.author.id) return true;
        const errorContainer = new ContainerBuilder();
        errorContainer.addTextDisplayComponents(
          new TextDisplayBuilder().setContent('<:kross:1490047587401728182> Only the command user can use this menu!')
        );
        interaction.reply({
          components: [errorContainer],
          flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
        });
        return false;
      },
      time: 120000
    });
    
    collector.on('collect', async (interaction) => {
      if (interaction.customId === 'stats_view') {
        currentView = interaction.values[0];
        const newContainer = await createContainer(currentView, false);
        
        await interaction.update({
          components: [newContainer],
          flags: MessageFlags.IsComponentsV2
        });
      }
    });
    
    collector.on('end', async () => {
      try {
        const expiredContainer = await createContainer(currentView, true);
        await msg.edit({
          components: [expiredContainer],
          flags: MessageFlags.IsComponentsV2
        });
      } catch (err) {
        console.log('Stats menu cleanup error:', err.message);
      }
    });
  }
};

// Helper function to format time
function formatTime(ms) {
  const seconds = Math.floor((ms / 1000) % 60);
  const minutes = Math.floor((ms / (1000 * 60)) % 60);
  const hours = Math.floor((ms / (1000 * 60 * 60)) % 24);
  const days = Math.floor(ms / (1000 * 60 * 60 * 24));
  return `${days}d ${hours}h ${minutes}m ${seconds}s`;
}