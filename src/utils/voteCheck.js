// ===== UPDATED VOTE SYSTEM =====
const { EmbedBuilder, ButtonBuilder, ActionRowBuilder, ButtonStyle } = require("discord.js");
const axios = require("axios");

// Import the VoteBypass model from your database configuration
const { VoteBypass } = require('../database/index');

// API token for Top.gg
const API_TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJfdCI6Ijg1MTY4NTI0MDUwODQyMDA5NiIsImlkIjoiODQ2MzQzODU4MTAxMDIyNzIwIiwiaWF0IjoxNzgwOTExMTgwfQ.S1IGUzf2Vawx3akZ27ABfSVadn_32s-mH1lh9YmUwls";

/**
 * Checks if a user has a vote bypass
 * @param {string} userId - Discord user ID to check
 * @param {string} guildId - Guild ID (optional, for guild-specific bypasses)
 * @returns {Promise<Object>} - Object containing bypass status and data
 */
async function checkVoteBypass(userId, guildId = null) {
    try {
        let bypass = await VoteBypass.findOne({
            where: {
                userId: userId,
                guildId: null
            }
        });

        if (!bypass && guildId) {
            bypass = await VoteBypass.findOne({
                where: {
                    userId: userId,
                    guildId: guildId
                }
            });
        }

        if (!bypass) {
            return { hasBypass: false };
        }

        if (!bypass.permanent && bypass.expiresAt && new Date() > bypass.expiresAt) {
            await bypass.destroy();
            return { hasBypass: false, expired: true };
        }

        return {
            hasBypass: true,
            bypassData: bypass,
            isGlobal: bypass.guildId === null,
            isPermanent: bypass.permanent
        };
    } catch (error) {
        console.error('Error checking vote bypass:', error);
        return { hasBypass: false, error: error.message };
    }
}

/**
 * Adds a vote bypass for a user
 * @param {string} userId - User ID to add bypass for
 * @param {string} addedBy - User ID who added the bypass
 * @param {Object} options - Bypass options
 * @returns {Promise<Object>} - Result of the operation
 */
async function addVoteBypass(userId, addedBy, options = {}) {
    try {
        const {
            guildId = null,
            reason = null,
            permanent = true,
            expiresAt = null
        } = options;

        const existingBypass = await VoteBypass.findOne({
            where: {
                userId: userId,
                guildId: guildId
            }
        });

        if (existingBypass) {
            return {
                success: false,
                error: 'Vote bypass already exists for this user'
            };
        }

        const bypass = await VoteBypass.create({
            userId,
            guildId,
            addedBy,
            reason,
            permanent,
            expiresAt
        });

        return {
            success: true,
            bypass: bypass
        };
    } catch (error) {
        console.error('Error adding vote bypass:', error);
        return {
            success: false,
            error: error.message
        };
    }
}

/**
 * Removes a vote bypass for a user
 * @param {string} userId - User ID to remove bypass for
 * @param {string} guildId - Guild ID (optional)
 * @returns {Promise<Object>} - Result of the operation
 */
async function removeVoteBypass(userId, guildId = null) {
    try {
        const result = await VoteBypass.destroy({
            where: {
                userId: userId,
                guildId: guildId
            }
        });

        return {
            success: result > 0,
            removed: result > 0
        };
    } catch (error) {
        console.error('Error removing vote bypass:', error);
        return {
            success: false,
            error: error.message
        };
    }
}

/**
 * Lists all vote bypasses for a guild or globally
 * @param {string} guildId - Guild ID (null for global bypasses)
 * @returns {Promise<Array>} - Array of bypasses
 */
async function listVoteBypasses(guildId = null) {
    try {
        const bypasses = await VoteBypass.findAll({
            where: guildId !== undefined ? { guildId } : {},
            order: [['createdAt', 'DESC']]
        });

        return bypasses;
    } catch (error) {
        console.error('Error listing vote bypasses:', error);
        return [];
    }
}

/**
 * Checks if a user has voted for the bot on Top.gg
 * @param {string} userId - Discord user ID to check
 * @param {Object} client - Discord client object
 * @returns {Promise<Object>} - Object containing vote status and data
 */
async function checkVoteStatus(userId, client) {
    try {
        const response = await axios.get(`https://top.gg/api/bots/${client.user.id}/check?userId=${userId}`, {
            headers: {
                'Authorization': API_TOKEN
            }
        });

        const hasVoted = response.data.voted === 1;

        return {
            success: true,
            hasVoted,
            voteData: null,
            allVotes: []
        };
    } catch (error) {
        if (error.response && error.response.status === 404) {
            return {
                success: true,
                hasVoted: false,
                voteData: null,
                allVotes: []
            };
        }
        console.error('Error checking vote status:', error.response ? error.response.data : error.message);
        return {
            success: false,
            error: error.message
        };
    }
}

/**
 * Creates a vote embed based on user's vote status
 * @param {boolean} hasVoted - Whether the user has voted
 * @param {Object} client - Discord client object
 * @param {Object} user - Discord user object
 * @param {Object} voteData - Vote data if available
 * @param {Object} bypassData - Bypass data if available
 * @returns {EmbedBuilder} - Discord embed for vote status
 */
