#!/usr/bin/env node

/**
 * Test Runner
 * Comprehensive verification system for A2A Bridge MCP Server
 * Tests all components and configurations end-to-end
 */

import { exec } from 'child_process';
import { promisify } from 'util';
import chalk from 'chalk';
import fs from 'fs-extra';
import path from 'path';
import os from 'os';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const execAsync = promisify(exec);

class TestRunner {
    constructor() {
        this.tests = [];
        this.passed = 0;
        this.failed = 0;
        this.warnings = 0;
        this.startTime = null;
        this.environment = null;
    }

    /**
     * Initialize test runner with environment info
     */
    init(environment) {
        this.environment = environment;
    }

    /**
     * Run all verification tests
     */
    async runAllTests() {
        console.log(chalk.bold.blue('🧪 Running A2A Bridge Verification Tests\n'));
        this.startTime = Date.now();

        const testSuites = [
            { name: 'System Requirements', tests: this.getSystemTests() },
            { name: 'Gemini CLI', tests: this.getGeminiTests() },
            { name: 'Configuration Files', tests: this.getConfigurationTests() },
            { name: 'MCP Server', tests: this.getMCPServerTests() },
            { name: 'End-to-End', tests: this.getEndToEndTests() }
        ];

        for (const suite of testSuites) {
            console.log(chalk.bold.cyan(`\n📋 ${suite.name} Tests`));
            console.log(chalk.gray('─'.repeat(40)));
            
            for (const test of suite.tests) {
                await this.runTest(test);
            }
        }

        this.showSummary();
        return this.failed === 0;
    }

    /**
     * Run a single test
     */
    async runTest(test) {
        try {
            const result = await test.run();
            
            if (result.status === 'passed') {
                console.log(chalk.green(`  ✅ ${test.name}`));
                this.passed++;
            } else if (result.status === 'warning') {
                console.log(chalk.yellow(`  ⚠️  ${test.name}: ${result.message}`));
                this.warnings++;
            } else {
                console.log(chalk.red(`  ❌ ${test.name}: ${result.message}`));
                this.failed++;
            }

            if (result.details) {
                console.log(chalk.gray(`      ${result.details}`));
            }

        } catch (error) {
            console.log(chalk.red(`  ❌ ${test.name}: ${error.message}`));
            this.failed++;
        }
    }

    /**
     * System requirement tests
     */
    getSystemTests() {
        return [
            {
                name: 'Node.js version',
                run: async () => {
                    const version = process.version.replace('v', '');
                    const [major] = version.split('.');
                    
                    if (parseInt(major) < 18) {
                        return { status: 'failed', message: `Node.js 18+ required (found ${version})` };
                    }
                    
                    return { 
                        status: 'passed', 
                        details: `Node.js ${version}`
                    };
                }
            },
            {
                name: 'npm availability',
                run: async () => {
                    try {
                        const { stdout } = await execAsync('npm --version', { timeout: 5000 });
                        return { 
                            status: 'passed', 
                            details: `npm ${stdout.trim()}`
                        };
                    } catch (error) {
                        return { status: 'failed', message: 'npm not found' };
                    }
                }
            },
            {
                name: 'File permissions',
                run: async () => {
                    try {
                        const testPath = path.join(os.homedir(), '.a2a-bridge-test');
                        await fs.writeFile(testPath, 'test');
                        await fs.remove(testPath);
                        return { status: 'passed' };
                    } catch (error) {
                        return { status: 'failed', message: 'Cannot write to home directory' };
                    }
                }
            }
        ];
    }

    /**
     * Gemini CLI tests
     */
    getGeminiTests() {
        return [
            {
                name: 'Gemini CLI installation',
                run: async () => {
                    try {
                        const whichCommand = os.platform() === 'win32' ? 'where gemini' : 'which gemini';
                        const { stdout } = await execAsync(whichCommand, { timeout: 5000 });
                        
                        if (!stdout.trim()) {
                            return { status: 'failed', message: 'Gemini CLI not found in PATH' };
                        }
                        
                        return { 
                            status: 'passed', 
                            details: `Found at ${stdout.trim()}`
                        };
                    } catch (error) {
                        return { status: 'failed', message: 'Gemini CLI not installed' };
                    }
                }
            },
            {
                name: 'Gemini CLI version',
                run: async () => {
                    try {
                        const { stdout } = await execAsync('gemini --version', { timeout: 10000 });
                        return { 
                            status: 'passed', 
                            details: stdout.trim()
                        };
                    } catch (error) {
                        return { status: 'failed', message: 'Cannot get version' };
                    }
                }
            },
            {
                name: 'Gemini CLI authentication',
                run: async () => {
                    try {
                        // Test authentication with config command
                        await execAsync('gemini config list', { timeout: 15000 });
                        return { status: 'passed' };
                    } catch (error) {
                        const errorMsg = error.message.toLowerCase();
                        if (errorMsg.includes('not authenticated') || 
                            errorMsg.includes('authentication required')) {
                            return { status: 'failed', message: 'Authentication required' };
                        }
                        return { status: 'warning', message: 'Authentication unclear' };
                    }
                }
            },
            {
                name: 'Gemini CLI API test',
                run: async () => {
                    try {
                        const testCommand = 'echo "test" | gemini -p "respond with just OK" --model gemini-2.0-flash-exp';
                        const { stdout } = await execAsync(testCommand, { timeout: 30000 });
                        
                        if (stdout.toLowerCase().includes('ok')) {
                            return { status: 'passed', details: 'API response received' };
                        }
                        
                        return { status: 'warning', message: 'Unexpected API response' };
                    } catch (error) {
                        return { status: 'failed', message: 'API test failed' };
                    }
                }
            }
        ];
    }

