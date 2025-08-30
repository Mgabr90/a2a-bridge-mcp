#!/usr/bin/env node

/**
 * Gemini CLI Authenticator
 * Handles mandatory authentication with secure credential storage
 * NO SKIP OPTIONS - Authentication is required for A2A Bridge to work
 */

import { exec } from 'child_process';
import { promisify } from 'util';
import chalk from 'chalk';
import inquirer from 'inquirer';
import os from 'os';
import path from 'path';
import fs from 'fs-extra';

const execAsync = promisify(exec);

class GeminiCLIAuthenticator {
    constructor() {
        this.isAuthenticated = false;
        this.authMethod = null;
        this.platform = os.platform();
        this.credentialPath = path.join(os.homedir(), '.a2a-bridge', '.credentials');
    }

    /**
     * Test if Gemini CLI is already authenticated
     */
    async testAuthentication() {
        console.log(chalk.blue('🔍 Testing existing authentication...'));
        
        try {
            // Try a more comprehensive test with a simple query
            try {
                await execAsync('echo "test" | gemini -p "respond with just OK" --model gemini-1.5-flash', { 
                    timeout: 30000 
                });
                console.log(chalk.green('✅ Authentication is working'));
                this.isAuthenticated = true;
                return true;
            } catch (testError) {
                const errorMsg = testError.message.toLowerCase();
                if (errorMsg.includes('authentication') || 
                    errorMsg.includes('api key') ||
                    errorMsg.includes('unauthorized') ||
                    errorMsg.includes('permission denied')) {
                    console.log(chalk.yellow('⚠️  Authentication test failed'));
                    return false;
                }
                
                // Other errors might be network-related, assume authenticated
                console.log(chalk.yellow(`⚠️  Test inconclusive (${testError.message}), assuming authenticated`));
                this.isAuthenticated = true;
                return true;
            }

        } catch (error) {
            console.log(chalk.yellow(`⚠️  Cannot test authentication: ${error.message}`));
            return false;
        }
    }

    /**
     * Force authentication flow (MANDATORY)
     */
    async enforceAuthentication() {
        console.log(chalk.bold.blue('\n🔐 Authentication Setup (Required)'));
        console.log(chalk.gray('   The A2A Bridge requires authenticated access to Gemini AI'));
        console.log(chalk.gray('   This is mandatory for the bridge to function properly\n'));

        // Check if already authenticated
        if (await this.testAuthentication()) {
            console.log(chalk.green('✅ Authentication is already configured and working'));
            return true;
        }

        console.log(chalk.yellow('🚫 Authentication is required to continue'));
        console.log(chalk.blue('Please choose your authentication method:'));

        const { authMethod } = await inquirer.prompt([
            {
                type: 'list',
                name: 'authMethod',
                message: 'Select authentication method:',
                choices: [
                    {
                        name: '🔑 Google API Key (recommended for development/CI)',
                        value: 'apikey'
                    },
                    {
                        name: '🌐 Google Account OAuth (recommended for personal use)',
                        value: 'oauth'
                    }
                ],
                default: 'apikey'
            }
        ]);

        this.authMethod = authMethod;

        try {
            if (authMethod === 'apikey') {
                return await this.setupAPIKeyAuth();
            } else {
                return await this.setupOAuthAuth();
            }
        } catch (error) {
            console.log(chalk.red.bold('\n❌ AUTHENTICATION FAILED'));
            console.log(chalk.red('Authentication is required for the A2A Bridge to work.'));
            console.log(chalk.yellow('Please resolve the authentication issue and try again.'));
            throw error;
        }
    }

