import { AIClient } from './aiClient.js';

export class BotManager {
  constructor(bots, topic, aiKeys, slackBots) {
    this.bots = bots.map((bot, index) => ({
      ...bot,
      aiClient: new AIClient(bot.provider, aiKeys[bot.provider], bot.model),
      slackBot: slackBots[index] // Associate SlackBot instance with each bot
    }));
    this.topic = topic;
    this.conversationHistory = [];
    this.currentTurn = 0;
    this.maxTurns = 50; // Safety limit
    this.decisionKeywords = [
      'decision', 'decide', 'conclusion', 'conclude', 'agreement', 'agree',
      'consensus', 'final', 'settled', 'resolved', 'determined', 'chosen'
    ];
  }
  
  async startConversation() {
    // Initialize conversation with topic
    const initialMessage = `Let's discuss: ${this.topic}`;
    this.conversationHistory.push({
      role: 'system',
      content: initialMessage
    });
    
    return initialMessage;
  }
  
  async getNextBotResponse() {
    if (this.currentTurn >= this.maxTurns) {
      return null; // Max turns reached
    }
    
    const botIndex = this.currentTurn % this.bots.length;
    const bot = this.bots[botIndex];
    
    // Build conversation context for the bot
    const messages = this._buildMessageHistory();
    
    // Create system prompt with bot personality
    const systemPrompt = this._createSystemPrompt(bot);
    
    // Generate response
    const response = await bot.aiClient.generateResponse(
      messages,
      systemPrompt,
      bot.name
    );
    
    // Add to history
    this.conversationHistory.push({
      role: 'assistant',
      name: bot.name,
      content: response
    });
    
    this.currentTurn++;
    
    return {
      botName: bot.name,
      message: response,
      turn: this.currentTurn,
      slackBot: bot.slackBot // Include the bot's SlackBot instance
    };
  }
  
  _buildMessageHistory() {
    // Convert conversation history to format expected by AI clients
    // Format as a conversation transcript where each message shows who said it
    const messages = [];
    
    for (const msg of this.conversationHistory) {
      if (msg.role === 'system' && msg.content.startsWith('Let\'s discuss:')) {
        // Include the initial topic message
        messages.push({ role: 'user', content: msg.content });
      } else if (msg.role === 'assistant') {
        // Format bot messages as "BotName: message"
        messages.push({ 
          role: 'user', 
          content: `${msg.name}: ${msg.content}` 
        });
      }
    }
    
    return messages;
  }
  
  _createSystemPrompt(bot) {
    return `You are ${bot.name}, ${bot.personality}. 

You are participating in a group discussion about: ${this.topic}

The goal is to discuss the topic and eventually reach a decision or conclusion together. 

Guidelines:
- Be conversational and natural
- Respond to what others have said
- Contribute your perspective based on your personality
- Work towards reaching a decision or conclusion
- Keep responses concise (2-4 sentences typically)
- Sign your messages naturally as part of your response style

Current conversation participants: ${this.bots.map(b => b.name).join(', ')}`;
  }
  
  hasReachedDecision(response) {
    const lowerResponse = response.toLowerCase();
    return this.decisionKeywords.some(keyword => lowerResponse.includes(keyword));
  }
  
  getConversationHistory() {
    return this.conversationHistory;
  }
  
  getCurrentTurn() {
    return this.currentTurn;
  }
}

