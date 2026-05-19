# Voiceflow Financial Automation System

A production-grade financial automation system built for Voiceflow that provides comprehensive financial data collection, validation, analysis, and reporting capabilities.

## 🚀 Features

- **Intelligent Data Collection**: Structured input validation for company and financial data
- **Currency Conversion**: Real-time currency conversion with fallback mechanisms
- **Financial Calculations**: Comprehensive metrics including margins, profitability, and efficiency scores
- **LLM Analysis**: AI-powered financial insights with hallucination prevention
- **Robust Error Handling**: Multi-layer error handling with intelligent fallbacks
- **Enterprise Security**: Audit logging, data encryption, and compliance features
- **Scalable Architecture**: Clean separation of concerns with modular design
- **Production Monitoring**: Health checks, metrics, and alerting

## 📋 System Requirements

- Node.js >= 16.0.0
- npm >= 8.0.0
- Voiceflow Enterprise account
- External API keys (currency conversion, LLM, webhook)

## 🛠️ Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/your-org/voiceflow-financial-automation.git
   cd voiceflow-financial-automation
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

4. **Validate configuration**
   ```bash
   npm run validate
   ```

5. **Run tests**
   ```bash
   npm test
   ```

6. **Start the application**
   ```bash
   # Development
   npm run dev
   
   # Production
   npm start
   ```

## 🔧 Configuration

### Environment Variables

Key environment variables to configure in `.env`:

```bash
# Server
NODE_ENV=production
PORT=3000

# APIs
CURRENCY_API_KEY=your_key_here
OPENAI_API_KEY=your_openai_key
WEBHOOK_ENDPOINT=https://your-endpoint.com/api/data
WEBHOOK_API_KEY=your_webhook_key

# Security
ALLOWED_ORIGINS=https://your-domain.com
SESSION_SECRET=your_secret_here
```

### System Configuration

Edit `config/environment.json` for detailed system configuration:

- API timeouts and retry logic
- Validation rules and thresholds
- Business logic parameters
- Monitoring and alerting settings

## 📊 API Endpoints

### Voiceflow Integration
```
POST /api/voiceflow/webhook
```
Main endpoint for Voiceflow integration with financial data processing.

### Currency Conversion
```
GET /api/currency/convert/:baseCurrency
```
Convert currencies with real-time rates and fallback support.

### Financial Analysis
```
POST /api/financial/analyze
```
Perform financial calculations and generate analysis.

### System Status
```
GET /api/status
```
Get system health and operational status.

## 🏗️ Architecture

### Core Components

1. **Flow Configuration** (`src/flow-config.json`)
   - Voiceflow flow definition with 10 structured blocks
   - Data collection, validation, and processing logic
   - Error handling and fallback paths

2. **Calculation Engine** (`utils/calculations.js`)
   - Financial metrics calculation
   - Currency conversion processing
   - Business logic validation

3. **Validation System** (`utils/validation.js`)
   - Multi-layer data validation
   - Business rule enforcement
   - Error detection and reporting

4. **API Handlers** (`utils/api-handlers.js`)
   - External API integration
   - Retry logic and error handling
   - Rate limiting and timeout management

5. **LLM Integration** (`utils/llm-validation.js`)
   - AI-powered analysis generation
   - Hallucination detection
   - Output quality validation

6. **Template System** (`utils/templates.js`)
   - Fallback response templates
   - Error message management
   - User communication templates

7. **Session Management** (`utils/cleanup.js`)
   - Session cleanup and logging
   - Data sanitization
   - Audit trail management

## 🔄 Data Flow

1. **Data Collection**
   - Company information (name, country, currency)
   - Financial data (revenue, operating costs)
   - Real-time validation with error feedback

2. **Processing Pipeline**
   - Currency conversion with fallback rates
   - Financial calculations (margin, profitability, efficiency)
   - Business logic validation and warnings

