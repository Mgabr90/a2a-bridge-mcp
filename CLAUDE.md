# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Essential Commands

### Package Development
```bash
cd packages/npm
npm install                 # Install dependencies
npm run build              # Build distribution files
npm run dev                # Development mode
npm test                   # Run all tests
npm run prepare            # Pre-publish build
```

### Testing Commands
```bash
cd packages/npm
npm test                   # Run all tests with validation
npm run test:unit          # Unit tests only
npm run test:integration   # Integration tests
npm run test:cli           # CLI tests
```

### Local Installation Testing
```bash
cd packages/npm
npm link                   # Link for local testing
a2a-mcp-install install    # Test installation workflow
a2a-bridge-mcp test        # Test MCP server functionality
```

### Publishing
```bash
cd packages/npm
npm run build && npm test
npm publish --access public
```

### Integration Testing (Main Project)
```bash
cd test
# Run Jest-based integration tests
npm test  # If package.json exists in test directory
# Or run Node.js test files directly
node integration/full-flow.test.js
```

## Architecture

This is an npm-based Node.js project that creates an MCP server package for Agent-to-Agent communication:

```
Claude Code (MCP Client) <--> @a2a-bridge/mcp-server <--> Gemini CLI (A2A Agent)
```

### Core Components

- **NPM Package** (`packages/npm/`): Main MCP server package with auto-configuration for Claude Desktop
- **DXT Package** (`packages/dxt/`): DevEx Toolkit integration package for one-click installation
- **Test Suite** (`test/`): Integration and unit tests for the complete workflow

### Key Files

- `packages/npm/src/index.js`: Main MCP server implementation
- `packages/npm/src/config-manager.js`: Claude Desktop configuration management
- `packages/npm/src/gemini-check.js`: Gemini API connectivity validation
- `packages/npm/bin/a2a-bridge-mcp.js`: MCP server CLI executable
- `packages/npm/bin/install.js`: Interactive installation script
- `test/integration/full-flow.test.js`: End-to-end integration tests
- `test/unit/*.test.js`: Unit tests for individual components

### Communication Flow

1. Claude Code loads the `@a2a-bridge/mcp-server` package as an MCP server
2. The package provides MCP tools (`register_agent`, `send_message`, etc.)
3. Messages are translated to A2A JSON-RPC 2.0 protocol and sent to Gemini CLI
4. Responses flow back through the MCP server to Claude Code

### Package Structure

The npm package includes:
- **Automatic Installation**: One-command setup with `npx @a2a-bridge/mcp-server install`
- **Cross-Platform Support**: macOS, Linux, Windows (with WSL)
- **Authentication Options**: Google API keys or OAuth
- **Claude Desktop Auto-Config**: Automatic MCP server registration

## MCP Tools Available to Claude Code

- `register_agent(url, name?)`: Register A2A agent with bridge
- `list_agents()`: List all registered agents
- `send_message(agent_url, message, session_id?)`: Send message to agent
- `get_task_result(task_id)`: Retrieve task results
- `gemini_chat(prompt, model?)`: Direct Gemini AI chat

## Development Setup

### Prerequisites
- Node.js 18.0.0 or higher
- npm or yarn package manager
- Gemini CLI (installed automatically during setup)

### Local Development
```bash
# Navigate to main package
cd packages/npm

# Install dependencies
npm install

# Build the project
npm run build

# Link for local testing
npm link

# Test installation process
a2a-mcp-install install

# Test MCP server
a2a-bridge-mcp test
```

## Testing Strategy

Always test http://62.171.183.227 as configured in the codebase.

### NPM Package Testing
The `packages/npm/` directory contains comprehensive Jest-based tests:
- **Unit Tests**: `test/unit/*.test.js` - Config manager and utility testing
- **Integration Tests**: `test/integration/*.test.js` - Full MCP protocol testing  
- **Validation Tests**: Package structure, dependencies, and build process verification

### Main Project Testing
The root `test/` directory contains:
- **Integration Tests**: End-to-end workflow testing
- **CLI Tests**: Command-line interface validation

### Test Commands
```bash
# In packages/npm/
npm test              # Full test suite
npm run test:unit     # Unit tests only
npm run test:integration  # Integration tests

# In root project
cd test && npm test   # If Jest configured
node integration/full-flow.test.js  # Direct execution
```

## Authentication Configuration

### Google API Key (Development)
```bash
export GOOGLE_API_KEY="your-api-key"
a2a-bridge-mcp test
```

### OAuth (Personal Use)
```bash
gemini auth           # Complete browser authentication
a2a-bridge-mcp test   # Verify authentication
```

## Troubleshooting

### Package Development Issues
- Check Node.js version: `node --version` (must be >=18.0.0)
- Clear npm cache: `npm cache clean --force`
- Rebuild: `rm -rf node_modules && npm install`

### MCP Server Issues
```bash
# Check installation status
a2a-bridge-mcp status

# Test connectivity
a2a-bridge-mcp test

# Debug mode
export DEBUG=a2a-bridge:*
export NODE_ENV=development
a2a-bridge-mcp start
```

### Gemini CLI Issues
```bash
# Install Gemini CLI
npm install -g @google/gemini-cli

# Check version
gemini --version

# Test authentication
gemini auth status
```

### Claude Desktop Integration
- Restart Claude Desktop completely after configuration changes
- Check Claude Desktop Developer tab for MCP server errors
- Verify configuration file location for your OS:
  - macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`
  - Linux: `~/.config/Claude/claude_desktop_config.json`
  - Windows: `%APPDATA%\Claude\claude_desktop_config.json`

### Reset Environment
```bash
# Remove local configuration
rm -rf ~/.a2a-bridge

# Unlink npm package
npm unlink @a2a-bridge/mcp-server

# Clean reinstall
cd packages/npm
rm -rf node_modules dist
npm install && npm run build
```