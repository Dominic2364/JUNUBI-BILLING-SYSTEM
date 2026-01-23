# Contributing to Deriv Trading Bot

Thank you for your interest in contributing to the Deriv Trading Bot project! This document provides guidelines and instructions for contributing.

## Code of Conduct

- Be respectful and inclusive
- Welcome newcomers
- Focus on constructive feedback
- Help others learn

## How to Contribute

### Reporting Bugs

If you find a bug, please create an issue with:

1. **Clear title** describing the bug
2. **Steps to reproduce** the issue
3. **Expected behavior** vs actual behavior
4. **Environment details**:
   - Node.js version
   - Operating system
   - Bot version
5. **Relevant logs** (sanitize any sensitive data)
6. **Screenshots** if applicable

### Suggesting Features

For feature requests, please:

1. Check if the feature already exists or is planned
2. Create an issue with:
   - Clear description of the feature
   - Use cases and benefits
   - Potential implementation approach
   - Any drawbacks or considerations

### Contributing Code

#### Before You Start

1. **Check existing issues** for similar work
2. **Create an issue** to discuss major changes
3. **Fork the repository**
4. **Create a branch** for your feature/fix

#### Development Setup

1. Clone your fork:
   ```bash
   git clone https://github.com/your-username/deriv-trading-bot.git
   cd deriv-trading-bot
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file with test credentials:
   ```bash
   cp config/.env.example .env
   # Edit .env with your demo account credentials
   ```

4. Build the project:
   ```bash
   npm run build
   ```

5. Test your changes:
   ```bash
   npm run dev
   ```

#### Coding Standards

**TypeScript Style:**
- Use TypeScript strict mode
- Define proper types (avoid `any`)
- Use interfaces for complex types
- Use async/await for promises
- Handle errors appropriately

**Naming Conventions:**
- Classes: PascalCase (`TradingBot`)
- Functions/methods: camelCase (`calculateProfit`)
- Constants: UPPER_SNAKE_CASE (`MAX_RETRIES`)
- Files: camelCase (`derivClient.ts`)

**Code Structure:**
- Keep functions small and focused
- Use descriptive variable names
- Add comments for complex logic only
- Follow existing patterns in the codebase

**Example:**
```typescript
// Good
async function calculatePositionSize(
  balance: number,
  riskPercent: number
): Promise<number> {
  if (balance <= 0) {
    throw new Error('Balance must be positive');
  }
  
  return (balance * riskPercent) / 100;
}

// Avoid
async function calc(b: number, r: number): Promise<any> {
  return (b * r) / 100;
}
```

#### Commit Messages

Use clear, descriptive commit messages:

```
feat: Add support for custom indicators
fix: Resolve reconnection issue on network loss
docs: Update strategy configuration guide
refactor: Simplify risk calculation logic
test: Add unit tests for position sizing
```

**Format:**
```
<type>: <subject>

[optional body]

[optional footer]
```

**Types:**
- `feat` - New feature
- `fix` - Bug fix
- `docs` - Documentation
- `style` - Formatting, missing semicolons, etc.
- `refactor` - Code restructuring
- `test` - Adding tests
- `chore` - Maintenance tasks

#### Pull Request Process

1. **Update documentation** if needed
2. **Add tests** for new features
3. **Ensure all tests pass**:
   ```bash
   npm run build
   ```
4. **Update README.md** if adding major features
5. **Create pull request** with:
   - Clear title and description
   - Link to related issue
   - Summary of changes
   - Testing performed

#### Pull Request Template

```markdown
## Description
Brief description of changes

## Related Issue
Closes #123

## Changes Made
- Change 1
- Change 2

## Testing
- [ ] Tested on demo account
- [ ] Manual testing performed
- [ ] No regression issues
- [ ] Documentation updated

