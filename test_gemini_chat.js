#!/usr/bin/env node

/**
 * Test script for the gemini_chat MCP tool
 */

import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function testGeminiChat() {
  console.log('🧪 Testing gemini_chat MCP tool...\n');
  
  const mcpServerPath = join(__dirname, 'packages/npm/src/index.js');
  
  // Spawn the MCP server
  const mcpServer = spawn('node', [mcpServerPath], {
    stdio: ['pipe', 'pipe', 'pipe'],
    env: { ...process.env }
  });
  
  let outputBuffer = '';
  let errorBuffer = '';
  
  mcpServer.stdout.on('data', (data) => {
    outputBuffer += data.toString();
  });
  
  mcpServer.stderr.on('data', (data) => {
    errorBuffer += data.toString();
  });
  
  // Wait a moment for server to start
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  console.log('📡 Step 1: Initialize MCP connection...');
  
  // Send initialize request
  const initRequest = {
    jsonrpc: '2.0',
    id: 1,
    method: 'initialize',
    params: {
      protocolVersion: '2024-11-05',
      capabilities: { tools: true },
      clientInfo: { name: 'test-client', version: '1.0.0' }
    }
  };
  
  mcpServer.stdin.write(JSON.stringify(initRequest) + '\n');
  
  // Wait for initialization response
  await new Promise(resolve => setTimeout(resolve, 500));
  
  // Send initialized notification
  const initializedNotification = {
    jsonrpc: '2.0',
    method: 'notifications/initialized',
    params: {}
  };
  
  mcpServer.stdin.write(JSON.stringify(initializedNotification) + '\n');
  
  // Wait a moment
  await new Promise(resolve => setTimeout(resolve, 500));
  
  console.log('💬 Step 2: Testing gemini_chat tool...');
  
  // Send gemini_chat request
  const geminiChatRequest = {
    jsonrpc: '2.0',
    id: 2,
    method: 'tools/call',
    params: {
      name: 'gemini_chat',
      arguments: {
        prompt: 'What is 2+2? Please be brief.',
        model: 'gemini-2.5-pro'
      }
    }
  };
  
  mcpServer.stdin.write(JSON.stringify(geminiChatRequest) + '\n');
  
  // Wait for response
  await new Promise(resolve => setTimeout(resolve, 10000));
  
  // Close the server
  mcpServer.kill('SIGTERM');
  
  console.log('\n📊 Results:');
  console.log('==========');
  
  if (outputBuffer) {
    console.log('\n✅ Output from MCP server:');
    console.log(outputBuffer);
  }
  
  if (errorBuffer) {
    console.log('\n📝 Server logs:');
    console.log(errorBuffer);
  }
  
  // Parse the JSON responses from output
  const lines = outputBuffer.split('\n').filter(line => line.trim());
  
  for (const line of lines) {
    try {
      const response = JSON.parse(line);
      if (response.id === 2 && response.result) {
        console.log('\n🎉 gemini_chat Response:');
        console.log('========================');
        if (response.result.content && response.result.content[0]) {
          console.log(response.result.content[0].text);
        } else {
          console.log('Unexpected response format:', JSON.stringify(response, null, 2));
        }
        return;
      }
    } catch (e) {
      // Skip invalid JSON lines
    }
  }
  
  console.log('\n⚠️  No valid gemini_chat response found in output');
}

// Run the test
testGeminiChat().catch(error => {
  console.error('❌ Test failed:', error.message);
  process.exit(1);
});