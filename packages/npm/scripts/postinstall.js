#!/usr/bin/env node

/**
 * Post-installation script for A2A Bridge MCP Server
 * Runs automatically after npm install to guide users through setup
 */

import chalk from 'chalk';
import os from 'os';
import fs from 'fs-extra';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PLATFORM = os.platform();

// Check if this is a global installation
const isGlobalInstall = process.env.npm_config_global === 'true';

// Skip postinstall in CI environments or if explicitly disabled
const skipPostInstall = process.env.CI === 'true' || 
                        process.env.SKIP_POSTINSTALL === 'true' ||
                        process.env.npm_config_production === 'true';

/**
 * Display installation success message
 */
function displayWelcome() {
    console.log(chalk.green('\n🎉 A2A Bridge MCP Server installed successfully!'));
    console.log(chalk.blue('   Agent-to-Agent communication between Claude Code and Gemini CLI'));
    console.log(chalk.gray('   ═══════════════════════════════════════════════════════════════\n'));
}

/**
 * Display platform-specific setup instructions
 */
function displayPlatformInstructions() {
    console.log(chalk.blue('📋 Next Steps:\n'));

    switch (PLATFORM) {
        case 'darwin':
            console.log(chalk.cyan('🍎 macOS Setup:'));
            console.log('  1. Ensure Gemini CLI is installed and authenticated');
            console.log('  2. Configure Claude Desktop integration');
            console.log('  3. Restart Claude Desktop');
            console.log();
            break;

        case 'linux':
            console.log(chalk.cyan('🐧 Linux Setup:'));
            console.log('  1. Ensure Gemini CLI is installed and authenticated');
            console.log('  2. Configure Claude Desktop integration');
            console.log('  3. Restart Claude Desktop');
            console.log();
            break;

        case 'win32':
            console.log(chalk.yellow('🪟 Windows Setup:'));
            console.log('  ⚠️  Claude Code requires WSL on Windows!');
            console.log('  1. Ensure you\'re running in WSL environment');
            console.log('  2. Follow Linux instructions within WSL');
            console.log('  3. Configure Claude Desktop in Windows');
            console.log();
            break;

        default:
            console.log(chalk.red(`❓ Platform ${PLATFORM} may not be fully supported`));
            console.log('  Please refer to documentation for manual setup');
            console.log();
    }
}

/**
 * Display auto-configuration options
 */
function displayConfigurationOptions() {
    if (isGlobalInstall) {
        console.log(chalk.blue('🚀 Automatic Setup (Recommended):'));
        console.log(chalk.cyan('  a2a-mcp-install install'));
        console.log('  ↳ Automated installation with interactive prompts\n');
        
        console.log(chalk.blue('🔧 Manual Configuration:'));
        console.log(chalk.cyan('  a2a-bridge-mcp setup'));
        console.log('  ↳ Configure Claude Desktop integration\n');
        
        console.log(chalk.blue('📊 Check Status:'));
        console.log(chalk.cyan('  a2a-bridge-mcp status'));
        console.log('  ↳ Verify installation and configuration\n');
        
        console.log(chalk.blue('🧪 Test Installation:'));
        console.log(chalk.cyan('  a2a-bridge-mcp test'));
        console.log('  ↳ Run diagnostics and connection tests\n');
    } else {
        console.log(chalk.blue('🚀 Get Started:'));
        console.log('  Since this was installed locally, you can:');
        console.log(chalk.cyan('  npx a2a-mcp-install install'));
        console.log('  ↳ Run the automated installer\n');
    }
}

/**
 * Display requirements checklist
 */
function displayRequirements() {
    console.log(chalk.blue('✅ Requirements Checklist:'));
    console.log('  □ Node.js 18+ (you have ' + process.version + ')');
    console.log('  □ Gemini CLI installed: npm install -g @google/gemini-cli');
    console.log('  □ Gemini CLI authenticated: gemini auth');
    console.log('  □ Claude Desktop installed and running');
    console.log('  □ Claude Code (optional, for full integration)');
    console.log();
}

/**
 * Display helpful links and documentation
 */
