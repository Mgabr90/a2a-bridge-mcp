#!/usr/bin/env node

/**
 * Platform Detector
 * Detects operating system, environment, and installed Claude products
 */

import os from 'os';
import path from 'path';
import fs from 'fs-extra';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

class PlatformDetector {
    constructor() {
        this.platform = os.platform();
        this.homeDir = os.homedir();
    }

    /**
     * Detect if running in WSL
     */
    async detectWSL() {
        if (this.platform !== 'linux') {
            return false;
        }

        try {
            // Check for WSL-specific files/directories
            const wslIndicators = [
                '/proc/sys/fs/binfmt_misc/WSLInterop',
                '/proc/version'
            ];

            for (const indicator of wslIndicators) {
                if (await fs.pathExists(indicator)) {
                    if (indicator === '/proc/version') {
                        const version = await fs.readFile(indicator, 'utf8');
                        if (version.includes('Microsoft') || version.includes('WSL')) {
                            return true;
                        }
                    } else {
                        return true;
                    }
                }
            }

            // Check environment variables
            if (process.env.WSL_DISTRO_NAME || process.env.WSLENV) {
                return true;
            }

            return false;
        } catch (error) {
            return false;
        }
    }

    /**
     * Detect Claude Desktop installation
     */
    async detectClaudeDesktop() {
        const result = {
            installed: false,
            version: null,
            path: null,
            configPath: null
        };

        try {
            switch (this.platform) {
                case 'darwin': { // macOS
                    result.configPath = path.join(this.homeDir, 'Library', 'Application Support', 'Claude', 'claude_desktop_config.json');
                    
                    const macPaths = [
                        '/Applications/Claude.app',
                        path.join(this.homeDir, 'Applications', 'Claude.app')
                    ];
                    
                    for (const appPath of macPaths) {
                        if (await fs.pathExists(appPath)) {
                            result.installed = true;
                            result.path = appPath;
                            
                            // Try to get version from Info.plist
                            try {
                                const plistPath = path.join(appPath, 'Contents', 'Info.plist');
                                if (await fs.pathExists(plistPath)) {
                                    const plistContent = await fs.readFile(plistPath, 'utf8');
                                    const versionMatch = plistContent.match(/<key>CFBundleShortVersionString<\/key>\s*<string>([^<]+)<\/string>/);
                                    if (versionMatch) {
                                        result.version = versionMatch[1];
                                    }
                                }
                            } catch (versionError) {
                                // Version detection failed, but app exists
                            }
                            break;
                        }
                    }
                    break;
                }

                case 'win32': { // Windows
                    result.configPath = path.join(process.env.APPDATA || path.join(this.homeDir, 'AppData', 'Roaming'), 'Claude', 'claude_desktop_config.json');
                    
                    const winPaths = [
                        path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Claude'),
                        path.join(process.env.PROGRAMFILES || '', 'Claude'),
                        path.join(process.env['PROGRAMFILES(X86)'] || '', 'Claude')
                    ];
                    
                    for (const appPath of winPaths) {
                        if (await fs.pathExists(appPath)) {
                            result.installed = true;
                            result.path = appPath;
                            break;
                        }
                    }
                    break;
                }

                case 'linux': { // Linux
                    result.configPath = path.join(this.homeDir, '.config', 'Claude', 'claude_desktop_config.json');
                    
                    // Check common Linux installation paths
                    const linuxPaths = [
                        path.join(this.homeDir, '.local', 'share', 'applications', 'Claude.desktop'),
                        '/usr/share/applications/Claude.desktop',
                        '/opt/Claude',
                        path.join(this.homeDir, 'Claude')
                    ];
                    
                    for (const appPath of linuxPaths) {
                        if (await fs.pathExists(appPath)) {
                            result.installed = true;
                            result.path = appPath;
                            break;
                        }
                    }
                    break;
                }
            }

            // Also check if config directory exists (indicates Claude Desktop was run at least once)
            if (!result.installed && result.configPath) {
                const configDir = path.dirname(result.configPath);
                if (await fs.pathExists(configDir)) {
                    result.installed = true;
                    result.path = configDir;
                }
            }

        } catch (error) {
            // Detection failed, assume not installed
        }

        return result;
    }

