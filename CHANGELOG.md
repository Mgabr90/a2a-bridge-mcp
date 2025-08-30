# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2025-01-24

### Added
- Initial release of A2A Bridge MCP Server
- **NPM Package** (`@a2a-bridge/mcp-server`)
  - One-command installation with `npx @a2a-bridge/mcp-server install`
  - Automatic OS detection and configuration (macOS, Linux, Windows/WSL)
  - Seamless Claude Desktop integration without manual config editing
  - Intelligent Gemini CLI validation and setup assistance
  - Support for both API key and OAuth authentication methods
- **Desktop Extension (DXT)** package
  - Drag-and-drop installation in Claude Desktop
  - User-friendly configuration interface
  - Secure credential storage
  - Bundled dependencies for zero-config setup
- **MCP Tools** available in Claude Code:
  - `register_agent` - Register A2A-compatible agents
  - `list_agents` - List all registered agents
  - `send_message` - Send messages to agents
  - `get_task_result` - Retrieve task results
  - `gemini_chat` - Direct Gemini AI chat
- **CLI Commands** for management:
  - `a2a-mcp-install` - Complete installation and setup toolkit
  - `a2a-bridge-mcp` - Server management and diagnostics
- **Cross-platform Support**:
  - macOS with full app integration and auto-restart
  - Linux with comprehensive configuration management
  - Windows via WSL with cross-platform bridge functionality
- **Comprehensive Documentation**:
  - Installation guides for all platforms
  - Troubleshooting documentation
  - API reference and usage examples
- **Test Suite**:
  - Unit tests for core functionality
  - Integration tests for full workflow
  - Automated validation of package structure
- **Developer Experience**:
  - Professional error handling with clear solutions
  - Built-in diagnostics and health checking
  - Automatic backups of existing configurations

### Technical Details
- **Node.js 18+** requirement for modern JavaScript features
- **Agent-to-Agent (A2A) protocol** implementation
- **Model Context Protocol (MCP)** server integration
- **JSON-RPC 2.0** communication standard
- **Persistent storage** of agent registrations and task history
- **Streaming support** for real-time communication
- **Automatic dependency management** and validation

### Distribution Formats
- **NPM Package**: Traditional npm installation with CLI tools
- **Desktop Extension**: Modern DXT format for one-click installation
- **Source Code**: Available for developers and contributors

### Breaking Changes
- None (initial release)

### Migration Guide
- This is the initial release, no migration needed
- Replaces previous Python-based implementations
- Consolidates multiple experimental approaches into production-ready solution

### Known Issues
- Windows requires WSL for Gemini CLI functionality
- Some npm dependency warnings for deprecated packages (non-breaking)

### Contributors
- A2A Bridge Project Team
- Community testing and feedback

---

## Future Releases

### [1.1.0] - Planned
- Enhanced error recovery and retry mechanisms
- Additional A2A agent integrations
- Performance optimizations for large-scale deployments
- Extended test coverage

### [1.2.0] - Planned  
- Docker containerization option
- Enterprise authentication support
- Plugin system for custom agents
- Advanced configuration templating

---

For more details about any release, see the [GitHub Releases](https://github.com/a2a-bridge-project/releases) page.