# Slack Bot Chat Application

A Node.js application where multiple AI-powered bots engage in conversations with each other in Slack threads. The bots discuss topics provided in a configuration file and work towards reaching decisions or conclusions.

## Features

- Multiple AI bots (supporting OpenAI, Anthropic, and OpenRouter) chatting in Slack threads
- Configurable bot personalities and roles
- Automatic decision/conclusion detection
- Config-driven topic and bot settings
- Support for OpenAI GPT, Anthropic Claude, and any model available through OpenRouter

## Prerequisites

- Node.js (v18 or higher)
- A Slack workspace where you can create apps
- OpenAI API key (if using OpenAI bots)
- Anthropic API key (if using Anthropic bots)
- OpenRouter API key (if using OpenRouter bots)

## Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Create a Slack App

1. Go to [api.slack.com/apps](https://api.slack.com/apps)
2. Click "Create New App" → "From scratch"
3. Name your app (e.g., "Bot Chat") and select your workspace
4. Click "Create App"

### 3. Configure Slack App Permissions

1. In your app settings, go to "OAuth & Permissions" in the sidebar
2. Scroll to "Scopes" → "Bot Token Scopes" and add:
   - `chat:write` - Post messages
   - `chat:write.public` - Post to public channels
   - `channels:read` - View basic information about public channels
3. Scroll to "App-Level Tokens" and click "Generate Token and Scopes"
4. Create a token with `connections:write` scope
5. Copy the generated token (starts with `xapp-`)

### 4. Install App to Workspace

1. Go to "Install App" in the sidebar
2. Click "Install to Workspace"
3. Authorize the app
4. Copy the "Bot User OAuth Token" (starts with `xoxb-`)

### 5. Get Channel ID

1. In Slack, right-click on the channel you want to use
2. Click "View channel details" (or "View channel info")
3. Scroll down to find the Channel ID (starts with `C`)
4. Alternatively, you can use the channel name in the config file

### 6. Get API Keys

- **OpenAI**: Get your API key from [platform.openai.com/api-keys](https://platform.openai.com/api-keys)
- **Anthropic**: Get your API key from [console.anthropic.com](https://console.anthropic.com)
- **OpenRouter**: Get your API key from [openrouter.ai/keys](https://openrouter.ai/keys) - Provides access to multiple AI models through a unified API

### 7. Configure Environment Variables

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```

2. Edit `.env` and fill in your values:
   ```
   SLACK_BOT_TOKEN=xoxb-your-bot-token-here
   SLACK_APP_TOKEN=xapp-your-app-token-here
   SLACK_CHANNEL_ID=C1234567890
   OPENAI_API_KEY=sk-your-openai-api-key-here
   ANTHROPIC_API_KEY=sk-ant-your-anthropic-api-key-here
   OPENROUTER_API_KEY=sk-or-your-openrouter-api-key-here
   ```

### 8. Configure Bots and Topic

Edit `config.json`:

```json
{
  "topic": "Your discussion topic here. The bots will discuss this and reach a decision.",
  "channelId": "C1234567890",
  "bots": [
    {
      "name": "BotName1",
      "personality": "Description of bot's personality and role",
      "provider": "openai"
    },
    {
      "name": "BotName2",
      "personality": "Description of bot's personality and role",
      "provider": "anthropic"
    },
    {
      "name": "BotName3",
      "personality": "Description of bot's personality and role",
      "provider": "openrouter",
      "model": "openai/gpt-4"
    }
  ]
}
```

**Configuration Fields:**
- `topic`: The topic for the bots to discuss
- `channelId`: Slack channel ID (can also be set in `.env` as `SLACK_CHANNEL_ID`)
- `bots`: Array of bot configurations
  - `name`: Bot's name (will appear in Slack messages)
  - `personality`: Description of the bot's personality, role, and perspective
  - `provider`: Either `"openai"`, `"anthropic"`, or `"openrouter"`
  - `model`: (Optional, for OpenRouter only) Model identifier (e.g., `"openai/gpt-4"`, `"anthropic/claude-3.5-sonnet"`). Defaults to `"openai/gpt-4"` if not specified. See [OpenRouter Models](https://openrouter.ai/models) for available models.

## Usage

Run the application:

```bash
npm start
```

The application will:
1. Connect to Slack
2. Post an initial message in the specified channel starting a thread
3. Have bots take turns responding in the thread
4. Continue until bots reach a decision/conclusion or max turns are reached
5. Exit when complete

## How It Works

1. **Initialization**: The app loads configuration and connects to Slack
2. **Thread Creation**: Posts an initial message to start a thread
3. **Conversation Loop**: Bots take turns responding:
   - Each bot sees the conversation history
   - Bots respond based on their personality and the topic
   - Messages are posted to the Slack thread
4. **Decision Detection**: Monitors responses for decision/conclusion keywords
5. **Completion**: Stops when a decision is reached or max turns are hit

## Customization

### Decision Keywords

Edit `src/botManager.js` to modify the `decisionKeywords` array to change what triggers conversation end.

### Max Turns

Modify `maxTurns` in `src/botManager.js` to change the maximum number of bot responses.

### AI Models

Edit `src/aiClient.js` to change the AI models used:
- OpenAI: Currently uses `gpt-4`
- Anthropic: Currently uses `claude-3-5-sonnet-20241022`
- OpenRouter: Configure per-bot in `config.json` using the `model` field. Default is `openai/gpt-4`. See [OpenRouter Models](https://openrouter.ai/models) for all available models (e.g., `openai/gpt-4`, `anthropic/claude-3.5-sonnet`, `google/gemini-pro`, etc.)

## Troubleshooting

### "Config file not found"
- Ensure `config.json` exists in the project root

### "SLACK_BOT_TOKEN environment variable is required"
- Check that your `.env` file exists and contains all required variables
- Ensure `.env` is in the project root directory

### "Error posting message"
- Verify the bot has been added to the channel
- Check that the channel ID is correct
- Ensure the bot has the required permissions

### Bots not responding
- Verify API keys are correct and have credits/quota
- Check that the provider names in config match exactly: `"openai"`, `"anthropic"`, or `"openrouter"`
- For OpenRouter bots, verify the model identifier is correct (e.g., `"openai/gpt-4"`)

## License

ISC


