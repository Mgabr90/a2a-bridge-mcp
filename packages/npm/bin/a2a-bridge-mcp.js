#!/usr/bin/env node

/**
 * A2A Bridge MCP Server CLI
 * Main entry point for managing the A2A Bridge MCP Server
 */

import { Command } from 'commander';
import chalk from 'chalk';
import path from 'path';
import { fileURLToPath } from 'url';
import { spawn, fork, exec } from 'child_process';
import fs from 'fs-extra';
import inquirer from 'inquirer';

import UnifiedConfigManager from '../dist/config/unified-manager.js';
import GeminiCLIInstaller from '../dist/gemini/installer.js';
import GeminiCLIAuthenticator from '../dist/gemini/authenticator.js';
import TestRunner from '../dist/verification/test-runner.js';
import AutoRecovery from '../dist/verification/auto-recovery.js';
import CredentialManager from '../dist/gemini/credential-manager.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const program = new Command();

/**
 * Start the MCP server
 */
async function startServer(options = {}) {
    const serverPath = path.resolve(__dirname, '..', 'dist', 'index.js');
    
    console.log(chalk.blue('🚀 Starting A2A Bridge MCP Server...'));
    console.log(chalk.gray(`Server path: ${serverPath}`));
    
    try {
        if (!await fs.pathExists(serverPath)) {
            throw new Error(`Server script not found at ${serverPath}`);
        }

        // Check if we should run in stdio mode (for MCP) or standalone mode
        if (options.stdio || process.env.A2A_BRIDGE_MODE === 'mcp') {
            // MCP stdio mode
            console.error('Starting in MCP stdio mode...');
            const serverProcess = spawn('node', [serverPath], {
                stdio: ['inherit', 'inherit', 'inherit'],
                env: { ...process.env, A2A_BRIDGE_MODE: 'mcp' }
            });

            serverProcess.on('close', (code) => {
                console.error(`MCP Server exited with code ${code}`);
                process.exit(code);
            });

            serverProcess.on('error', (error) => {
                console.error(`MCP Server error: ${error.message}`);
                process.exit(1);
            });
        } else {
            // Interactive mode for testing
            const serverProcess = fork(serverPath, [], {
                silent: false,
                env: { ...process.env, A2A_BRIDGE_MODE: 'interactive' }
            });

            console.log(chalk.green(`✅ A2A Bridge MCP Server started (PID: ${serverProcess.pid})`));
            console.log(chalk.blue('Press Ctrl+C to stop the server'));

            process.on('SIGINT', () => {
                console.log(chalk.yellow('\n🛑 Stopping server...'));
                serverProcess.kill();
                process.exit(0);
            });

            serverProcess.on('close', (code) => {
                console.log(chalk.blue(`Server exited with code ${code}`));
                process.exit(code);
            });
        }

    } catch (error) {
        console.log(chalk.red(`❌ Failed to start server: ${error.message}`));
        process.exit(1);
    }
}

/**
 * Check server status using new unified system
 */
async function checkStatus() {
    console.log(chalk.bold.blue('📊 A2A Bridge MCP Server Status\n'));

    const configManager = new UnifiedConfigManager();
    const testRunner = new TestRunner();
    
    // Detect environment
    const environment = await configManager.detectEnvironment();
    testRunner.init(environment);
    
    // Run quick health check
    const healthPassed = await testRunner.runHealthCheck();
    
    if (healthPassed) {
        console.log(chalk.green('\n✅ System is healthy!'));
    } else {
        console.log(chalk.yellow('\n⚠️  Issues detected. Run "a2a-bridge-mcp diagnose" for details.'));
    }
}

/**
 * Run complete setup using unified system
 */
async function runSetup() {
    console.log(chalk.bold.blue('🔧 A2A Bridge MCP Server Complete Setup\n'));

    const configManager = new UnifiedConfigManager();
    const geminiInstaller = new GeminiCLIInstaller();
    const geminiAuthenticator = new GeminiCLIAuthenticator();
    const serverPath = path.resolve(__dirname, '..', 'dist', 'index.js');

    try {
        // Environment detection
        console.log(chalk.cyan('🔍 Detecting environment...'));
        const environment = await configManager.detectEnvironment();
        console.log(chalk.green(`✅ Detected ${environment.os} with ${Object.keys(environment.products).length} Claude product(s)`));

        // Gemini CLI installation (forced)
        console.log(chalk.cyan('\n📦 Ensuring Gemini CLI installation...'));
        await geminiInstaller.ensureInstallation();
        
        // Authentication (forced)
        console.log(chalk.cyan('\n🔐 Setting up authentication...'));
        await geminiAuthenticator.enforceAuthentication();
        
        // Configuration for all products
        console.log(chalk.cyan('\n⚙️  Configuring all Claude products...'));
        const configResults = await configManager.configureAllProducts(serverPath);
        
        console.log(chalk.green(`✅ Configured ${configResults.successful.length} product(s) successfully`));
        if (configResults.failed.length > 0) {
            console.log(chalk.yellow(`⚠️  ${configResults.failed.length} configuration(s) failed`));
        }
        
        console.log(chalk.green.bold('\n🎉 Complete setup finished! Restart Claude products to apply changes.'));
        
    } catch (error) {
        console.log(chalk.red(`❌ Setup failed: ${error.message}`));
        console.log(chalk.yellow('💡 Try running "a2a-bridge-mcp diagnose" to identify issues.'));
    }
}

