/**
 * Financial Calculations Module
 * Handles all financial metric calculations with proper validation
 */

class FinancialCalculator {
  constructor() {
    this.decimalPlaces = 2;
    this.roundingMode = 'ROUND_HALF_UP';
  }

  /**
   * Calculate comprehensive financial metrics
   * @param {Object} userData - User input data
   * @param {Object} apiData - API response data
   * @param {Object} calcData - Calculation data object
   * @returns {Object} Calculated financial metrics
   */
  calculateFinancialMetrics(userData, apiData, calcData) {
    try {
      // Input validation
      this.validateInputs(userData, apiData);
      
      // Extract and parse values
      const revenue = parseFloat(userData.revenue);
      const costs = parseFloat(userData.operating_costs);
      const conversionRate = parseFloat(apiData.conversion_rate_usd || 1.0);
      
      // Currency conversion
      const revenueUSD = this.convertToUSD(revenue, conversionRate);
      const costsUSD = this.convertToUSD(costs, conversionRate);
      
      // Financial calculations
      const grossMargin = this.calculateGrossMargin(revenueUSD, costsUSD);
      const marginPercentage = this.calculateMarginPercentage(grossMargin, revenueUSD);
      
      // Business metrics
      const profitabilityStatus = this.determineProfitabilityStatus(grossMargin);
      const efficiencyScore = this.calculateEfficiencyScore(marginPercentage);
      const riskLevel = this.assessRiskLevel(marginPercentage, profitabilityStatus);
      
      // Additional metrics
      const costRatio = this.calculateCostRatio(costsUSD, revenueUSD);
      const breakEvenPoint = this.calculateBreakEvenPoint(costsUSD, marginPercentage);
      
      const results = {
        // Converted values
        revenue_usd: this.roundToDecimal(revenueUSD),
        operating_costs_usd: this.roundToDecimal(costsUSD),
        
        // Core metrics
        gross_margin: this.roundToDecimal(grossMargin),
        margin_percentage: this.roundToDecimal(marginPercentage),
        
        // Business assessments
        profitability_status: profitabilityStatus,
        efficiency_score: efficiencyScore,
        risk_level: riskLevel,
        
        // Additional metrics
        cost_ratio: this.roundToDecimal(costRatio),
        break_even_point: this.roundToDecimal(breakEvenPoint),
        
        // Metadata
        conversion_rate: this.roundToDecimal(conversionRate),
        calculation_timestamp: new Date().toISOString(),
        calculations_complete: true
      };
      
      // Create structured data object for webhook
      const structuredData = this.createStructuredDataObject(
        userData, 
        apiData, 
        results
      );
      
      return {
        ...results,
        structured_financial_data: JSON.stringify(structuredData)
      };
      
    } catch (error) {
      throw new Error(`Financial calculation failed: ${error.message}`);
    }
  }

  /**
   * Validate input data for calculations
   * @param {Object} userData - User input data
   * @param {Object} apiData - API response data
   */
  validateInputs(userData, apiData) {
    const required = ['revenue', 'operating_costs'];
    
    for (const field of required) {
      if (!userData[field] || isNaN(parseFloat(userData[field]))) {
        throw new Error(`Invalid or missing ${field} for calculation`);
      }
    }
    
    const revenue = parseFloat(userData.revenue);
    const costs = parseFloat(userData.operating_costs);
    
    if (revenue <= 0) {
      throw new Error('Revenue must be greater than 0');
    }
    
    if (costs < 0) {
      throw new Error('Operating costs cannot be negative');
    }
    
    if (!apiData.conversion_rate_usd || isNaN(parseFloat(apiData.conversion_rate_usd))) {
      throw new Error('Invalid conversion rate');
    }
  }

  /**
   * Convert amount to USD using conversion rate
   * @param {number} amount - Original amount
   * @param {number} conversionRate - Conversion rate to USD
   * @returns {number} Amount in USD
   */
  convertToUSD(amount, conversionRate) {
    return amount * conversionRate;
  }

  /**
   * Calculate gross margin
   * @param {number} revenue - Revenue in USD
   * @param {number} costs - Operating costs in USD
   * @returns {number} Gross margin
   */
  calculateGrossMargin(revenue, costs) {
    return revenue - costs;
  }

  /**
   * Calculate margin percentage
   * @param {number} grossMargin - Gross margin
   * @param {number} revenue - Revenue
   * @returns {number} Margin percentage
   */
  calculateMarginPercentage(grossMargin, revenue) {
    if (revenue === 0) return 0;
    return (grossMargin / revenue) * 100;
  }

