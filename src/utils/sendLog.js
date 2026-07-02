/**
 * Sends a log embed to specific log channels using webhook
 * Queue system to prevent rate limits
 */

const { WebhookClient } = require('discord.js');
const logQueue = [];
let isProcessing = false;

// Store webhook clients to reuse them
const webhookCache = new Map();

function getWebhookClient(webhookUrl) {
  if (webhookCache.has(webhookUrl)) {
    return webhookCache.get(webhookUrl);
  }
  
  try {
    const webhookClient = new WebhookClient({ url: webhookUrl });
    webhookCache.set(webhookUrl, webhookClient);
    return webhookClient;
  } catch (err) {
    console.error('[sendLog] Failed to create webhook client:', err.message);
    return null;
  }
}

async function processQueue() {
  if (isProcessing || logQueue.length === 0) return;
  
  isProcessing = true;
  
  while (logQueue.length > 0) {
    const { webhookClient, embed } = logQueue.shift();
    try {
      await webhookClient.send({ embeds: [embed] });
      // 2 seconds delay to be safe
      await new Promise(resolve => setTimeout(resolve, 2000));
    } catch (err) {
      console.error('[sendLog] Failed to send log:', err.message);
    }
  }
  
  isProcessing = false;
}

async function sendLog(client, embed, logType = 'default') {
  // Webhook URL mapping for your log types
  const webhookConfig = {
    guildJoin: client.config.guildJoin,
    guildLeft: client.config.guildLeft,
    playerCreate: client.config.playerCreate,
    playerDelete: client.config.playerDelete,
    shard: client.config.shardLog,
    error: client.config.errorLog
  };

  const webhookUrl = webhookConfig[logType];
  
  if (!webhookUrl) {
    console.warn(`[sendLog] No webhook URL configured for log type: ${logType}`);
    return;
  }

  try {
    const webhookClient = getWebhookClient(webhookUrl);
    
    if (webhookClient) {
      logQueue.push({ webhookClient, embed });
      processQueue();
    } else {
      console.error(`[sendLog] Failed to get webhook client for type: ${logType}`);
    }
  } catch (err) {
    console.error('[sendLog] Failed to process webhook:', err.message);
  }
}

module.exports = sendLog;