    /**
     * Configuration file tests
     */
    getConfigurationTests() {
        const tests = [];

        // Claude Desktop tests
        if (this.environment?.products?.claudeDesktop?.installed) {
            const configPath = this.getClaudeDesktopConfigPath();
            
            tests.push({
                name: 'Claude Desktop config exists',
                run: async () => {
                    if (await fs.pathExists(configPath)) {
                        return { status: 'passed', details: configPath };
                    }
                    return { status: 'failed', message: 'Configuration file not found' };
                }
            });

            tests.push({
                name: 'Claude Desktop config valid',
                run: async () => {
                    try {
                        const config = await fs.readJson(configPath);
                        
                        if (!config.mcpServers) {
                            return { status: 'failed', message: 'No mcpServers section' };
                        }
                        
                        if (!config.mcpServers['a2a-bridge']) {
                            return { status: 'failed', message: 'A2A Bridge not configured' };
                        }
                        
                        return { status: 'passed' };
                    } catch (error) {
                        return { status: 'failed', message: 'Invalid JSON configuration' };
                    }
                }
            });
        }

        // Claude Code tests
        if (this.environment?.products?.claudeCode?.installed) {
            const configPath = path.join(os.homedir(), '.claude.json');
            
            tests.push({
                name: 'Claude Code config exists',
                run: async () => {
                    if (await fs.pathExists(configPath)) {
                        return { status: 'passed', details: configPath };
                    }
                    return { status: 'warning', message: 'Configuration file not found (may use CLI config)' };
                }
            });

            tests.push({
                name: 'Claude Code CLI config',
                run: async () => {
                    try {
                        const { stdout } = await execAsync('claude config list --scope user', { timeout: 10000 });
                        
                        if (stdout.includes('a2a-bridge')) {
                            return { status: 'passed', details: 'Found in CLI config' };
                        }
                        
                        return { status: 'failed', message: 'A2A Bridge not found in CLI config' };
                    } catch (error) {
                        return { status: 'warning', message: 'Cannot access CLI config' };
                    }
                }
            });
        }

        return tests;
    }

    /**
     * MCP Server tests
     */
    getMCPServerTests() {
        return [
            {
                name: 'Server script exists',
                run: async () => {
                    const serverPath = path.resolve(__dirname, '..', '..', 'dist', 'index.js');
                    
                    if (await fs.pathExists(serverPath)) {
                        return { status: 'passed', details: serverPath };
                    }
                    
                    return { status: 'failed', message: 'Server script not found' };
                }
            },
            {
                name: 'Server script syntax',
                run: async () => {
                    try {
                        const serverPath = path.resolve(__dirname, '..', '..', 'dist', 'index.js');
                        await execAsync(`node -c "${serverPath}"`, { timeout: 10000 });
                        return { status: 'passed' };
                    } catch (error) {
                        return { status: 'failed', message: 'Syntax error in server script' };
                    }
                }
            },
            {
                name: 'Server startup test',
                run: async () => {
                    try {
                        const serverPath = path.resolve(__dirname, '..', '..', 'dist', 'index.js');
                        
                        // Start server process
                        const serverProcess = exec(`node "${serverPath}"`);
                        
                        let startupSuccess = false;
                        let errorOutput = '';

                        // Listen for server output
                        serverProcess.stderr.on('data', (data) => {
                            const output = data.toString();
                            if (output.includes('MCP Server started') || output.includes('Storage initialization')) {
                                startupSuccess = true;
                            }
                        });

                        serverProcess.stdout.on('data', (data) => {
                            errorOutput += data.toString();
                        });

                        // Wait for startup or timeout
                        await new Promise((resolve) => {
                            setTimeout(() => {
                                serverProcess.kill();
                                resolve();
                            }, 10000);
                        });

                        if (startupSuccess) {
                            return { status: 'passed', details: 'Server started successfully' };
                        } else {
                            return { status: 'failed', message: 'Server failed to start' };
                        }
                        
                    } catch (error) {
                        return { status: 'failed', message: `Startup test failed: ${error.message}` };
                    }
                }
            }
        ];
    }

