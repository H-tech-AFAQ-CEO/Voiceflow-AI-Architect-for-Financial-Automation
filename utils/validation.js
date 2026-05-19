/**
 * Validation Module
 * Comprehensive data validation for financial automation system
 */

class DataValidator {
  constructor() {
    this.errors = [];
    this.warnings = [];
    this.countryCurrencyMap = {
      'US': 'USD',
      'GB': 'GBP',
      'DE': 'EUR',
      'FR': 'EUR',
      'JP': 'JPY',
      'CA': 'CAD',
      'AU': 'AUD'
    };
  }

  /**
   * Validate complete financial data set
   * @param {Object} userData - User input data
   * @param {Object} flowData - Flow data
   * @returns {Object} Validation results
   */
  validateFinancialData(userData, flowData) {
    this.resetValidation();
    
    // Validate company data
    this.validateCompanyData(userData);
    
    // Validate financial figures
    this.validateFinancialFigures(userData);
    
    // Validate business logic
    this.validateBusinessLogic(userData);
    
    // Validate currency consistency
    this.validateCurrencyConsistency(userData);
    
    return {
      is_valid: this.errors.length === 0,
      errors: [...this.errors],
      warnings: [...this.warnings],
      validation_timestamp: new Date().toISOString()
    };
  }

  /**
   * Validate company-related data
   * @param {Object} userData - User input data
   */
  validateCompanyData(userData) {
    // Company name validation
    if (!userData.company_name) {
      this.addError('Company name is required');
    } else {
      const name = userData.company_name.trim();
      if (name.length < 2) {
        this.addError('Company name must be at least 2 characters long');
      }
      if (name.length > 100) {
        this.addError('Company name cannot exceed 100 characters');
      }
      if (!/^[a-zA-Z0-9\s\-\&\.,]+$/.test(name)) {
        this.addError('Company name contains invalid characters');
      }
    }

    // Country validation
    if (!userData.country) {
      this.addError('Country is required');
    } else if (!Object.keys(this.countryCurrencyMap).includes(userData.country)) {
      this.addError('Invalid country selected');
    }

    // Currency validation
    const validCurrencies = ['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD'];
    if (!userData.currency) {
      this.addError('Currency is required');
    } else if (!validCurrencies.includes(userData.currency)) {
      this.addError('Invalid currency selected');
    }
  }

  /**
   * Validate financial figures
   * @param {Object} userData - User input data
   */
  validateFinancialFigures(userData) {
    // Revenue validation
    if (!userData.revenue) {
      this.addError('Revenue is required');
    } else {
      const revenue = this.parseNumeric(userData.revenue);
      if (revenue === null) {
        this.addError('Revenue must be a valid number');
      } else {
        if (revenue <= 0) {
          this.addError('Revenue must be greater than 0');
        }
        if (revenue > 999999999999.99) {
          this.addError('Revenue exceeds maximum allowed value');
        }
        if (this.countDecimalPlaces(userData.revenue) > 2) {
          this.addError('Revenue cannot have more than 2 decimal places');
        }
      }
    }

    // Operating costs validation
    if (!userData.operating_costs) {
      this.addError('Operating costs are required');
    } else {
      const costs = this.parseNumeric(userData.operating_costs);
      if (costs === null) {
        this.addError('Operating costs must be a valid number');
      } else {
        if (costs < 0) {
          this.addError('Operating costs cannot be negative');
        }
        if (costs > 999999999999.99) {
          this.addError('Operating costs exceed maximum allowed value');
        }
        if (this.countDecimalPlaces(userData.operating_costs) > 2) {
          this.addError('Operating costs cannot have more than 2 decimal places');
        }
      }
    }
  }

  /**
   * Validate business logic rules
   * @param {Object} userData - User input data
   */
  validateBusinessLogic(userData) {
    const revenue = this.parseNumeric(userData.revenue);
    const costs = this.parseNumeric(userData.operating_costs);

    if (revenue !== null && costs !== null) {
      // Revenue vs costs logic
      if (revenue <= costs) {
        this.addWarning('Revenue does not exceed operating costs - company may be unprofitable');
      }

      // Cost ratio warning
      const costRatio = (costs / revenue) * 100;
      if (costRatio > 90) {
        this.addWarning('Operating costs are very high relative to revenue (>90%)');
      } else if (costRatio > 75) {
        this.addWarning('Operating costs are high relative to revenue (>75%)');
      }

      // Unusual patterns
      if (revenue === costs) {
        this.addWarning('Revenue exactly equals operating costs - unusual pattern detected');
      }

      // Round number warnings
      if (this.isRoundNumber(revenue) && revenue > 1000000) {
        this.addWarning('Large round revenue figure - please verify accuracy');
      }
    }
  }

