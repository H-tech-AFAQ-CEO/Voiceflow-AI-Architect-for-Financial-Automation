/**
 * Template Responses Module
 * Provides fallback templates for LLM and other responses
 */

class TemplateManager {
  constructor() {
    this.templates = {
      financialAnalysis: {
        profitable: {
          excellent: {
            assessment: "Company demonstrates exceptional profitability with excellent margins.",
            insight: "Strong operational efficiency and effective cost management drive superior financial performance.",
            recommendation: "Maintain current strategies while exploring opportunities for strategic expansion and market diversification."
          },
          high: {
            assessment: "Company shows strong profitability with healthy margins.",
            insight: "Solid revenue generation and controlled costs contribute to sustainable financial performance.",
            recommendation: "Focus on optimizing operational efficiency and exploring new revenue streams to enhance growth."
          },
          medium: {
            assessment: "Company is profitable with moderate margins.",
            insight: "Adequate cost control supports current profitability, but there's room for improvement.",
            recommendation: "Implement cost optimization strategies and review pricing to improve margin performance."
          },
          low: {
            assessment: "Company is profitable but with thin margins.",
            insight: "Revenue exceeds costs but margin compression indicates operational challenges.",
            recommendation: "Urgent review of cost structure and pricing strategy required to improve sustainability."
          }
        },
        unprofitable: {
          medium: {
            assessment: "Company currently operates at a loss with moderate negative margins.",
            insight: "Cost structure exceeds revenue generation, requiring immediate strategic intervention.",
            recommendation: "Implement aggressive cost reduction measures and explore revenue enhancement strategies."
          },
          high: {
            assessment: "Company faces significant financial losses with substantial negative margins.",
            insight: "Critical financial situation requires immediate restructuring and strategic pivot.",
            recommendation: "Emergency cost cutting and business model revision essential for survival."
          }
        },
        break_even: {
          assessment: "Company operates at break-even with no profit or loss.",
          insight: "Revenue exactly matches costs, indicating breakeven operations.",
          recommendation: "Focus on revenue growth initiatives and margin improvement to achieve profitability."
        }
      },
      
      errorMessages: {
        validation: {
          missing_data: "Please provide all required financial information for accurate analysis.",
          invalid_format: "The data format is incorrect. Please ensure all monetary values are valid numbers.",
          business_logic_warning: "Warning: The provided data may indicate unusual financial patterns. Please verify accuracy."
        },
        api: {
          currency_conversion: "Currency conversion service temporarily unavailable. Using default conversion rates.",
          webhook_failure: "Data transmission temporarily unavailable. Information will be processed when service restores.",
          rate_limit: "Service temporarily rate-limited. Please try again in a few moments."
        },
        llm: {
          service_unavailable: "Financial analysis service temporarily unavailable. Using template analysis.",
          validation_failed: "Analysis validation failed. Please try again or contact support.",
          timeout: "Analysis service timed out. Please try again."
        },
        system: {
          general_error: "An unexpected error occurred. Please try again or contact support.",
          maintenance: "System undergoing maintenance. Please try again later.",
          overload: "System experiencing high demand. Please try again in a few moments."
        }
      },
      
      userMessages: {
        welcome: "Welcome to the Financial Automation System. I'll help you analyze your company's financial data with precision and accuracy.",
        data_collection: "I'll collect your financial information step by step to ensure accurate analysis.",
        processing: "Processing your financial data and performing comprehensive analysis...",
        completion: "Financial analysis complete. Here are your results and insights.",
        error_recovery: "I encountered an issue but have implemented a recovery strategy. Continuing with analysis..."
      },
      
      logging: {
        session_start: "Financial analysis session initiated",
        data_collected: "Financial data collection completed",
        validation_passed: "Data validation successful",
        calculation_complete: "Financial calculations completed",
        analysis_generated: "Financial analysis generated",
        webhook_sent: "Data transmitted to external system",
        session_complete: "Financial analysis session completed successfully"
      }
    };
  }

  /**
   * Get template response for financial analysis
   * @param {string} profitabilityStatus - Profitability status
   * @param {string} efficiencyScore - Efficiency score
   * @returns {string} Formatted template response
   */
  getTemplateResponse(profitabilityStatus, efficiencyScore) {
    const category = this.templates.financialAnalysis[profitabilityStatus];
    
    if (!category) {
      return this.templates.financialAnalysis.break_even.assessment + " " +
             this.templates.financialAnalysis.break_even.insight + " " +
             this.templates.financialAnalysis.break_even.recommendation;
    }
    
    const template = category[efficiencyScore] || category.medium || category.high;
    
    if (!template) {
      return this.getDefaultTemplate();
    }
    
    return `${template.assessment} ${template.insight} ${template.recommendation}`;
  }

  /**
   * Get error message template
   * @param {string} category - Error category
   * @param {string} type - Error type
   * @returns {string} Error message
   */
  getErrorMessage(category, type) {
    const categoryTemplates = this.templates.errorMessages[category];
    
    if (!categoryTemplates) {
      return this.templates.errorMessages.system.general_error;
    }
    
    return categoryTemplates[type] || this.templates.errorMessages.system.general_error;
  }

