#!/usr/bin/env node

/**
 * Claude Desktop Configuration Manager
 * Handles user-level configuration for Claude Desktop across all platforms
 */

import fs from 'fs-extra';
import path from 'path';
import chalk from 'chalk';
import PlatformDetector from './platform-detector.js';

class ClaudeDesktopConfig {
    constructor() {
        this.platformDetector = new PlatformDetector();
        this.serverPath = null;
        this.configPath = this.getConfigPath();
    }

    /**
     * Initialize with server path
     */
    init(serverPath) {
        this.serverPath = serverPath;
    }

    /**
     * Get Claude Desktop configuration path for current OS
     */
    getConfigPath() {
        return this.platformDetector.getPlatformPaths().claudeDesktopConfig;
    }

    /**
     * Load existing configuration or create empty one
     */
    async loadConfig() {
        try {
            if (await fs.pathExists(this.configPath)) {
                const config = await fs.readJson(this.configPath);
                console.log(chalk.gray('    Loaded existing configuration'));
                return config;
            }
        } catch (error) {
            console.log(chalk.yellow(`    Warning: Could not read existing config: ${error.message}`));
        }

        // Return default structure
        console.log(chalk.gray('    Creating new configuration'));
        return { mcpServers: {} };
    }

    /**
     * Configure Claude Desktop at user level
     */
    async configureUserLevel(environment) {
        if (!this.serverPath) {
            throw new Error('Server path not set. Call init() first.');
        }

        console.log(chalk.gray(`    Config path: ${this.configPath}`));

        // Ensure config directory exists
        const configDir = path.dirname(this.configPath);
        await fs.ensureDir(configDir);

        // Load existing config
        const config = await this.loadConfig();

        // Ensure mcpServers object exists
        if (!config.mcpServers) {
            config.mcpServers = {};
        }

        // Add A2A Bridge server configuration with Windows compatibility and enhanced logging
        if (process.platform === 'win32') {
            // Windows: Use full cmd.exe path with proper flags and quoted paths
            config.mcpServers['a2a-bridge'] = {
                command: 'C:\\Windows\\system32\\cmd.exe',
                args: ['/d', '/s', '/c', `node "${this.serverPath}"`],
                env: {
                    A2A_MCP_DATA_DIR: environment.paths.dataDir,
                    DEBUG: 'a2a-bridge:*',
                    A2A_MCP_LOG_LEVEL: 'info',
                    A2A_MCP_PLATFORM: 'claude-desktop-windows'
                }
            };
        } else {
            // Unix-like systems: Direct node execution
            config.mcpServers['a2a-bridge'] = {
                command: 'node',
                args: [this.serverPath],
                env: {
                    A2A_MCP_DATA_DIR: environment.paths.dataDir,
                    DEBUG: 'a2a-bridge:*',
                    A2A_MCP_LOG_LEVEL: 'info',
                    A2A_MCP_PLATFORM: `claude-desktop-${process.platform}`
                }
            };
        }

        // Save configuration
        await fs.writeJson(this.configPath, config, { spaces: 2 });
        console.log(chalk.gray(`    Configuration saved to ${this.configPath}`));

        return true;
    }

    /**
     * Remove A2A Bridge configuration
     */
    async removeConfiguration() {
        try {
            if (await fs.pathExists(this.configPath)) {
                const config = await fs.readJson(this.configPath);
                
                if (config.mcpServers && config.mcpServers['a2a-bridge']) {
                    delete config.mcpServers['a2a-bridge'];
                    await fs.writeJson(this.configPath, config, { spaces: 2 });
                    console.log(chalk.green('✅ A2A Bridge removed from Claude Desktop'));
                    return true;
                }
            }
            
            console.log(chalk.yellow('⚠️  A2A Bridge was not configured in Claude Desktop'));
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
            lastModified: null
        };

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
     * Test if Claude Desktop can read the configuration
     */
    async testConfiguration() {
        try {
            // Simply try to parse the JSON to ensure it's valid
            const config = await fs.readJson(this.configPath);
            
            // Basic validation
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
        console.log(chalk.bold('\nClaude Desktop Configuration:'));
        console.log(`  Config Path: ${this.configPath}`);
        
        const status = await this.getStatus();
        console.log(`  Config Exists: ${status.configExists ? 'Yes' : 'No'}`);
        console.log(`  A2A Bridge: ${status.a2aBridgeConfigured ? 'Configured' : 'Not configured'}`);
        
        if (status.lastModified) {
            console.log(`  Last Modified: ${status.lastModified.toLocaleString()}`);
        }
        
        if (status.serverPath) {
            console.log(`  Server Path: ${status.serverPath}`);
        }
    }
}

export default ClaudeDesktopConfig;