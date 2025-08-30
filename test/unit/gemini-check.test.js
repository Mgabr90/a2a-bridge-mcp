import { jest } from '@jest/globals';
import { exec } from 'child_process';
import { promisify } from 'util';

// Mock child_process
jest.unstable_mockModule('child_process', () => ({
  exec: jest.fn()
}));

const execAsync = promisify(exec);

// Import after mocking
const { default: GeminiCLIManager } = await import('../../npm-package/src/gemini-check.js');

describe('GeminiCLIManager', () => {
  let manager;

  beforeEach(() => {
    manager = new GeminiCLIManager();
    jest.clearAllMocks();
  });

  describe('checkInstallation', () => {
    test('should detect installed Gemini CLI', async () => {
      exec.mockImplementation((command, callback) => {
        if (command === 'which gemini || where gemini') {
          callback(null, { stdout: '/usr/local/bin/gemini\n' });
        } else if (command === 'gemini --version') {
          callback(null, { stdout: '0.1.22\n' });
        }
      });

      const result = await manager.checkInstallation();
      expect(result).toBe(true);
      expect(manager.isInstalled).toBe(true);
      expect(manager.version).toBe('0.1.22');
    });

    test('should handle missing Gemini CLI', async () => {
      exec.mockImplementation((command, callback) => {
        callback(new Error('command not found'), { stdout: '' });
      });

      const result = await manager.checkInstallation();
      expect(result).toBe(false);
      expect(manager.isInstalled).toBe(false);
    });
  });

  describe('checkAuthentication', () => {
    test('should return false if not installed', async () => {
      manager.isInstalled = false;
      const result = await manager.checkAuthentication();
      expect(result).toBe(false);
    });

    test('should detect authentication status', async () => {
      manager.isInstalled = true;
      
      exec.mockImplementation((command, callback) => {
        if (command === 'gemini --help') {
          callback(null, { stdout: 'Usage: gemini...', stderr: '' });
        } else if (command.includes('echo "test" | gemini')) {
          callback(null, { stdout: 'Test response' });
        }
      });

      const result = await manager.checkAuthentication();
      expect(result).toBe(true);
      expect(manager.isAuthenticated).toBe(true);
    });
  });

  describe('getStatus', () => {
    test('should return current status', () => {
      manager.isInstalled = true;
      manager.isAuthenticated = true;
      manager.version = '0.1.22';
      manager.geminiPath = '/usr/local/bin/gemini';

      const status = manager.getStatus();
      expect(status).toEqual({
        installed: true,
        authenticated: true,
        version: '0.1.22',
        path: '/usr/local/bin/gemini'
      });
    });
  });
});