/**
 * Display help information
 */
function showHelp() {
    console.log(chalk.bold.blue('A2A Bridge MCP Server'));
    console.log(chalk.gray('Bridges Claude Code with Gemini CLI via MCP protocol\n'));
    
    console.log(chalk.bold('Usage:'));
    console.log('  a2a-bridge-mcp <command> [options]\n');
    
    console.log(chalk.bold('Commands:'));
    console.log('  install   Full installation and setup');
    console.log('  start     Start the MCP server');
    console.log('  status    Show server status and configuration');
    console.log('  setup     Interactive setup and configuration');
    console.log('  test      Run comprehensive tests');
    console.log('  diagnose  Diagnose installation issues');
    console.log('  repair    Auto-repair common issues');
    console.log('  update    Update credentials and configuration');
    console.log('  help      Show this help message\n');
    
    console.log(chalk.bold('Examples:'));
    console.log('  a2a-bridge-mcp start --stdio    # Start in MCP stdio mode');
    console.log('  a2a-bridge-mcp status           # Check status');
    console.log('  a2a-bridge-mcp setup            # Run interactive setup\n');
    
    console.log(chalk.bold('Environment Variables:'));
    console.log('  A2A_BRIDGE_MODE     Set to "mcp" for stdio mode');
    console.log('  GOOGLE_API_KEY      Gemini API key');
    console.log('  A2A_MCP_DATA_DIR    Data storage directory\n');
    
    console.log(chalk.gray('For more information, visit: https://github.com/a2a-bridge-project'));
}

// CLI Definition
program
    .name('a2a-bridge-mcp')
    .description('A2A Bridge MCP Server for Claude Code and Gemini CLI integration')
    .version('1.0.1');

program
    .command('start')
    .description('Start the MCP server')
    .option('--stdio', 'Run in stdio mode for MCP protocol')
    .option('--interactive', 'Run in interactive mode for testing')
    .action(async (options) => {
        await startServer(options);
    });

program
    .command('status')
    .description('Show server status and configuration')
    .action(async () => {
        await checkStatus();
    });

program
    .command('setup')
    .description('Interactive setup and configuration')
    .action(async () => {
        await runSetup();
    });

program
    .command('test')
    .description('Run comprehensive installation tests')
    .action(async () => {
        console.log(chalk.bold.blue('🧪 Running Comprehensive Tests\n'));
        
        const configManager = new UnifiedConfigManager();
        const testRunner = new TestRunner();
        
        // Initialize
        const environment = await configManager.detectEnvironment();
        testRunner.init(environment);
        
        // Run all tests
        const allPassed = await testRunner.runAllTests();
        
        if (allPassed) {
            console.log(chalk.green.bold('\n🎉 All tests passed! Installation is perfect.'));
        } else {
            console.log(chalk.yellow.bold('\n⚠️  Some tests failed. Run "a2a-bridge-mcp repair" to fix issues.'));
        }
    });

program
    .command('install')
    .description('Full installation and setup (same as install.js)')
    .action(async () => {
        console.log(chalk.blue('🚀 Running full installation...'));
        const A2ABridgeInstaller = (await import('./install.js')).default;
        const installer = new A2ABridgeInstaller();
        await installer.interactiveInstall();
    });

program
    .command('diagnose')
    .description('Diagnose installation issues')
    .action(async () => {
        console.log(chalk.bold.blue('🔍 Running Diagnostic Tests\n'));
        
        const autoRecovery = new AutoRecovery();
        const configManager = new UnifiedConfigManager();
        
        // Initialize environment
        const environment = await configManager.detectEnvironment();
        
        // Run diagnostics
        const issues = await autoRecovery.diagnose();
        
        if (issues.length === 0) {
            console.log(chalk.green.bold('✅ No issues detected! System is working perfectly.'));
        } else {
            console.log(chalk.yellow(`⚠️  Found ${issues.length} issue(s):`));
            for (const issue of issues) {
                console.log(chalk.red(`  ❌ ${issue.category}: ${issue.description}`));
                if (issue.solution) {
                    console.log(chalk.cyan(`     💡 Solution: ${issue.solution}`));
                }
            }
            console.log(chalk.blue('\n💡 Run "a2a-bridge-mcp repair" to fix these issues automatically.'));
        }
    });

