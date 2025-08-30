#!/usr/bin/env node

/**
 * Credential Manager
 * Handles secure storage and retrieval of API keys and credentials
 */

import { exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs-extra';
import path from 'path';
import os from 'os';

const execAsync = promisify(exec);

class CredentialManager {
    constructor() {
        this.platform = os.platform();
        this.credentialDir = path.join(os.homedir(), '.a2a-bridge');
        this.credentialFile = path.join(this.credentialDir, '.credentials');
    }

    /**
     * Store API key securely
     */
    async storeAPIKey(apiKey) {
        switch (this.platform) {
            case 'darwin':
                return await this.storeInKeychain(apiKey);
            case 'win32':
                return await this.storeInCredentialManager(apiKey);
            case 'linux':
                return await this.storeInSecureFile(apiKey);
            default:
                throw new Error(`Unsupported platform: ${this.platform}`);
        }
    }

    /**
     * Retrieve API key
     */
    async retrieveAPIKey() {
        // First check environment variables
        const envKey = process.env.GOOGLE_API_KEY || process.env.GEMINI_API_KEY;
        if (envKey) {
            return envKey;
        }

        // Then check secure storage
        switch (this.platform) {
            case 'darwin':
                return await this.retrieveFromKeychain();
            case 'win32':
                return await this.retrieveFromCredentialManager();
            case 'linux':
                return await this.retrieveFromSecureFile();
            default:
                return null;
        }
    }

    /**
     * macOS Keychain operations
     */
    async storeInKeychain(apiKey) {
        try {
            // Delete existing if present
            try {
                await execAsync('security delete-generic-password -a "a2a-bridge" -s "gemini-api-key"');
            } catch (deleteError) {
                // Might not exist, which is fine
            }

            // Add new entry
            await execAsync(`security add-generic-password -a "a2a-bridge" -s "gemini-api-key" -w "${apiKey}"`);
            return true;
        } catch (error) {
            throw new Error(`Failed to store in Keychain: ${error.message}`);
        }
    }

    async retrieveFromKeychain() {
        try {
            const { stdout } = await execAsync('security find-generic-password -a "a2a-bridge" -s "gemini-api-key" -w');
            return stdout.trim();
        } catch (error) {
            return null;
        }
    }

    /**
     * Windows Credential Manager operations
     */
    async storeInCredentialManager(apiKey) {
        try {
            // Delete existing if present
            try {
                await execAsync('cmdkey /delete:a2a-bridge-gemini');
            } catch (deleteError) {
                // Might not exist, which is fine
            }

            // Add new entry
            await execAsync(`cmdkey /generic:a2a-bridge-gemini /user:apikey /pass:"${apiKey}"`);
            return true;
        } catch (error) {
            // Fall back to secure file
            return await this.storeInSecureFile(apiKey);
        }
    }

    async retrieveFromCredentialManager() {
        // Windows credential retrieval is complex, fall back to file
        return await this.retrieveFromSecureFile();
    }

    /**
     * Secure file operations (Linux and fallback)
     */
    async storeInSecureFile(apiKey) {
        try {
            await fs.ensureDir(this.credentialDir);
            
            // Simple base64 encoding (not encryption, but obfuscation)
            const encoded = Buffer.from(apiKey).toString('base64');
            await fs.writeFile(this.credentialFile, encoded, { mode: 0o600 });
            
            return true;
        } catch (error) {
            throw new Error(`Failed to store in secure file: ${error.message}`);
        }
    }

    async retrieveFromSecureFile() {
        try {
            if (await fs.pathExists(this.credentialFile)) {
                const encoded = await fs.readFile(this.credentialFile, 'utf8');
                return Buffer.from(encoded, 'base64').toString();
            }
            return null;
        } catch (error) {
            return null;
        }
    }

    /**
     * Check if credentials are stored
     */
    async hasStoredCredentials() {
        const apiKey = await this.retrieveAPIKey();
        return !!apiKey;
    }

    /**
     * Clear all stored credentials
     */
    async clearCredentials() {
        const results = [];

        // Clear from platform-specific storage
        try {
            switch (this.platform) {
                case 'darwin':
                    await execAsync('security delete-generic-password -a "a2a-bridge" -s "gemini-api-key"');
                    results.push('Keychain cleared');
                    break;
                case 'win32':
                    await execAsync('cmdkey /delete:a2a-bridge-gemini');
                    results.push('Credential Manager cleared');
                    break;
            }
        } catch (error) {
            // Might not exist
        }

        // Clear secure file
        try {
            if (await fs.pathExists(this.credentialFile)) {
                await fs.remove(this.credentialFile);
                results.push('Secure file cleared');
            }
        } catch (error) {
            // File might not exist
        }

        // Clear environment variables for current session
        delete process.env.GOOGLE_API_KEY;
        delete process.env.GEMINI_API_KEY;

        return results;
    }

    /**
     * Migrate credentials from old format if needed
     */
    async migrateCredentials() {
        // Check for old credential storage formats and migrate if found
        // This is a placeholder for future migration needs
        return false;
    }

    /**
     * Test if stored credentials are valid
     */
    async testStoredCredentials() {
        const apiKey = await this.retrieveAPIKey();
        if (!apiKey) {
            return false;
        }

        try {
            // Test the API key with a simple request
            const testCommand = `echo "test" | GOOGLE_API_KEY="${apiKey}" gemini -p "respond with just OK" --model gemini-2.0-flash-exp`;
            await execAsync(testCommand, { timeout: 30000 });
            return true;
        } catch (error) {
            return false;
        }
    }

    /**
     * Get credential status information
     */
    async getStatus() {
        const status = {
            platform: this.platform,
            hasEnvironmentKey: !!(process.env.GOOGLE_API_KEY || process.env.GEMINI_API_KEY),
            hasStoredKey: false,
            storageMethod: null,
            isValid: false
        };

        // Check for stored credentials
        const storedKey = await this.retrieveAPIKey();
        if (storedKey) {
            status.hasStoredKey = true;
            
            // Determine storage method
            if (status.hasEnvironmentKey) {
                status.storageMethod = 'environment';
            } else {
                switch (this.platform) {
                    case 'darwin':
                        status.storageMethod = 'keychain';
                        break;
                    case 'win32':
                        status.storageMethod = 'credential-manager';
                        break;
                    case 'linux':
                        status.storageMethod = 'secure-file';
                        break;
                }
            }

            // Test if credentials are valid
            status.isValid = await this.testStoredCredentials();
        }

        return status;
    }
}

export default CredentialManager;