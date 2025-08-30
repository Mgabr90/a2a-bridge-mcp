#!/usr/bin/env node

/**
 * A2A Bridge MCP Server - Desktop Extension Version
 * Simplified version optimized for DXT packaging
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ErrorCode,
  ListToolsRequestSchema,
  McpError,
} from '@modelcontextprotocol/sdk/types.js';

import { exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';

const execAsync = promisify(exec);

// Configuration from DXT environment
const DATA_DIR = process.env.A2A_MCP_DATA_DIR || path.join(os.homedir(), '.a2a-bridge');
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.0-flash-exp';
const GOOGLE_API_KEY = process.env.GOOGLE_API_KEY;

// Simple in-memory storage for DXT version
let registeredAgents = {};
let taskHistory = [];

/**
 * Ensure data directory exists
 */
async function ensureDataDir() {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
  } catch (error) {
    console.error(`Failed to create data directory: ${error.message}`);
  }
}

/**
 * Check if Gemini CLI is available
 */
async function checkGeminiCLI() {
  try {
    const { stdout } = await execAsync('which gemini || where gemini', { timeout: 5000 });
    if (!stdout.trim()) {
      throw new Error('Gemini CLI not found in PATH');
    }
    return true;
  } catch (error) {
    throw new Error(`Gemini CLI not available. Please install: npm install -g @google/gemini-cli`);
  }
}

/**
 * Execute Gemini CLI command
 */