3. **AI Analysis**
   - LLM-powered financial insights
   - Output validation and hallucination prevention
   - Template fallbacks for reliability

4. **Data Transmission**
   - Structured webhook payload
   - Retry logic with exponential backoff
   - Error handling and logging

5. **Session Management**
   - Comprehensive audit logging
   - Sensitive data cleanup
   - Performance metrics collection

## 🧪 Testing

### Run All Tests
```bash
npm test
```

### Run Tests with Coverage
```bash
npm run test:coverage
```

### Watch Mode
```bash
npm run test:watch
```

### Test Categories

- **Unit Tests**: Individual module testing
- **Integration Tests**: API endpoint testing
- **Validation Tests**: Data validation logic
- **Error Handling Tests**: Failure scenarios

## 📈 Monitoring

### Health Checks
```bash
curl http://localhost:3000/health
```

### System Status
```bash
curl http://localhost:3000/api/status
```

### Metrics Collection

The system automatically collects:
- Request/response times
- Error rates and types
- API call success rates
- Session processing metrics
- Memory and CPU usage

### Alerting

Configurable alerts for:
- High error rates (>5%)
- Long processing times (>5s)
- API service failures
- Memory usage thresholds

## 🔒 Security Features

- **Input Validation**: Comprehensive data validation and sanitization
- **Rate Limiting**: Configurable request rate limits
- **Data Encryption**: Sensitive data encryption at rest and in transit
- **Audit Logging**: Complete audit trail for compliance
- **Session Security**: Secure session management with timeouts
- **CORS Protection**: Configurable cross-origin resource sharing
- **Helmet Security**: Security headers and protections

## 📊 Compliance

### GDPR Compliance
- Data minimization principles
- Right to data deletion
- Privacy by design
- Audit trail maintenance

### Financial Regulations
- Data accuracy validation
- Audit trail completeness
- Error handling documentation
- Business rule enforcement

## 🚀 Deployment

### Production Deployment
```bash
npm run build
npm run deploy
```

### Docker Deployment
```bash
docker build -t voiceflow-financial-automation .
docker run -p 3000:3000 voiceflow-financial-automation
```

### Environment Setup

**Development**: Local development with hot reload
**Staging**: Production-like environment for testing
**Production**: Full production configuration with monitoring

## 📚 API Documentation

### Voiceflow Webhook Endpoint

**Request**:
```json
{
  "session_id": "uuid-session-id",
  "company_name": "Acme Corporation",
  "country": "US",
  "currency": "USD",
  "revenue": 1000000.00,
  "operating_costs": 750000.00
}
```

**Response**:
```json
{
  "success": true,
  "financial_metrics": {
    "revenue_usd": "1000000.00",
    "operating_costs_usd": "750000.00",
    "gross_margin": "250000.00",
    "margin_percentage": "25.00",
    "profitability_status": "profitable",
    "efficiency_score": "high"
  },
  "analysis": {
    "output": "Company demonstrates strong profitability...",
    "validation_passed": true
  }
}
```

## 🐛 Troubleshooting

### Common Issues

1. **Currency Conversion Failures**
   - Check API key configuration
   - Verify network connectivity
   - Review rate limit settings

2. **LLM Validation Errors**
   - Verify OpenAI API key
   - Check model availability
   - Review prompt configuration

3. **Webhook Transmission Failures**
   - Verify endpoint URL
   - Check authentication
   - Review timeout settings

### Debug Mode

Enable debug logging:
```bash
DEBUG=true npm run dev
```

### Log Analysis

Check application logs for:
- Error patterns and frequencies
- Performance bottlenecks
- API response times
- Session processing metrics

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Run the test suite
6. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 📞 Support

For support and questions:
- Create an issue in the repository
- Contact the development team
- Review the documentation

## 🔄 Version History

- **v1.0.0** - Initial production release
  - Complete financial automation system
  - Voiceflow integration
  - Production-ready features

---

**Built with ❤️ for Voiceflow AI Architect**
