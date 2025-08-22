#!/usr/bin/env node

/**
 * Validation script to verify the MCP server can start
 * This is a basic health check for deployment
 */

import { spawn } from 'child_process';

console.log('🔍 VBA Model Context Protocol - Deployment Validation');
console.log('=' .repeat(50));

const server = spawn('node', ['mcp-server.js'], {
  stdio: ['pipe', 'pipe', 'pipe'],
  cwd: process.cwd()
});

let hasError = false;

server.stderr.on('data', (data) => {
  const error = data.toString();
  if (error.includes('Error') || error.includes('TypeError')) {
    console.log('❌ Server startup failed:');
    console.log(error);
    hasError = true;
  }
});

server.stdout.on('data', (data) => {
  // MCP server doesn't produce stdout unless it receives input
  // So any output here might indicate an issue
});

setTimeout(() => {
  if (!hasError) {
    console.log('✅ Server started successfully');
    console.log('✅ No startup errors detected');
    console.log('✅ Ready for MCP client connections');
    console.log('\n🎉 Deployment validation PASSED');
  } else {
    console.log('\n❌ Deployment validation FAILED');
  }
  
  server.kill();
  process.exit(hasError ? 1 : 0);
}, 2000);

server.on('error', (error) => {
  console.log('❌ Failed to start server:', error.message);
  hasError = true;
});
