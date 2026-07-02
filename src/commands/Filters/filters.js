const {
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  MessageFlags,
  ComponentType
} = require("discord.js");

// Filter definitions
const FILTERS = {
  '8d': {
    name: '8D',
    description: '8D surround audio effect that makes music feel like it\'s moving around you',
    playerMethod: 'set8D',
    playerProp: '_8d'
  },
  bass: {
    name: 'Bass Boost',
    description: 'Enhances low frequencies for deep, powerful bass',
    playerMethod: 'setBass',
    playerProp: 'bass'
  },
  dance: {
    name: 'Dance',
    description: 'Energetic filter perfect for dancing and party vibes',
    playerMethod: 'setDance',
    playerProp: 'dance'
  },
  darthvader: {
    name: 'Darth Vader',
    description: 'Dark, deep voice effect inspired by the Sith Lord',
    playerMethod: 'setDarth',
    playerProp: 'darth'
  },
  electronic: {
    name: 'Electronic',
    description: 'Electronic music enhancement with crisp highs and punchy mids',
    playerMethod: 'setElectronic',
    playerProp: 'electronic'
  },
  lofi: {
    name: 'Lo-Fi',
    description: 'Chill lo-fi hip hop vibe with vinyl crackle and warmth',
    playerMethod: 'setlofi',
    playerProp: 'lofi'
  },
  nightcore: {
    name: 'Nightcore',
    description: 'Speeds up pitch and tempo for an energetic, anime-style sound',
    playerMethod: 'setNightCore',
    playerProp: 'nightcore'
  },
  party: {
    name: 'Party',
    description: 'High-energy filter for party atmospheres',
    playerMethod: 'setParty',
    playerProp: 'party'
  },
  pop: {
    name: 'Pop',
    description: 'Pop music enhancement with balanced frequencies',
    playerMethod: 'setPop',
    playerProp: 'pop'
  },
  radio: {
    name: 'Radio',
    description: 'Classic radio effect with vintage warmth',
    playerMethod: 'setRadio',
    playerProp: 'radio'
  },
  rock: {
    name: 'Rock',
    description: 'Rock music enhancement with gritty mids and punchy bass',
    playerMethod: 'setRock',
    playerProp: 'rock'
  },
  slowreverb: {
    name: 'Slow Reverb',
    description: 'Slows down music with lush reverb for a dreamy atmosphere',
    playerMethod: 'setSlow',
    playerProp: 'slow'
  },
  treblebass: {
    name: 'Treble & Bass',
    description: 'Balanced treble and bass boost for enhanced clarity and power',
    playerMethod: 'setTreblebass',
    playerProp: 'treblebass'
  },
  vaporwave: {
    name: 'Vaporwave',
    description: 'Retro vaporwave effect with pitched-down, slowed vibes',
    playerMethod: 'setVaporwave',
    playerProp: 'vaporwave'
  }
};

const filterKeys = Object.keys(FILTERS);

module.exports = {
  name: 'filters',
  category: 'Filters',
  aliases: ['filter', 'fx'],
  cooldown: 5,
  description: 'Manage audio filters for your music',
  args: false,
  usage: '[filter_name] [on/off] | [clear/remove] [filter_name]',
  userPrams: [],
  botPrams: [],
  owner: false,
  player: true,
  inVoiceChannel: true,
  sameVoiceChannel: true,

  execute: async (message, args, client, prefix) => {
    const player = client.manager.players.get(message.guild.id);

    if (!player || !player.queue.current) {
      const container = new ContainerBuilder();
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> No song is currently playing.`)
      );
      return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
    }

    // Check subcommands
    const subcommand = args[0]?.toLowerCase();
    const filterName = args[1]?.toLowerCase();

    // ---- FILTER CLEAR / REMOVE ----
    if (subcommand === 'clear' || subcommand === 'remove') {
      if (!filterName || !FILTERS[filterName]) {
        const container = new ContainerBuilder();
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            `<:kross:1490047587401728182> Invalid filter name.\n` +
            `Available filters: \`${filterKeys.join('`, `')}\``
          )
        );
        return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
      }

      try {
        const filter = FILTERS[filterName];
        const method = filter.playerMethod;
        await player[method](false);

        const container = new ContainerBuilder();
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`<:tikk:1490047533035294800> **${filter.name}** filter has been **removed**.`)
        );
        return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });

      } catch (error) {
        console.error(`Filter remove error (${filterName}):`, error);
        const container = new ContainerBuilder();
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Failed to remove filter.`)
        );
        return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
      }
    }

    // ---- FILTER CLEAR ALL / RESET ----
    if (subcommand === 'clearall' || subcommand === 'reset' || subcommand === 'clear-all') {
      try {
        // Disable all filters
        for (const [key, filter] of Object.entries(FILTERS)) {
          try {
            await player[filter.playerMethod](false);
          } catch (e) {}
        }

        const container = new ContainerBuilder();
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`<:tikk:1490047533035294800> All audio filters have been **reset**.`)
        );
        return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });

      } catch (error) {
        console.error('Clear all filters error:', error);
        const container = new ContainerBuilder();
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Failed to clear filters.`)
        );
        return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
      }
    }

    // ---- DIRECT FILTER TOGGLE ----
    if (subcommand && FILTERS[subcommand]) {
      const filter = FILTERS[subcommand];
      const filterKey = subcommand;
      
      try {
        const isEnabled = player[filter.playerProp];
        await player[filter.playerMethod](!isEnabled);

        const statusEmoji = !isEnabled ? '<a:enabled:1507426549681361017>' : '<a:disabled:1507427591932481586>';
        const statusText = !isEnabled ? 'enabled' : 'disabled';

        const container = new ContainerBuilder();
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`${statusEmoji} **${filter.name}** filter has been **${statusText}**.`)
        );
        return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });

      } catch (error) {
        console.error(`Filter toggle error (${filterKey}):`, error);
        // ✅ Better error message
        const container = new ContainerBuilder();
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Failed to toggle **${filter.name}** filter. Please try again.`)
        );
        return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
      }
    }

    // ---- SHOW FILTER LIST / MENU ----
    if (!subcommand || subcommand === 'list' || subcommand === 'menu' || subcommand === 'help') {
      return await showFilterMenu(message, player, client);
    }

    // ---- INVALID COMMAND ----
    const container = new ContainerBuilder();
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `<:kross:1490047587401728182> Invalid usage.\n\n` +
        `**Commands:**\n` +
        `> \`filters\` - Show filter menu\n` +
        `> \`filters <filter>\` - Toggle a filter\n` +
        `> \`filters remove <filter>\` - Remove a filter\n` +
        `> \`filters clearall\` - Remove all filters\n\n` +
        `**Available filters:** \`${filterKeys.join('`, `')}\``
      )
    );
    return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
  }
};

