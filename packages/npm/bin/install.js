#!/usr/bin/env node

/**
 * A2A Bridge MCP Server Auto-Installer
 * Automatic installation and configuration for Claude Desktop integration
 */

import { Command } from 'commander';
import chalk from 'chalk';
import inquirer from 'inquirer';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

import UnifiedConfigManager from '../dist/config/unified-manager.js';
import GeminiCLIInstaller from '../dist/gemini/installer.js';
import GeminiCLIAuthenticator from '../dist/gemini/authenticator.js';
import TestRunner from '../dist/verification/test-runner.js';
import AutoRecovery from '../dist/verification/auto-recovery.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const program = new Command();

class A2ABridgeInstaller {
    constructor() {
        this.platform = os.platform();
        this.configManager = new UnifiedConfigManager();
        this.geminiInstaller = new GeminiCLIInstaller();
        this.geminiAuthenticator = new GeminiCLIAuthenticator();
        this.testRunner = new TestRunner();
        this.autoRecovery = new AutoRecovery();
        this.serverPath = path.resolve(__dirname, '..', 'dist', 'index.js');
        this.environment = null;
    }

    /**
     * Display welcome banner
     */
    displayBanner() {
        console.log(chalk.bold.magenta(`
╔════════════════════════════════════════════════════════════╗
║                                                            ║
║           🌉 A2A Bridge MCP Server Installer               ║
║                                                            ║
║    Seamless integration between Claude Code & Gemini CLI   ║
║                                                            ║
╚════════════════════════════════════════════════════════════╝
        `));
        console.log(chalk.blue(`Platform: ${this.platform}`));
        console.log(chalk.blue(`Node.js: ${process.version}`));
        console.log('');
    }

    /**
     * Check system requirements
     */
    async checkSystemRequirements() {
        console.log(chalk.bold.blue('🔍 Checking system requirements...'));
        
        const requirements = [];
        
        // Check Node.js version
        const nodeVersion = process.version.replace('v', '');
        const [major] = nodeVersion.split('.');
        if (parseInt(major) < 18) {
            requirements.push({
                name: 'Node.js',
                status: 'error',
                message: `Node.js 18+ required (found ${nodeVersion}). Please upgrade from https://nodejs.org`
            });
        } else {
            requirements.push({
                name: 'Node.js',
                status: 'success',
                message: `v${nodeVersion}`
            });
        }

        // Check npm availability
        try {
            const { exec } = await import('child_process');
            const { promisify } = await import('util');
            const execAsync = promisify(exec);
            
            const { stdout } = await execAsync('npm --version');
            requirements.push({
                name: 'npm',
                status: 'success',
                message: `v${stdout.trim()}`
            });
        } catch (error) {
            requirements.push({
                name: 'npm',
                status: 'error',
                message: 'npm not found. Please install Node.js from https://nodejs.org'
            });
        }

        // Display results
        for (const req of requirements) {
            if (req.status === 'success') {
                console.log(chalk.green(`  ✅ ${req.name}: ${req.message}`));
            } else {
                console.log(chalk.red(`  ❌ ${req.name}: ${req.message}`));
            }
        }

        const hasErrors = requirements.some(req => req.status === 'error');
        if (hasErrors) {
            console.log(chalk.red.bold('\n❌ System requirements not met. Please resolve the issues above and try again.'));
            return false;
        }

        console.log(chalk.green.bold('\n✅ System requirements satisfied!'));
        return true;
    }

