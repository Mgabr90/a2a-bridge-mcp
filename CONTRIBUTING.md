# Contributing to A2A Bridge MCP Server

Thank you for your interest in contributing to the A2A Bridge MCP Server! This project enables seamless AI-to-AI communication between Claude Code and Gemini CLI, and we welcome contributions from the community.

## 🚀 Quick Start

1. **Fork the repository**
2. **Clone your fork**: `git clone https://github.com/YOUR-USERNAME/a2a-bridge-project.git`
3. **Install dependencies**: `npm install`
4. **Run tests**: `npm test`

## 📋 Types of Contributions

We welcome various types of contributions:

- 🐛 **Bug reports and fixes**
- ✨ **New features and enhancements**
- 📚 **Documentation improvements**
- 🧪 **Test coverage expansion**
- 🔧 **DevOps and tooling improvements**
- 🌍 **Platform compatibility enhancements**

## 🛠️ Development Setup

### Prerequisites

- **Node.js 18+**: Required for all development
- **npm 8+**: Package management
- **Gemini CLI**: For testing integration (`npm install -g @google/gemini-cli`)
- **Claude Desktop**: For end-to-end testing

### Local Development

```bash
# Clone the repository
git clone https://github.com/a2a-bridge-project/a2a-bridge-project.git
cd a2a-bridge-project

# Install dependencies
cd packages/npm && npm install
cd ../dxt/server && npm install

# Run tests
cd packages/npm && npm test

# Test installation locally
npm link
a2a-mcp-install install
```

### Project Structure

```
a2a-bridge-project/
├── packages/
│   ├── npm/           # NPM distribution package
│   └── dxt/           # Desktop Extension package
├── test/              # Comprehensive test suite
├── docs/              # Documentation
├── examples/          # Usage examples
└── scripts/           # Development utilities
```

## 🧪 Testing

We maintain high test coverage and multiple testing levels:

### Running Tests

```bash
# Unit tests
npm test

# Integration tests
npm run test:integration

# All tests
npm run test:all

# Test with coverage
npm run test:coverage
```

### Test Categories

- **Unit Tests**: Individual module functionality
- **Integration Tests**: End-to-end workflow testing  
- **Platform Tests**: Cross-platform compatibility
- **CLI Tests**: Command-line interface validation

### Adding Tests

When contributing:

1. **Add unit tests** for new functions/modules
2. **Update integration tests** for workflow changes
3. **Test across platforms** when possible
4. **Include edge cases** and error scenarios

## 📝 Coding Standards

### JavaScript/Node.js

- **ES6+ Modules**: Use `import/export` syntax
- **Async/Await**: Prefer over Promise chains
- **Error Handling**: Comprehensive try/catch blocks
- **Logging**: Use `console.error()` for MCP compatibility
- **Documentation**: JSDoc comments for public functions

### Code Style

```javascript
// ✅ Good
import { Server } from '@modelcontextprotocol/sdk/server/index.js';

async function processMessage(message) {
  try {
    const result = await validateMessage(message);
    console.error(`Processed message: ${message.id}`);
    return result;
  } catch (error) {
    console.error(`Failed to process message: ${error.message}`);
    throw error;
  }
}

// ❌ Avoid
var server = require('@modelcontextprotocol/sdk/server/index.js');

function processMessage(message) {
  validateMessage(message).then(result => {
    console.log('Processed message:', message.id);
    return result;
  }).catch(err => {
    console.log('Error:', err);
  });
}
```

### File Naming

- **kebab-case** for file names: `config-manager.js`
- **PascalCase** for classes: `GeminiCLIManager`
- **camelCase** for functions and variables: `processMessage`

## 🚀 Pull Request Process

### Before Submitting

1. **Create an issue** first for significant changes
2. **Fork the repository** and create a feature branch
3. **Write tests** for your changes
4. **Update documentation** as needed
5. **Test across platforms** when possible

### Branch Naming

- `feature/description` - New features
- `fix/description` - Bug fixes
- `docs/description` - Documentation updates
- `test/description` - Test improvements

### PR Description Template

