const { EmbedBuilder, ContainerBuilder, TextDisplayBuilder, MessageFlags } = require('discord.js');
const axios = require('axios');
const { maintainAutoplayQueue, updateAutoplayContext } = require('../../utils/functions');

module.exports = {
  name: 'chat',
  category: 'General',
  description: 'Chat with Jupiter to find and play music naturally.',
  args: true,
  usage: '<prompt>',
  userPrams: [],
  botPrams: ['SendMessages', 'EmbedLinks', 'Speak', 'Connect'],
  owner: false,
  inVoiceChannel: true,
  sameVoiceChannel: true,
  execute: async (message, args, client, prefix) => {
    let prompt = args.join(' ');
    if (!prompt) {
      return message.reply({ content: '<:warn:1515039763382403296> Please provide a prompt. Example: `&chat Hey Jupiter, suggest a chill, low-lyrics vibe.`' });
    }

    const { channel } = message.member.voice;
    if (!channel) {
      return message.reply({ content: "You need to be in a voice channel to use this command." });
    }

    if (!message.guild.members.cache.get(client.user.id).permissionsIn(channel).has(["Speak", "Connect"])) {
      return message.reply({ content: "I don't have permission to join and speak in your voice channel." });
    }

    let searchQuery = prompt;

    // Wait message
    const msg = await message.reply({ content: '<a:loading:1490047568581722142> Understanding your request...' });

    try {
      // If a Gemini API key is provided, use it to extract keywords
      if (client.config.geminiApiKey) {
        const aiPrompt = `Extract the core music search keywords from this natural language request: "${prompt}". Return ONLY the search query keywords, nothing else. No quotes, no intro text.`;
        
        const response = await axios.post(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${client.config.geminiApiKey}`, {
          contents: [{ parts: [{ text: aiPrompt }] }]
        }, { headers: { 'Content-Type': 'application/json' }});
        
        if (response.data && response.data.candidates && response.data.candidates.length > 0) {
          searchQuery = response.data.candidates[0].content.parts[0].text.trim();
        }
      } else {
        // Simple fallback parsing if no AI key
        const removeWords = [/^hey jupiter,?/i, /^jupiter,?/i, /suggest a/i, /play (me )?(some)?/i, /i want to listen to/i, /find a/i, /put on/i, /vibe/i];
        for (const regex of removeWords) {
          searchQuery = searchQuery.replace(regex, '').trim();
        }
        if (!searchQuery) searchQuery = prompt;
      }
    } catch (e) {
      client.logger.log(`AI parsing error: ${e.message}`, "error");
      // Fallback to the user's prompt as the search
      searchQuery = prompt; 
    }

    let player = client.manager.players.get(message.guild.id);
    if (!player) {
      try {
        player = await client.manager.createPlayer({
          guildId: message.guild.id,
          voiceId: message.member.voice.channel.id,
          textId: message.channel.id,
          shardId: message.guild.shardId || 0,
          loadBalancer: true,
          deaf: true,
        });
      } catch (error) {
        return msg.edit({ content: `Failed to create music player: ${error.message}` });
      }
    }

    try {
      const result = await client.manager.search(searchQuery, { requester: message.author });

      if (!result || !result.tracks || !result.tracks.length) {
        return msg.edit({ content: `No results found for what you asked. (I searched for: \`${searchQuery}\`)` });
      }

      const track = result.tracks[0];
      const wasIdle = !player.playing && !player.paused && !player.queue.current;
      player.queue.add(track);
      
      try {
        updateAutoplayContext(player, track, message.author);
      } catch (e) {
        // ignore if updateAutoplayContext is not available
      }

      if (wasIdle) {
        try {
          await maintainAutoplayQueue(player, client, {
            currentTrack: track,
            requester: message.author,
            startPlayback: false
          });
        } catch (e) {}
      }

      const trackTitle = track.title || "Unknown Title";
      const trackUri = track.uri || "#";
      
      await msg.edit({ content: `<:tikk:1490047533035294800> I got you! Added **[${trackTitle}](${trackUri})** to the queue.` });

      if (!player.playing && !player.paused) {
        if (player) await player.play();
      }

    } catch (error) {
      client.logger.log(`Error searching for tracks in chat: ${error}`, "error");
      return msg.edit({ content: `Error searching for tracks: ${error.message}` });
    }
  }
};
