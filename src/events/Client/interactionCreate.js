const { InteractionType, ContainerBuilder, TextDisplayBuilder, SeparatorBuilder, SeparatorSpacingSize, ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags, MediaGalleryBuilder, MediaGalleryItemBuilder, AttachmentBuilder } = require("discord.js");
const Prefix = require('../../models/prefix');
const User = require('../../schema/User');
const FavPlay = require("../../models/playlist");
const { MusicCard } = require('../../assets/MusicCard');
const { cooldown } = require("../../handlers/functions.js");

module.exports = {
  name: 'interactionCreate',
  run: async (client, interaction) => {
    let prefix = client.prefix;
    const ress = await Prefix.findOne({ Guild: interaction.guildId });
    if (ress && ress.prefix) prefix = ress.prefix;

    // Handle Slash Commands
    if (interaction.type === InteractionType.ApplicationCommand) {
      const command = client.slashCommands.get(interaction.commandName);
      if (!command) return;

      // Cooldown check
      if (cooldown(interaction, command) && (!client.config.ownerID || !client.config.ownerID.includes(interaction.user.id))) {
        const errorContainer = new ContainerBuilder();
        errorContainer.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`<:kross:1490047587401728182> You are on cooldown, wait **${cooldown(interaction, command).toFixed()}** seconds to use this command again.`)
        );
        return await interaction.reply({
          components: [errorContainer],
          flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
        }).catch(() => { });
      }

      // Vote Only check
      if (command.voteOnly) {
        const { hasVotePermission, handleVoteCheck } = require('../../utils/voteCheck');
        const hasPerm = await hasVotePermission(interaction.user.id, client, interaction.guildId);
        if (!hasPerm) {
          return await handleVoteCheck(interaction, client);
        }
      }

      try {
        await command.run(client, interaction, prefix);
      } catch (error) {
        console.error(error);
        const errorContainer = new ContainerBuilder();
        errorContainer.addTextDisplayComponents(
          new TextDisplayBuilder().setContent('An unexpected error occurred.')
        );
        await interaction.reply({
          components: [errorContainer],
          flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
        }).catch(() => { });
      }
    }

    // Handle Bio Modal Submit
    if (interaction.isModalSubmit() && interaction.customId === 'bio_modal') {
      const newBio = interaction.fields.getTextInputValue('bio_input');
      const userId = interaction.user.id;

      await interaction.deferReply({ ephemeral: true });

      User.findById(userId, async (err, user) => {
        if (err) {
          console.log(err);
          const errorContainer = new ContainerBuilder();
          errorContainer.addTextDisplayComponents(
            new TextDisplayBuilder().setContent('<:kross:1490047587401728182> Error setting bio. Please try again later.')
          );
          return interaction.editReply({
            components: [errorContainer],
            flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
          });
        }

        if (!user) {
          const newUser = new User({ _id: userId, bio: newBio || '' });
          await newUser.save().catch(e => console.log(e));

          const successContainer = new ContainerBuilder();
          successContainer.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`<:tikk:1490047533035294800> Successfully set your bio to **\`${newBio || 'No bio set'}\`**`)
          );

          return interaction.editReply({
            components: [successContainer],
            flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
          });
        }

        try {
          await user.updateOne({ bio: newBio || '' });

          const successContainer = new ContainerBuilder();
          successContainer.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`<:tikk:1490047533035294800> Successfully set your bio to **\`${newBio || 'No bio set'}\`**`)
          );

          await interaction.editReply({
            components: [successContainer],
            flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
          });
        } catch (error) {
          console.log(error);
          const errorContainer = new ContainerBuilder();
          errorContainer.addTextDisplayComponents(
            new TextDisplayBuilder().setContent('<:kross:1490047587401728182> Error setting bio. Please try again later.')
          );
          await interaction.editReply({
            components: [errorContainer],
            flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
          });
        }
      });
    }

    // Handle Buttons
    if (interaction.isButton()) {
      // Non-music buttons (edit_bio, close, etc.) are handled by their own collectors
      const musicButtonIds = ['skip', 'stop', 'pause', 'resume', 'shuffle', 'like'];
      if (!musicButtonIds.includes(interaction.customId)) return;

      const player = client.manager.players.get(interaction.guild.id);

      if (!player) return interaction.message.delete();

      const { channel } = interaction.member.voice;
      if (!channel || channel.id !== interaction.guild.members.me.voice.channelId) {
        const container = new ContainerBuilder();
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent("You need to be in the same voice channel as me to use these buttons.")
        );
        return interaction.reply({
          components: [container],
          flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
        });
      }

      const createResponseContainer = (msg) => {
        const container = new ContainerBuilder();
        container.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(msg)
        );
        return container;
      };

      // Helper to create full container with image
      const createFullContainerWithImage = async (track, imageBuffer, isPaused) => {
        const container = new ContainerBuilder();

        const attachment = new AttachmentBuilder(imageBuffer, { name: 'nowplaying.png' });
        const mediaGallery = new MediaGalleryBuilder()
          .addItems(new MediaGalleryItemBuilder().setURL('attachment://nowplaying.png').setDescription('Now Playing'));
        container.addMediaGalleryComponents(mediaGallery);
        container.addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small));

        // Buttons
        const like = new ButtonBuilder().setCustomId("like").setEmoji("<:nutzlike:1344297920324702251>").setStyle(ButtonStyle.Secondary);
        const shuffle = new ButtonBuilder().setCustomId("shuffle").setEmoji(`<:nutzshuffle:1344297687373316119>`).setStyle(ButtonStyle.Secondary);
        const pauseBtn = new ButtonBuilder().setCustomId("pause").setEmoji(`<:nutzpause:1344299079848693792>`).setStyle(ButtonStyle.Secondary);
        const resumeBtn = new ButtonBuilder().setCustomId("resume").setEmoji(`<:nutzresume:1344297299274371094>`).setStyle(ButtonStyle.Secondary);
        const skip = new ButtonBuilder().setCustomId("skip").setEmoji(`<:nutzskip:1344297399526625291>`).setStyle(ButtonStyle.Secondary);
        const stop = new ButtonBuilder().setCustomId("stop").setEmoji(`<:nutzstop:1344297778565742664>`).setStyle(ButtonStyle.Danger);

        let buttonRow;
        if (isPaused) {
          buttonRow = new ActionRowBuilder().addComponents(like, shuffle, resumeBtn, skip, stop);
        } else {
          buttonRow = new ActionRowBuilder().addComponents(like, shuffle, pauseBtn, skip, stop);
        }
        container.addActionRowComponents(buttonRow);

        return { container, attachment };
      };

      switch (interaction.customId) {
        case "skip":
          if (player.paused) {
            const container = createResponseContainer('Resume the player to skip the track!');
            interaction.reply({ components: [container], flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral, allowedMentions: { parse: [] } });
          } else {
            player.skip();
            const container = createResponseContainer('Skipped the current track!');
            interaction.reply({ components: [container], flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral, allowedMentions: { parse: [] } });
          }
          break;

        case "stop":
          player.destroy();
          const container = createResponseContainer('Stopped the player and cleared the queue!');
          interaction.reply({ components: [container], flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral, allowedMentions: { parse: [] } });
          break;

        case "pause":
          player.pause(true);
          try {
            const storedImage = await player.data.get("nowPlayingImage");
            const storedTrack = await player.data.get("nowPlayingTrack");

            if (storedImage && storedTrack) {
              const { container: newContainer, attachment } = await createFullContainerWithImage(storedTrack, storedImage, true);
              await interaction.update({
                files: [attachment],
                components: [newContainer],
                flags: MessageFlags.IsComponentsV2,
                allowedMentions: { parse: [] }
              });
            } else {
              const msg = interaction.message;
              let content = '';
              if (msg.components && msg.components[0] && msg.components[0].components && msg.components[0].components[0]) {
                content = msg.components[0].components[0].content;
              }

              const newContainer = new ContainerBuilder();
              if (content) {
                const lines = content.split('\n');
                for (const line of lines) {
                  if (line.trim()) {
                    newContainer.addTextDisplayComponents(new TextDisplayBuilder().setContent(line));
                  }
                }
              }
              newContainer.addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small));

              const like = new ButtonBuilder().setCustomId("like").setEmoji("<:nutzlike:1344297920324702251>").setStyle(ButtonStyle.Secondary);
              const shuffle = new ButtonBuilder().setCustomId("shuffle").setEmoji(`<:nutzshuffle:1344297687373316119>`).setStyle(ButtonStyle.Secondary);
              const resumeBtn = new ButtonBuilder().setCustomId("resume").setEmoji(`<:nutzresume:1344297299274371094>`).setStyle(ButtonStyle.Secondary);
              const skip = new ButtonBuilder().setCustomId("skip").setEmoji(`<:nutzskip:1344297399526625291>`).setStyle(ButtonStyle.Secondary);
              const stop = new ButtonBuilder().setCustomId("stop").setEmoji(`<:nutzstop:1344297778565742664>`).setStyle(ButtonStyle.Danger);
              const buttonRow = new ActionRowBuilder().addComponents(like, shuffle, resumeBtn, skip, stop);
              newContainer.addActionRowComponents(buttonRow);

              await interaction.update({ components: [newContainer], flags: MessageFlags.IsComponentsV2, allowedMentions: { parse: [] } });
            }
          } catch (e) {
            console.log(e);
          }
          break;

        case "resume":
          player.pause(false);
          try {
            const storedImage = await player.data.get("nowPlayingImage");
            const storedTrack = await player.data.get("nowPlayingTrack");

            if (storedImage && storedTrack) {
              const { container: newContainer, attachment } = await createFullContainerWithImage(storedTrack, storedImage, false);
              await interaction.update({
                files: [attachment],
                components: [newContainer],
                flags: MessageFlags.IsComponentsV2,
                allowedMentions: { parse: [] }
              });
            } else {
              const msg = interaction.message;
              let content = '';
              if (msg.components && msg.components[0] && msg.components[0].components && msg.components[0].components[0]) {
                content = msg.components[0].components[0].content;
              }

              const newContainer = new ContainerBuilder();
              if (content) {
                const lines = content.split('\n');
                for (const line of lines) {
                  if (line.trim()) {
                    newContainer.addTextDisplayComponents(new TextDisplayBuilder().setContent(line));
                  }
                }
              }
              newContainer.addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small));

              const like = new ButtonBuilder().setCustomId("like").setEmoji("<:nutzlike:1344297920324702251>").setStyle(ButtonStyle.Secondary);
              const shuffle = new ButtonBuilder().setCustomId("shuffle").setEmoji(`<:nutzshuffle:1344297687373316119>`).setStyle(ButtonStyle.Secondary);
              const pauseBtn = new ButtonBuilder().setCustomId("pause").setEmoji(`<:nutzpause:1344299079848693792>`).setStyle(ButtonStyle.Secondary);
              const skip = new ButtonBuilder().setCustomId("skip").setEmoji(`<:nutzskip:1344297399526625291>`).setStyle(ButtonStyle.Secondary);
              const stop = new ButtonBuilder().setCustomId("stop").setEmoji(`<:nutzstop:1344297778565742664>`).setStyle(ButtonStyle.Danger);
              const buttonRow = new ActionRowBuilder().addComponents(like, shuffle, pauseBtn, skip, stop);
              newContainer.addActionRowComponents(buttonRow);

              await interaction.update({ components: [newContainer], flags: MessageFlags.IsComponentsV2, allowedMentions: { parse: [] } });
            }
          } catch (e) {
            console.log(e);
          }
          break;

        case "shuffle":
          if (player.queue.length < 3) {
            const shuffleContainer = createResponseContainer('Not enough songs in the queue to shuffle!');
            interaction.reply({ components: [shuffleContainer], flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral, allowedMentions: { parse: [] } });
            return;
          }
          player.queue.shuffle();
          const shuffleContainer = createResponseContainer('Shuffled the queue!');
          interaction.reply({ components: [shuffleContainer], flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral, allowedMentions: { parse: [] } });
          break;

        case "like":
          const Name = "Fav";
          let data = await FavPlay.findAll({ where: { userId: interaction.member.user.id, playlistName: Name } });

          if (data.length <= 0) {
            await FavPlay.create({
              userName: interaction.user.tag,
              userId: interaction.user.id,
              playlistName: Name,
              playlist: [],
            });

            try {
              data = await FavPlay.findAll({ where: { userId: interaction.member.user.id, playlistName: Name } });
            } catch (error) {
              const likeErrorContainer = createResponseContainer('An error occurred while creating your playlist.');
              return interaction.reply({ components: [likeErrorContainer], flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral, allowedMentions: { parse: [] } });
            }
          }

          let userData = await FavPlay.findAll({ where: { userId: interaction.user.id } });

          if (userData.length >= 10) {
            const limitContainer = createResponseContainer('You have reached the maximum number of favorite playlists!');
            return interaction.reply({ components: [limitContainer], flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral, allowedMentions: { parse: [] } });
          }

          const song = player.queue.current;
          let oldSong = [];

          if (data[0] && Array.isArray(data[0].playlist)) {
            oldSong = data[0].playlist;
          }

          const songExists = oldSong.some(track => track.uri === song.uri);
          if (songExists) {
            const alreadyLikedContainer = createResponseContainer('<:kross:1490047587401728182> This song is already in your liked songs.');
            return interaction.reply({ components: [alreadyLikedContainer], flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral, allowedMentions: { parse: [] } });
          }

          oldSong.push({
            title: song.title,
            uri: song.uri,
            author: song.author,
            duration: song.length,
          });

          try {
            await FavPlay.update(
              { playlist: oldSong },
              { where: { userId: interaction.user.id, playlistName: Name } }
            );

            const likeSuccessContainer = createResponseContainer('Added the current song to your favorites!');
            interaction.reply({ components: [likeSuccessContainer], flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral, allowedMentions: { parse: [] } });
          } catch (error) {
            const likeUpdateError = createResponseContainer('An error occurred while updating your playlist.');
            return interaction.reply({ components: [likeUpdateError], flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral, allowedMentions: { parse: [] } });
          }
          break;
      }
    }
  }
};