  /**
   * Validate currency consistency with country
   * @param {Object} userData - User input data
   */
  validateCurrencyConsistency(userData) {
    if (userData.country && userData.currency) {
      const expectedCurrency = this.countryCurrencyMap[userData.country];
      if (expectedCurrency && expectedCurrency !== userData.currency) {
        this.addWarning(
          `Currency ${userData.currency} may not match country ${userData.country} (expected ${expectedCurrency})`
        );
      }
    }
  }

  /**
   * Parse numeric value with error handling
   * @param {string|number} value - Value to parse
   * @returns {number|null} Parsed number or null if invalid
   */
  parseNumeric(value) {
    if (typeof value === 'number') {
      return isNaN(value) ? null : value;
    }
    
    if (typeof value === 'string') {
      // Remove common formatting characters
      const cleanValue = value.replace(/[$,\s]/g, '');
      const parsed = parseFloat(cleanValue);
      return isNaN(parsed) ? null : parsed;
    }
    
    return null;
  }

  /**
   * Count decimal places in a number string
   * @param {string|number} value - Value to check
   * @returns {number} Number of decimal places
   */
  countDecimalPlaces(value) {
    const str = typeof value === 'string' ? value : value.toString();
    const decimalIndex = str.indexOf('.');
    return decimalIndex === -1 ? 0 : str.length - decimalIndex - 1;
  }

  /**
   * Check if number is a round number (ends with many zeros)
   * @param {number} value - Number to check
   * @returns {boolean} True if round number
   */
  isRoundNumber(value) {
    if (value < 1000) return false;
    const str = Math.round(value).toString();
    return /0{3,}$/.test(str);
  }

  /**
   * Add error to validation results
   * @param {string} message - Error message
   */
  addError(message) {
    this.errors.push({
      message,
      severity: 'error',
      timestamp: new Date().toISOString()
    });
  }

  /**
   * Add warning to validation results
   * @param {string} message - Warning message
   */
  addWarning(message) {
    this.warnings.push({
      message,
      severity: 'warning',
      timestamp: new Date().toISOString()
    });
  }

  /**
   * Reset validation state
   */
  resetValidation() {
    this.errors = [];
    this.warnings = [];
  }

  /**
   * Validate API response data
   * @param {Object} apiData - API response data
   * @returns {Object} Validation results
   */
  validateApiResponse(apiData) {
    this.resetValidation();
    
    if (!apiData) {
      this.addError('API response is null or undefined');
      return this.getValidationResult();
    }

    // Check for required fields
    const requiredFields = ['rates', 'base'];
    for (const field of requiredFields) {
      if (!apiData[field]) {
        this.addError(`Missing required field: ${field}`);
      }
    }

    // Validate rates object
    if (apiData.rates && typeof apiData.rates !== 'object') {
      this.addError('Rates field must be an object');
    }

    // Validate USD rate
    if (apiData.rates && !apiData.rates.USD) {
      this.addWarning('USD rate not found in response');
    }

    // Validate rate values
    if (apiData.rates) {
      for (const [currency, rate] of Object.entries(apiData.rates)) {
        if (typeof rate !== 'number' || rate <= 0) {
          this.addError(`Invalid rate for ${currency}: ${rate}`);
        }
      }
    }

    return this.getValidationResult();
  }

  /**
   * Validate webhook response
   * @param {Object} response - Webhook response
   * @returns {Object} Validation results
   */
  validateWebhookResponse(response) {
    this.resetValidation();
    
    if (!response) {
      this.addError('Webhook response is null or undefined');
      return this.getValidationResult();
    }

    // Check status code
    if (!response.status) {
      this.addError('Missing status code in webhook response');
    } else if (response.status < 200 || response.status >= 300) {
      this.addError(`Webhook returned non-success status: ${response.status}`);
    }

    return this.getValidationResult();
  }

  /**
   * Get current validation result
   * @returns {Object} Validation results
   */
  getValidationResult() {
    return {
      is_valid: this.errors.length === 0,
      errors: [...this.errors],
      warnings: [...this.warnings],
      validation_timestamp: new Date().toISOString()
    };
  }
}

module.exports = new DataValidator();
