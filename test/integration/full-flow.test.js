import { jest } from '@jest/globals';
import { spawn } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import { setTimeout } from 'timers/promises';

const timeout = promisify(setTimeout);

describe('A2A Bridge Integration Tests', () => {
  const serverPath = path.resolve('../../npm-package/src/index.js');
  let serverProcess;

  // Skip integration tests if environment doesn't support them
  const skipIntegration = process.env.SKIP_INTEGRATION_TESTS === 'true';

  beforeAll(() => {
    if (skipIntegration) {
      console.log('Skipping integration tests (SKIP_INTEGRATION_TESTS=true)');
    }
  });

  afterEach(() => {
    if (serverProcess && !serverProcess.killed) {
      serverProcess.kill();
    }
  });

  test.skipIf(skipIntegration)('should start MCP server successfully', async () => {
    const startServer = () => new Promise((resolve, reject) => {
      serverProcess = spawn('node', [serverPath], {
        stdio: ['pipe', 'pipe', 'pipe'],
        env: { 
          ...process.env, 
          A2A_BRIDGE_MODE: 'test',
          NODE_ENV: 'test'
        }
      });

      let output = '';
      
      serverProcess.stderr.on('data', (data) => {
        output += data.toString();
        if (output.includes('MCP Server started')) {
          resolve(output);
        }
      });

      serverProcess.on('error', reject);
      
      // Timeout after 10 seconds
      setTimeout(() => {
        reject(new Error('Server startup timeout'));
      }, 10000);
    });

    const output = await startServer();
    expect(output).toContain('MCP Server started');
  }, 15000);

  test.skipIf(skipIntegration)('should handle MCP protocol messages', async () => {
    // This would test actual MCP message handling
    // For now, just test that the server can receive input
    const testMessage = JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/list'
    });

    const testServer = () => new Promise((resolve, reject) => {
      serverProcess = spawn('node', [serverPath], {
        stdio: ['pipe', 'pipe', 'pipe'],
        env: { 
          ...process.env, 
          A2A_BRIDGE_MODE: 'mcp',
          NODE_ENV: 'test'
        }
      });

      let output = '';
      
      serverProcess.stdout.on('data', (data) => {
        output += data.toString();
        // Look for JSON-RPC response
        if (output.includes('"jsonrpc":"2.0"')) {
          resolve(output);
        }
      });

      serverProcess.stderr.on('data', (data) => {
        const err = data.toString();
        if (err.includes('started')) {
          // Send test message after server starts
          setTimeout(() => {
            serverProcess.stdin.write(testMessage + '\n');
          }, 100);
        }
      });

      serverProcess.on('error', reject);
      
      setTimeout(() => {
        reject(new Error('MCP test timeout'));
      }, 10000);
    });

    const output = await testServer();
    expect(output).toContain('jsonrpc');
  }, 15000);

  test('should validate package structure', () => {
    // Test that required files exist
    const requiredFiles = [
      '../../npm-package/package.json',
      '../../npm-package/src/index.js',
      '../../npm-package/src/gemini-check.js',
      '../../npm-package/src/config-manager.js',
      '../../npm-package/bin/a2a-bridge-mcp.js',
      '../../npm-package/bin/install.js'
    ];

    const fs = require('fs');
    const path = require('path');

    requiredFiles.forEach(file => {
      const filePath = path.resolve(__dirname, file);
      expect(fs.existsSync(filePath)).toBe(true);
    });
  });

  test('should have valid package.json', () => {
    const fs = require('fs');
    const path = require('path');
    
    const packagePath = path.resolve(__dirname, '../../npm-package/package.json');
    const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf-8'));

    expect(packageJson.name).toBe('@a2a-bridge/mcp-server');
    expect(packageJson.version).toMatch(/^\d+\.\d+\.\d+/);
    expect(packageJson.bin).toBeDefined();
    expect(packageJson.dependencies).toBeDefined();
    expect(packageJson.engines.node).toBe('>=18.0.0');
  });
});