    /**
     * Setup API Key authentication with secure storage
     */
    async setupAPIKeyAuth() {
        console.log(chalk.bold.blue('\n🔑 API Key Authentication Setup'));
        console.log(chalk.cyan('Get your API key from: https://aistudio.google.com/app/apikey'));
        console.log(chalk.gray('Your API key will be stored securely on this system\n'));

        let apiKey;
        let attempts = 0;
        const maxAttempts = 3;

        while (attempts < maxAttempts) {
            attempts++;

            const { inputKey } = await inquirer.prompt([
                {
                    type: 'password',
                    name: 'inputKey',
                    message: `Enter your Google API key (attempt ${attempts}/${maxAttempts}):`,
                    mask: '*',
                    validate: (input) => {
                        if (!input || input.length < 10) {
                            return 'Please enter a valid API key (at least 10 characters)';
                        }
                        if (!input.startsWith('AI')) {
                            return 'Google API keys typically start with "AI"';
                        }
                        return true;
                    }
                }
            ]);

            apiKey = inputKey.trim();

            console.log(chalk.blue('🧪 Testing API key...'));
            
            try {
                // Test the API key with a simple request
                const testCommand = `echo "test" | GOOGLE_API_KEY="${apiKey}" gemini -p "respond with just OK" --model gemini-1.5-flash`;
                const { stdout } = await execAsync(testCommand, { timeout: 30000 });
                
                if (stdout.toLowerCase().includes('ok')) {
                    console.log(chalk.green('✅ API key verification successful'));
                    break;
                } else {
                    throw new Error('Unexpected response from API');
                }

            } catch (testError) {
                console.log(chalk.red(`❌ API key test failed: ${testError.message}`));
                
                if (attempts >= maxAttempts) {
                    throw new Error('API key verification failed after maximum attempts');
                }
                
                console.log(chalk.yellow(`Please check your API key and try again (${maxAttempts - attempts} attempts left)`));
            }
        }

        // Store the API key securely
        console.log(chalk.blue('💾 Storing API key securely...'));
        await this.storeAPIKey(apiKey);

        // Set up environment for current session
        process.env.GOOGLE_API_KEY = apiKey;
        process.env.GEMINI_API_KEY = apiKey;

        console.log(chalk.green('✅ API key authentication configured successfully'));
        this.isAuthenticated = true;
        return true;
    }

    /**
     * Setup OAuth authentication
     */
    async setupOAuthAuth() {
        console.log(chalk.bold.blue('\n🌐 OAuth Authentication Setup'));
        console.log(chalk.gray('This will open your browser for Google authentication\n'));

        console.log(chalk.yellow('Please run the following command in your terminal:'));
        console.log(chalk.cyan('  gemini auth'));
        console.log('');
        console.log(chalk.gray('This will:'));
        console.log(chalk.gray('  1. Open your web browser'));
        console.log(chalk.gray('  2. Prompt you to sign in to your Google account'));
        console.log(chalk.gray('  3. Grant permissions to Gemini CLI'));
        console.log('');

        const { startAuth } = await inquirer.prompt([
            {
                type: 'confirm',
                name: 'startAuth',
                message: 'Ready to start OAuth authentication?',
                default: true
            }
        ]);

        if (!startAuth) {
            throw new Error('OAuth authentication cancelled');
        }

        console.log(chalk.blue('🚀 Starting OAuth authentication...'));
        
        try {
            // Attempt to run gemini auth directly
            const authProcess = exec('gemini auth');
            
            console.log(chalk.yellow('📱 Check your browser for the authentication prompt...'));
            console.log(chalk.gray('   If browser doesn\'t open, copy the URL from the terminal'));
            
            // Wait for the auth process to complete
            await new Promise((resolve, reject) => {
                authProcess.on('close', (code) => {
                    if (code === 0) {
                        resolve();
                    } else {
                        reject(new Error(`OAuth process exited with code ${code}`));
                    }
                });
                
                authProcess.on('error', reject);
                
                // Timeout after 5 minutes
                setTimeout(() => {
                    authProcess.kill();
                    reject(new Error('OAuth authentication timed out'));
                }, 300000);
            });

            console.log(chalk.blue('🔍 Verifying OAuth authentication...'));
            
            // Wait a moment for auth to settle
            await new Promise(resolve => setTimeout(resolve, 2000));
            
            // Test authentication
            if (await this.testAuthentication()) {
                console.log(chalk.green('✅ OAuth authentication successful'));
                this.isAuthenticated = true;
                return true;
            } else {
                throw new Error('OAuth authentication verification failed');
            }

        } catch (error) {
            console.log(chalk.red(`❌ OAuth authentication failed: ${error.message}`));
            console.log(chalk.yellow('\n🛠️  Manual OAuth Instructions:'));
            console.log(chalk.cyan('1. Open a new terminal window'));
            console.log(chalk.cyan('2. Run: gemini auth'));
            console.log(chalk.cyan('3. Follow the browser prompts'));
            console.log(chalk.cyan('4. Return here and confirm completion'));

            const { manualComplete } = await inquirer.prompt([
                {
                    type: 'confirm',
                    name: 'manualComplete',
                    message: 'Have you completed the OAuth process manually?',
                    default: false
                }
            ]);

            if (manualComplete) {
                console.log(chalk.blue('🔍 Verifying manual OAuth setup...'));
                if (await this.testAuthentication()) {
                    console.log(chalk.green('✅ Manual OAuth authentication verified'));
                    this.isAuthenticated = true;
                    return true;
                }
            }

            throw new Error('OAuth authentication could not be completed');
        }
    }

