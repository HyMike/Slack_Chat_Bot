
import pkg from '@slack/bolt';
const { App } = pkg;

export class SlackBot {
  constructor(token, appToken, channelId) {
    this.app = new App({
      token: token,
      appToken: appToken,
      socketMode: true
    });
    this.channelId = channelId;
    this.threadTs = null;
  }
  
  async initialize() {
    await this.app.start();
    console.log('⚡️ Slack bot is running!');
  }
  
  async startThread(initialMessage) {
    try {
      const result = await this.app.client.chat.postMessage({
        channel: this.channelId,
        text: initialMessage,
      });
      
      this.threadTs = result.ts;
      console.log(`Thread started with timestamp: ${this.threadTs}`);
      return this.threadTs;
    } catch (error) {
      console.error('Error starting thread:', error);
      throw error;
    }
  }
  
  async postMessage(message, botName) {
    if (!this.threadTs) {
      throw new Error('Thread not started. Call startThread() first.');
    }
    
    try {
      // Remove bot name prefix - each bot posts as itself
      await this.app.client.chat.postMessage({
        channel: this.channelId,
        thread_ts: this.threadTs,
        text: message,
      });
      console.log(`Posted message from ${botName}`);
    } catch (error) {
      console.error(`Error posting message from ${botName}:`, error);
      throw error;
    }
  }
  
  setThreadTs(threadTs) {
    this.threadTs = threadTs;
  }
  
  getThreadTs() {
    return this.threadTs;
  }
  
  async stop() {
    await this.app.stop();
    console.log('Slack bot stopped');
  }
}


    // {
    //   "name": "Jordan",
    //   "personality": "a strategic operations director who considers both business and employee perspectives",
    //   "provider": "openai",
    //   "slackTokenEnv": "SLACK_BOT_TOKEN_JORDAN"
    // }