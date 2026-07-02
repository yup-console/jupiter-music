const {
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  ActionRowBuilder,
  MessageFlags,
  ComponentType
} = require('discord.js');
const db = require('../../models/prefix');

const categories = {
  config: {
    name: 'Config',
    emoji: '<:Setting:1510589872442835066>',
    commands: {
      '247': 'Toggle 24/7 mode',
      'autoplay': 'Toggle autoplay mode',
      'config': 'Display server configuration visually',
      'ignore': 'Ignore or unignore a channel from bot commands',
      'setprefix': 'Set, view or reset the server prefix',
      'userprefix': 'Set your own custom prefix that overrides the server prefix',
      'setup': 'Create or delete music setup channels'
    }
  },
  customisation: {
    name: 'Customisation',
    emoji: '<:Custom:1510590526418849823>',
    commands: {
      'setpfp': 'Change bot server avatar',
      'setbanner': 'Change bot server banner',
      'resetpfp': 'Reset bot server avatar',
      'resetbanner': 'Reset bot server banner'
    }
  },
  favourite: {
    name: 'Favourite',
    emoji: '<:favourite:1489342493681123428>',
    commands: {
      'like': 'Like current playing song',
      'playliked': 'Play all liked songs',
      'clearlikes': 'Clear all liked songs',
      'showliked': 'Show all liked songs',
      'dislike': 'Dislike current playing song'
    }
  },
  filters: {
    name: 'Filters',
    emoji: '<:filterr:1510590693368922302>',
    commands: {
      'filters': 'Manage audio filters for your music',
      'filters clearall': 'Clear all the filters at once'
    }
  },
  fun: {
    name: 'Fun',
    emoji: '<:Games:1510595598448066623>',
    commands: {
      'bite': 'Bite someone playfully',
      'blush': 'Express embarrassment',
      'cry': 'Show sadness',
      'cuddle': 'Cuddle with someone',
      'hug': 'Give a warm hug',
      'kill': 'Dramatic elimination',
      'kiss': 'Show affection',
      'pat': 'Pat someone gently',
      'poke': 'Poke to get attention',
      'punch': 'Playful punch',
      'slap': 'Slap someone lightly',
      'tickle': 'Tickle attack',
      'wink': 'Playful wink'
    }
  },
  general: {
    name: 'General',
    emoji: '<:generall:1510595669407170671>',
    commands: {
      'help': 'Show all available commands',
      'ping': 'Check bot response time',
      'uptime': 'See how long bot has been running',
      'profile': 'View user profile and stats',
      'afk': 'Set yourself as away from keyboard',
      'invite': 'Get bot invite link',
      'vote': 'Vote for the bot',
      'support': 'Join support server',
      'report': 'Report a bug to developers',
      'clean': 'Delete the bots own messages',
      'chat': 'Chat with Jupiter to find and play music naturally'
    }
  },
  music: {
    name: 'Music',
    emoji: '<:Blue_Music:1489341770419667169>',
    commands: {
      'join': 'Joins a voice channel',
      'disconnect': 'Disconnects from a voice channel',
      'play': 'Play a song from YouTube or Spotify',
      'pause': 'Pause the current playback',
      'resume': 'Resume the paused music',
      'skip': 'Skip to the next song',
      'musicinvite': 'Invite a friend to listen music',
      'nightmode': 'Toggle latenight auto volume reduce',
      'sessionlock': 'Locks the current music session',
      'smartshuffle': 'Smartly shuffle queue by similar tracks',
      'stop': 'Stop music and clear queue',
      'queue': 'View the music queue',
      'nowplaying': 'Show currently playing song',
      'loop': 'Loop current song or queue',
      'shuffle': 'Randomize the queue order',
      'volume': 'Adjust volume (0-150)',
      'move': 'Rearrange songs in queue',
      'remove': 'Remove a song from queue',
      'clearqueue': 'Clear entire queue',
      'grab': 'Send current song to your DM',
      'search': 'Search and select a song',
      'replay': 'Replay current song',
      'removedupes': 'Remove duplicate songs',
      'history': 'Show previously played songs in the server',
      'similar': 'Get lyrics of the current or a specific song',
      'lyrics': 'Find and play songs similar to the current track',
      'handoff': 'Sends you a direct link and QR code to continue playing on another device'
    }
  },
  playlist: {
    name: 'Playlist',
    emoji: '<:pompi_playlistt:1510596362834804808>',
    commands: {
      'pl create': 'Create a new playlist',
      'pl add': 'Add current track/queue/song_name to playlist',
      'pl play': 'Load and play a playlist',
      'pl rename': 'Rename a playlist',
      'pl list': 'Show all your playlists',
      'pl view': 'View you playlist songs',
      'pl remove': 'Remove a song from playlist',
      'pl delete': 'Delete a playlist',
      'pl clear': 'Clears all the songs from playlist'
    }
  },
  social: {
    name: 'Social',
    emoji: '<a:socials:1510596489989066902>',
    commands: {
      'avatar': 'View user avatar',
      'banner': 'View user banner',
      'setbio': 'Set your profile bio',
      'profile': 'View user profile',
      'sicon': 'View server icon',
      'sbanner': 'View server banner',
      'leaderboard': 'Displays a weekly server music summary'
    }
  }
};