  /**
   * Determine profitability status
   * @param {number} grossMargin - Gross margin
   * @returns {string} Profitability status
   */
  determineProfitabilityStatus(grossMargin) {
    if (grossMargin > 0) return 'profitable';
    if (grossMargin < 0) return 'unprofitable';
    return 'break_even';
  }

  /**
   * Calculate efficiency score based on margin percentage
   * @param {number} marginPercentage - Margin percentage
   * @returns {string} Efficiency score
   */
  calculateEfficiencyScore(marginPercentage) {
    if (marginPercentage > 30) return 'excellent';
    if (marginPercentage > 20) return 'high';
    if (marginPercentage > 10) return 'medium';
    if (marginPercentage > 0) return 'low';
    return 'critical';
  }

  /**
   * Assess risk level based on financial metrics
   * @param {number} marginPercentage - Margin percentage
   * @param {string} profitabilityStatus - Profitability status
   * @returns {string} Risk level
   */
  assessRiskLevel(marginPercentage, profitabilityStatus) {
    if (profitabilityStatus === 'unprofitable') return 'high';
    if (marginPercentage < 5) return 'medium';
    if (marginPercentage < 15) return 'low';
    return 'minimal';
  }

  /**
   * Calculate cost ratio (costs as percentage of revenue)
   * @param {number} costs - Operating costs
   * @param {number} revenue - Revenue
   * @returns {number} Cost ratio percentage
   */
  calculateCostRatio(costs, revenue) {
    if (revenue === 0) return 100;
    return (costs / revenue) * 100;
  }

  /**
   * Calculate break-even point (simplified)
   * @param {number} costs - Fixed costs
   * @param {number} marginPercentage - Current margin percentage
   * @returns {number} Break-even revenue
   */
  calculateBreakEvenPoint(costs, marginPercentage) {
    if (marginPercentage <= 0) return costs * 2; // Conservative estimate
    return costs / (marginPercentage / 100);
  }

  /**
   * Round number to specified decimal places
   * @param {number} number - Number to round
   * @param {number} decimals - Decimal places (default: 2)
   * @returns {number} Rounded number
   */
  roundToDecimal(number, decimals = this.decimalPlaces) {
    const factor = Math.pow(10, decimals);
    return Math.round(number * factor) / factor;
  }

  /**
   * Create structured data object for webhook transmission
   * @param {Object} userData - User input data
   * @param {Object} apiData - API response data
   * @param {Object} results - Calculation results
   * @returns {Object} Structured data object
   */
  createStructuredDataObject(userData, apiData, results) {
    return {
      session_id: userData.session_id || 'unknown',
      timestamp: new Date().toISOString(),
      company: {
        name: userData.company_name,
        country: userData.country,
        currency: userData.currency
      },
      financial_data: {
        input: {
          revenue_original: parseFloat(userData.revenue),
          operating_costs_original: parseFloat(userData.operating_costs),
          currency: userData.currency
        },
        converted: {
          revenue_usd: parseFloat(results.revenue_usd),
          operating_costs_usd: parseFloat(results.operating_costs_usd),
          conversion_rate: parseFloat(results.conversion_rate),
          conversion_timestamp: results.calculation_timestamp
        },
        calculated: {
          gross_margin: parseFloat(results.gross_margin),
          margin_percentage: parseFloat(results.margin_percentage),
          profitability_status: results.profitability_status,
          efficiency_score: results.efficiency_score,
          risk_level: results.risk_level,
          cost_ratio: parseFloat(results.cost_ratio),
          break_even_point: parseFloat(results.break_even_point)
        }
      },
      validation: {
        is_valid: true,
        errors: [],
        warnings: this.generateWarnings(results)
      },
      metadata: {
        calculation_timestamp: results.calculation_timestamp,
        processing_version: '1.0.0'
      }
    };
  }

  /**
   * Generate warnings based on calculation results
   * @param {Object} results - Calculation results
   * @returns {Array} Array of warnings
   */
  generateWarnings(results) {
    const warnings = [];
    
    if (parseFloat(results.margin_percentage) < 5) {
      warnings.push('Very low margin percentage - review cost structure');
    }
    
    if (parseFloat(results.cost_ratio) > 90) {
      warnings.push('High cost ratio relative to revenue');
    }
    
    if (results.risk_level === 'high') {
      warnings.push('High financial risk detected');
    }
    
    return warnings;
  }
}

module.exports = new FinancialCalculator();