## Screenshots (if applicable)
```

### Areas for Contribution

#### High Priority

- **Additional Technical Indicators**
  - Stochastic Oscillator
  - Fibonacci retracements
  - Ichimoku Cloud
  - Volume indicators

- **Testing Framework**
  - Unit tests for core components
  - Integration tests
  - Backtesting functionality

- **Monitoring & Alerts**
  - Email notifications
  - Telegram bot integration
  - Slack webhooks
  - Discord integration

#### Medium Priority

- **Web Dashboard**
  - Real-time performance metrics
  - Strategy management UI
  - Trade history visualization
  - Account overview

- **Advanced Features**
  - Multiple account support
  - Portfolio optimization
  - Machine learning signals
  - Sentiment analysis

- **Documentation**
  - Video tutorials
  - More strategy examples
  - Troubleshooting guide
  - API documentation

#### Low Priority

- **Performance Optimization**
  - Caching improvements
  - Memory optimization
  - Parallel processing

- **Additional Exchanges**
  - Binance support
  - Coinbase support
  - Other trading platforms

### Documentation Contributions

Improvements to documentation are always welcome:

- Fix typos and grammar
- Clarify confusing sections
- Add examples
- Improve formatting
- Translate to other languages

To contribute documentation:

1. Edit the relevant `.md` file
2. Preview changes locally
3. Submit a pull request

### Strategy Contributions

Share your successful strategies:

1. Create a new XML file in `config/strategies/examples/`
2. Use descriptive naming: `strategy_name_description.xml`
3. Add detailed comments explaining the logic
4. Include performance notes (if tested)
5. Submit as pull request

**Note:** Mark as `<enabled>false</enabled>` by default

### Testing

#### Manual Testing Checklist

Before submitting:

- [ ] Bot starts without errors
- [ ] Connects to Deriv API successfully
- [ ] Strategies load correctly
- [ ] Market data streams work
- [ ] Trades execute as expected
- [ ] Risk limits are enforced
- [ ] Logs are generated properly
- [ ] State persistence works
- [ ] Graceful shutdown functions
- [ ] No memory leaks after 1 hour

#### Test with Demo Account

Always test with a Deriv demo account first.

### Code Review

All submissions require review. We look for:

- **Functionality** - Does it work as intended?
- **Code quality** - Is it well-written and maintainable?
- **Performance** - Is it efficient?
- **Security** - Are there any vulnerabilities?
- **Documentation** - Is it documented?
- **Tests** - Are there adequate tests?

### Getting Help

If you need help:

1. Check existing documentation
2. Search for similar issues
3. Ask in the issue tracker
4. Join community discussions (if available)

## Development Guidelines

### Project Structure

Maintain the existing structure:

```
src/
├── core/         # Core functionality only
├── strategies/   # Strategy-related code
├── models/       # Type definitions
├── utils/        # Utility functions
└── types/        # Type declarations
```

### Adding New Features

When adding features:

1. **Plan the architecture** first
2. **Update types** in `models/types.ts`
3. **Implement core logic** in appropriate module
4. **Add configuration support** if needed
5. **Update documentation**
6. **Add examples** if applicable

### Error Handling

Always handle errors appropriately:

```typescript
try {
  await riskyOperation();
} catch (error) {
  logger.error('Operation failed:', error);
  // Handle error gracefully
}
```

Don't let errors crash the bot unless critical.

### Logging

Use appropriate log levels:

- `debug` - Detailed debugging info
- `info` - General information
- `warn` - Warning conditions
- `error` - Error conditions

```typescript
logger.debug('Evaluating strategy signal');
logger.info('Trade executed successfully');
logger.warn('Risk limit approaching');
logger.error('Failed to connect to API');
```

### Security Considerations

- Never log API tokens
- Sanitize error messages
- Validate all user input
- Use environment variables for secrets
- Don't commit sensitive data

## Release Process

Releases are managed by maintainers:

1. Version bump in `package.json`
2. Update `CHANGELOG.md`
3. Create git tag
4. Publish release notes
5. Deploy to production (if applicable)

## License

By contributing, you agree that your contributions will be licensed under the ISC License.

## Questions?

If you have questions about contributing, please:

1. Check this guide thoroughly
2. Review existing issues and PRs
3. Open an issue with your question

Thank you for contributing! 🚀
