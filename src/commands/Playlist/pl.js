const {
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  MessageFlags
} = require('discord.js');
const db = require('../../utils/database');
const { escapeMentions, blockMentions } = require('../../utils/mentionGuard');

// ─── Constants ───────────────────────────────────────────────────────
const MAX_PLAYLISTS = 10;
const MAX_NAME_LENGTH = 20;

// ─── Helpers ─────────────────────────────────────────────────────────

/**
 * Build a Components v2 container with a single text line.
 */
function textContainer(content) {
  const container = new ContainerBuilder();
  container.addTextDisplayComponents(
    new TextDisplayBuilder().setContent(content)
  );
  return container;
}

/**
 * Reply with an error container (cross emoji).
 */
function errorReply(message, text) {
  return message.reply({
    components: [textContainer(`<:kross:1490047587401728182> ${text}`)],
    flags: MessageFlags.IsComponentsV2
  });
}

/**
 * Reply with a success container (tick emoji).
 */
function successReply(message, text) {
  return message.reply({
    components: [textContainer(`<:tikk:1490047533035294800> ${text}`)],
    flags: MessageFlags.IsComponentsV2
  });
}

/**
 * Resolve a playlist by user-relative order number (1, 2, 3...) or case-insensitive name.
 * Order numbers correspond to creation order (the order shown in `pl list`).
 * Returns the raw row object or null.
 */
function resolvePlaylist(userId, query) {
  if (!query) return null;

  // Try as user-relative order number (1-based index in creation order)
  if (/^\d+$/.test(query)) {
    const index = parseInt(query) - 1; // Convert 1-based to 0-based
    if (index >= 0) {
      const allPlaylists = db.prepare('SELECT * FROM playlists WHERE UserId = ? ORDER BY id ASC').all(userId);
      if (index < allPlaylists.length) return allPlaylists[index];
    }
  }

  // Try as case-insensitive name
  return db.prepare('SELECT * FROM playlists WHERE UserId = ? AND PlaylistName = ? COLLATE NOCASE')
    .get(userId, query) || null;
}

/**
 * Format milliseconds into m:ss string.
 */
