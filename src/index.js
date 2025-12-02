import dotenv from 'dotenv';
import { loadConfig } from './config.js';
import { BotManager } from './botManager.js';
import { SlackBot } from './slackBot.js';

// Load environment variables
dotenv.config();

async function main() {
  try {
    // Validate environment variables
    const slackAppToken = process.env.SLACK_APP_TOKEN;
    const openaiKey = process.env.OPENAI_API_KEY;
    const anthropicKey = process.env.ANTHROPIC_API_KEY;
    const openrouterKey = process.env.OPENROUTER_API_KEY;
    
    if (!slackAppToken) {
      throw new Error('SLACK_APP_TOKEN environment variable is required');
    }
    
    // Load configuration
    const config = loadConfig();
    console.log('Configuration loaded successfully');
    console.log(`Topic: ${config.topic}`);
    console.log(`Bots: ${config.bots.map(b => b.name).join(', ')}`);
    
    // Check API keys for configured providers
    const requiredProviders = [...new Set(config.bots.map(b => b.provider))];
    for (const provider of requiredProviders) {
      if (provider === 'openai' && !openaiKey) {
        throw new Error('OPENAI_API_KEY environment variable is required for OpenAI bots');
      }
      if (provider === 'anthropic' && !anthropicKey) {
        throw new Error('ANTHROPIC_API_KEY environment variable is required for Anthropic bots');
      }
      if (provider === 'openrouter' && !openrouterKey) {
        throw new Error('OPENROUTER_API_KEY environment variable is required for OpenRouter bots');
      }
    }
    
    const aiKeys = {
      openai: openaiKey,
      anthropic: anthropicKey,
      openrouter: openrouterKey
    };
    
    const channelId = config.channelId || process.env.SLACK_CHANNEL_ID;
    if (!channelId) {
      throw new Error('Channel ID must be provided in config.json or SLACK_CHANNEL_ID environment variable');
    }
    
    // Create SlackBot instances for each bot
    const slackBots = [];
    let sharedSlackBot = null;
    
    for (const bot of config.bots) {
      let botToken;
      
      if (bot.slackTokenEnv) {
        // Use bot-specific token from environment
        botToken = process.env[bot.slackTokenEnv];
        if (!botToken) {
          throw new Error(`Environment variable ${bot.slackTokenEnv} is required for bot ${bot.name}`);
        }
        console.log(`Using bot-specific token for ${bot.name}`);
      } else {
        // Use shared token (backward compatibility)
        if (!sharedSlackBot) {
          const sharedToken = process.env.SLACK_BOT_TOKEN;
          if (!sharedToken) {
            throw new Error('SLACK_BOT_TOKEN environment variable is required when bot tokens are not specified');
          }
          sharedSlackBot = new SlackBot(sharedToken, slackAppToken, channelId);
          await sharedSlackBot.initialize();
          console.log('Using shared Slack bot token');
        }
        botToken = null; // Will use sharedSlackBot
      }
      
      if (botToken) {
        const slackBot = new SlackBot(botToken, slackAppToken, channelId);
        await slackBot.initialize();
        slackBots.push(slackBot);
      } else {
        slackBots.push(sharedSlackBot);
      }
    }
    
    // Initialize bot manager
    const botManager = new BotManager(config.bots, config.topic, aiKeys, slackBots);
    
    // Start conversation - use first bot's SlackBot to start thread
    const initialMessage = await botManager.startConversation();
    const firstSlackBot = slackBots[0];
    await firstSlackBot.startThread(initialMessage);
    
    // Share thread timestamp with all bots
    const threadTs = firstSlackBot.getThreadTs();
    slackBots.forEach(bot => {
      if (bot !== firstSlackBot) {
        bot.setThreadTs(threadTs);
      }
    });
    
    // Run conversation loop
    let consecutiveNoDecision = 0;
    const maxConsecutiveNoDecision = 3; // Stop if no decision keywords for 3 turns
    
    console.log('\n🤖 Starting bot conversation...\n');
    
    while (true) {
      const response = await botManager.getNextBotResponse();
      
      if (!response) {
        console.log('\n⚠️  Maximum turns reached. Ending conversation.');
        break;
      }
      
      // Post message to Slack using the bot's specific SlackBot instance
      await response.slackBot.postMessage(response.message, response.botName);
      
      console.log(`Turn ${response.turn}: ${response.botName} responded`);
      
      // Check for decision
      if (botManager.hasReachedDecision(response.message)) {
        console.log(`\n✅ Decision/conclusion reached by ${response.botName}!`);
        console.log('Ending conversation.\n');
        break;
      }
      
      consecutiveNoDecision++;
      if (consecutiveNoDecision >= maxConsecutiveNoDecision) {
        // Check if we've had enough turns to reasonably expect a decision
        if (botManager.getCurrentTurn() >= 6) {
          console.log('\n⚠️  No clear decision detected after multiple turns. Ending conversation.\n');
          break;
        }
        consecutiveNoDecision = 0; // Reset if still early in conversation
      }
      
      // Small delay between messages for readability
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
    
    console.log('Conversation completed!');
    
    // Keep the app running for a bit to ensure all messages are sent
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    // Stop all Slack bots
    for (const bot of slackBots) {
      if (bot && typeof bot.stop === 'function') {
        await bot.stop();
      }
    }
    
    process.exit(0);
    
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

main();

