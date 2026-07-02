/**
 * Mention Guard Utility
 * Prevents @everyone, @here, user mentions, and role mentions from triggering
 * 
 * Usage:
 * const { escapeMentions, blockMentions, hasMentions } = require('../../utils/mentionGuard');
 */

/**
 * Escapes all mentions by inserting zero-width space
 * @param {string} text - The text to sanitize
 * @returns {string} - Sanitized text with broken mentions
 */
function escapeMentions(text) {
  if (!text || typeof text !== 'string') return text;
  
  return text
    .replace(/@everyone/gi, '@\u200beveryone')  // Zero-width space breaks mention
    .replace(/@here/gi, '@\u200bhere')
    .replace(/<@[!&]?\d+>/g, '@\u200buser')     // User mentions
    .replace(/<@&\d+>/g, '@\u200brole');        // Role mentions
}

/**
 * Checks if text contains any mentions
 * @param {string} text - The text to check
 * @returns {boolean} - True if mentions found
 */
function hasMentions(text) {
  if (!text || typeof text !== 'string') return false;
  const mentionPattern = /@(everyone|here)|<@[!&]?\d+>/gi;
  return mentionPattern.test(text);
}

/**
 * Blocks mentions and returns error message if found
 * @param {string} text - The text to check
 * @param {string} fieldName - Name of the field being checked (optional)
 * @returns {object} - { blocked: boolean, error: string | null }
 */
function blockMentions(text, fieldName = 'Text') {
  if (hasMentions(text)) {
    return {
      blocked: true,
      error: `<:kross:1490047587401728182> ${fieldName} cannot contain mentions (everyone, here, user or role).`
    };
  }
  return { blocked: false, error: null };
}

/**
 * Safe reply utility - handles mention blocking automatically
 * @param {object} message - Discord message object
 * @param {string} content - Content to check and send
 * @param {object} options - Additional options
 * @returns {Promise} - Message send promise
 */
async function safeReply(message, content, options = {}) {
  const { ContainerBuilder, TextDisplayBuilder, MessageFlags } = require('discord.js');
  
  const check = blockMentions(content, options.fieldName || 'Content');
  if (check.blocked) {
    const container = new ContainerBuilder();
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(check.error)
    );
    return message.reply({ 
      components: [container], 
      flags: MessageFlags.IsComponentsV2 | (options.ephemeral ? MessageFlags.Ephemeral : 0)
    });
  }
  
  const safeContent = escapeMentions(content);
  const container = new ContainerBuilder();
  container.addTextDisplayComponents(
    new TextDisplayBuilder().setContent(safeContent)
  );
  
  return message.reply({ 
    components: [container], 
    flags: MessageFlags.IsComponentsV2 | (options.ephemeral ? MessageFlags.Ephemeral : 0)
  });
}

module.exports = {
  escapeMentions,
  hasMentions,
  blockMentions,
  safeReply
};