/**
 * Voiceflow Financial Automation System
 * Main entry point for the production-grade financial automation system
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const { validate } = require('express-validator');

// Import utilities and modules
const calculations = require('../utils/calculations');
const validation = require('../utils/validation');
const apiHandlers = require('../utils/api-handlers');
const llmValidator = require('../utils/llm-validation');
const templates = require('../utils/templates');
const cleanup = require('../utils/cleanup');

// Load configuration
const config = require('../config/environment.json');

class FinancialAutomationSystem {
  constructor() {
    this.app = express();
    this.port = process.env.PORT || 3000;
    this.setupMiddleware();
    this.setupRoutes();
    this.setupErrorHandling();
  }

  /**
   * Setup Express middleware
   */
  setupMiddleware() {
    // Security middleware
    this.app.use(helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          scriptSrc: ["'self'"],
          imgSrc: ["'self'", "data:", "https:"]
        }
      }
    }));

    // CORS configuration
    this.app.use(cors({
      origin: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000'],
      credentials: true
    }));

    // Compression
    this.app.use(compression());

    // Body parsing
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true, limit: '10mb' }));

    // Logging
    if (process.env.NODE_ENV !== 'test') {
      this.app.use(morgan('combined'));
    }

    // Rate limiting
    const limiter = rateLimit({
      windowMs: config.security.rate_limiting.requests_per_minute * 60 * 1000,
      max: config.security.rate_limiting.requests_per_minute,
      message: {
        error: 'Too many requests from this IP, please try again later.',
        retryAfter: config.security.rate_limiting.requests_per_minute * 60
      },
      standardHeaders: true,
      legacyHeaders: false
    });
    this.app.use('/api/', limiter);
  }

  /**
   * Setup API routes
   */
  setupRoutes() {
    // Health check endpoint
    this.app.get('/health', (req, res) => {
      res.json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        version: config.version,
        environment: config.environment,
        uptime: process.uptime()
      });
    });

    // Voiceflow webhook endpoint
    this.app.post('/api/voiceflow/webhook', 
      this.validateVoiceflowRequest(),
      this.handleVoiceflowRequest.bind(this)
    );

    // Currency conversion endpoint
    this.app.get('/api/currency/convert/:baseCurrency',
      this.validateCurrencyRequest(),
      this.handleCurrencyConversion.bind(this)
    );

    // Financial analysis endpoint
    this.app.post('/api/financial/analyze',
      this.validateFinancialRequest(),
      this.handleFinancialAnalysis.bind(this)
    );

    // Webhook transmission endpoint
    this.app.post('/api/webhook/transmit',
      this.validateWebhookRequest(),
      this.handleWebhookTransmission.bind(this)
    );

    // System status endpoint
    this.app.get('/api/status', this.getSystemStatus.bind(this));

    // 404 handler
    this.app.use('*', (req, res) => {
      res.status(404).json({
        error: 'Endpoint not found',
        path: req.originalUrl,
        method: req.method,
        timestamp: new Date().toISOString()
      });
    });
  }

  /**
   * Setup error handling middleware
   */
  setupErrorHandling() {
    // Global error handler
    this.app.use((error, req, res, next) => {
      console.error('Global error:', error);

      // Don't leak error details in production
      const isDevelopment = process.env.NODE_ENV === 'development';
      
      res.status(error.status || 500).json({
        error: isDevelopment ? error.message : 'Internal server error',
        timestamp: new Date().toISOString(),
        requestId: req.id || 'unknown'
      });
    });

    // Handle unhandled promise rejections
    process.on('unhandledRejection', (reason, promise) => {
      console.error('Unhandled Rejection at:', promise, 'reason:', reason);
    });

    // Handle uncaught exceptions
    process.on('uncaughtException', (error) => {
      console.error('Uncaught Exception:', error);
      process.exit(1);
    });
  }

  /**
   * Validation middleware for Voiceflow requests
   */
  validateVoiceflowRequest() {
    return [
      validate('session_id').isUUID().withMessage('Invalid session ID'),
      validate('company_name').isLength({ min: 2, max: 100 }).withMessage('Invalid company name'),
      validate('country').isIn(['US', 'GB', 'DE', 'FR', 'JP', 'CA', 'AU']).withMessage('Invalid country'),
      validate('currency').isIn(['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD']).withMessage('Invalid currency'),
      validate('revenue').isFloat({ min: 0.01 }).withMessage('Invalid revenue'),
      validate('operating_costs').isFloat({ min: 0 }).withMessage('Invalid operating costs'),
      (req, res, next) => {
        const errors = validation.validateRequest(req.body);
        if (errors.length > 0) {
          return res.status(400).json({
            error: 'Validation failed',
            details: errors,
            timestamp: new Date().toISOString()
          });
        }
        next();
      }
    ];
  }

  /**
   * Validation middleware for currency requests
   */
  validateCurrencyRequest() {
    return [
      validate('baseCurrency').isIn(['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD']).withMessage('Invalid base currency'),
      (req, res, next) => {
        const errors = validation.validationResult(req);
        if (!errors.isEmpty()) {
          return res.status(400).json({
            error: 'Validation failed',
            details: errors.array(),
            timestamp: new Date().toISOString()
          });
        }
        next();
      }
    ];
  }

  /**
   * Validation middleware for financial analysis requests
   */
  validateFinancialRequest() {
    return [
      validate('financial_data').isObject().withMessage('Financial data must be an object'),
      (req, res, next) => {
        const errors = validation.validationResult(req);
        if (!errors.isEmpty()) {
          return res.status(400).json({
            error: 'Validation failed',
            details: errors.array(),
            timestamp: new Date().toISOString()
          });
        }
        next();
      }
    ];
  }

  /**
   * Validation middleware for webhook requests
   */
  validateWebhookRequest() {
    return [
      validate('endpoint').isURL().withMessage('Invalid webhook endpoint'),
      validate('data').isObject().withMessage('Data must be an object'),
      (req, res, next) => {
        const errors = validation.validationResult(req);
        if (!errors.isEmpty()) {
          return res.status(400).json({
            error: 'Validation failed',
            details: errors.array(),
            timestamp: new Date().toISOString()
          });
        }
        next();
      }
    ];
  }

  /**
   * Handle Voiceflow webhook requests
   */
  async handleVoiceflowRequest(req, res) {
    try {
      const startTime = Date.now();
      
      // Extract and validate data
      const userData = req.body;
      const validationResult = validation.validateFinancialData(userData, {});
      
      if (!validationResult.is_valid) {
        return res.status(400).json({
          error: 'Data validation failed',
          details: validationResult.errors,
          timestamp: new Date().toISOString()
        });
      }

      // Get currency conversion
      const currencyResult = await apiHandlers.fetchCurrencyRate(userData.currency);
      if (!currencyResult.success) {
        console.warn('Currency conversion failed, using fallback:', currencyResult.error);
      }

      // Perform calculations
      const calcResults = calculations.calculateFinancialMetrics(
        userData, 
        { conversion_rate_usd: currencyResult.data?.usd_rate || 1.0 },
        {}
      );

      // Generate LLM analysis (simplified for this example)
      const llmOutput = templates.generateDynamicTemplate(calcResults);

      // Validate LLM output
      const llmValidation = llmValidator.validateLLMOutput(llmOutput, {
        financialData: calcResults
      });

      // Prepare webhook data
      const webhookData = JSON.parse(calcResults.structured_financial_data);
      webhookData.llm_analysis = {
        output: llmOutput,
        validation: llmValidation,
        timestamp: new Date().toISOString()
      };

      // Send to webhook (if configured)
      let webhookResult = { success: true };
      if (process.env.WEBHOOK_ENDPOINT) {
        webhookResult = await apiHandlers.sendToWebhook(
          process.env.WEBHOOK_ENDPOINT,
          webhookData,
          {
            apiKey: process.env.WEBHOOK_API_KEY,
            sessionId: userData.session_id
          }
        );
      }

      // Log session completion
      cleanup.logSessionCompletion(
        { 
          session_id: userData.session_id,
          start_timestamp: new Date().toISOString(),
          data_collection_complete: true,
          validation_results: validationResult
        },
        calcResults,
        webhookResult.success
      );

      // Clean up sensitive data
      cleanup.clearSensitiveData();

      const response = {
        success: true,
        session_id: userData.session_id,
        financial_metrics: {
          revenue_usd: calcResults.revenue_usd,
          operating_costs_usd: calcResults.operating_costs_usd,
          gross_margin: calcResults.gross_margin,
          margin_percentage: calcResults.margin_percentage,
          profitability_status: calcResults.profitability_status,
          efficiency_score: calcResults.efficiency_score
        },
        analysis: {
          output: llmOutput,
          validation_passed: llmValidation.isValid,
          warnings: llmValidation.warnings
        },
        processing: {
          duration_ms: Date.now() - startTime,
          currency_conversion_success: currencyResult.success,
          webhook_success: webhookResult.success,
          validation_warnings: validationResult.warnings.length
        },
        timestamp: new Date().toISOString()
      };

      res.json(response);

    } catch (error) {
      console.error('Voiceflow request error:', error);
      res.status(500).json({
        error: 'Internal server error',
        message: process.env.NODE_ENV === 'development' ? error.message : undefined,
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Handle currency conversion requests
   */
  async handleCurrencyConversion(req, res) {
    try {
      const { baseCurrency } = req.params;
      const result = await apiHandlers.fetchCurrencyRate(baseCurrency);

      if (result.success) {
        res.json({
          success: true,
          base_currency: baseCurrency,
          rates: result.data.rates,
          usd_rate: result.data.usd_rate,
          timestamp: result.data.timestamp,
          metadata: result.metadata
        });
      } else {
        res.status(500).json({
          success: false,
          error: result.error,
          fallback: result.fallback,
          timestamp: new Date().toISOString()
        });
      }
    } catch (error) {
      console.error('Currency conversion error:', error);
      res.status(500).json({
        error: 'Currency conversion failed',
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Handle financial analysis requests
   */
  async handleFinancialAnalysis(req, res) {
    try {
      const { financial_data } = req.body;
      
      // Perform calculations
      const results = calculations.calculateFinancialMetrics(
        financial_data,
        { conversion_rate_usd: 1.0 },
        {}
      );

      // Generate analysis
      const analysis = templates.generateDynamicTemplate(results);
      
      res.json({
        success: true,
        metrics: results,
        analysis: analysis,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('Financial analysis error:', error);
      res.status(500).json({
        error: 'Financial analysis failed',
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Handle webhook transmission requests
   */
  async handleWebhookTransmission(req, res) {
    try {
      const { endpoint, data } = req.body;
      
      const result = await apiHandlers.sendToWebhook(endpoint, data);
      
      res.json({
        success: result.success,
        status: result.status,
        error: result.error,
        metadata: result.metadata,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('Webhook transmission error:', error);
      res.status(500).json({
        error: 'Webhook transmission failed',
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Get system status
   */
  async getSystemStatus(req, res) {
    try {
      const status = {
        system: {
          status: 'operational',
          version: config.version,
          environment: config.environment,
          uptime: process.uptime(),
          timestamp: new Date().toISOString()
        },
        services: {
          currency_api: 'operational', // Would check actual service status
          webhook_service: 'operational',
          llm_service: 'operational'
        },
        metrics: {
          memory_usage_mb: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
          cpu_usage: process.cpuUsage(),
          active_sessions: 0 // Would track actual sessions
        },
        configuration: {
          rate_limiting: config.features.enable_rate_limiting,
          monitoring: config.features.enable_monitoring,
          audit_logging: config.features.enable_audit_logging
        }
      };

      res.json(status);
    } catch (error) {
      console.error('System status error:', error);
      res.status(500).json({
        error: 'Failed to get system status',
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Start the server
   */
  start() {
    this.app.listen(this.port, () => {
      console.log(`🚀 Voiceflow Financial Automation System`);
      console.log(`📊 Environment: ${config.environment}`);
      console.log(`🌐 Server running on port ${this.port}`);
      console.log(`📈 Health check: http://localhost:${this.port}/health`);
      console.log(`🔍 System status: http://localhost:${this.port}/api/status`);
      console.log(`⏰ Started at: ${new Date().toISOString()}`);
    });
  }
}

// Start the application
if (require.main === module) {
  const app = new FinancialAutomationSystem();
  app.start();
}

module.exports = FinancialAutomationSystem;