    /**
     * Interactive installation flow
     */
    async interactiveInstall() {
        this.displayBanner();

        // Check system requirements
        if (!await this.checkSystemRequirements()) {
            process.exit(1);
        }

        console.log(chalk.bold.blue('\n🚀 Starting unified installation process...\n'));

        // Step 1: Environment Detection
        console.log(chalk.bold.cyan('🔍 Step 1: Environment Detection'));
        this.environment = await this.configManager.detectEnvironment();
        this.testRunner.init(this.environment);
        
        console.log(chalk.green(`✅ Detected ${this.environment.os} with ${Object.keys(this.environment.products).length} Claude product(s)`));

        // Step 2: Gemini CLI Installation (FORCED)
        console.log(chalk.bold.cyan('\n📦 Step 2: Gemini CLI Installation (Required)'));
        await this.geminiInstaller.ensureInstallation();
        await this.geminiInstaller.testBasicFunctionality();

        // Step 3: Authentication (FORCED)
        console.log(chalk.bold.cyan('\n🔐 Step 3: Authentication Setup (Required)'));
        await this.geminiAuthenticator.enforceAuthentication();

        // Step 4: Configuration (All Products)
        console.log(chalk.bold.cyan('\n🔧 Step 4: Configuration Setup (All Products)'));
        const configResults = await this.configManager.configureAllProducts(this.serverPath);
        
        console.log(chalk.green(`✅ Configured ${configResults.successful.length} product(s) successfully`));
        if (configResults.failed.length > 0) {
            console.log(chalk.yellow(`⚠️  ${configResults.failed.length} configuration(s) failed but continuing...`));
        }

        // Step 3: Verification
        console.log(chalk.bold.cyan('\n🧪 Step 3: Installation Verification'));
        await this.verifyInstallation();

        // Step 4: Show completion info
        this.showCompletionInfo();
    }

    /**
     * Verify installation using comprehensive test runner
     */
    async verifyInstallation() {
        console.log(chalk.blue('Running comprehensive verification tests...'));
        
        const testsPassed = await this.testRunner.runAllTests();
        
        if (!testsPassed) {
            console.log(chalk.yellow('\n🔧 Some tests failed. Running auto-recovery...'));
            await this.autoRecovery.diagnoseAndRepair();
        }
        
        return testsPassed;
    }

    /**
     * Show completion information
     */
    showCompletionInfo() {
        console.log(chalk.bold.green('\n🎉 Installation Complete!'));
        console.log(chalk.gray('═'.repeat(60)));
        
        console.log(chalk.bold.blue('\n📋 What was installed:'));
        console.log('  • A2A Bridge MCP Server');
        console.log('  • Claude Desktop integration');
        console.log('  • Gemini CLI validation and setup');
        
        console.log(chalk.bold.blue('\n🛠️  Available Tools in Claude Products:'));
        if (this.environment?.products?.claudeDesktop?.installed) {
            console.log('  📱 Claude Desktop:');
            console.log('    • register_agent   - Register new A2A agents');
            console.log('    • list_agents      - List registered agents');
            console.log('    • send_message     - Send messages to agents');
            console.log('    • get_task_result  - Retrieve task results');
        }
        if (this.environment?.products?.claudeCode?.installed) {
            console.log('  💻 Claude Code:');
            console.log('    • a2a-bridge tools available via MCP');
            console.log('    • Direct Gemini CLI integration');
        }

        console.log(chalk.bold.blue('\n🚀 Quick Start:'));
        if (this.environment?.products?.claudeDesktop?.installed) {
            console.log('  📱 Claude Desktop:');
            console.log('    1. Restart Claude Desktop to load the MCP server');
            console.log('    2. Look for A2A Bridge tools in the interface');
        }
        if (this.environment?.products?.claudeCode?.installed) {
            console.log('  💻 Claude Code:');
            console.log('    1. Open Claude Code terminal');
            console.log('    2. A2A Bridge tools are available via MCP');
            console.log('    3. Try: "List all available agents"');
        }
        console.log('  🤖 Both: Chat with Gemini about any topic!');

        console.log(chalk.bold.blue('\n📁 Configuration Files:'));
        if (this.environment?.products?.claudeDesktop?.installed) {
            console.log(`  • Claude Desktop: ${this.configManager.getClaudeDesktopConfigPath()}`);
        }
        if (this.environment?.products?.claudeCode?.installed) {
            console.log('  • Claude Code: ~/.claude.json (user-level)');
        }
        console.log(`  • MCP Server: ${this.serverPath}`);
        console.log(`  • Data Storage: ${path.join(os.homedir(), '.a2a-bridge')}`);
        console.log('  • Credentials: Secure OS storage');

        console.log(chalk.bold.blue('\n🆘 Troubleshooting:'));
        console.log('  • Run: a2a-bridge-mcp diagnose');
        console.log('  • Run: a2a-bridge-mcp repair');
        console.log('  • Run: a2a-bridge-mcp test');
        console.log('  • Verify Gemini CLI: gemini --version');

        console.log(chalk.bold.blue('\n🔗 Next Steps:'));
        console.log('  • Visit: https://github.com/a2a-bridge-project');
        console.log('  • Documentation: README.md');
        console.log('  • Issues: GitHub Issues');

        console.log(chalk.bold.green('\n✨ Happy coding with AI-to-AI collaboration!'));
    }