async function executeGemini(prompt, model = GEMINI_MODEL) {
  await checkGeminiCLI();
  
  // Sanitize prompt
  const sanitizedPrompt = prompt.replace(/["\\\n\r]/g, ' ').substring(0, 10000);
  
  // Set up environment with API key if available
  const env = { ...process.env };
  if (GOOGLE_API_KEY) {
    env.GOOGLE_API_KEY = GOOGLE_API_KEY;
  }
  
  const command = `echo "${sanitizedPrompt}" | gemini -m "${model}" -p "${sanitizedPrompt}"`;
  
  try {
    const { stdout, stderr } = await execAsync(command, {
      timeout: 60000,
      maxBuffer: 2 * 1024 * 1024,
      env
    });
    
    // Clean up output
    let response = stdout.trim();
    response = response.replace(/^Data collection is disabled\.\s*\n?/i, '');
    response = response.replace(/^Loaded cached credentials\.\s*\n?/i, '');
    
    if (!response && stderr.trim()) {
      response = stderr.trim();
    }
    
    return response || 'No response from Gemini';
    
  } catch (error) {
    if (error.message.includes('authentication') || error.message.includes('API key')) {
      throw new Error('Gemini authentication required. Please run "gemini auth" or provide API key in extension settings.');
    }
    throw new Error(`Gemini execution failed: ${error.message}`);
  }
}

/**
 * Register a simple agent (for demo purposes)
 */
async function registerAgent(url, name = null) {
  const agentInfo = {
    url: url,
    name: name || `Agent at ${url}`,
    registeredAt: new Date().toISOString(),
    type: 'simple'
  };
  
  registeredAgents[url] = agentInfo;
  
  return {
    status: 'success',
    agent: agentInfo
  };
}

/**
 * Auto-register Gemini CLI as an agent
 */
async function autoRegisterGemini() {
  if (process.env.auto_register_gemini !== 'false') {
    try {
      await checkGeminiCLI();
      await registerAgent('gemini-cli://local', 'Local Gemini CLI');
      console.error('Auto-registered Gemini CLI');
    } catch (error) {
      console.error('Could not auto-register Gemini CLI:', error.message);
    }
  }
}

// Create MCP server
const server = new Server(
  {
    name: 'a2a-bridge-mcp-server',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// List available tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: 'register_agent',
        description: 'Register an A2A agent with the bridge server',
        inputSchema: {
          type: 'object',
          properties: {
            url: {
              type: 'string',
              description: 'URL of the A2A agent',
            },
            name: {
              type: 'string',
              description: 'Optional name for the agent',
            },
          },
          required: ['url'],
        },
      },
      {
        name: 'list_agents',
        description: 'List all registered A2A agents',
        inputSchema: {
          type: 'object',
          properties: {},
        },
      },
      {
        name: 'send_message',
        description: 'Send a message to an agent (simplified for DXT)',
        inputSchema: {
          type: 'object',
          properties: {
            agent_url: {
              type: 'string',
              description: 'URL of the agent (use "gemini-cli://local" for Gemini)',
            },
            message: {
              type: 'string',
              description: 'Message to send',
            },
          },
          required: ['agent_url', 'message'],
        },
      },
      {
        name: 'gemini_chat',
        description: 'Chat directly with Google Gemini AI',
        inputSchema: {
          type: 'object',
          properties: {
            prompt: {
              type: 'string',
              description: 'Your message or question for Gemini',
            },
            model: {
              type: 'string',
              description: 'Gemini model to use',
              default: GEMINI_MODEL,
              enum: [
                'gemini-2.0-flash-exp',
                'gemini-1.5-flash',
                'gemini-1.5-pro',
                'gemini-pro'
              ]
            },
          },
          required: ['prompt'],
        },
      },
      {
        name: 'get_task_result',
        description: 'Get the result of a recent task',
        inputSchema: {
          type: 'object',
          properties: {
            task_id: {
              type: 'string',
              description: 'ID of the task (use "latest" for most recent)',
            },
          },
          required: ['task_id'],
        },
      },
    ],
  };
});

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  
  try {
    switch (name) {
      case 'register_agent': {
        const { url, name: agentName } = args;
        if (!url) {
          throw new McpError(ErrorCode.InvalidParams, 'URL is required');
        }
        
        const result = await registerAgent(url, agentName);
        return {
          content: [
            {
              type: 'text',
              text: `✅ Agent registered successfully!\n\n${JSON.stringify(result, null, 2)}`,
            },
          ],
        };
      }
      
      case 'list_agents': {
        const agents = Object.values(registeredAgents);
        return {
          content: [
            {
              type: 'text',
              text: `📋 Registered Agents (${agents.length}):\n\n${JSON.stringify(agents, null, 2)}`,
            },
          ],
        };
      }
      
      case 'send_message': {
        const { agent_url, message } = args;
        if (!agent_url || !message) {
          throw new McpError(ErrorCode.InvalidParams, 'agent_url and message are required');
        }
        
        // For DXT version, we'll handle Gemini CLI directly
        if (agent_url === 'gemini-cli://local' || agent_url.includes('gemini')) {
          const response = await executeGemini(message);
          
          // Store in task history
          const task = {
            id: `task_${Date.now()}`,
            agent_url,
            message,
            response,
            timestamp: new Date().toISOString()
          };
          taskHistory.unshift(task);
          
          // Keep only last 10 tasks
          if (taskHistory.length > 10) {
            taskHistory = taskHistory.slice(0, 10);
          }
          
          return {
            content: [
              {
                type: 'text',
                text: `🤖 Gemini Response:\n\n${response}`,
              },
            ],
          };
        }
        
        return {
          content: [
            {
              type: 'text',
              text: `⚠️ Agent ${agent_url} not supported in DXT version. Use "gemini-cli://local" for Gemini.`,
            },
          ],
        };
      }
      
      case 'gemini_chat': {
        const { prompt, model = GEMINI_MODEL } = args;
        if (!prompt) {
          throw new McpError(ErrorCode.InvalidParams, 'Prompt is required');
        }
        
        const response = await executeGemini(prompt, model);
        
        // Store in task history
        const task = {
          id: `gemini_${Date.now()}`,
          type: 'gemini_chat',
          prompt,
          response,
          model,
          timestamp: new Date().toISOString()
        };
        taskHistory.unshift(task);
        
        return {
          content: [
            {
              type: 'text',
              text: response,
            },
          ],
        };
      }
      
      case 'get_task_result': {
        const { task_id } = args;
        if (!task_id) {
          throw new McpError(ErrorCode.InvalidParams, 'task_id is required');
        }
        
        let task;
        if (task_id === 'latest' && taskHistory.length > 0) {
          task = taskHistory[0];
        } else {
          task = taskHistory.find(t => t.id === task_id);
        }
        
        if (!task) {
          return {
            content: [
              {
                type: 'text',
                text: '❌ Task not found. Use task_id="latest" for the most recent task.',
              },
            ],
          };
        }
        
        return {
          content: [
            {
              type: 'text',
              text: `📋 Task Result:\n\n${JSON.stringify(task, null, 2)}`,
            },
          ],
        };
      }
      
      default:
        throw new McpError(ErrorCode.MethodNotFound, `Unknown tool: ${name}`);
    }
  } catch (error) {
    throw new McpError(
      ErrorCode.InternalError,
      `Tool execution failed: ${error.message}`
    );
  }
});

// Main function
async function main() {
  try {
    // Initialize
    await ensureDataDir();
    await autoRegisterGemini();
    
    // Set up exit handlers
    const cleanup = async () => {
      console.error('Shutting down A2A Bridge MCP Server...');
      process.exit(0);
    };
    
    process.on('SIGINT', cleanup);
    process.on('SIGTERM', cleanup);
    
    // Create transport and connect
    const transport = new StdioServerTransport();
    await server.connect(transport);
    
    console.error('A2A Bridge MCP Server (DXT) started successfully');
    
  } catch (error) {
    console.error('Failed to start A2A Bridge MCP Server:', error.message);
    process.exit(1);
  }
}

// Start server
main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});