```markdown
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Documentation update
- [ ] Test improvement

## Testing
- [ ] Tests pass locally
- [ ] New tests added
- [ ] Manual testing completed

## Platforms Tested
- [ ] macOS
- [ ] Linux
- [ ] Windows/WSL

## Checklist
- [ ] Code follows style guidelines
- [ ] Self-review completed
- [ ] Documentation updated
- [ ] No breaking changes (or clearly marked)
```

### Review Process

1. **Automated checks** must pass
2. **Code review** by maintainer
3. **Testing verification** across platforms
4. **Documentation review** for user-facing changes

## 🐛 Bug Reports

### Before Reporting

1. **Search existing issues** for duplicates
2. **Test with latest version**
3. **Try basic troubleshooting** steps

### Bug Report Template

```markdown
## Bug Description
Clear description of the bug

## To Reproduce
Steps to reproduce the behavior:
1. Run command '...'
2. See error

## Expected Behavior
What you expected to happen

## Environment
- OS: [e.g. macOS 14.1]
- Node.js version: [e.g. 18.17.0]
- Package version: [e.g. 1.0.0]
- Gemini CLI version: [e.g. 0.1.22]
- Claude Desktop version: [e.g. 1.2.3]

## Additional Context
- Error logs
- Configuration files
- Screenshots if applicable
```

## 💡 Feature Requests

We welcome feature suggestions! Please:

1. **Check existing issues** for similar requests
2. **Describe the problem** you're trying to solve
3. **Explain your proposed solution**
4. **Consider implementation complexity**

### Feature Request Template

```markdown
## Problem Description
What problem does this solve?

## Proposed Solution
Describe your ideal solution

## Alternatives Considered
Other approaches you've considered

## Implementation Notes
Technical considerations or suggestions

## Impact
Who would benefit from this feature?
```

## 🏗️ Architecture Guidelines

### Core Principles

- **Modularity**: Separate concerns into focused modules
- **Error Resilience**: Graceful degradation and recovery
- **Platform Agnostic**: Work across operating systems
- **User Experience**: Minimize configuration and setup friction
- **Standards Compliance**: Follow MCP and A2A protocols

### Adding New Features

1. **Design first**: Consider architecture impact
2. **Start small**: MVP approach for complex features
3. **Maintain compatibility**: Avoid breaking changes
4. **Document thoroughly**: Update all relevant docs

## 📚 Documentation

### Types of Documentation

- **README**: Project overview and quick start
- **API Docs**: Technical reference  
- **Guides**: Step-by-step tutorials
- **Troubleshooting**: Common issues and solutions

### Documentation Standards

- **Clear headings** and structure
- **Code examples** for technical content
- **Screenshots** for UI-related features
- **Cross-links** between related sections
- **Up-to-date** information

## 🎯 Release Process

### Versioning

We follow [Semantic Versioning](https://semver.org/):

- **MAJOR**: Breaking changes
- **MINOR**: New features (backward compatible)
- **PATCH**: Bug fixes

### Release Checklist

- [ ] All tests pass
- [ ] Documentation updated
- [ ] CHANGELOG.md updated
- [ ] Version numbers bumped
- [ ] Tagged release created

## 🤝 Community Guidelines

### Code of Conduct

- **Be respectful** and inclusive
- **Focus on constructive feedback**
- **Help newcomers** get started
- **Assume good intentions**

### Communication

- **Issues**: Bug reports and feature requests
- **Discussions**: General questions and ideas
- **Pull Requests**: Code contributions
- **Email**: contact@a2a-bridge-project.com for private matters

## 🏆 Recognition

Contributors will be:

- **Listed** in the CONTRIBUTORS file
- **Credited** in release notes for significant contributions
- **Highlighted** in project documentation

## ❓ Getting Help

- **Documentation**: Start with README and docs/
- **Issues**: Search existing issues
- **Discussions**: Ask questions in GitHub Discussions
- **Email**: contact@a2a-bridge-project.com

Thank you for contributing to A2A Bridge MCP Server! Together we're making AI-to-AI collaboration more accessible and powerful. 🚀