program
    .command('repair')
    .description('Auto-repair common issues')
    .action(async () => {
        console.log(chalk.bold.blue('🔧 Running Auto-Repair\n'));
        
        const autoRecovery = new AutoRecovery();
        const configManager = new UnifiedConfigManager();
        
        // Initialize environment
        const environment = await configManager.detectEnvironment();
        
        // First run diagnosis to identify issues
        console.log(chalk.blue('🔍 Diagnosing issues first...'));
        const issues = await autoRecovery.diagnose();
        
        if (issues.length === 0) {
            console.log(chalk.green.bold('✅ No issues found! System is working perfectly.'));
            return;
        }
        
        // Then run auto-repair
        console.log(chalk.blue(`\n🔧 Found ${issues.length} issue(s). Starting repair...`));
        const repairSuccess = await autoRecovery.repair();
        
        if (repairSuccess) {
            console.log(chalk.green.bold('✅ Repair completed successfully!'));
        } else {
            console.log(chalk.yellow.bold('⚠️  Some issues may require manual attention.'));
        }
        
        // Show any fixes that were applied
        if (autoRecovery.fixes && autoRecovery.fixes.length > 0) {
            console.log(chalk.cyan('\n🔧 Applied fixes:'));
            for (const fix of autoRecovery.fixes) {
                console.log(chalk.green(`  ✅ ${fix.category}: ${fix.action}`));
            }
        }
    });

program
    .command('update')
    .description('Update the package, repair, and refresh credentials')
    .action(async () => {
        console.log(chalk.bold.blue('🔄 Comprehensive Update'));

        const { exec } = await import('child_process');
        const util = await import('util');
        const execAsync = util.promisify(exec);

        // 1. Check for new package version
        try {
            console.log(chalk.cyan('\n🔍 Checking for new version...'));
            const { stdout: latestVersion } = await execAsync('npm view a2a-bridge-mcp-server version');
            const currentVersion = (await fs.readJson(path.resolve(__dirname, '..', 'package.json'))).version;

            if (latestVersion.trim() !== currentVersion.trim()) {
                console.log(chalk.yellow(`A new version (${latestVersion.trim()}) is available! You have ${currentVersion.trim()}.`));
                const { shouldUpdate } = await inquirer.prompt([
                    {
                        type: 'confirm',
                        name: 'shouldUpdate',
                        message: 'Do you want to update now?',
                        default: true
                    }
                ]);

                if (shouldUpdate) {
                    console.log(chalk.blue('🚀 Updating package...'));
                    await execAsync('npm install -g a2a-bridge-mcp-server@latest');
                    console.log(chalk.green('✅ Package updated successfully!'));
                }
            } else {
                console.log(chalk.green('✅ You are on the latest version.'));
            }
        } catch (error) {
            console.log(chalk.red(`❌ Version check failed: ${error.message}`));
        }

        // 2. Run repair process
        console.log(chalk.cyan('\n🔧 Running repair process...'));
        const autoRecovery = new AutoRecovery();
        await autoRecovery.repair();

        // 3. Update credentials
        console.log(chalk.cyan('\n🔐 Updating credentials...'));
        const credentialManager = new CredentialManager();
        const geminiAuthenticator = new GeminiCLIAuthenticator();
        const status = await credentialManager.getStatus();

        if (!status.hasStoredKey || !status.isValid) {
            await geminiAuthenticator.enforceAuthentication();
        } else {
            console.log(chalk.green('✅ Credentials are still valid.'));
        }
        
        console.log(chalk.green.bold('\n✅ Update complete!'));
    });

program
    .command('help')
    .description('Show help information')
    .action(() => {
        showHelp();
    });

// Handle no command or unknown commands
if (process.argv.length <= 2) {
    showHelp();
} else {
    const command = process.argv[2];
    const knownCommands = ['install', 'start', 'status', 'setup', 'test', 'diagnose', 'repair', 'update', 'help'];
    
    if (!knownCommands.includes(command)) {
        console.log(chalk.red(`❌ Unknown command: ${command}\n`));
        showHelp();
        process.exit(1);
    } else {
        program.parse();
    }
}

// Export for programmatic use
export { startServer, checkStatus, runSetup };