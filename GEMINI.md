# Project Overview

This project is an Agent-to-Agent (A2A) bridge that connects Claude Code with the Gemini CLI. It allows Claude Code, which uses the Model Context Protocol (MCP), to communicate with the Gemini CLI, which is exposed as an Agent-to-Agent (A2A) compatible agent.

The architecture consists of two main services:

*   **a2a-mcp-bridge**: A Python-based server that translates between the MCP and A2A protocols. It uses FastAPI for HTTP endpoints and `fastmcp` for the MCP server.
*   **gemini-cli**: A Node.js-based wrapper that exposes the Google Gemini API as an A2A-compatible agent. It uses Express to create the web server.





# Authentication

The `gemini-cli` service supports two authentication methods:

*   **API Key**: Set the `GEMINI_API_KEY` environment variable to your Google Gemini API key.
*   **Google Account (OAuth 2.0)**: Set the `OAUTH_CLIENT_ID` and `OAUTH_CLIENT_SECRET` environment variables to your Google Cloud project's OAuth 2.0 client credentials. You will also need to configure the redirect URI to `http://localhost:9222/auth/google/callback` in your Google Cloud project.

To authenticate with your Google Account, open your browser and navigate to `http://localhost:9222/auth/google`.

# Development Conventions

*   The `a2a-mcp-bridge` service is written in Python and uses FastAPI and `fastmcp`.
*   The `gemini-cli` service is written in Node.js and uses Express.

*   The project uses a `.well-known/agent.json` file for agent discovery.
*   The A2A communication is done using JSON-RPC 2.0.
*   The bridge server persists registered agents and task mappings to disk.
*   Integration tests are located in the `test` directory and can be run with `python test/test_integration.py`.