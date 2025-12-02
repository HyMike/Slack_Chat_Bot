import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function loadConfig() {
  const configPath = path.join(__dirname, '..', 'config.json');
  
  if (!fs.existsSync(configPath)) {
    throw new Error(`Config file not found at ${configPath}. Please create config.json.`);
  }
  
  const configData = fs.readFileSync(configPath, 'utf8');
  const config = JSON.parse(configData);
  
  // Validate required fields
  if (!config.topic) {
    throw new Error('Config must include a "topic" field');
  }
  
  if (!config.bots || !Array.isArray(config.bots) || config.bots.length === 0) {
    throw new Error('Config must include a "bots" array with at least one bot');
  }
  
  // channelId is optional - can be in env var
  if (!config.channelId && !process.env.SLACK_CHANNEL_ID) {
    throw new Error('Config must include a "channelId" field or SLACK_CHANNEL_ID environment variable');
  }
  
  // Validate each bot
  config.bots.forEach((bot, index) => {
    if (!bot.name) {
      throw new Error(`Bot at index ${index} must have a "name" field`);
    }
    if (!bot.personality) {
      throw new Error(`Bot at index ${index} must have a "personality" field`);
    }
    if (!bot.provider || !['openai', 'anthropic', 'openrouter'].includes(bot.provider)) {
      throw new Error(`Bot at index ${index} must have a "provider" field set to "openai", "anthropic", or "openrouter"`);
    }
    // If provider is openrouter, model is optional (will use default)
    // slackTokenEnv is optional - if not provided, will use shared token
  });
  
  return config;
}

