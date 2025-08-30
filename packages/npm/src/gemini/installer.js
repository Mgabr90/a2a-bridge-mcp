#!/usr/bin/env node

/**
 * Gemini CLI Installer
 * Handles automatic installation and verification of Gemini CLI with retry logic
 * NO SKIP OPTIONS - Installation is mandatory for A2A Bridge to work
 */

import { exec } from 'child_process';
import { promisify } from 'util';
import chalk from 'chalk';
import os from 'os';

const execAsync = promisify(exec);

class GeminiCLIInstaller {
    constructor() {
        this.isInstalled = false;
        this.version = null;
        this.geminiPath = null;
        this.maxRetries = 3;
        this.retryDelay = 2000; // 2 seconds
    }

    /**
     * Check if Gemini CLI is already installed
     */
    async checkInstallation() {
        console.log(chalk.blue('🔍 Checking for existing Gemini CLI installation...'));
        
        try {
            // Check if gemini command exists
            const whichCommand = os.platform() === 'win32' ? 'where gemini' : 'which gemini';
            const { stdout: pathResult } = await execAsync(whichCommand, { timeout: 10000 });
            
            if (pathResult && pathResult.trim()) {
                this.geminiPath = pathResult.trim();
                console.log(chalk.gray(`    Found at: ${this.geminiPath}`));

                // Get version
                try {
                    const { stdout: versionResult } = await execAsync('gemini --version', { timeout: 10000 });
                    this.version = versionResult.trim().replace(/^v/, '');
                    console.log(chalk.green(`✅ Gemini CLI v${this.version} is already installed`));
                    this.isInstalled = true;
                    return true;
                } catch (versionError) {
                    console.log(chalk.yellow(`⚠️  Found Gemini CLI but couldn't get version: ${versionError.message}`));
                    this.isInstalled = true;
                    this.version = 'Unknown';
                    return true;
                }
            }

            console.log(chalk.yellow('⚠️  Gemini CLI not found'));
            return false;

        } catch (error) {
            console.log(chalk.yellow(`⚠️  Gemini CLI not found: ${error.message}`));
            return false;
        }
    }