// ---- SHOW FILTER MENU ----
async function showFilterMenu(message, player, client) {
  const container = new ContainerBuilder();

  // Header
  container.addTextDisplayComponents(
    new TextDisplayBuilder().setContent(`## <:filterr:1510590693368922302> Audio Filters`)
  );
  container.addSeparatorComponents(
    new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
  );

  // Active filters info
  const activeFilters = [];
  for (const [key, filter] of Object.entries(FILTERS)) {
    if (player[filter.playerProp]) {
      activeFilters.push(filter.name);
    }
  }

  let activeText = activeFilters.length > 0 
    ? activeFilters.join(', ') 
    : 'No filters active';

  container.addTextDisplayComponents(
    new TextDisplayBuilder().setContent(
      `**Currently Playing**\n> ${player.queue.current.title}\n\n` +
      `**Active Filters**\n> ${activeText}`
    )
  );
  container.addSeparatorComponents(
    new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
  );

  // Filter list
  let filterList = '';
  for (const [key, filter] of Object.entries(FILTERS)) {
    const status = player[filter.playerProp] ? '<a:enabled:1507426549681361017>' : '<a:disabled:1507427591932481586>';
    filterList += `${status} \`${key}\` — ${filter.name}\n`;
  }

  container.addTextDisplayComponents(
    new TextDisplayBuilder().setContent(`**Available Filters**\n${filterList}`)
  );
  container.addSeparatorComponents(
    new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
  );

  // Dropdown menu
  const selectMenu = new StringSelectMenuBuilder()
    .setCustomId('filter_select')
    .setPlaceholder('Select a filter to toggle');

  for (const [key, filter] of Object.entries(FILTERS)) {
    selectMenu.addOptions(
      new StringSelectMenuOptionBuilder()
        .setLabel(`${filter.name}`)
        .setDescription(`${filter.description.slice(0, 60)}${filter.description.length > 60 ? '...' : ''}`)
        .setValue(key)
    );
  }

  // Add clear all option
  selectMenu.addOptions(
    new StringSelectMenuOptionBuilder()
      .setLabel('Clear All Filters')
      .setDescription('Remove all active filters')
      .setValue('_clearall')
  );

  const row = new ActionRowBuilder().addComponents(selectMenu);
  container.addActionRowComponents(row);

  container.addSeparatorComponents(
    new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
  );
  // ✅ Removed prefix wala text
  container.addTextDisplayComponents(
    new TextDisplayBuilder().setContent(
      `-# Use \`filters <filter>\` to toggle directly\n` +
      `-# And \`filters remove <filter>\` to remove a filter`
    )
  );
  container.addTextDisplayComponents(
    new TextDisplayBuilder().setContent(`-# Requested by ${message.author.username}`)
  );

  const msg = await message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });

  // Collector for dropdown
  const collector = msg.createMessageComponentCollector({
    filter: (i) => {
      if (i.user.id === message.author.id) return true;
      const errorContainer = new ContainerBuilder();
      errorContainer.addTextDisplayComponents(
        new TextDisplayBuilder().setContent('<:kross:1490047587401728182> Only you can use this menu!')
      );
      i.reply({
        components: [errorContainer],
        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
      });
      return false;
    },
    componentType: ComponentType.StringSelect,
    time: 60000
  });

  collector.on('collect', async (interaction) => {
    const selected = interaction.values[0];

    if (selected === '_clearall') {
      try {
        for (const [key, filter] of Object.entries(FILTERS)) {
          try {
            await player[filter.playerMethod](false);
          } catch (e) {}
        }

        const updatedContainer = await buildUpdatedContainer(message, player, client);
        await interaction.update({ components: [updatedContainer], flags: MessageFlags.IsComponentsV2 });
        collector.stop();
        return;
      } catch (error) {
        const errorContainer = new ContainerBuilder();
        errorContainer.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Failed to clear filters.`)
        );
        await interaction.update({ components: [errorContainer], flags: MessageFlags.IsComponentsV2 });
        return;
      }
    }

    const filter = FILTERS[selected];
    if (!filter) {
      await interaction.reply({
        content: '<:kross:1490047587401728182> Invalid filter.',
        flags: MessageFlags.Ephemeral
      });
      return;
    }

    try {
      const isEnabled = player[filter.playerProp];
      await player[filter.playerMethod](!isEnabled);

      const updatedContainer = await buildUpdatedContainer(message, player, client);
      await interaction.update({ components: [updatedContainer], flags: MessageFlags.IsComponentsV2 });

    } catch (error) {
      console.error('Dropdown filter error:', error);
      const errorContainer = new ContainerBuilder();
      errorContainer.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> Failed to toggle **${filter.name}**. Please try again.`)
      );
      await interaction.update({ components: [errorContainer], flags: MessageFlags.IsComponentsV2 });
    }
  });

  collector.on('end', async () => {
    try {
      const expiredContainer = await buildUpdatedContainer(message, player, client, true);
      await msg.edit({ components: [expiredContainer], flags: MessageFlags.IsComponentsV2 });
    } catch (err) {}
  });
}

