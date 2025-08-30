#!/usr/bin/env node

/**
 * Unified Configuration Manager
 * Orchestrates configuration for both Claude Desktop and Claude Code
 * across all operating systems with automatic detection and setup
 */

import os from 'os';
import path from 'path';
import fs from 'fs-extra';
import chalk from 'chalk';
import { exec } from 'child_process';
import { promisify } from 'util';

import ClaudeDesktopConfig from './claude-desktop.js';
import ClaudeCodeConfig from './claude-code.js';
import PlatformDetector from './platform-detector.js';

const execAsync = promisify(exec);

class UnifiedConfigManager {
    constructor() {
        this.platform = new PlatformDetector();
        this.claudeDesktop = new ClaudeDesktopConfig();
        this.claudeCode = new ClaudeCodeConfig();
        this.environment = null;
        this.serverPath = null;
    }

    /**
     * Initialize with server path
     */
    init(serverPath) {
        this.serverPath = path.resolve(serverPath);
        this.claudeDesktop.init(this.serverPath);
        this.claudeCode.init(this.serverPath);
    }

    /**
     * Detect complete environment
     */
    async detectEnvironment() {
        console.log(chalk.blue('🔍 Detecting environment...'));
        
        this.environment = {
            os: os.platform(),
            arch: os.arch(),
            nodeVersion: process.version,
            isWSL: await this.platform.detectWSL(),
            products: {
                claudeDesktop: await this.platform.detectClaudeDesktop(),
                claudeCode: await this.platform.detectClaudeCode()
            },
            paths: {
                home: os.homedir(),
                dataDir: path.join(os.homedir(), '.a2a-bridge')
            }
        };

        // Log detection results
        console.log(chalk.gray(`  OS: ${this.environment.os} (${this.environment.arch})`));
        console.log(chalk.gray(`  Node.js: ${this.environment.nodeVersion}`));
        
        if (this.environment.isWSL) {
            console.log(chalk.yellow('  🐧 WSL environment detected'));
        }

        // Products
        const desktop = this.environment.products.claudeDesktop;
        const code = this.environment.products.claudeCode;

        console.log(chalk.gray('  Products detected:'));
        if (desktop.installed) {
            console.log(chalk.green(`    ✅ Claude Desktop: ${desktop.version || 'Found'}`));
        } else {
            console.log(chalk.yellow('    ⚠️  Claude Desktop: Not found'));
        }

        if (code.installed) {
            console.log(chalk.green(`    ✅ Claude Code: ${code.version}`));
        } else {
            console.log(chalk.yellow('    ⚠️  Claude Code: Not found'));
        }

        return this.environment;
    }

    /**
     * Check system requirements
     */
    async checkSystemRequirements() {
        console.log(chalk.blue('\n📋 Checking system requirements...'));
        
        const requirements = [];
        
        // Node.js version check
        const nodeVersion = process.version.replace('v', '');
        const [major] = nodeVersion.split('.');
        if (parseInt(major) < 18) {
            requirements.push({
                name: 'Node.js',
                status: 'error',
                message: `Node.js 18+ required (found ${nodeVersion})`
            });
        } else {
            requirements.push({
                name: 'Node.js',
                status: 'success',
                message: `v${nodeVersion}`
            });
        }

        // npm availability
        try {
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
                message: 'npm not found'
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
            throw new Error('System requirements not met');
        }

        console.log(chalk.green('✅ All system requirements satisfied'));
        return true;
    }

    /**
     * Configure both products at user level
     */
    async configureAllProducts() {
        if (!this.environment) {
            throw new Error('Environment not detected. Call detectEnvironment() first.');
        }

        console.log(chalk.bold.blue('\n⚙️  Configuring MCP servers (user-level)...'));
        console.log(chalk.gray('   This will be available across all your projects\n'));

        const configured = [];

        // Configure Claude Desktop if available
        if (this.environment.products.claudeDesktop.installed) {
            try {
                console.log(chalk.cyan('📝 Configuring Claude Desktop...'));
                await this.claudeDesktop.configureUserLevel(this.environment);
                configured.push('Claude Desktop');
                console.log(chalk.green('✅ Claude Desktop configured'));
            } catch (error) {
                console.log(chalk.red(`❌ Claude Desktop configuration failed: ${error.message}`));
            }
        }

        // Configure Claude Code if available
        if (this.environment.products.claudeCode.installed) {
            try {
                console.log(chalk.cyan('📝 Configuring Claude Code...'));
                await this.claudeCode.configureUserLevel(this.environment);
                configured.push('Claude Code');
                console.log(chalk.green('✅ Claude Code configured'));
            } catch (error) {
                console.log(chalk.red(`❌ Claude Code configuration failed: ${error.message}`));
            }
        }

        if (configured.length === 0) {
            throw new Error('No Claude products found to configure');
        }

        console.log(chalk.bold.green(`\n✅ Successfully configured: ${configured.join(', ')}`));
        return configured;
    }