  /**
   * Get user message template
   * @param {string} type - Message type
   * @returns {string} User message
   */
  getUserMessage(type) {
    return this.templates.userMessages[type] || this.templates.userMessages.error_recovery;
  }

  /**
   * Get logging message template
   * @param {string} type - Log type
   * @returns {string} Log message
   */
  getLogMessage(type) {
    return this.templates.logging[type] || "Financial system event logged";
  }

  /**
   * Get default template when specific template not found
   * @returns {string} Default template
   */
  getDefaultTemplate() {
    return "Financial analysis indicates need for strategic review. Consult with financial advisor for detailed planning and recommendations.";
  }

  /**
   * Generate dynamic template based on financial metrics
   * @param {Object} metrics - Financial metrics object
   * @returns {string} Dynamic template response
   */
  generateDynamicTemplate(metrics) {
    const { margin_percentage, profitability_status, risk_level } = metrics;
    
    let template = "";
    
    // Assessment based on profitability
    if (profitability_status === 'profitable') {
      template += "Company demonstrates profitability ";
      if (parseFloat(margin_percentage) > 20) {
        template += "with strong margins indicating excellent operational efficiency. ";
      } else if (parseFloat(margin_percentage) > 10) {
        template += "with moderate margins showing solid business performance. ";
      } else {
        template += "though margins suggest room for operational improvement. ";
      }
    } else if (profitability_status === 'unprofitable') {
      template += "Company currently operates at a loss requiring immediate attention. ";
    } else {
      template += "Company operates at break-even point. ";
    }
    
    // Insight based on risk level
    if (risk_level === 'high') {
      template += "High financial risk detected - urgent strategic intervention recommended. ";
    } else if (risk_level === 'medium') {
      template += "Moderate risk level suggests need for careful monitoring. ";
    } else {
      template += "Low risk profile indicates stable financial position. ";
    }
    
    // Recommendation based on overall assessment
    if (profitability_status === 'profitable' && parseFloat(margin_percentage) > 15) {
      template += "Focus on maintaining current performance while exploring growth opportunities.";
    } else if (profitability_status === 'profitable') {
      template += "Implement cost optimization and pricing strategy improvements.";
    } else {
      template += "Comprehensive business review and restructuring required for financial recovery.";
    }
    
    return template;
  }

  /**
   * Get template for specific error scenario
   * @param {string} scenario - Error scenario
   * @param {Object} context - Context data
   * @returns {string} Contextual error message
   */
  getContextualErrorMessage(scenario, context = {}) {
    let message = this.getErrorMessage(...scenario.split('.'));
    
    // Add context-specific information
    if (context.field) {
      message += ` Field: ${context.field}`;
    }
    
    if (context.value) {
      message += ` Value: ${context.value}`;
    }
    
    if (context.expected) {
      message += ` Expected: ${context.expected}`;
    }
    
    return message;
  }

  /**
   * Format template with variables
   * @param {string} template - Template string
   * @param {Object} variables - Variables to substitute
   * @returns {string} Formatted template
   */
  formatTemplate(template, variables = {}) {
    let formatted = template;
    
    Object.entries(variables).forEach(([key, value]) => {
      const placeholder = `{{${key}}}`;
      formatted = formatted.replace(new RegExp(placeholder, 'g'), value);
    });
    
    return formatted;
  }

  /**
   * Get validation error template
   * @param {Array} errors - Array of validation errors
   * @returns {string} Formatted validation error message
   */
  getValidationErrorMessage(errors) {
    if (errors.length === 1) {
      return this.formatTemplate(this.getErrorMessage('validation', 'missing_data'), {
        field: errors[0].field || 'required field'
      });
    }
    
    const errorList = errors.map((error, index) => 
      `${index + 1}. ${error.message}`
    ).join('\n');
    
    return `Multiple validation errors detected:\n${errorList}`;
  }

  /**
   * Get success message template
   * @param {string} operation - Operation type
   * @param {Object} context - Context data
   * @returns {string} Success message
   */
  getSuccessMessage(operation, context = {}) {
    const messages = {
      data_collection: `Financial data for ${context.companyName || 'your company'} has been successfully collected and validated.`,
      calculation: `Financial calculations completed successfully. Key metrics: Margin: ${context.margin}%, Status: ${context.status}`,
      analysis: `Financial analysis generated for ${context.companyName || 'your company'}.`,
      transmission: `Financial data successfully transmitted to external systems.`
    };
    
    return messages[operation] || "Operation completed successfully.";
  }

  /**
   * Get progress message template
   * @param {number} step - Current step
   * @param {number} total - Total steps
   * @param {string} operation - Current operation
   * @returns {string} Progress message
   */
  getProgressMessage(step, total, operation) {
    const progress = Math.round((step / total) * 100);
    return `Step ${step} of ${total} (${progress}%): ${operation}`;
  }
}

module.exports = new TemplateManager();
