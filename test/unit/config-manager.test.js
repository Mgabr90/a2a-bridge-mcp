import { jest } from '@jest/globals';
import fs from 'fs-extra';
import os from 'os';
import path from 'path';

// Mock fs-extra and os
jest.unstable_mockModule('fs-extra', () => ({
  default: {
    pathExists: jest.fn(),
    readFile: jest.fn(),
    writeFile: jest.fn(),
    ensureDir: jest.fn(),
    copy: jest.fn(),
    remove: jest.fn()
  }
}));

jest.unstable_mockModule('os', () => ({
  default: {
    platform: jest.fn(),
    homedir: jest.fn()
  }
}));

// Import after mocking
const { default: ClaudeDesktopConfigManager } = await import('../../npm-package/src/config-manager.js');

describe('ClaudeDesktopConfigManager', () => {
  let manager;

  beforeEach(() => {
    manager = new ClaudeDesktopConfigManager();
    jest.clearAllMocks();
  });

  describe('getConfigPath', () => {
    test('should return macOS path', () => {
      os.platform.mockReturnValue('darwin');
      os.homedir.mockReturnValue('/Users/test');
      
      manager = new ClaudeDesktopConfigManager();
      expect(manager.configPath).toBe('/Users/test/Library/Application Support/Claude/claude_desktop_config.json');
    });

    test('should return Windows path', () => {
      os.platform.mockReturnValue('win32');
      process.env.APPDATA = 'C:\\Users\\test\\AppData\\Roaming';
      
      manager = new ClaudeDesktopConfigManager();
      expect(manager.configPath).toBe('C:\\Users\\test\\AppData\\Roaming\\Claude\\claude_desktop_config.json');
    });

    test('should return Linux path', () => {
      os.platform.mockReturnValue('linux');
      os.homedir.mockReturnValue('/home/test');
      
      manager = new ClaudeDesktopConfigManager();
      expect(manager.configPath).toBe('/home/test/.config/Claude/claude_desktop_config.json');
    });
  });

  describe('loadConfig', () => {
    test('should load existing config', async () => {
      const mockConfig = { mcpServers: { existing: { command: 'node' } } };
      
      fs.pathExists.mockResolvedValue(true);
      fs.readFile.mockResolvedValue(JSON.stringify(mockConfig));

      const result = await manager.loadConfig();
      expect(result).toEqual(mockConfig);
      expect(manager.currentConfig).toEqual(mockConfig);
    });

    test('should create default config when none exists', async () => {
      fs.pathExists.mockResolvedValue(false);

      const result = await manager.loadConfig();
      expect(result).toEqual({ mcpServers: {} });
      expect(manager.currentConfig).toEqual({ mcpServers: {} });
    });
  });

  describe('addA2ABridgeServer', () => {
    test('should add server configuration', async () => {
      manager.currentConfig = { mcpServers: {} };
      const serverPath = '/path/to/server.js';

      const result = await manager.addA2ABridgeServer(serverPath);

      expect(manager.currentConfig.mcpServers['a2a-bridge']).toBeDefined();
      expect(manager.currentConfig.mcpServers['a2a-bridge'].command).toBe('node');
      expect(manager.currentConfig.mcpServers['a2a-bridge'].args).toContain(path.resolve(serverPath));
    });
  });

  describe('validateConfig', () => {
    test('should validate correct config', () => {
      const validConfig = {
        mcpServers: {
          'test-server': {
            command: 'node',
            args: ['script.js']
          }
        }
      };

      const result = manager.validateConfig(validConfig);
      expect(result).toBe(true);
    });

    test('should reject config without command', () => {
      const invalidConfig = {
        mcpServers: {
          'test-server': {
            args: ['script.js']
          }
        }
      };

      const result = manager.validateConfig(invalidConfig);
      expect(result).toBe(false);
    });
  });

  describe('isA2ABridgeConfigured', () => {
    test('should return true when configured', () => {
      manager.currentConfig = {
        mcpServers: {
          'a2a-bridge': { command: 'node' }
        }
      };

      expect(manager.isA2ABridgeConfigured()).toBe(true);
    });

    test('should return false when not configured', () => {
      manager.currentConfig = { mcpServers: {} };
      expect(manager.isA2ABridgeConfigured()).toBe(false);
    });
  });
});