#!/usr/bin/env node

/**
 * Claude Code Configuration Manager
 * Handles user-level configuration for Claude Code CLI across all platforms
 */

import fs from 'fs-extra';
import path from 'path';
import os from 'os';
import chalk from 'chalk';
import { exec } from 'child_process';
import { promisify } from 'util';
import PlatformDetector from './platform-detector.js';

const execAsync = promisify(exec);

class ClaudeCodeConfig {
    constructor() {
        this.platformDetector = new PlatformDetector();
        this.platform = os.platform();
        this.serverPath = null;
        this.configPath = this.platformDetector.getPlatformPaths().claudeCodeConfig;
        this.alternativeConfigPath = path.join(os.homedir(), '.claude', 'settings.local.json');
    }

    /**
     * Initialize with server path
     */
    init(serverPath) {
        this.serverPath = serverPath;
    }

    /**
     * Load existing configuration or create empty one
     */
    async loadConfig(configPath = this.configPath) {
        try {
            if (await fs.pathExists(configPath)) {
                const config = await fs.readJson(configPath);
                console.log(chalk.gray(`    Loaded existing configuration from ${configPath}`));
                return config;
            }
        } catch (error) {
            console.log(chalk.yellow(`    Warning: Could not read config at ${configPath}: ${error.message}`));
        }

        // Return default structure
        console.log(chalk.gray('    Creating new configuration'));
        return { mcpServers: {} };
    }

    /**
     * Configure Claude Code at user level using direct file method
     */
    async configureViaFile(environment) {
        console.log(chalk.gray('    Using direct file configuration method'));
        console.log(chalk.gray(`    Config path: ${this.configPath}`));

        // Ensure parent directory exists
        await fs.ensureDir(path.dirname(this.configPath));

        // Load existing config
        const config = await this.loadConfig();

        // Ensure mcpServers object exists
        if (!config.mcpServers) {
            config.mcpServers = {};
        }

        // Add A2A Bridge server configuration with Windows compatibility and enhanced logging
        if (this.platform === 'win32') {
            // Windows: Use full cmd.exe path with proper flags and quoted paths
            config.mcpServers['a2a-bridge'] = {
                type: 'stdio',
                command: 'C:\\Windows\\system32\\cmd.exe',
                args: ['/d', '/s', '/c', `node "${this.serverPath}"`],
                env: {
                    A2A_MCP_DATA_DIR: environment.paths.dataDir,
                    DEBUG: 'a2a-bridge:*',
                    A2A_MCP_LOG_LEVEL: 'info',
                    A2A_MCP_PLATFORM: 'claude-code-windows'
                }
            };
        } else {
            // Unix-like systems: Direct node execution
            config.mcpServers['a2a-bridge'] = {
                type: 'stdio',
                command: 'node',
                args: [this.serverPath],
                env: {
                    A2A_MCP_DATA_DIR: environment.paths.dataDir,
                    DEBUG: 'a2a-bridge:*',
                    A2A_MCP_LOG_LEVEL: 'info',
                    A2A_MCP_PLATFORM: `claude-code-${this.platform}`
                }
            };
        }

        // Save configuration
        await fs.writeJson(this.configPath, config, { spaces: 2 });
        console.log(chalk.gray(`    Configuration saved to ${this.configPath}`));

        return true;
    }

    /**
     * Configure Claude Code at user level using CLI command
     */
    async configureViaCLI(environment) {
        console.log(chalk.gray('    Using CLI command configuration method'));
        
        try {
            let command;
            const envVars = [
                `A2A_MCP_DATA_DIR=${environment.paths.dataDir}`,
                'DEBUG=a2a-bridge:*',
                'A2A_MCP_LOG_LEVEL=info',
                `A2A_MCP_PLATFORM=claude-code-${this.platform}`
            ].join(' ');
            
            if (this.platform === 'win32') {
                // Windows requires cmd /c wrapper with environment variables
                command = `claude mcp add a2a-bridge --scope user --env "${envVars}" -- cmd /c node "${this.serverPath}"`;
            } else {
                // macOS/Linux with environment variables
                command = `claude mcp add a2a-bridge --scope user --env "${envVars}" -- node "${this.serverPath}"`;
            }

            console.log(chalk.gray(`    Running: ${command}`));
            
            const { stdout, stderr } = await execAsync(command, { timeout: 30000 });
            
            if (stderr && !stderr.includes('success')) {
                console.log(chalk.yellow(`    CLI warning: ${stderr}`));
            }
            
            if (stdout) {
                console.log(chalk.gray(`    CLI output: ${stdout}`));
            }

            console.log(chalk.gray('    CLI configuration completed'));
            return true;

        } catch (error) {
            console.log(chalk.red(`    CLI configuration failed: ${error.message}`));
            throw error;
        }
    }