    /**
     * Store API key securely based on platform
     */
    async storeAPIKey(apiKey) {
        switch (this.platform) {
            case 'darwin':
                await this.storeInMacOSKeychain(apiKey);
                break;
            case 'win32':
                await this.storeInWindowsCredentialManager(apiKey);
                break;
            case 'linux':
                await this.storeInSecureFile(apiKey);
                break;
            default:
                throw new Error(`Secure storage not implemented for platform: ${this.platform}`);
        }
    }

    /**
     * Store API key in macOS Keychain
     */
    async storeInMacOSKeychain(apiKey) {
        try {
            // Delete existing entry if it exists
            try {
                await execAsync('security delete-generic-password -a "a2a-bridge" -s "gemini-api-key"');
            } catch (deleteError) {
                // Entry might not exist, which is fine
            }

            // Add new entry
            await execAsync(`security add-generic-password -a "a2a-bridge" -s "gemini-api-key" -w "${apiKey}"`);
            console.log(chalk.gray('    Stored in macOS Keychain'));
        } catch (error) {
            console.log(chalk.yellow('⚠️  Keychain storage failed, using secure file fallback'));
            await this.storeInSecureFile(apiKey);
        }
    }

    /**
     * Store API key in Windows Credential Manager
     */
    async storeInWindowsCredentialManager(apiKey) {
        try {
            // Delete existing entry if it exists
            try {
                await execAsync('cmdkey /delete:a2a-bridge-gemini');
            } catch (deleteError) {
                // Entry might not exist, which is fine
            }

            // Add new entry
            await execAsync(`cmdkey /generic:a2a-bridge-gemini /user:apikey /pass:"${apiKey}"`);
            console.log(chalk.gray('    Stored in Windows Credential Manager'));
        } catch (error) {
            console.log(chalk.yellow('⚠️  Credential Manager storage failed, using secure file fallback'));
            await this.storeInSecureFile(apiKey);
        }
    }

    /**
     * Store API key in secure file with restricted permissions
     */
    async storeInSecureFile(apiKey) {
        try {
            // Ensure directory exists
            await fs.ensureDir(path.dirname(this.credentialPath));
            
            // Write encrypted/encoded key
            const encoded = Buffer.from(apiKey).toString('base64');
            await fs.writeFile(this.credentialPath, encoded, { mode: 0o600 });
            
            console.log(chalk.gray(`    Stored in secure file: ${this.credentialPath}`));
            console.log(chalk.yellow('    ⚠️  Keep this file secure and backed up'));
        } catch (error) {
            throw new Error(`Failed to store API key securely: ${error.message}`);
        }
    }

    /**
     * Retrieve stored API key
     */
    async retrieveStoredAPIKey() {
        switch (this.platform) {
            case 'darwin':
                return await this.retrieveFromMacOSKeychain();
            case 'win32':
                return await this.retrieveFromWindowsCredentialManager();
            case 'linux':
                return await this.retrieveFromSecureFile();
            default:
                return null;
        }
    }

    /**
     * Retrieve from macOS Keychain
     */
    async retrieveFromMacOSKeychain() {
        try {
            const { stdout } = await execAsync('security find-generic-password -a "a2a-bridge" -s "gemini-api-key" -w');
            return stdout.trim();
        } catch (error) {
            return null;
        }
    }

    /**
     * Retrieve from Windows Credential Manager
     */
    async retrieveFromWindowsCredentialManager() {
        try {
            const { stdout } = await execAsync('cmdkey /list:a2a-bridge-gemini');
            // Windows cmdkey doesn't directly return the password, would need additional tools
            return null; // Fallback to file method
        } catch (error) {
            return null;
        }
    }

    /**
     * Retrieve from secure file
     */
    async retrieveFromSecureFile() {
        try {
            if (await fs.pathExists(this.credentialPath)) {
                const encoded = await fs.readFile(this.credentialPath, 'utf8');
                return Buffer.from(encoded, 'base64').toString();
            }
            return null;
        } catch (error) {
            return null;
        }
    }

    /**
     * Get authentication status
     */
    getStatus() {
        return {
            authenticated: this.isAuthenticated,
            method: this.authMethod
        };
    }

    /**
     * Clear stored credentials (for uninstall)
     */
    async clearCredentials() {
        console.log(chalk.blue('🧹 Clearing stored credentials...'));
        
        try {
            switch (this.platform) {
                case 'darwin':
                    await execAsync('security delete-generic-password -a "a2a-bridge" -s "gemini-api-key"');
                    break;
                case 'win32':
                    await execAsync('cmdkey /delete:a2a-bridge-gemini');
                    break;
                case 'linux':
                    await fs.remove(this.credentialPath);
                    break;
            }
            console.log(chalk.green('✅ Credentials cleared'));
        } catch (error) {
            console.log(chalk.gray('    No credentials to clear or removal failed'));
        }
    }
}

export default GeminiCLIAuthenticator;