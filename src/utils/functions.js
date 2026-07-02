const { MessageEmbed, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");

const AUTOPLAY_QUEUE_TARGET = 3;
const MAX_HISTORY = 50;
const MAX_TRACK_LENGTH = 10 * 60 * 1000;
const MIN_TRACK_LENGTH = 30 * 1000;

/**
 *
 * @param {TextChannel} channel
 * @param {String} args
 */
async function oops(channel, args, client) {
    try {
        let embed1 = new MessageEmbed().setColor("#ff0000").setDescription(`${args}`);

        const m = await channel.send({
            embeds: [embed1]
        });

        setTimeout(async () => await m.delete().catch(() => { }), 12000);
    } catch (e) {
        return console.error(e);
    }
}

/**
 * Function to handle button replies
 * @param {Message} message - The message object
 * @param {String} content - The content to reply with
 * @param {Array} buttons - Array of button objects
 */
async function buttonReply(message, content, buttons = []) {
    try {
        const embed = new MessageEmbed()
            .setColor("#00ff00")
            .setDescription(content);

        const row = new ActionRowBuilder();

        buttons.forEach(button => {
            const btn = new ButtonBuilder()
                .setCustomId(button.customId || 'default')
                .setLabel(button.label || 'Button')
                .setStyle(button.style || ButtonStyle.Primary);

            if (button.emoji) btn.setEmoji(button.emoji);
            if (button.disabled) btn.setDisabled(button.disabled);

            row.addComponents(btn);
        });

        const components = buttons.length > 0 ? [row] : [];

        return await message.reply({
            embeds: [embed],
            components: components
        });
    } catch (error) {
        console.error('Error in buttonReply:', error);
        return null;
    }
}

function normalize(value) {
    return String(value || '')
        .toLowerCase()
        .replace(/[^\w\s]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

function getTrackKey(track) {
    return normalize(`${track?.title || ''} ${track?.author || ''}`);
}

function getAutoplaySeed(track, requester) {
    if (!track) return null;

    return {
        title: track.title || track.info?.title || 'Unknown Title',
        author: track.author || track.info?.author || 'Unknown Artist',
        requester: track.requester || requester,
        uri: track.uri || track.info?.uri,
        identifier: track.identifier || track.info?.identifier,
        source: track.source || track.info?.sourceName,
        length: track.length || track.duration || track.info?.length,
    };
}

function updateAutoplayContext(player, track, requester) {
    const seed = getAutoplaySeed(track, requester);
    if (!seed) return;

    player.data.set("autoplaySystem", seed);
    if (seed.requester) player.data.set("requester", seed.requester);

    const history = player.data.get("playHistory") || [];
    const key = getTrackKey(seed);
    if (key && !history.some(item => getTrackKey(item) === key)) {
        history.unshift({ title: seed.title, author: seed.author });
        if (history.length > MAX_HISTORY) history.pop();
        player.data.set("playHistory", history);
    }
}

function isLikelyMusicTrack(candidate, seed, player) {
    if (!candidate?.title || !candidate?.author) return false;
    if (candidate.isStream) return false;

    const title = normalize(candidate.title);
    const author = normalize(candidate.author);
    const uri = normalize(candidate.uri || candidate.url || '');
    const seedTitle = normalize(seed?.title);
    const seedAuthor = normalize(seed?.author);
    const length = candidate.length || candidate.duration || candidate.info?.length || 0;

    if (length && (length < MIN_TRACK_LENGTH || length > MAX_TRACK_LENGTH)) return false;
    if (seedTitle && title === seedTitle && author === seedAuthor) return false;
    if (uri.includes('/shorts/') || uri.includes('youtube com shorts') || uri.includes('youtu be shorts')) return false;

    const blockedTerms = [
        'podcast', 'episode', 'interview', 'reaction', 'review', 'news', 'shorts',
        'short', 'tiktok', 'meme', 'compilation', 'full album', 'album reaction',
        'nonstop', 'radio show', 'hour', 'hours', '1hr', '2hr', 'live stream',
        'livestream', 'karaoke', 'instrumental', 'tutorial'
    ];
    if (blockedTerms.some(term => title.includes(term) || author.includes(term))) return false;

    const softBlockedTerms = ['live', 'cover', 'remix', 'slowed', 'reverb', 'sped up', 'nightcore'];
    if (softBlockedTerms.some(term => title.includes(term)) && !seedTitle.includes(term)) return false;

    const history = player.data.get("playHistory") || [];
    const candidateKey = getTrackKey(candidate);
    if (history.some(item => getTrackKey(item) === candidateKey)) return false;
    if (player.queue?.current && getTrackKey(player.queue.current) === candidateKey) return false;
    if (Array.isArray(player.queue) && player.queue.some(track => getTrackKey(track) === candidateKey)) return false;

    return true;
}

function scoreRelatedTrack(candidate, seed) {
    const title = normalize(candidate.title);
    const author = normalize(candidate.author);
    const seedTitle = normalize(seed?.title);
    const seedAuthor = normalize(seed?.author);
    const seedWords = new Set(seedTitle.split(' ').filter(word => word.length > 2));
    let score = 0;

    if (seedAuthor && author.includes(seedAuthor)) score += 35;
    if (candidate.uri && /music\.youtube|youtube\.com\/watch|youtu\.be/.test(candidate.uri)) score += 10;
    if (candidate.source === 'spotify') score += 15;
    if (candidate.source === 'youtube' || candidate.source === 'youtube_music') score += 10;
    if (candidate.thumbnail || candidate.artwork || candidate.info?.artworkUrl || candidate.pluginInfo?.artworkUrl) score += 5;

    for (const word of seedWords) {
        if (title.includes(word)) score += 2;
    }

    const length = candidate.length || candidate.duration || candidate.info?.length || 0;
    if (length >= 120000 && length <= 420000) score += 10;

    return score;
}

function buildRelatedQueries(seed) {
    const queries = [];
    const artist = seed?.author || '';
    const title = seed?.title || '';

    if (seed?.source === 'spotify' && seed.identifier) {
        queries.push(`sprec:seed_tracks=${seed.identifier}`);
    }

    if (seed?.uri && seed.uri.includes('youtube') && seed.identifier) {
        queries.push(`https://www.youtube.com/watch?v=${seed.identifier}&list=RD${seed.identifier}`);
    }

    queries.push(
        `ytmsearch:${artist} ${title} radio`,
        `ytmsearch:${artist} songs`,
        `ytmsearch:${artist} ${title}`
    );

    return [...new Set(queries.filter(query => query.trim().length > 10))];
}

async function findRelatedTracks(player, requester, limit = AUTOPLAY_QUEUE_TARGET) {
    const seed = player.data.get("autoplaySystem");
    if (!seed?.title || !seed?.author) return [];

    const found = [];
    const seen = new Set();

    for (const query of buildRelatedQueries(seed)) {
        try {
            const result = await player.search(query, { requester });
            const tracks = result?.tracks || [];
            const candidates = tracks
                .filter(track => isLikelyMusicTrack(track, seed, player))
                .filter(track => {
                    const key = getTrackKey(track);
                    if (!key || seen.has(key)) return false;
                    seen.add(key);
                    return true;
                })
                .sort((a, b) => scoreRelatedTrack(b, seed) - scoreRelatedTrack(a, seed));

            for (const track of candidates) {
                found.push(track);
                if (found.length >= limit) return found;
            }
        } catch (searchError) {
            console.error(`Autoplay search failed for query "${query}":`, searchError.message);
        }
    }

    return found;
}

async function maintainAutoplayQueue(player, client, options = {}) {
    if (!player || !player.data.get("autoplay")) return false;
    if (player.data.get("autoplayMaintaining")) return false;

    const currentTrack = options.currentTrack || player.queue?.current;
    const requester = options.requester || currentTrack?.requester || player.data.get("requester") || { id: client.user.id };
    if (currentTrack) updateAutoplayContext(player, currentTrack, requester);

    const queueLength = player.queue?.length || player.queue?.size || 0;
    const needed = Math.max(0, AUTOPLAY_QUEUE_TARGET - queueLength);
    if (needed === 0) return true;

    player.data.set("autoplayMaintaining", true);
    try {
        const tracks = await findRelatedTracks(player, requester, needed);
        for (const track of tracks) {
            track.requester = track.requester || requester;
            player.queue.add(track);
            // Removed autoplay queued console log
        }

        if (tracks.length > 0 && !player.playing && !player.paused) {
            await player.play();
        }

        return tracks.length > 0;
    } finally {
        player.data.delete("autoplayMaintaining");
    }
}

async function autoplay(player, client) {
    try {
        return maintainAutoplayQueue(player, client, { currentTrack: player.queue?.current });
    } catch (error) {
        console.error("Autoplay error:", error);
        return false;
    }
}

module.exports = {
    buttonReply,
    oops,
    autoplay,
    maintainAutoplayQueue,
    updateAutoplayContext
};