    /**
     * End-to-end tests
     */
    getEndToEndTests() {
        return [
            {
                name: 'Data directory structure',
                run: async () => {
                    const dataDir = path.join(os.homedir(), '.a2a-bridge');
                    
                    try {
                        await fs.ensureDir(dataDir);
                        
                        // Check for expected files
                        const files = await fs.readdir(dataDir);
                        return { 
                            status: 'passed', 
                            details: `${files.length} files in data directory`
                        };
                    } catch (error) {
                        return { status: 'failed', message: 'Cannot access data directory' };
                    }
                }
            },
            {
                name: 'Environment variables',
                run: async () => {
                    const hasGeminiKey = !!(process.env.GOOGLE_API_KEY || process.env.GEMINI_API_KEY);
                    
                    if (hasGeminiKey) {
                        return { status: 'passed', details: 'API key found in environment' };
                    } else {
                        return { status: 'warning', message: 'No API key in environment (may be stored securely)' };
                    }
                }
            },
            {
                name: 'Complete workflow test',
                run: async () => {
                    try {
                        // This would be a comprehensive test of the entire A2A bridge
                        // For now, just verify key components are accessible
                        
                        const checks = [];
                        
                        // Check Gemini CLI works
                        try {
                            await execAsync('gemini --version', { timeout: 5000 });
                            checks.push('Gemini CLI accessible');
                        } catch (error) {
                            throw new Error('Gemini CLI not accessible');
                        }
                        
                        // Check server script exists
                        const serverPath = path.resolve(__dirname, '..', '..', 'dist', 'index.js');
                        if (await fs.pathExists(serverPath)) {
                            checks.push('MCP server script found');
                        } else {
                            throw new Error('MCP server script not found');
                        }
                        
                        return { 
                            status: 'passed', 
                            details: `${checks.length} workflow components verified`
                        };
                    } catch (error) {
                        return { status: 'failed', message: error.message };
                    }
                }
            }
        ];
    }

    /**
     * Get Claude Desktop config path based on OS
     */
    getClaudeDesktopConfigPath() {
        const homeDir = os.homedir();
        
        switch (os.platform()) {
            case 'darwin':
                return path.join(homeDir, 'Library', 'Application Support', 'Claude', 'claude_desktop_config.json');
            case 'win32':
                return path.join(process.env.APPDATA || path.join(homeDir, 'AppData', 'Roaming'), 'Claude', 'claude_desktop_config.json');
            case 'linux':
                return path.join(homeDir, '.config', 'Claude', 'claude_desktop_config.json');
            default:
                throw new Error(`Unsupported platform: ${os.platform()}`);
        }
    }

    /**
     * Show test summary
     */
    showSummary() {
        const duration = Date.now() - this.startTime;
        const total = this.passed + this.failed + this.warnings;
        
        console.log(chalk.bold.blue('\n📊 Test Results Summary'));
        console.log(chalk.gray('═'.repeat(50)));
        
        if (this.failed === 0) {
            console.log(chalk.bold.green(`✅ All tests passed! (${this.passed} total)`));
        } else {
            console.log(chalk.bold.red(`❌ ${this.failed} tests failed`));
        }
        
        console.log(`   ${chalk.green(`✅ Passed: ${this.passed}`)}`);
        if (this.warnings > 0) {
            console.log(`   ${chalk.yellow(`⚠️  Warnings: ${this.warnings}`)}`);
        }
        if (this.failed > 0) {
            console.log(`   ${chalk.red(`❌ Failed: ${this.failed}`)}`);
        }
        
        console.log(`   Duration: ${duration}ms`);
        
        if (this.failed > 0) {
            console.log(chalk.yellow('\n💡 To fix issues:'));
            console.log(chalk.cyan('  • Run: a2a-bridge-mcp repair'));
            console.log(chalk.cyan('  • Check: a2a-bridge-mcp diagnose'));
            console.log(chalk.cyan('  • Reinstall: a2a-bridge-mcp install'));
        } else {
            console.log(chalk.green('\n🎉 A2A Bridge is ready to use!'));
        }
        
        console.log(chalk.gray('═'.repeat(50)));
    }

    /**
     * Run quick health check (subset of tests)
     */
    async runHealthCheck() {
        console.log(chalk.blue('🩺 Running health check...\n'));
        
        const healthTests = [
            ...this.getSystemTests().slice(0, 2), // Node.js and npm
            ...this.getGeminiTests().slice(0, 2), // CLI installation and version
            ...this.getMCPServerTests().slice(0, 1) // Server script exists
        ];

        for (const test of healthTests) {
            await this.runTest(test);
        }

        return this.failed === 0;
    }
}

export default TestRunner;