    /**
     * Detect Claude Code CLI installation
     */
    async detectClaudeCode() {
        const result = {
            installed: false,
            version: null,
            path: null,
            configPath: null
        };

        try {
            // Check if claude command exists
            const whichCommand = this.platform === 'win32' ? 'where claude' : 'which claude';
            const { stdout: pathResult } = await execAsync(whichCommand, { timeout: 5000 });
            
            if (pathResult && pathResult.trim()) {
                result.path = pathResult.trim();
                result.installed = true;

                // Get version
                try {
                    const { stdout: versionResult } = await execAsync('claude --version', { timeout: 10000 });
                    result.version = versionResult.trim();
                } catch (versionError) {
                    // Version detection failed, but CLI exists
                    result.version = 'Unknown';
                }

                // Set config paths
                result.configPath = path.join(this.homeDir, '.claude.json');
            }

        } catch (error) {
            // Claude CLI not found
            result.installed = false;
        }

        return result;
    }

    /**
     * Get platform-specific paths
     */
    getPlatformPaths() {
        const base = {
            home: this.homeDir,
            dataDir: path.join(this.homeDir, '.a2a-bridge')
        };

        switch (this.platform) {
            case 'darwin':
                return {
                    ...base,
                    claudeDesktopConfig: path.join(this.homeDir, 'Library', 'Application Support', 'Claude', 'claude_desktop_config.json'),
                    claudeCodeConfig: path.join(this.homeDir, '.claude.json'),
                    keychain: 'macOS Keychain'
                };

            case 'win32':
                return {
                    ...base,
                    claudeDesktopConfig: path.join(process.env.APPDATA || path.join(this.homeDir, 'AppData', 'Roaming'), 'Claude', 'claude_desktop_config.json'),
                    claudeCodeConfig: path.join(this.homeDir, '.claude.json'),
                    credentialManager: 'Windows Credential Manager'
                };

            case 'linux':
                return {
                    ...base,
                    claudeDesktopConfig: path.join(this.homeDir, '.config', 'Claude', 'claude_desktop_config.json'),
                    claudeCodeConfig: path.join(this.homeDir, '.claude.json'),
                    credentialFile: path.join(this.homeDir, '.a2a-bridge', '.credentials')
                };

            default:
                throw new Error(`Unsupported platform: ${this.platform}`);
        }
    }

    /**
     * Check if platform is supported
     */
    isPlatformSupported() {
        const supportedPlatforms = ['darwin', 'win32', 'linux'];
        return supportedPlatforms.includes(this.platform);
    }

    /**
     * Get platform display name
     */
    getPlatformDisplayName() {
        switch (this.platform) {
            case 'darwin':
                return 'macOS';
            case 'win32':
                return 'Windows';
            case 'linux':
                return 'Linux';
            default:
                return this.platform;
        }
    }

    /**
     * Check if running with appropriate permissions
     */
    async checkPermissions() {
        try {
            // Try to write to home directory
            const testPath = path.join(this.homeDir, '.a2a-bridge-test');
            await fs.writeFile(testPath, 'test');
            await fs.remove(testPath);
            return true;
        } catch (error) {
            return false;
        }
    }

    /**
     * Get environment summary
     */
    async getEnvironmentSummary() {
        const isWSL = await this.detectWSL();
        const claudeDesktop = await this.detectClaudeDesktop();
        const claudeCode = await this.detectClaudeCode();
        const hasPermissions = await this.checkPermissions();

        return {
            platform: this.platform,
            platformName: this.getPlatformDisplayName(),
            isWSL,
            isSupported: this.isPlatformSupported(),
            hasPermissions,
            nodeVersion: process.version,
            architecture: os.arch(),
            products: {
                claudeDesktop,
                claudeCode
            },
            paths: this.getPlatformPaths()
        };
    }
}

export default PlatformDetector;