    /**
     * Configure Claude Code at user level (try file method first, fallback to CLI)
     */
    async configureUserLevel(environment) {
        if (!this.serverPath) {
            throw new Error('Server path not set. Call init() first.');
        }

        // Method 1: Direct file configuration (preferred)
        try {
            await this.configureViaFile(environment);
            return true;
        } catch (fileError) {
            console.log(chalk.yellow(`    File method failed: ${fileError.message}`));
            console.log(chalk.gray('    Falling back to CLI method...'));
            
            // Method 2: CLI command fallback
            try {
                await this.configureViaCLI(environment);
                return true;
            } catch (cliError) {
                console.log(chalk.red('    Both configuration methods failed'));
                console.log(chalk.red(`    File error: ${fileError.message}`));
                console.log(chalk.red(`    CLI error: ${cliError.message}`));
                throw new Error('All configuration methods failed');
            }
        }
    }

    /**
     * Remove A2A Bridge configuration
     */
    async removeConfiguration() {
        try {
            // Try CLI removal first
            try {
                await execAsync('claude mcp remove a2a-bridge --scope user', { timeout: 10000 });
                console.log(chalk.green('✅ A2A Bridge removed via CLI'));
                return true;
            } catch (cliError) {
                console.log(chalk.yellow(`CLI removal failed: ${cliError.message}`));
            }

            // Fallback to file removal
            if (await fs.pathExists(this.configPath)) {
                const config = await fs.readJson(this.configPath);
                
                if (config.mcpServers && config.mcpServers['a2a-bridge']) {
                    delete config.mcpServers['a2a-bridge'];
                    await fs.writeJson(this.configPath, config, { spaces: 2 });
                    console.log(chalk.green('✅ A2A Bridge removed from file'));
                    return true;
                }
            }
            
            console.log(chalk.yellow('⚠️  A2A Bridge was not configured in Claude Code'));
            return false;
        } catch (error) {
            console.log(chalk.red(`❌ Failed to remove configuration: ${error.message}`));
            return false;
        }
    }