function createHelpContainer(prefix, userId, categoryKey = null) {
  if (!prefix) prefix = "&";

  const container = new ContainerBuilder();

  if (!categoryKey) {
    // HOME PAGE
    container
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`## <a:stars_star:1489096333859098706> Jupiter Help Menu`)
      )
      .addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small))
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`> <a:starr3:1493246372130979930> Hey <@${userId}>! All my commands are ready for you~\n> <:dots:1493247877475209296> **My prefix for this server is:** \`${prefix}\``)
      )
      .addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small))
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent('-# <:Apple_Music:1489206359286354040> Apple Music · <:Soundcloud:1489206294446346301> SoundCloud · <:Youtube:1489218806927724627> YouTube · <:Spotify:1489206236217086044> Spotify')
      )
      .addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small))
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`-# Use the dropdown below to explore commands by category`)
      )
      .addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small))
      // ✅ Powered by text - dropdown ke UPER (yahan pe)
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`-# <:kerit_cloud:1514956851849203772> Powered by **[Kerit Cloud](https://kerit.cloud)**`)
      );
      
  } else {
    // CATEGORY PAGE - no powered by text
    const category = categories[categoryKey];
    if (!category) return container;

    const count = Object.keys(category.commands).length;

    container
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`# ${category.emoji} ${category.name} Commands`)
      )
      .addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small));

    const commandList = Object.entries(category.commands)
      .map(([cmd, desc]) => `> \`${cmd}\` - ${desc}`)
      .join('\n');

    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(commandList)
    );

    container.addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small));
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`**Total:** \`${count}\` commands`)
    );
    
    container.addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small));
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`-# Use the dropdown below to explore commands by category`)
    );
  }

  return container;
}

function createSelectMenu(current = null) {
  const menu = new StringSelectMenuBuilder()
    .setCustomId('help_category_select')
    .setPlaceholder('Select a category');

  menu.addOptions({
    label: 'Home',
    description: 'Return to main help page',
    value: 'home',
    default: current === null
  });

  const categoryOrder = ['config', 'customisation', 'favourite', 'filters', 'fun', 'general', 'music', 'playlist', 'social'];
  
  for (const key of categoryOrder) {
    const cat = categories[key];
    if (cat) {
      const count = Object.keys(cat.commands).length;
      menu.addOptions({
        label: cat.name,
        description: `${count} commands available`,
        value: key,
        default: current === key
      });
    }
  }

  return new ActionRowBuilder().addComponents(menu);
}

module.exports = {
  name: 'help',
  aliases: ['h'],
  category: 'General',
  cooldown: 5,
  description: 'Show all available commands',
  args: false,
  usage: '',
  userPerms: [],
  botPerms: [],
  owner: false,
  execute: async (message, args, client, prefix) => {
    
    let actualPrefix = prefix;
    
    try {
      const dbPrefix = await db.findOne({ where: { id: message.guildId } });
      if (dbPrefix && dbPrefix.prefix) {
        actualPrefix = dbPrefix.prefix;
      }
    } catch (error) {
      console.error('Error fetching prefix from DB:', error);
    }

    const container = createHelpContainer(actualPrefix, message.author.id, null);
    const row = createSelectMenu(null);
    container.addActionRowComponents(row);

    const msg = await message.channel.send({
      components: [container],
      flags: MessageFlags.IsComponentsV2
    });

    const collector = msg.createMessageComponentCollector({
      componentType: ComponentType.StringSelect,
      time: 300000
    });

    collector.on('collect', async (i) => {
      if (i.user.id !== message.author.id) {
        return i.reply({
          content: `<:kross:1490047587401728182> Only ${message.author.username} can use this menu!`,
          flags: MessageFlags.Ephemeral
        });
      }

      const selected = i.values[0];
      const categoryKey = selected === 'home' ? null : selected;

      const newContainer = createHelpContainer(actualPrefix, message.author.id, categoryKey);
      const newRow = createSelectMenu(categoryKey);
      newContainer.addActionRowComponents(newRow);

      await i.update({
        components: [newContainer],
        flags: MessageFlags.IsComponentsV2
      });
    });

    collector.on('end', async () => {
      const disabled = new StringSelectMenuBuilder()
        .setCustomId('expired')
        .setPlaceholder('⌛ Menu Expired')
        .setDisabled(true)
        .addOptions({ label: 'Expired', value: 'x' });

      const disabledRow = new ActionRowBuilder().addComponents(disabled);
      const finalContainer = createHelpContainer(actualPrefix, message.author.id, null);
      finalContainer.addActionRowComponents(disabledRow);

      await msg.edit({
        components: [finalContainer],
        flags: MessageFlags.IsComponentsV2
      });
    });
  }
};