    /**
     * Install Gemini CLI with retry logic (MANDATORY)
     */
    async installGeminiCLI() {
        console.log(chalk.bold.blue('\n📦 Installing Gemini CLI (required for A2A Bridge)...'));
        console.log(chalk.gray('   This may take a few minutes depending on your internet connection'));

        for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
            try {
                console.log(chalk.blue(`\n🚀 Installation attempt ${attempt}/${this.maxRetries}...`));
                
                // Install with timeout and progress indication
                const installPromise = execAsync('npm install -g @google/gemini-cli', { 
                    timeout: 180000 // 3 minutes timeout
                });

                // Show progress dots while installing  
                const progressInterval = setInterval(() => {
                    process.stdout.write(chalk.gray('.'));
                }, 1000);

                try {
                    const { stdout, stderr } = await installPromise;
                    clearInterval(progressInterval);
                    console.log(''); // New line after progress dots

                    if (stderr && stderr.includes('WARN')) {
                        console.log(chalk.yellow(`    Warnings: ${stderr}`));
                    }

                    if (stdout) {
                        console.log(chalk.gray(`    Output: ${stdout.substring(0, 200)}...`));
                    }

                    console.log(chalk.green('✅ Gemini CLI installation completed'));
                    
                    // Verify installation
                    const verifyResult = await this.verifyInstallation();
                    if (verifyResult) {
                        return true;
                    } else {
                        throw new Error('Installation verification failed');
                    }

                } catch (installError) {
                    clearInterval(progressInterval);
                    console.log(''); // New line after progress dots
                    throw installError;
                }

            } catch (error) {
                console.log(chalk.red(`❌ Attempt ${attempt} failed: ${error.message}`));
                
                if (attempt < this.maxRetries) {
                    console.log(chalk.yellow(`⏳ Waiting ${this.retryDelay/1000} seconds before retry...`));
                    await new Promise(resolve => setTimeout(resolve, this.retryDelay));
                    
                    // Increase delay for next attempt
                    this.retryDelay *= 1.5;
                } else {
                    // Final attempt failed
                    console.log(chalk.red.bold('\n❌ INSTALLATION FAILED'));
                    console.log(chalk.red('All automatic installation attempts have failed.'));
                    
                    await this.showManualInstructions();
                    throw new Error('Gemini CLI installation failed after all retry attempts');
                }
            }
        }
    }

    /**
     * Verify Gemini CLI installation
     */
    async verifyInstallation() {
        console.log(chalk.blue('🔍 Verifying installation...'));
        
        try {
            // Check if command exists
            const whichCommand = os.platform() === 'win32' ? 'where gemini' : 'which gemini';
            const { stdout: pathResult } = await execAsync(whichCommand, { timeout: 10000 });
            
            if (!pathResult || !pathResult.trim()) {
                throw new Error('Gemini CLI command not found in PATH');
            }

            this.geminiPath = pathResult.trim();
            console.log(chalk.gray(`    Path: ${this.geminiPath}`));

            // Check version
            const { stdout: versionResult } = await execAsync('gemini --version', { timeout: 10000 });
            this.version = versionResult.trim().replace(/^v/, '');
            console.log(chalk.gray(`    Version: ${this.version}`));

            // Test help command
            await execAsync('gemini --help', { timeout: 10000 });
            console.log(chalk.gray('    Help command works'));

            this.isInstalled = true;
            console.log(chalk.green('✅ Gemini CLI verification successful'));
            return true;

        } catch (error) {
            console.log(chalk.red(`❌ Verification failed: ${error.message}`));
            return false;
        }
    }

    /**
     * Show manual installation instructions if automatic fails
     */
    async showManualInstructions() {
        console.log(chalk.bold.yellow('\n🛠️  Manual Installation Required'));
        console.log(chalk.gray('═'.repeat(50)));
        console.log('Please install Gemini CLI manually using one of these methods:');
        console.log('');
        console.log(chalk.cyan('Method 1: npm (recommended)'));
        console.log('  npm install -g @google/gemini-cli');
        console.log('');
        console.log(chalk.cyan('Method 2: Download from GitHub'));
        console.log('  https://github.com/google/generative-ai-cli');
        console.log('');

        // Platform-specific instructions
        switch (os.platform()) {
            case 'darwin':
                console.log(chalk.cyan('Method 3: Homebrew (macOS)'));
                console.log('  brew install google-gemini-cli');
                break;
            case 'win32':
                console.log(chalk.cyan('Method 3: Windows Package Manager'));
                console.log('  winget install Google.GeminiCLI');
                break;
            case 'linux':
                console.log(chalk.cyan('Method 3: Package Manager'));
                console.log('  # Check your distribution\'s package manager');
                break;
        }

        console.log('');
        console.log(chalk.yellow('After installation, run this installer again:'));
        console.log(chalk.cyan('  npx a2a-bridge-mcp-server install'));
        console.log(chalk.gray('═'.repeat(50)));
    }

    /**
     * Ensure Gemini CLI is installed (main entry point)
     */
    async ensureInstallation() {
        console.log(chalk.bold.blue('🚀 Ensuring Gemini CLI is available...'));
        
        // Check if already installed
        if (await this.checkInstallation()) {
            console.log(chalk.green('✅ Gemini CLI is ready'));
            return true;
        }

        // Not installed - install it (no prompts, no skip option)
        console.log(chalk.yellow('⚠️  Gemini CLI is required but not found'));
        console.log(chalk.blue('📦 Installing automatically (this is required)...'));
        
        try {
            await this.installGeminiCLI();
            console.log(chalk.bold.green('✅ Gemini CLI installation complete'));
            return true;
        } catch (error) {
            console.log(chalk.bold.red('❌ Gemini CLI installation failed'));
            console.log(chalk.red('The A2A Bridge requires Gemini CLI to function.'));
            throw error;
        }
    }

    /**
     * Test basic Gemini CLI functionality
     */
    async testBasicFunctionality() {
        if (!this.isInstalled) {
            throw new Error('Gemini CLI is not installed');
        }

        console.log(chalk.blue('🧪 Testing basic Gemini CLI functionality...'));

        try {
            // Test help command
            await execAsync('gemini --help', { timeout: 10000 });
            console.log(chalk.green('✅ Help command works'));

            // Test version command
            await execAsync('gemini --version', { timeout: 10000 });
            console.log(chalk.green('✅ Version command works'));

            // Test config list (this will work even without auth)
            try {
                await execAsync('gemini config list', { timeout: 10000 });
                console.log(chalk.green('✅ Config command works'));
            } catch (configError) {
                // Config command might fail without auth, but CLI is functional
                console.log(chalk.yellow('⚠️  Config command requires authentication (expected)'));
            }

            console.log(chalk.green('✅ Gemini CLI basic functionality test passed'));
            return true;

        } catch (error) {
            console.log(chalk.red(`❌ Basic functionality test failed: ${error.message}`));
            return false;
        }
    }

    /**
     * Get installation status
     */
    getStatus() {
        return {
            installed: this.isInstalled,
            version: this.version,
            path: this.geminiPath
        };
    }

    /**
     * Clean up any failed installations
     */
    async cleanup() {
        console.log(chalk.blue('🧹 Cleaning up any partial installations...'));
        
        try {
            // Try to uninstall if partially installed
            await execAsync('npm uninstall -g @google/gemini-cli', { timeout: 30000 });
            console.log(chalk.gray('    Cleaned up partial installation'));
        } catch (error) {
            // Cleanup failed or nothing to clean
            console.log(chalk.gray('    No cleanup needed'));
        }
    }

    /**
     * Force reinstall (for repair scenarios)
     */
    async forceReinstall() {
        console.log(chalk.yellow('🔄 Force reinstalling Gemini CLI...'));
        
        // Cleanup first
        await this.cleanup();
        
        // Reset state
        this.isInstalled = false;
        this.version = null;
        this.geminiPath = null;
        
        // Install fresh
        return await this.ensureInstallation();
    }
}

export default GeminiCLIInstaller;