    /**
     * Verify configuration is valid
     */
    async verifyConfiguration() {
        try {
            // Method 1: Try CLI verification
            try {
                const { stdout } = await execAsync('claude config list --scope user', { timeout: 10000 });
                if (stdout.includes('a2a-bridge')) {
                    console.log(chalk.gray('    Configuration verified via CLI'));
                    return true;
                }
            } catch (cliError) {
                console.log(chalk.gray(`    CLI verification failed: ${cliError.message}`));
            }

            // Method 2: File verification
            if (!await fs.pathExists(this.configPath)) {
                throw new Error('Configuration file not found');
            }

            const config = await fs.readJson(this.configPath);
            
            if (!config.mcpServers) {
                throw new Error('No mcpServers configuration found');
            }

            const a2aConfig = config.mcpServers['a2a-bridge'];
            if (!a2aConfig) {
                throw new Error('A2A Bridge server not configured');
            }

            // Validate configuration structure
            if (!a2aConfig.command || !a2aConfig.args) {
                throw new Error('Invalid A2A Bridge configuration structure');
            }

            // Check if server file exists (handle both Windows cmd wrapper and direct execution)
            let serverPath;
            if (a2aConfig.command.includes('cmd.exe') && a2aConfig.args.length >= 4 && a2aConfig.args[2] === '/c') {
                // Windows cmd.exe wrapper format: extract path from quoted node command
                const nodeCommand = a2aConfig.args[3];
                const pathMatch = nodeCommand.match(/node\s+"([^"]+)"/);
                if (pathMatch) {
                    serverPath = pathMatch[1];
                } else {
                    throw new Error('Invalid Windows A2A Bridge configuration format');
                }
            } else if (a2aConfig.command === 'cmd' && a2aConfig.args[0] === '/c' && a2aConfig.args[1] === 'node') {
                // Legacy Windows cmd wrapper format
                serverPath = a2aConfig.args[2];
            } else if (a2aConfig.command === 'node') {
                // Direct node execution format
                serverPath = a2aConfig.args[0];
            } else {
                throw new Error('Unknown A2A Bridge configuration format');
            }
            
            if (!await fs.pathExists(serverPath)) {
                throw new Error(`Server file not found: ${serverPath}`);
            }

            console.log(chalk.gray('    Configuration structure valid'));
            return true;

        } catch (error) {
            console.log(chalk.gray(`    Configuration invalid: ${error.message}`));
            return false;
        }
    }

    /**
     * Get current configuration status
     */
    async getStatus() {
        const status = {
            configExists: false,
            a2aBridgeConfigured: false,
            configPath: this.configPath,
            serverPath: null,
            lastModified: null,
            cliAvailable: false
        };

        // Check CLI availability
        try {
            await execAsync('claude --version', { timeout: 5000 });
            status.cliAvailable = true;
        } catch (error) {
            status.cliAvailable = false;
        }

        // Check file configuration
        try {
            if (await fs.pathExists(this.configPath)) {
                status.configExists = true;
                
                const stats = await fs.stat(this.configPath);
                status.lastModified = stats.mtime;

                const config = await fs.readJson(this.configPath);
                
                if (config.mcpServers && config.mcpServers['a2a-bridge']) {
                    status.a2aBridgeConfigured = true;
                    status.serverPath = config.mcpServers['a2a-bridge'].args?.[0];
                }
            }
        } catch (error) {
            // Status remains with defaults
        }

        return status;
    }

    /**
     * Create backup of current configuration
     */
    async createBackup() {
        try {
            if (await fs.pathExists(this.configPath)) {
                const backupPath = `${this.configPath}.backup.${Date.now()}`;
                await fs.copy(this.configPath, backupPath);
                console.log(chalk.gray(`    Backup created: ${backupPath}`));
                return backupPath;
            }
            return null;
        } catch (error) {
            console.log(chalk.yellow(`    Could not create backup: ${error.message}`));
            return null;
        }
    }

    /**
     * Test configuration by attempting to list servers
     */
    async testConfiguration() {
        try {
            // Test CLI if available
            try {
                const { stdout } = await execAsync('claude config list --scope user', { timeout: 10000 });
                console.log(chalk.gray('    CLI test successful'));
                return true;
            } catch (cliError) {
                console.log(chalk.gray('    CLI not available, testing file'));
            }

            // Test file configuration
            const config = await fs.readJson(this.configPath);
            
            if (typeof config !== 'object') {
                throw new Error('Configuration is not a valid JSON object');
            }

            console.log(chalk.gray('    Configuration file is valid JSON'));
            return true;
        } catch (error) {
            console.log(chalk.red(`    Configuration test failed: ${error.message}`));
            return false;
        }
    }

    /**
     * Show configuration information
     */
    async showInfo() {
        console.log(chalk.bold('\nClaude Code Configuration:'));
        
        const status = await this.getStatus();
        console.log(`  CLI Available: ${status.cliAvailable ? 'Yes' : 'No'}`);
        console.log(`  Config Path: ${this.configPath}`);
        console.log(`  Config Exists: ${status.configExists ? 'Yes' : 'No'}`);
        console.log(`  A2A Bridge: ${status.a2aBridgeConfigured ? 'Configured' : 'Not configured'}`);
        
        if (status.lastModified) {
            console.log(`  Last Modified: ${status.lastModified.toLocaleString()}`);
        }
        
        if (status.serverPath) {
            console.log(`  Server Path: ${status.serverPath}`);
        }
    }

    /**
     * Get alternative configuration paths for debugging
     */
    getAlternativePaths() {
        const homeDir = os.homedir();
        return [
            path.join(homeDir, '.claude.json'),
            path.join(homeDir, '.claude', 'settings.local.json'),
            path.join(homeDir, '.claude', 'settings.json'),
            path.join(process.cwd(), '.claude', 'settings.local.json')
        ];
    }
}

export default ClaudeCodeConfig;