    /**
     * Verify all configurations
     */
    async verifyConfiguration() {
        console.log(chalk.blue('\n🧪 Verifying configuration...'));
        
        const verifications = [];
        
        // Verify Claude Desktop
        if (this.environment.products.claudeDesktop.installed) {
            try {
                const isValid = await this.claudeDesktop.verifyConfiguration();
                verifications.push({
                    product: 'Claude Desktop',
                    status: isValid ? 'success' : 'failed',
                    details: isValid ? 'Configuration valid' : 'Configuration invalid'
                });
            } catch (error) {
                verifications.push({
                    product: 'Claude Desktop',
                    status: 'error',
                    details: error.message
                });
            }
        }

        // Verify Claude Code
        if (this.environment.products.claudeCode.installed) {
            try {
                const isValid = await this.claudeCode.verifyConfiguration();
                verifications.push({
                    product: 'Claude Code',
                    status: isValid ? 'success' : 'failed',
                    details: isValid ? 'Configuration valid' : 'Configuration invalid'
                });
            } catch (error) {
                verifications.push({
                    product: 'Claude Code',
                    status: 'error',
                    details: error.message
                });
            }
        }

        // Display results
        let allValid = true;
        for (const verification of verifications) {
            if (verification.status === 'success') {
                console.log(chalk.green(`  ✅ ${verification.product}: ${verification.details}`));
            } else {
                console.log(chalk.red(`  ❌ ${verification.product}: ${verification.details}`));
                allValid = false;
            }
        }

        if (allValid && verifications.length > 0) {
            console.log(chalk.bold.green('\n✅ All configurations verified successfully'));
        } else if (verifications.length === 0) {
            console.log(chalk.yellow('\n⚠️  No configurations to verify'));
            allValid = false;
        } else {
            console.log(chalk.bold.red('\n❌ Some configurations failed verification'));
        }

        return allValid;
    }

    /**
     * Show configuration summary
     */
    showSummary() {
        if (!this.environment) {
            return;
        }

        console.log(chalk.bold.blue('\n📊 Configuration Summary'));
        console.log(chalk.gray('═'.repeat(50)));
        
        // Environment info
        console.log(chalk.bold('Environment:'));
        console.log(`  OS: ${this.environment.os}`);
        console.log(`  Node.js: ${this.environment.nodeVersion}`);
        if (this.environment.isWSL) {
            console.log('  WSL: Yes');
        }

        // Configured products
        const desktop = this.environment.products.claudeDesktop;
        const code = this.environment.products.claudeCode;

        console.log(chalk.bold('\nConfigured Products:'));
        if (desktop.installed) {
            console.log(chalk.green('  ✅ Claude Desktop (user-level)'));
        }
        if (code.installed) {
            console.log(chalk.green('  ✅ Claude Code (user-level)'));
        }

        // Paths
        console.log(chalk.bold('\nData Location:'));
        console.log(`  ${this.environment.paths.dataDir}`);

        console.log(chalk.bold('\nScope:'));
        console.log(chalk.blue('  User-level (available in all projects)'));

        console.log(chalk.gray('\n' + '═'.repeat(50)));
        console.log(chalk.green('🎉 A2A Bridge MCP Server is ready to use!'));
    }

    /**
     * Get environment info
     */
    getEnvironment() {
        return this.environment;
    }

    /**
     * Check if any products are configured
     */
    hasConfigurableProducts() {
        if (!this.environment) {
            return false;
        }

        return this.environment.products.claudeDesktop.installed || 
               this.environment.products.claudeCode.installed;
    }
}

export default UnifiedConfigManager;