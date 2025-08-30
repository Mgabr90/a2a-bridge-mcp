# Getting Started with A2A Bridge MCP Server

## Quick Start

1. **Install and authenticate Gemini CLI:**
   ```bash
   npm install -g @google/gemini-cli
   gemini auth
   ```

2. **Run automatic setup:**
   ```bash
   a2a-mcp-install install
   ```

3. **Restart Claude Desktop**

4. **Test in Claude Code:**
   - "List available agents"
   - "Chat with Gemini about JavaScript"

## Manual Configuration

If automatic setup fails, you can manually configure:

1. **Check status:**
   ```bash
   a2a-bridge-mcp status
   ```

2. **Setup manually:**
   ```bash
   a2a-bridge-mcp setup
   ```

3. **Test installation:**
   ```bash
   a2a-bridge-mcp test
   ```

## Troubleshooting

- **Gemini CLI issues:** Ensure it's installed globally and authenticated
- **Claude Desktop issues:** Verify the config file location
- **Permission issues:** Try running with appropriate permissions

## Support

- GitHub: https://github.com/a2a-bridge-project
- Issues: https://github.com/a2a-bridge-project/issues