function createVoteEmbed(hasVoted, client, user, voteData = null, bypassData = null) {
    let color = '#FF0000';
    let title = 'Vote Status';
    let description = '';

    if (bypassData && bypassData.hasBypass) {
        color = '#FFD700';
        title = 'Vote Bypass Active';
        description = `🔓 You have a vote bypass for ${client.user.username}!\n${bypassData.isGlobal ? '🌍 Global bypass' : '🏠 Server-specific bypass'}`;
    } else if (hasVoted) {
        color = '#00FF00';
        title = 'Vote Status';
        description = `<:tikk:1490047533035294800> Thank you for voting for ${client.user.username}!`;
    } else {
        color = '#FF0000';
        title = 'Vote Status';
        description = `<:kross:1490047587401728182> You haven't voted for ${client.user.username} yet!`;
    }

    const voteEmbed = new EmbedBuilder()
        .setColor(color)
        .setTitle(title)
        .setDescription(description)
        .setFooter({ text: `Requested by ${user.tag}` })
        .setTimestamp();

    if (bypassData && bypassData.hasBypass) {
        const fields = [];
        
        if (bypassData.bypassData.reason) {
            fields.push({ name: 'Reason', value: bypassData.bypassData.reason, inline: true });
        }
        
        fields.push({ 
            name: 'Type', 
            value: bypassData.isPermanent ? 'Permanent' : 'Temporary', 
            inline: true 
        });
        
        if (!bypassData.isPermanent && bypassData.bypassData.expiresAt) {
            fields.push({ 
                name: 'Expires', 
                value: `<t:${Math.floor(new Date(bypassData.bypassData.expiresAt).getTime() / 1000)}:R>`, 
                inline: true 
            });
        }
        
        voteEmbed.addFields(fields);
    } else if (hasVoted && voteData && voteData.timestamp) {
        const voteTime = new Date(voteData.timestamp);
        const nextVoteTime = new Date(voteTime.getTime() + 12 * 60 * 60 * 1000);

        voteEmbed.addFields(
            { name: 'Last Vote', value: `<t:${Math.floor(voteTime.getTime() / 1000)}:R>`, inline: true },
            { name: 'Next Vote', value: `<t:${Math.floor(nextVoteTime.getTime() / 1000)}:R>`, inline: true }
        );
    } else if (!hasVoted) {
        voteEmbed.addFields(
            { name: 'Vote Benefits', value: 'Voting gives you access to exclusive commands and features!' }
        );
    }

    return voteEmbed;
}

/**
 * Creates a vote button for Top.gg
 * @param {Object} client - Discord client object
 * @returns {ActionRowBuilder} - Row with vote button
 */
function createVoteButton(client) {
    const voteButton = new ButtonBuilder()
        .setLabel('⭐ Vote for Jupiter')
        .setURL(`https://top.gg/bot/${client.user.id}/vote`)
        .setStyle(ButtonStyle.Link);

    return new ActionRowBuilder().addComponents(voteButton);
}

/**
 * Handles the complete vote check process for a Discord message or interaction
 * @param {Object} interactionOrMessage - Discord message or interaction object
 * @param {Object} client - Discord client object
 * @returns {Promise<Object>} - Object containing result information
 */
async function handleVoteCheck(interactionOrMessage, client) {
    try {
        const author = interactionOrMessage.author || interactionOrMessage.user;
        const guildId = interactionOrMessage.guild?.id;

        // Check for vote bypass first
        const bypassStatus = await checkVoteBypass(author.id, guildId);

        // Check vote status
        const voteStatus = await checkVoteStatus(author.id, client);

        const hasVoted = voteStatus.hasVoted || false;
        const hasBypass = bypassStatus.hasBypass || false;

        // If user hasn't voted and has no bypass, send plain message only — no embed
        if (!hasVoted && !hasBypass) {
            await interactionOrMessage.reply({
                content: `<:warn:1515039763382403296> This command is exclusive to users who have voted for Jupiter. Cast your vote to continue.`,
            });
            return { success: true, hasVoted: false, hasBypass: false };
        }

        // User has voted or has bypass — send the embed
        const voteEmbed = createVoteEmbed(
            hasVoted,
            client,
            author,
            voteStatus.voteData,
            bypassStatus
        );

        const components = [];
        if (!hasBypass && !hasVoted) {
            components.push(createVoteButton(client));
        }

        const sent = await interactionOrMessage.reply({
            embeds: [voteEmbed],
            components: components,
            ephemeral: true
        });

        return {
            success: true,
            hasVoted,
            hasBypass,
            message: sent
        };
    } catch (error) {
        console.error('Error in vote check handler:', error);
        const replyFn = (interactionOrMessage.replied || interactionOrMessage.deferred)
            ? interactionOrMessage.followUp.bind(interactionOrMessage)
            : interactionOrMessage.reply.bind(interactionOrMessage);

        await replyFn({
            content: `<:warn:1515039763382403296> This command is exclusive to users who have voted for Jupiter. Cast your vote to continue.`,
        });
        return { success: false, error: error.message };
    }
}

/**
 * Checks if a user has permission to use vote-restricted commands
 * @param {string} userId - Discord user ID to check
 * @param {Object} client - Discord client object
 * @param {string} guildId - Guild ID (optional)
 * @returns {Promise<boolean>} - Whether the user has permission
 */
async function hasVotePermission(userId, client, guildId = null) {
    const bypassStatus = await checkVoteBypass(userId, guildId);
    if (bypassStatus.hasBypass) {
        return true;
    }

    const voteStatus = await checkVoteStatus(userId, client);
    return voteStatus.success && voteStatus.hasVoted;
}

module.exports = {
    // Top.gg Token
    API_TOKEN,

    // Vote functions
    checkVoteStatus,
    createVoteEmbed,
    createVoteButton,
    handleVoteCheck,
    hasVotePermission,
    
    // Bypass functions
    checkVoteBypass,
    addVoteBypass,
    removeVoteBypass,
    listVoteBypasses
};