function formatDuration(ms) {
  const minutes = Math.floor((ms || 0) / 60000);
  const seconds = Math.floor(((ms || 0) % 60000) / 1000);
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

// ─── Prepared statements (lazy-init cache) ───────────────────────────
let _stmts = null;
function stmts() {
  if (!_stmts) {
    _stmts = {
      countPlaylists: db.prepare('SELECT COUNT(*) AS count FROM playlists WHERE UserId = ?'),
      allPlaylists: db.prepare('SELECT * FROM playlists WHERE UserId = ? ORDER BY id ASC'),
      insertPlaylist: db.prepare('INSERT INTO playlists (UserName, UserId, PlaylistName, CreatedOn) VALUES (?, ?, ?, ?)'),
      deletePlaylist: db.prepare('DELETE FROM playlists WHERE id = ?'),
      renamePlaylist: db.prepare('UPDATE playlists SET PlaylistName = ? WHERE id = ?'),
      existsByName: db.prepare('SELECT id FROM playlists WHERE UserId = ? AND PlaylistName = ? COLLATE NOCASE'),

      songsByPlaylist: db.prepare('SELECT * FROM playlist_songs WHERE PlaylistId = ? ORDER BY id ASC'),
      countSongs: db.prepare('SELECT COUNT(*) AS count FROM playlist_songs WHERE PlaylistId = ?'),
      checkSong: db.prepare('SELECT id FROM playlist_songs WHERE PlaylistId = ? AND TrackURL = ?'),
      insertSong: db.prepare('INSERT INTO playlist_songs (PlaylistId, TrackURL, TrackTitle, TrackDuration, AddedBy) VALUES (?, ?, ?, ?, ?)'),
      deleteSong: db.prepare(`
        SELECT ps.*, p.UserId, p.PlaylistName
        FROM playlist_songs ps
        JOIN playlists p ON ps.PlaylistId = p.id
        WHERE ps.id = ? AND p.UserId = ?
      `),
      removeSong: db.prepare('DELETE FROM playlist_songs WHERE id = ?'),
      clearSongs: db.prepare('DELETE FROM playlist_songs WHERE PlaylistId = ?'),
    };
  }
  return _stmts;
}

// ─── Subcommand handlers ─────────────────────────────────────────────

async function handleCreate(message, args) {
  const name = args.slice(1).join(' ').trim();
  if (!name) return errorReply(message, 'Please specify a playlist name.');

  const check = blockMentions(name, 'Playlist name');
  if (check.blocked) {
    return message.reply({
      components: [textContainer(check.error)],
      flags: MessageFlags.IsComponentsV2
    });
  }

  if (name.length > MAX_NAME_LENGTH) {
    return errorReply(message, `Playlist name cannot exceed **${MAX_NAME_LENGTH}** characters.`);
  }

  const safeName = escapeMentions(name);
  const s = stmts();

  if (s.existsByName.get(message.author.id, safeName)) {
    return errorReply(message, `You already have a playlist named **${safeName}**.`);
  }

  const { count } = s.countPlaylists.get(message.author.id);
  if (count >= MAX_PLAYLISTS) {
    return errorReply(message, `You can only create up to **${MAX_PLAYLISTS}** playlists.`);
  }

  s.insertPlaylist.run(message.author.tag, message.author.id, safeName, Math.round(Date.now() / 1000));
  return successReply(message, `Successfully created playlist **${safeName}**.`);
}

async function handleDelete(message, args) {
  const query = args.slice(1).join(' ').trim();
  if (!query) return errorReply(message, 'Please specify a playlist name or ID to delete.');

  const playlist = resolvePlaylist(message.author.id, query);
  if (!playlist) return errorReply(message, 'Could not find a playlist with that name or ID.');

  stmts().deletePlaylist.run(playlist.id);
  return successReply(message, `Successfully deleted playlist **${escapeMentions(playlist.PlaylistName)}**.`);
}

async function handleAdd(message, args, client) {
  const remainingArgs = args.slice(1);
  if (remainingArgs.length === 0) {
    return errorReply(message, 'Usage: `pl add <playlist name/id> [track/queue/song_link]`');
  }

  const s = stmts();

  // Check user has playlists
  const playlists = s.allPlaylists.all(message.author.id);
  if (playlists.length === 0) {
    return errorReply(message, "You don't have any playlists yet. Create one with `pl create <name>`.");
  }

  // Smart playlist resolution: try longest possible name first, shrink until matched
  let playlist = null;
  let trackQuery = '';

  for (let i = remainingArgs.length; i >= 1; i--) {
    const potentialNameOrId = remainingArgs.slice(0, i).join(' ');
    playlist = resolvePlaylist(message.author.id, potentialNameOrId);
    if (playlist) {
      trackQuery = remainingArgs.slice(i).join(' ').trim();
      break;
    }
  }

  // Fallback: if user has exactly one playlist, use it and treat all args as query
  if (!playlist && playlists.length === 1) {
    playlist = playlists[0];
    trackQuery = remainingArgs.join(' ').trim();
  }

  if (!playlist) return errorReply(message, 'Could not find a playlist with that name or ID.');

  // Helper: add the currently playing track to the resolved playlist
  const addCurrentTrack = () => {
    const player = client.manager.players.get(message.guild.id);
    if (!player || !player.queue.current) {
      return errorReply(message, 'No track is currently playing. Please specify a track name, `queue`, or a song URL to add.');
    }

    const currentTrack = player.queue.current;
    const trackUri = currentTrack.uri || currentTrack.url;
    if (!trackUri) return errorReply(message, 'Could not resolve the currently playing track URL.');

    const playlistLabel = escapeMentions(playlist.PlaylistName);

    if (s.checkSong.get(playlist.id, trackUri)) {
      return errorReply(message, `The currently playing track is already in playlist **${playlistLabel}**.`);
    }

    const safeTitle = escapeMentions(currentTrack.title || 'Unknown Title');
    s.insertSong.run(playlist.id, trackUri, safeTitle, currentTrack.length || currentTrack.duration || 0, message.author.id);
    return successReply(message, `Added **${safeTitle}** to playlist **${playlistLabel}**.`);
  };

  // If no track query provided, or the keyword "track" is used, add the currently playing track
  if (!trackQuery || trackQuery.toLowerCase() === 'track') {
    return addCurrentTrack();
  }

  const playlistLabel = escapeMentions(playlist.PlaylistName);

  // ── Case A: Add current queue ──
  if (trackQuery.toLowerCase() === 'queue') {
    const player = client.manager.players.get(message.guild.id);
    if (!player || (!player.queue.current && player.queue.length === 0)) {
      return errorReply(message, 'There is no music currently playing or queued in this server.');
    }

    const tracksToAdd = [];
    if (player.queue.current) tracksToAdd.push(player.queue.current);
    for (let i = 0; i < player.queue.length; i++) tracksToAdd.push(player.queue[i]);

    let addedCount = 0;
    let duplicateCount = 0;

    const addMany = db.transaction((tracks) => {
      for (const track of tracks) {
        const trackUri = track.uri || track.url;
        if (!trackUri) continue;

        if (s.checkSong.get(playlist.id, trackUri)) {
          duplicateCount++;
          continue;
        }

        s.insertSong.run(
          playlist.id,
          trackUri,
          escapeMentions(track.title || 'Unknown Title'),
          track.length || track.duration || 0,
          message.author.id
        );
        addedCount++;
      }
    });

    addMany(tracksToAdd);

    return successReply(message,
      `Added **${addedCount}** track(s) to playlist **${playlistLabel}** (skipped **${duplicateCount}** duplicate(s)).`
    );
  }

  // ── Case B: Search / URL / playlist link ──
  let res;
  try {
    res = await client.manager.search(trackQuery, { requester: message.author });
  } catch (err) {
    return errorReply(message, `Failed to search or load track: ${err.message}`);
  }

  if (!res || !res.tracks || res.tracks.length === 0) {
    return errorReply(message, 'No tracks found for your search.');
  }

  // If result is a collection (playlist/album)
  if (res.type === 'PLAYLIST') {
    let addedCount = 0;
    let duplicateCount = 0;

    const addMany = db.transaction((tracks) => {
      for (const track of tracks) {
        const trackUri = track.uri || track.url;
        if (!trackUri) continue;

        if (s.checkSong.get(playlist.id, trackUri)) {
          duplicateCount++;
          continue;
        }

        s.insertSong.run(
          playlist.id,
          trackUri,
          escapeMentions(track.title || 'Unknown Title'),
          track.length || track.duration || 0,
          message.author.id
        );
        addedCount++;
      }
    });

    addMany(res.tracks);

    const collectionName = escapeMentions(res.playlist?.name || 'Collection');
    return successReply(message,
      `Added **${addedCount}** track(s) from **${collectionName}** to playlist **${playlistLabel}** (skipped **${duplicateCount}** duplicate(s)).`
    );
  }

  // Single track
  const track = res.tracks[0];
  const trackUri = track.uri || track.url;
  if (!trackUri) return errorReply(message, 'Could not resolve track URL.');

  if (s.checkSong.get(playlist.id, trackUri)) {
    return errorReply(message, 'This track is already in your playlist.');
  }

  const safeTitle = escapeMentions(track.title || 'Unknown Title');
  s.insertSong.run(playlist.id, trackUri, safeTitle, track.length || track.duration || 0, message.author.id);

  return successReply(message, `Added **${safeTitle}** to playlist **${playlistLabel}**.`);
}

async function handleRemove(message, args) {
  const remainingArgs = args.slice(1);
  if (remainingArgs.length === 0) {
    return errorReply(message, 'Usage: `pl remove <playlist name/id> <song index/name>`');
  }

  const s = stmts();

  // Resolve playlist the same way as handleAdd: try longest prefix first
  let playlist = null;
  let songQuery = '';

  for (let i = remainingArgs.length; i >= 1; i--) {
    const potentialNameOrId = remainingArgs.slice(0, i).join(' ');
    playlist = resolvePlaylist(message.author.id, potentialNameOrId);
    if (playlist) {
      songQuery = remainingArgs.slice(i).join(' ').trim();
      break;
    }
  }

  if (!playlist) return errorReply(message, 'Could not find a playlist with that name or ID.');

  if (!songQuery) {
    return errorReply(message, 'Please specify the song index or name to remove. Use `pl view <name/id>` to see track numbers.');
  }

  const songs = s.songsByPlaylist.all(playlist.id);
  if (songs.length === 0) {
    return errorReply(message, `Playlist **${escapeMentions(playlist.PlaylistName)}** is empty.`);
  }

  let songToRemove = null;

  // Try as 1-based index number
  if (/^\d+$/.test(songQuery)) {
    const index = parseInt(songQuery) - 1; // Convert 1-based to 0-based
    if (index >= 0 && index < songs.length) {
      songToRemove = songs[index];
    } else {
      return errorReply(message, `Invalid index **${songQuery}**. Playlist has **${songs.length}** track(s). Use \`pl view ${escapeMentions(playlist.PlaylistName)}\` to see track numbers.`);
    }
  } else {
    // Try case-insensitive title match
    const lowerQuery = songQuery.toLowerCase();
    songToRemove = songs.find(song => (song.TrackTitle || '').toLowerCase().includes(lowerQuery));
    if (!songToRemove) {
      return errorReply(message, `No song matching **${escapeMentions(songQuery)}** found in playlist **${escapeMentions(playlist.PlaylistName)}**.`);
    }
  }

  s.removeSong.run(songToRemove.id);
  return successReply(message,
    `Removed **${escapeMentions(songToRemove.TrackTitle)}** from playlist **${escapeMentions(playlist.PlaylistName)}**.`
  );
}

async function handleRename(message, args) {
  const renameArgs = args.slice(1);
  if (renameArgs.length === 0) {
    return errorReply(message, 'Usage: `pl rename <oldname/id> <newname>`');
  }

  // Resolve old playlist by trying splits from right to left
  let oldPlaylist = null;
  let newName = '';

  for (let i = renameArgs.length - 1; i >= 1; i--) {
    const potentialOld = renameArgs.slice(0, i).join(' ');
    oldPlaylist = resolvePlaylist(message.author.id, potentialOld);
    if (oldPlaylist) {
      newName = renameArgs.slice(i).join(' ').trim();
      break;
    }
  }

  if (!oldPlaylist) {
    return errorReply(message, 'Could not find the playlist. Usage: `pl rename <oldname/id> <newname>`');
  }

  if (!newName) {
    return errorReply(message, 'Please specify the new name for your playlist.');
  }

  const check = blockMentions(newName, 'New playlist name');
  if (check.blocked) {
    return message.reply({
      components: [textContainer(check.error)],
      flags: MessageFlags.IsComponentsV2
    });
  }

  if (newName.length > MAX_NAME_LENGTH) {
    return errorReply(message, `Playlist name cannot exceed **${MAX_NAME_LENGTH}** characters.`);
  }

  const safeNewName = escapeMentions(newName);
  const s = stmts();

  if (s.existsByName.get(message.author.id, safeNewName)) {
    return errorReply(message, `You already have a playlist named **${safeNewName}**.`);
  }

  s.renamePlaylist.run(safeNewName, oldPlaylist.id);
  return successReply(message,
    `Renamed playlist **${escapeMentions(oldPlaylist.PlaylistName)}** to **${safeNewName}**.`
  );
}

async function handleList(message) {
  const s = stmts();
  const playlists = s.allPlaylists.all(message.author.id);

  if (playlists.length === 0) {
    return errorReply(message, "You don't have any playlists yet. Create one with `pl create <name>`.");
  }

  const lines = playlists.map((pl, idx) => {
    const { count } = s.countSongs.get(pl.id);
    return `**${idx + 1}.** ${escapeMentions(pl.PlaylistName)} [ID: \`${idx + 1}\`] — \`${count}\` song${count !== 1 ? 's' : ''}`;
  }).join('\n');

  const container = new ContainerBuilder();
  container.addTextDisplayComponents(
    new TextDisplayBuilder().setContent(`# 📋 ${message.author.username}'s Playlists`)
  );
  container.addSeparatorComponents(
    new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
  );
  container.addTextDisplayComponents(
    new TextDisplayBuilder().setContent(lines)
  );
  container.addSeparatorComponents(
    new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
  );
  container.addTextDisplayComponents(
    new TextDisplayBuilder().setContent(`-# Total Playlists: ${playlists.length}`)
  );

  return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
}

async function handleView(message, args) {
  const query = args.slice(1).join(' ').trim();
  if (!query) return errorReply(message, 'Please specify a playlist name or ID to view.');

  const playlist = resolvePlaylist(message.author.id, query);
  if (!playlist) return errorReply(message, 'Could not find a playlist with that name or ID.');

  const songs = stmts().songsByPlaylist.all(playlist.id);
  if (songs.length === 0) {
    return errorReply(message, `Playlist **${escapeMentions(playlist.PlaylistName)}** is currently empty.`);
  }

  const songLines = songs.map((song, idx) => {
    const duration = formatDuration(song.TrackDuration);
    return `**${idx + 1}.** ${escapeMentions(song.TrackTitle || 'Unknown Title')} — \`${duration}\``;
  }).join('\n');

  const container = new ContainerBuilder();
  container.addTextDisplayComponents(
    new TextDisplayBuilder().setContent(`# 📋 Playlist: ${escapeMentions(playlist.PlaylistName)}`)
  );
  container.addSeparatorComponents(
    new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
  );
  container.addTextDisplayComponents(
    new TextDisplayBuilder().setContent(songLines)
  );
  container.addSeparatorComponents(
    new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
  );
  // Compute user-relative playlist ID for display
  const userPlaylists = stmts().allPlaylists.all(message.author.id);
  const userRelativeId = userPlaylists.findIndex(p => p.id === playlist.id) + 1;

  container.addTextDisplayComponents(
    new TextDisplayBuilder().setContent(`-# Total Tracks: ${songs.length} | Playlist ID: ${userRelativeId}`)
  );

  return message.reply({ components: [container], flags: MessageFlags.IsComponentsV2 });
}

async function handlePlay(message, args, client) {
  const query = args.slice(1).join(' ').trim();
  if (!query) return errorReply(message, 'Please specify a playlist name or ID to play.');

  const playlist = resolvePlaylist(message.author.id, query);
  if (!playlist) return errorReply(message, 'Could not find a playlist with that name or ID.');

  const songs = stmts().songsByPlaylist.all(playlist.id);
  const playlistLabel = escapeMentions(playlist.PlaylistName);

  if (songs.length === 0) {
    return errorReply(message, `Playlist **${playlistLabel}** is empty.`);
  }

  // Voice channel checks
  const { channel } = message.member.voice;
  if (!channel) {
    return errorReply(message, 'You need to be in a voice channel to play a playlist.');
  }

  const me = message.guild.members.me;
  if (!me.permissions.has(['Speak', 'Connect']) ||
      !me.permissionsIn(channel).has(['Speak', 'Connect'])) {
    return errorReply(message, "I don't have permission to join and speak in your voice channel.");
  }

  // Create or get player
  let player;
  try {
    player = await client.manager.createPlayer({
      guildId: message.guild.id,
      voiceId: channel.id,
      textId: message.channel.id,
      shardId: message.guild.shardId || 0,
      loadBalancer: true,
      deaf: true,
    });
  } catch (err) {
    console.error('Error creating player in playlist play:', err);
    return errorReply(message, `Failed to create music player: ${err.message}`);
  }

  // Send loading message
  const loadingContainer = textContainer(
    `<:tikk:1490047533035294800> Loading **${songs.length}** track(s) from playlist **${playlistLabel}**...`
  );
  const m = await message.reply({ components: [loadingContainer], flags: MessageFlags.IsComponentsV2 });

  // Resolve all tracks concurrently
  const resolvedTracks = await Promise.all(
    songs.map(async (song) => {
      const searchQuery = song.TrackURL || song.TrackTitle;
      if (!searchQuery) return null;
      try {
        const res = await player.search(searchQuery, { requester: message.author });
        return (res?.tracks?.length > 0) ? res.tracks[0] : null;
      } catch (e) {
        console.error(`Failed to resolve track ${searchQuery}:`, e);
        return null;
      }
    })
  );

  const validTracks = resolvedTracks.filter(Boolean);

  if (validTracks.length === 0) {
    if (player && !player.queue.current) player.destroy();
    return m.edit({
      components: [textContainer(`<:kross:1490047587401728182> Could not load any tracks from playlist **${playlistLabel}**.`)],
      flags: MessageFlags.IsComponentsV2
    });
  }

  // Add to queue
  for (const track of validTracks) {
    player.queue.add(track);
  }

  // Start playback if not already playing
  if (!player.playing && !player.paused) {
    try {
      await player.play();
    } catch (e) {
      console.error('Error starting playback in playlist play:', e);
    }
  }

  return m.edit({
    components: [textContainer(
      `<:tikk:1490047533035294800> Loaded **${validTracks.length}** track(s) from playlist **${playlistLabel}** into the queue.`
    )],
    flags: MessageFlags.IsComponentsV2
  });
}

async function handleClear(message, args) {
  const query = args.slice(1).join(' ').trim();
  if (!query) return errorReply(message, 'Please specify a playlist name or ID to clear.');

  const playlist = resolvePlaylist(message.author.id, query);
  if (!playlist) return errorReply(message, 'Could not find a playlist with that name or ID.');

  stmts().clearSongs.run(playlist.id);
  return successReply(message,
    `Cleared all tracks from playlist **${escapeMentions(playlist.PlaylistName)}**.`
  );
}

// ─── Subcommand router ───────────────────────────────────────────────
const SUBCOMMANDS = {
  create: handleCreate,
  delete: handleDelete,
  add: handleAdd,
  remove: handleRemove,
  rename: handleRename,
  list: handleList,
  view: handleView,
  play: handlePlay,
  clear: handleClear,
};

// ─── Command export ──────────────────────────────────────────────────
module.exports = {
  name: 'pl',
  category: 'Playlist',
  aliases: ['playlist'],
  description: 'Manage and play your custom music playlists.',
  args: false,
  cooldown: 3,
  usage: '<create|delete|add|remove|rename|list|view|play|clear> [args]',
  userPrams: [],
  botPrams: [],
  owner: false,
  player: false,
  inVoiceChannel: false,
  sameVoiceChannel: false,
  execute: async (message, args, client, prefix) => {
    try {
      const subcommand = args[0]?.toLowerCase();

      if (!subcommand || !SUBCOMMANDS[subcommand]) {
        const available = Object.keys(SUBCOMMANDS).map(c => `\`${c}\``).join(', ');
        return errorReply(message,
          subcommand
            ? `Unknown subcommand **${escapeMentions(subcommand)}**. Available: ${available}`
            : `Please specify a subcommand. Available: ${available}`
        );
      }

      return await SUBCOMMANDS[subcommand](message, args, client, prefix);
    } catch (err) {
      console.error('Playlist command error:', err);
      return errorReply(message, `An error occurred: ${String(err.message)}`);
    }
  }
};