function displayDocumentation() {
    console.log(chalk.blue('📖 Documentation & Support:'));
    console.log('  🔗 GitHub: https://github.com/a2a-bridge-project');
    console.log('  📚 README: https://github.com/a2a-bridge-project#readme');
    console.log('  🐛 Issues: https://github.com/a2a-bridge-project/issues');
    console.log('  💬 Discussions: https://github.com/a2a-bridge-project/discussions');
    console.log();
}

/**
 * Display tools that will be available
 */
function displayAvailableTools() {
    console.log(chalk.blue('🛠️  Available MCP Tools:'));
    console.log('  • register_agent   - Register new A2A agents');
    console.log('  • list_agents      - List registered agents  ');
    console.log('  • send_message     - Send messages to agents');
    console.log('  • get_task_result  - Retrieve task results');
    console.log('  • gemini_chat      - Direct Gemini AI chat');
    console.log();
}

/**
 * Display troubleshooting tips
 */
function displayTroubleshooting() {
    console.log(chalk.yellow('🔍 Common Issues & Solutions:'));
    console.log('  • "Gemini CLI not found" → npm install -g @google/gemini-cli');
    console.log('  • "Not authenticated" → gemini auth');
    console.log('  • "Claude Desktop not found" → Install Claude Desktop app');
    console.log('  • "MCP server not loading" → Check Claude Desktop config');
    console.log();
}

/**
 * Create a simple getting started file
 */
async function createGettingStartedFile() {
    try {
        const packageRoot = path.resolve(__dirname, '..');
        const gettingStartedPath = path.join(packageRoot, 'GETTING_STARTED.md');
        
        const content = `# Getting Started with A2A Bridge MCP Server

## Quick Start

1. **Install and authenticate Gemini CLI:**
   \`\`\`bash
   npm install -g @google/gemini-cli
   gemini auth
   \`\`\`

2. **Run automatic setup:**
   \`\`\`bash
   a2a-mcp-install install
   \`\`\`

3. **Restart Claude Desktop**

4. **Test in Claude Code:**
   - "List available agents"
   - "Chat with Gemini about JavaScript"

## Manual Configuration

If automatic setup fails, you can manually configure:

1. **Check status:**
   \`\`\`bash
   a2a-bridge-mcp status
   \`\`\`

2. **Setup manually:**
   \`\`\`bash
   a2a-bridge-mcp setup
   \`\`\`

3. **Test installation:**
   \`\`\`bash
   a2a-bridge-mcp test
   \`\`\`

## Troubleshooting

- **Gemini CLI issues:** Ensure it's installed globally and authenticated
- **Claude Desktop issues:** Verify the config file location
- **Permission issues:** Try running with appropriate permissions

## Support

- GitHub: https://github.com/a2a-bridge-project
- Issues: https://github.com/a2a-bridge-project/issues
`;

        await fs.writeFile(gettingStartedPath, content);
        console.log(chalk.gray(`📄 Created getting started guide: ${gettingStartedPath}`));
    } catch (error) {
        // Silently ignore file creation errors
        console.error('Note: Could not create getting started guide');
    }
}

/**
 * Main postinstall function
 */
async function main() {
    // Skip postinstall in certain environments
    if (skipPostInstall) {
        console.log('Skipping post-installation setup (CI environment)');
        return;
    }

    try {
        displayWelcome();
        displayRequirements();
        displayPlatformInstructions();
        displayConfigurationOptions();
        displayAvailableTools();
        displayTroubleshooting();
        displayDocumentation();
        
        // Create getting started file
        await createGettingStartedFile();

        console.log(chalk.green.bold('✨ Ready to bridge Claude Code with Gemini CLI!\n'));
        
        if (isGlobalInstall) {
            console.log(chalk.cyan.bold('💡 Quick Start: a2a-mcp-install install'));
        } else {
            console.log(chalk.cyan.bold('💡 Quick Start: npx a2a-mcp-install install'));
        }
        
    } catch (error) {
        console.error(chalk.red('Post-installation setup encountered an error:'), error.message);
        console.log(chalk.yellow('You can still use the package - run the setup manually when ready.'));
    }
}

// Run postinstall
main().catch(error => {
    console.error('Postinstall script failed:', error.message);
    // Don't exit with error - installation should still work
});