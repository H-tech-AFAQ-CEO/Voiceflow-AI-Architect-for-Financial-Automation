/**
 * API Handlers Module
 * Handles all external API integrations with retry logic and error handling
 */

class APIHandlers {
  constructor() {
    this.defaultTimeout = 5000;
    this.maxRetries = 3;
    this.retryDelays = [1000, 2000, 4000];
    this.retryableErrors = [500, 502, 503, 504, 'timeout', 'network_error'];
  }

  /**
   * Fetch currency conversion rates
   * @param {string} currency - Base currency code
   * @param {Object} options - Request options
   * @returns {Object} Conversion rates or fallback
   */
  async fetchCurrencyRate(currency, options = {}) {
    const config = {
      timeout: options.timeout || this.defaultTimeout,
      maxRetries: options.maxRetries || 2,
      retries: 0,
      startTime: Date.now()
    };

    const url = `https://api.exchangerate-api.com/v4/latest/${currency}`;
    
    for (let attempt = 0; attempt <= config.maxRetries; attempt++) {
      try {
        const response = await this.makeRequest(url, {
          method: 'GET',
          timeout: config.timeout,
          headers: {
            'Content-Type': 'application/json',
            'User-Agent': 'Voiceflow-Financial-Automation/1.0'
          }
        });

        if (response.ok) {
          const data = await response.json();
          
          // Validate response structure
          if (!data.rates || !data.rates.USD) {
            throw new Error('Invalid response structure: missing USD rate');
          }

          return {
            success: true,
            data: {
              rates: data.rates,
              base: data.base,
              usd_rate: data.rates.USD,
              timestamp: data.date || new Date().toISOString()
            },
            metadata: {
              attempts: attempt + 1,
              duration: Date.now() - config.startTime,
              source: 'exchangerate-api'
            }
          };
        }

        // Handle HTTP errors
        if (response.status >= 400 && response.status < 500) {
          throw new Error(`Client error: ${response.status} ${response.statusText}`);
        }

        // Server errors - retry
        if (attempt < config.maxRetries) {
          await this.delay(this.retryDelays[attempt]);
          continue;
        }

        throw new Error(`Server error: ${response.status} ${response.statusText}`);

      } catch (error) {
        const isRetryable = this.isRetryableError(error);
        
        if (attempt < config.maxRetries && isRetryable) {
          await this.delay(this.retryDelays[attempt]);
          continue;
        }

        // All retries exhausted or non-retryable error
        return {
          success: false,
          error: error.message,
          fallback: this.getCurrencyFallback(currency),
          metadata: {
            attempts: attempt + 1,
            duration: Date.now() - config.startTime,
            final_error: error.message
          }
        };
      }
    }
  }

  /**
   * Send data to webhook endpoint
   * @param {string} endpoint - Webhook URL
   * @param {Object} data - Data to send
   * @param {Object} options - Request options
   * @returns {Object} Response or error
   */
  async sendToWebhook(endpoint, data, options = {}) {
    const config = {
      timeout: options.timeout || 10000,
      maxRetries: options.maxRetries || this.maxRetries,
      apiKey: options.apiKey,
      sessionId: options.sessionId
    };

    const headers = {
      'Content-Type': 'application/json',
      'User-Agent': 'Voiceflow-Financial-Automation/1.0'
    };

    if (config.apiKey) {
      headers['Authorization'] = `Bearer ${config.apiKey}`;
    }

    if (config.sessionId) {
      headers['X-Session-ID'] = config.sessionId;
    }

    for (let attempt = 0; attempt <= config.maxRetries; attempt++) {
      try {
        const response = await this.makeRequest(endpoint, {
          method: 'POST',
          timeout: config.timeout,
          headers,
          body: JSON.stringify(data)
        });

        if (response.ok) {
          return {
            success: true,
            status: response.status,
            statusText: response.statusText,
            metadata: {
              attempts: attempt + 1,
              endpoint: endpoint
            }
          };
        }

        // Handle different error types
        if (response.status >= 400 && response.status < 500) {
          // Client errors - don't retry
          return {
            success: false,
            error: `Client error: ${response.status} ${response.statusText}`,
            errorType: 'client_error',
            status: response.status,
            metadata: {
              attempts: attempt + 1,
              endpoint: endpoint
            }
          };
        }

        // Server errors - retry if attempts remain
        if (attempt < config.maxRetries) {
          await this.delay(this.retryDelays[attempt]);
          continue;
        }

        return {
          success: false,
          error: `Server error: ${response.status} ${response.statusText}`,
          errorType: 'server_error',
          status: response.status,
          metadata: {
            attempts: attempt + 1,
            endpoint: endpoint
          }
        };

      } catch (error) {
        const isRetryable = this.isRetryableError(error);
        
        if (attempt < config.maxRetries && isRetryable) {
          await this.delay(this.retryDelays[attempt]);
          continue;
        }

        return {
          success: false,
          error: error.message,
          errorType: 'network_error',
          metadata: {
            attempts: attempt + 1,
            endpoint: endpoint,
            final_error: error.message
          }
        };
      }
    }
  }

