import OpenAI from 'openai';
import Anthropic from '@anthropic-ai/sdk';

export class AIClient {
  constructor(provider, apiKey, model = null) {
    this.provider = provider;
    this.model = model;
    
    if (provider === 'openai') {
      if (!apiKey) {
        throw new Error('OpenAI API key is required');
      }
      this.client = new OpenAI({ apiKey });
    } else if (provider === 'anthropic') {
      if (!apiKey) {
        throw new Error('Anthropic API key is required');
      }
      this.client = new Anthropic({ apiKey });
    } else if (provider === 'openrouter') {
      if (!apiKey) {
        throw new Error('OpenRouter API key is required');
      }
      // OpenRouter uses OpenAI-compatible API with custom base URL
      this.client = new OpenAI({
        apiKey: apiKey,
        baseURL: 'https://openrouter.ai/api/v1'
      });
      // Default model if not specified
      this.model = model || 'openai/gpt-4';
    } else {
      throw new Error(`Unsupported provider: ${provider}`);
    }
  }
  
  async generateResponse(messages, systemPrompt, botName) {
    try {
      if (this.provider === 'openai') {
        return await this._generateOpenAIResponse(messages, systemPrompt);
      } else if (this.provider === 'anthropic') {
        return await this._generateAnthropicResponse(messages, systemPrompt);
      } else if (this.provider === 'openrouter') {
        return await this._generateOpenRouterResponse(messages, systemPrompt);
      }
    } catch (error) {
      console.error(`Error generating response for ${botName} (${this.provider}):`, error);
      throw error;
    }
  }
  
  async _generateOpenAIResponse(messages, systemPrompt) {
    const response = await this.client.chat.completions.create({
      model: 'gpt-4',
      messages: [
        { role: 'system', content: systemPrompt },
        ...messages
      ],
      temperature: 0.7,
      max_tokens: 500
    });
    
    return response.choices[0].message.content.trim();
  }
  
  async _generateAnthropicResponse(messages, systemPrompt) {
    // Convert messages to Anthropic format
    const anthropicMessages = messages.map(msg => {
      if (msg.role === 'assistant') {
        return { role: 'assistant', content: msg.content };
      } else if (msg.role === 'user') {
        return { role: 'user', content: msg.content };
      }
      return null;
    }).filter(Boolean);
    
    const response = await this.client.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 500,
      system: systemPrompt,
      messages: anthropicMessages
    });
    
    return response.content[0].text.trim();
  }
  
  async _generateOpenRouterResponse(messages, systemPrompt) {
    // OpenRouter uses OpenAI-compatible API format
    const response = await this.client.chat.completions.create({
      model: this.model,
      messages: [
        { role: 'system', content: systemPrompt },
        ...messages
      ],
      temperature: 0.7,
      max_tokens: 500
    });
    
    return response.choices[0].message.content.trim();
  }
}