// ---- Helper: Build Updated Container ----
async function buildUpdatedContainer(message, player, client, isExpired = false) {
  const container = new ContainerBuilder();

  container.addTextDisplayComponents(
    new TextDisplayBuilder().setContent(`## <:filterr:1510590693368922302> Audio Filters`)
  );
  container.addSeparatorComponents(
    new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
  );

  const activeFilters = [];
  for (const [key, filter] of Object.entries(FILTERS)) {
    if (player[filter.playerProp]) {
      activeFilters.push(filter.name);
    }
  }

  let activeText = activeFilters.length > 0 
    ? activeFilters.join(', ') 
    : 'No filters active';

  container.addTextDisplayComponents(
    new TextDisplayBuilder().setContent(
      `**Currently Playing**\n> ${player.queue.current.title}\n\n` +
      `**Active Filters**\n> ${activeText}`
    )
  );
  container.addSeparatorComponents(
    new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
  );

  let filterList = '';
  for (const [key, filter] of Object.entries(FILTERS)) {
    const status = player[filter.playerProp] ? '<a:enabled:1507426549681361017>' : '<a:disabled:1507427591932481586>';
    filterList += `${status} \`${key}\` — ${filter.name}\n`;
  }

  container.addTextDisplayComponents(
    new TextDisplayBuilder().setContent(`**Available Filters**\n${filterList}`)
  );
  container.addSeparatorComponents(
    new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
  );

  // Dropdown (disabled if expired)
  const selectMenu = new StringSelectMenuBuilder()
    .setCustomId('filter_select')
    .setPlaceholder(isExpired ? '⌛ Menu Expired' : 'Select a filter to toggle')
    .setDisabled(isExpired);

  for (const [key, filter] of Object.entries(FILTERS)) {
    selectMenu.addOptions(
      new StringSelectMenuOptionBuilder()
        .setLabel(`${filter.name}`)
        .setDescription(`${filter.description.slice(0, 60)}${filter.description.length > 60 ? '...' : ''}`)
        .setValue(key)
    );
  }

  selectMenu.addOptions(
    new StringSelectMenuOptionBuilder()
      .setLabel('Clear All Filters')
      .setDescription('Remove all active filters')
      .setValue('_clearall')
  );

  const row = new ActionRowBuilder().addComponents(selectMenu);
  container.addActionRowComponents(row);

  container.addSeparatorComponents(
    new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
  );
  container.addTextDisplayComponents(
    new TextDisplayBuilder().setContent(
      `-# Use \`filters <filter>\` to toggle directly\n` +
      `-# And \`filters remove <filter>\` to remove a filter`
    )
  );
  container.addTextDisplayComponents(
    new TextDisplayBuilder().setContent(`-# Requested by ${message.author.username}`)
  );

  return container;
}