    /**
     * Test installation using comprehensive test suite
     */
    async testInstallation() {
        console.log(chalk.bold.blue('🧪 Running Comprehensive Installation Tests\n'));

        // Initialize environment
        this.environment = await this.configManager.detectEnvironment();
        this.testRunner.init(this.environment);

        // Run all tests
        const allPassed = await this.testRunner.runAllTests();
        
        if (allPassed) {
            console.log(chalk.green.bold('\n🎉 All tests passed! Installation is working perfectly.'));
        } else {
            console.log(chalk.yellow.bold('\n⚠️  Some tests failed. Run "a2a-bridge-mcp repair" to fix issues.'));
        }
        
        return allPassed;
    }

    /**
     * Uninstall with comprehensive cleanup
     */
    async uninstall() {
        console.log(chalk.bold.yellow('🗑️  Uninstalling A2A Bridge MCP Server\n'));

        const { confirmUninstall } = await inquirer.prompt([
            {
                type: 'confirm',
                name: 'confirmUninstall',
                message: 'Are you sure you want to uninstall A2A Bridge MCP Server?',
                default: false
            }
        ]);

        if (!confirmUninstall) {
            console.log(chalk.blue('Uninstall cancelled'));
            return;
        }

        try {
            // Detect environment first
            this.environment = await this.configManager.detectEnvironment();
            
            // Remove from all Claude products
            const uninstallResults = await this.configManager.removeFromAllProducts();
            
            for (const result of uninstallResults.successful) {
                console.log(chalk.green(`✅ Removed from ${result.product}`));
            }
            
            for (const result of uninstallResults.failed) {
                console.log(chalk.yellow(`⚠️  Could not remove from ${result.product}: ${result.error}`));
            }

            // Clear stored credentials
            await this.geminiAuthenticator.clearCredentials();

            // Clean up data directory
            const fs = await import('fs-extra');
            const dataDir = path.join(os.homedir(), '.a2a-bridge');
            if (await fs.pathExists(dataDir)) {
                await fs.remove(dataDir);
                console.log(chalk.green('✅ Cleaned up data directory'));
            }

            console.log(chalk.green.bold('\n✅ Uninstallation complete!'));
            console.log(chalk.yellow('Note: Gemini CLI was left installed as it may be used by other applications'));
            console.log(chalk.yellow('To remove it: npm uninstall -g @google/gemini-cli'));

        } catch (error) {
            console.log(chalk.red(`❌ Uninstall error: ${error.message}`));
        }
    }
}

// CLI Commands
program
    .name('a2a-mcp-install')
    .description('A2A Bridge MCP Server installer')
    .version('1.0.0');

program
    .command('install')
    .description('Interactive installation of A2A Bridge MCP Server')
    .action(async () => {
        const installer = new A2ABridgeInstaller();
        await installer.interactiveInstall();
    });

program
    .command('test')
    .description('Test the installation')
    .action(async () => {
        const installer = new A2ABridgeInstaller();
        await installer.testInstallation();
    });

program
    .command('uninstall')
    .description('Remove A2A Bridge MCP Server')
    .action(async () => {
        const installer = new A2ABridgeInstaller();
        await installer.uninstall();
    });

// Default action (when run without command)
if (process.argv.length <= 2) {
    console.log(chalk.bold.blue('A2A Bridge MCP Server Installer\n'));
    console.log('Usage:');
    console.log('  a2a-mcp-install install    # Interactive installation');
    console.log('  a2a-mcp-install test       # Test installation');
    console.log('  a2a-mcp-install uninstall  # Remove installation');
    console.log('\nFor automatic installation, run:');
    console.log(chalk.cyan('  a2a-mcp-install install'));
} else {
    program.parse();
}

export default A2ABridgeInstaller;