  /**
   * Make HTTP request with timeout
   * @param {string} url - Request URL
   * @param {Object} options - Request options
   * @returns {Promise} Response
   */
  async makeRequest(url, options = {}) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), options.timeout || this.defaultTimeout);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal
      });

      clearTimeout(timeoutId);
      return response;

    } catch (error) {
      clearTimeout(timeoutId);
      
      if (error.name === 'AbortError') {
        throw new Error(`Request timeout after ${options.timeout || this.defaultTimeout}ms`);
      }
      
      throw error;
    }
  }

  /**
   * Check if error is retryable
   * @param {Error} error - Error to check
   * @returns {boolean} True if retryable
   */
  isRetryableError(error) {
    if (error.message.includes('timeout')) return true;
    if (error.message.includes('network')) return true;
    if (error.message.includes('fetch')) return true;
    if (error.message.includes('ECONNRESET')) return true;
    if (error.message.includes('ENOTFOUND')) return true;
    
    // Check for HTTP status codes
    const statusMatch = error.message.match(/HTTP (\d{3})/);
    if (statusMatch) {
      const statusCode = parseInt(statusMatch[1]);
      return statusCode >= 500;
    }
    
    return false;
  }

  /**
   * Get fallback currency conversion rate
   * @param {string} currency - Currency code
   * @returns {Object} Fallback conversion data
   */
  getCurrencyFallback(currency) {
    // Common fallback rates (should be updated periodically)
    const fallbackRates = {
      'USD': 1.0,
      'EUR': 1.08,
      'GBP': 1.27,
      'JPY': 0.0067,
      'CAD': 0.74,
      'AUD': 0.66
    };

    return {
      rates: {
        'USD': 1.0,
        [currency]: fallbackRates[currency] || 1.0
      },
      base: currency,
      usd_rate: fallbackRates[currency] || 1.0,
      timestamp: new Date().toISOString(),
      fallback: true
    };
  }

  /**
   * Delay execution for specified milliseconds
   * @param {number} ms - Milliseconds to delay
   * @returns {Promise} Delay promise
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Validate API response structure
   * @param {Object} response - API response
   * @param {string} type - Response type (currency, webhook, etc.)
   * @returns {Object} Validation result
   */
  validateApiResponse(response, type) {
    const validation = {
      isValid: true,
      errors: [],
      warnings: []
    };

    switch (type) {
      case 'currency':
        if (!response.rates) {
          validation.errors.push('Missing rates object in currency response');
          validation.isValid = false;
        }
        if (!response.base) {
          validation.errors.push('Missing base currency in response');
          validation.isValid = false;
        }
        if (response.rates && !response.rates.USD) {
          validation.warnings.push('USD rate not found in response');
        }
        break;

      case 'webhook':
        if (typeof response.status !== 'number') {
          validation.errors.push('Missing or invalid status code');
          validation.isValid = false;
        }
        if (response.status < 200 || response.status >= 300) {
          validation.warnings.push(`Non-success status code: ${response.status}`);
        }
        break;

      default:
        validation.warnings.push('Unknown response type for validation');
    }

    return validation;
  }

  /**
   * Log API request for monitoring
   * @param {string} type - Request type
   * @param {Object} request - Request details
   * @param {Object} response - Response details
   * @param {number} duration - Request duration in ms
   */
  logApiRequest(type, request, response, duration) {
    const logEntry = {
      timestamp: new Date().toISOString(),
      type,
      request: {
        url: request.url,
        method: request.method,
        headers: this.sanitizeHeaders(request.headers)
      },
      response: {
        success: response.success,
        status: response.status,
        error: response.error
      },
      duration,
      metadata: response.metadata
    };

    // In production, this would go to your logging system
    console.log('API Request Log:', JSON.stringify(logEntry, null, 2));
    
    return logEntry;
  }

  /**
   * Sanitize headers for logging (remove sensitive data)
   * @param {Object} headers - Request headers
   * @returns {Object} Sanitized headers
   */
  sanitizeHeaders(headers) {
    const sanitized = { ...headers };
    
    // Remove or mask sensitive headers
    if (sanitized.Authorization) {
      sanitized.Authorization = 'Bearer [REDACTED]';
    }
    
    return sanitized;
  }
}

module.exports = new APIHandlers();
