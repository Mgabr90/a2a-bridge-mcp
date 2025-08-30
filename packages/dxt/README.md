# A2A Bridge MCP Server - Desktop Extension

## Overview

The A2A Bridge MCP Server Desktop Extension provides seamless integration between Claude Code and Google Gemini CLI through standardized Agent-to-Agent (A2A) and Model Context Protocol (MCP) protocols.

## Features

🌉 **Seamless Bridge**: Direct communication between Claude Code and Gemini CLI  
🔐 **Flexible Authentication**: Support for both API keys and OAuth  
🤖 **AI-to-AI Communication**: Real-time message routing via A2A protocol  
📡 **Auto Discovery**: Automatic agent registration and discovery  
💾 **Persistent Storage**: Agent and task history management  
⚡ **Real-time Processing**: Instant message routing and responses  
🛠️ **Complete MCP Tools**: Full suite of agent management tools  
🔧 **Easy Setup**: One-click installation through Claude Desktop  

## Installation

### Method 1: One-Click Installation (Recommended)

1. Download the `a2a-bridge.dxt` file
2. Drop it into Claude Desktop
3. Follow the configuration prompts
4. Restart Claude Desktop

### Method 2: Manual Installation

1. Install the DXT CLI: `npm install -g @anthropic-ai/dxt`
2. Clone or download this package
3. Run: `dxt pack` in the package directory
4. Install the generated .dxt file in Claude Desktop

## Configuration

### Required Setup

1. **Install Gemini CLI**:
   ```bash
   npm install -g @google/gemini-cli
   ```

2. **Authenticate with Google**:
   ```bash
   gemini auth
   ```
   
   *OR* provide a Gemini API key in the extension settings.

### Extension Settings

- **Gemini API Key**: Your Google API key (optional if using OAuth)
- **Default Model**: Choose your preferred Gemini model
- **Auto-register**: Automatically register Gemini CLI as an agent
- **Data Directory**: Location for storing agent and task data

## Available Tools

Once installed, the following MCP tools will be available in Claude Code:

### `register_agent`
Register new A2A-compatible agents with the bridge.
```
Parameters:
- url: Agent URL
- name: Optional display name
```

### `list_agents`
Display all registered agents and their capabilities.

### `send_message`
Send messages to registered agents.
```
Parameters:
- agent_url: Target agent (use "gemini-cli://local" for Gemini)
- message: Your message
```

### `gemini_chat`
Chat directly with Google Gemini AI.
```
Parameters:
- prompt: Your message/question
- model: Gemini model (optional)
```

### `get_task_result`
Retrieve results from recent tasks.
```
Parameters:
- task_id: Task ID (use "latest" for most recent)
```

## Usage Examples

### Quick Start with Gemini

1. **Test the connection**:
   "List all registered agents"

2. **Chat with Gemini**:
   "Use Gemini to explain quantum computing"

3. **Send a message**:
   "Send a message to gemini-cli://local asking about JavaScript best practices"

### Advanced Usage

1. **Register external agents**:
   ```
   Register agent with URL: http://my-ai-agent:8080
   ```

2. **Check task history**:
   ```
   Get the latest task result
   ```

## Troubleshooting

### Common Issues

**"Gemini CLI not found"**
- Install Gemini CLI: `npm install -g @google/gemini-cli`
- Verify installation: `gemini --version`

**"Authentication failed"**
- Run: `gemini auth`
- Or provide API key in extension settings
- Get API key: https://aistudio.google.com/app/apikey

**"MCP tools not visible"**
- Restart Claude Desktop completely
- Check Developer tab for error messages
- Verify extension is enabled

**"Agent registration fails"**
- Check network connectivity
- Verify agent URL is accessible
- Ensure agent supports A2A protocol

### Debug Information

Enable debug logging by setting environment variables:
```bash
export NODE_ENV=development
export A2A_DEBUG=true
```

## Support

- **GitHub**: https://github.com/a2a-bridge-project
- **Issues**: https://github.com/a2a-bridge-project/issues
- **Documentation**: https://github.com/a2a-bridge-project#readme
- **Discussions**: https://github.com/a2a-bridge-project/discussions

## Version History

### v1.0.0 (2025-01-24)
- Initial release with full A2A bridge functionality
- Complete MCP tool suite implementation
- Desktop Extension packaging
- Support for both API key and OAuth authentication
- Auto-registration of Gemini CLI
- Comprehensive error handling and troubleshooting

## License

MIT License - see LICENSE file for details.

## Contributing

We welcome contributions! Please see our contributing guidelines and code of conduct.

---

**Happy AI-to-AI collaboration! 🚀**