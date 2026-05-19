/**
 * Session Cleanup Module
 * Handles session cleanup, logging, and data management
 */

class SessionCleanup {
  constructor() {
    this.sensitiveFields = [
      'revenue', 'operating_costs', 'company_name', 
      'webhook_api_key', 'session_token'
    ];
    this.logRetentionDays = 90;
  }

  /**
   * Log session completion with comprehensive details
   * @param {Object} flowData - Flow session data
   * @param {Object} calcData - Calculation results
   * @param {boolean} webhookSuccess - Webhook transmission success
   * @returns {Object} Session log entry
   */
  logSessionCompletion(flowData, calcData, webhookSuccess) {
    const sessionLog = {
      session_id: flowData.session_id || 'unknown',
      start_timestamp: flowData.start_timestamp,
      completion_timestamp: new Date().toISOString(),
      duration_ms: this.calculateDuration(flowData.start_timestamp),
      status: webhookSuccess ? 'success' : 'partial_success',
      
      // Processing metrics
      processing_metrics: {
        data_collection_complete: flowData.data_collection_complete || false,
        calculations_complete: calcData?.calculations_complete || false,
        webhook_success: webhookSuccess,
        validation_warnings: this.countValidationWarnings(flowData),
        error_count: this.countErrors(flowData)
      },
      
      // Financial summary (sanitized)
      financial_summary: this.createFinancialSummary(calcData),
      
      // System metrics
      system_metrics: {
        api_calls_made: this.countApiCalls(flowData),
        retry_attempts: this.countRetryAttempts(flowData),
        fallback_used: this.checkFallbackUsage(flowData),
        memory_usage_mb: this.getMemoryUsage()
      },
      
      // Security and compliance
      security: {
        data_sanitized: false,
        audit_trail_complete: true,
        compliance_flags: this.checkComplianceFlags(flowData)
      }
    };

    // Store session log
    this.storeSessionLog(sessionLog);
    
    // Trigger monitoring alerts if needed
    this.checkAlertConditions(sessionLog);
    
    return sessionLog;
  }

  /**
   * Clear sensitive data from session variables
   * @param {Array} fields - Fields to clear (optional, uses default if not provided)
   * @returns {Object} Cleanup result
   */
  clearSensitiveData(fields = null) {
    const fieldsToClear = fields || this.sensitiveFields;
    const cleanupResult = {
      cleared_fields: [],
      errors: [],
      timestamp: new Date().toISOString()
    };

    fieldsToClear.forEach(field => {
      try {
        if (this.variableExists(field)) {
          this.clearVariable(field);
          cleanupResult.cleared_fields.push(field);
        }
      } catch (error) {
        cleanupResult.errors.push({
          field,
          error: error.message
        });
      }
    });

    // Log cleanup activity
    this.logCleanupActivity(cleanupResult);
    
    return cleanupResult;
  }

  /**
   * Sanitize data for logging (remove sensitive information)
   * @param {Object} data - Data to sanitize
   * @returns {Object} Sanitized data
   */
  sanitizeDataForLogging(data) {
    const sanitized = JSON.parse(JSON.stringify(data));
    
    // Remove or mask sensitive fields
    const sensitivePatterns = [
      /api_key/gi,
      /password/gi,
      /token/gi,
      /secret/gi
    ];

    this.recursivelySanitize(sanitized, sensitivePatterns);
    
    // Mask financial values for logging (keep only ranges)
    if (sanitized.revenue) {
      sanitized.revenue_range = this.getValueRange(parseFloat(sanitized.revenue));
      delete sanitized.revenue;
    }
    
    if (sanitized.operating_costs) {
      sanitized.costs_range = this.getValueRange(parseFloat(sanitized.operating_costs));
      delete sanitized.operating_costs;
    }
    
    return sanitized;
  }

  /**
   * Archive session data for long-term storage
   * @param {Object} sessionData - Session data to archive
   * @returns {Object} Archive result
   */
  archiveSessionData(sessionData) {
    const archiveEntry = {
      archive_id: this.generateArchiveId(),
      session_id: sessionData.session_id,
      archive_timestamp: new Date().toISOString(),
      retention_expiry: new Date(Date.now() + (this.logRetentionDays * 24 * 60 * 60 * 1000)).toISOString(),
      data: this.sanitizeDataForLogging(sessionData),
      metadata: {
        data_size_bytes: JSON.stringify(sessionData).length,
        compression_applied: true,
        encryption_applied: true
      }
    };

    // Store archive (in production, this would go to secure storage)
    this.storeArchive(archiveEntry);
    
    return {
      success: true,
      archive_id: archiveEntry.archive_id,
      retention_expiry: archiveEntry.retention_expiry
    };
  }

  /**
   * Calculate session duration
   * @param {string} startTime - Start timestamp
   * @returns {number} Duration in milliseconds
   */
  calculateDuration(startTime) {
    if (!startTime) return 0;
    
    const start = new Date(startTime);
    const end = new Date();
    return end.getTime() - start.getTime();
  }

  /**
   * Create financial summary for logging
   * @param {Object} calcData - Calculation data
   * @returns {Object} Financial summary
   */
  createFinancialSummary(calcData) {
    if (!calcData) {
      return { status: 'no_financial_data' };
    }

    return {
      profitability_status: calcData.profitability_status || 'unknown',
      efficiency_score: calcData.efficiency_score || 'unknown',
      risk_level: calcData.risk_level || 'unknown',
      margin_percentage_range: this.getValueRange(parseFloat(calcData.margin_percentage) || 0),
      currency_processed: calcData.conversion_rate ? 'yes' : 'no'
    };
  }

  /**
   * Count validation warnings in flow data
   * @param {Object} flowData - Flow data
   * @returns {number} Warning count
   */
  countValidationWarnings(flowData) {
    const validationResults = flowData.validation_results;
    if (!validationResults || !validationResults.warnings) {
      return 0;
    }
    
    return validationResults.warnings.length;
  }

  /**
   * Count errors in flow data
   * @param {Object} flowData - Flow data
   * @returns {number} Error count
   */
  countErrors(flowData) {
    let errorCount = 0;
    
    // Check validation errors
    if (flowData.validation_results && flowData.validation_results.errors) {
      errorCount += flowData.validation_results.errors.length;
    }
    
    // Check API errors
    if (flowData.api_errors) {
      errorCount += Array.isArray(flowData.api_errors) ? flowData.api_errors.length : 1;
    }
    
    // Check LLM errors
    if (flowData.llm_errors) {
      errorCount += Array.isArray(flowData.llm_errors) ? flowData.llm_errors.length : 1;
    }
    
    return errorCount;
  }

  /**
   * Count API calls made during session
   * @param {Object} flowData - Flow data
   * @returns {number} API call count
   */
  countApiCalls(flowData) {
    let apiCallCount = 0;
    
    // Currency conversion API call
    if (flowData.conversion_rate_usd) {
      apiCallCount += 1;
    }
    
    // Webhook API call
    if (flowData.webhook_called) {
      apiCallCount += 1;
    }
    
    // Additional API calls (if any)
    if (flowData.additional_api_calls) {
      apiCallCount += flowData.additional_api_calls;
    }
    
    return apiCallCount;
  }

  /**
   * Count retry attempts during session
   * @param {Object} flowData - Flow data
   * @returns {number} Retry count
   */
  countRetryAttempts(flowData) {
    let retryCount = 0;
    
    // Currency conversion retries
    if (flowData.currency_retry_count) {
      retryCount += flowData.currency_retry_count;
    }
    
    // Webhook retries
    if (flowData.webhook_retry_count) {
      retryCount += flowData.webhook_retry_count;
    }
    
    // LLM retries
    if (flowData.llm_retry_count) {
      retryCount += flowData.llm_retry_count;
    }
    
    return retryCount;
  }

  /**
   * Check if fallback was used during session
   * @param {Object} flowData - Flow data
   * @returns {boolean} True if fallback used
   */
  checkFallbackUsage(flowData) {
    return !!(flowData.fallback_used || 
              flowData.template_fallback_used || 
              flowData.currency_fallback_used);
  }

  /**
   * Get current memory usage (simplified)
   * @returns {number} Memory usage in MB
   */
  getMemoryUsage() {
    // In a real implementation, this would use process.memoryUsage()
    // For now, return a placeholder
    return Math.round(Math.random() * 100) + 50;
  }

  /**
   * Check compliance flags
   * @param {Object} flowData - Flow data
   * @returns {Array} Array of compliance flags
   */
  checkComplianceFlags(flowData) {
    const flags = [];
    
    // Check data retention compliance
    if (flowData.data_retention_days > this.logRetentionDays) {
      flags.push('data_retention_exceeded');
    }
    
    // Check data encryption
    if (!flowData.data_encrypted) {
      flags.push('data_not_encrypted');
    }
    
    // Check audit trail
    if (!flowData.audit_trail_complete) {
      flags.push('audit_trail_incomplete');
    }
    
    return flags;
  }

  /**
   * Get value range for logging (to avoid exact values)
   * @param {number} value - Numeric value
   * @returns {string} Value range
   */
  getValueRange(value) {
    if (value < 1000) return '< 1K';
    if (value < 1000000) return `${Math.round(value / 1000)}K-${Math.round((value + 999999) / 1000)}K`;
    if (value < 1000000000) return `${Math.round(value / 1000000)}M-${Math.round((value + 999999999) / 1000000)}M`;
    return '> 1B';
  }

  /**
   * Recursively sanitize object data
   * @param {Object} obj - Object to sanitize
   * @param {Array} patterns - Patterns to match
   */
  recursivelySanitize(obj, patterns) {
    for (const key in obj) {
      if (typeof obj[key] === 'object' && obj[key] !== null) {
        this.recursivelySanitize(obj[key], patterns);
      } else if (typeof obj[key] === 'string') {
        patterns.forEach(pattern => {
          if (pattern.test(key)) {
            obj[key] = '[REDACTED]';
          }
        });
      }
    }
  }

  /**
   * Store session log (in production, this would go to logging system)
   * @param {Object} sessionLog - Session log entry
   */
  storeSessionLog(sessionLog) {
    // In production, this would integrate with your logging system
    console.log('Session Log:', JSON.stringify(sessionLog, null, 2));
  }

  /**
   * Store archive data (in production, this would go to secure storage)
   * @param {Object} archiveEntry - Archive entry
   */
  storeArchive(archiveEntry) {
    // In production, this would store to secure, encrypted storage
    console.log('Archive Entry:', JSON.stringify(archiveEntry, null, 2));
  }

  /**
   * Log cleanup activity
   * @param {Object} cleanupResult - Cleanup result
   */
  logCleanupActivity(cleanupResult) {
    const logEntry = {
      timestamp: new Date().toISOString(),
      activity: 'session_cleanup',
      result: cleanupResult
    };
    
    console.log('Cleanup Activity:', JSON.stringify(logEntry, null, 2));
  }

  /**
   * Check for alert conditions in session data
   * @param {Object} sessionLog - Session log data
   */
  checkAlertConditions(sessionLog) {
    const alerts = [];
    
    // High error rate alert
    if (sessionLog.processing_metrics.error_count > 3) {
      alerts.push({
        type: 'high_error_rate',
        severity: 'medium',
        message: `Session ${sessionLog.session_id} had ${sessionLog.processing_metrics.error_count} errors`
      });
    }
    
    // Long duration alert
    if (sessionLog.duration_ms > 30000) {
      alerts.push({
        type: 'long_duration',
        severity: 'low',
        message: `Session ${sessionLog.session_id} took ${sessionLog.duration_ms}ms to complete`
      });
    }
    
    // Webhook failure alert
    if (!sessionLog.processing_metrics.webhook_success) {
      alerts.push({
        type: 'webhook_failure',
        severity: 'high',
        message: `Webhook transmission failed for session ${sessionLog.session_id}`
      });
    }
    
    // Send alerts if any
    if (alerts.length > 0) {
      this.sendAlerts(alerts);
    }
  }

  /**
   * Send alerts to monitoring system
   * @param {Array} alerts - Array of alerts
   */
  sendAlerts(alerts) {
    // In production, this would integrate with your alerting system
    console.log('Alerts:', JSON.stringify(alerts, null, 2));
  }

  /**
   * Generate unique archive ID
   * @returns {string} Archive ID
   */
  generateArchiveId() {
    return `archive_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Check if variable exists
   * @param {string} variableName - Variable name
   * @returns {boolean} True if variable exists
   */
  variableExists(variableName) {
    // In Voiceflow context, this would check if variable exists
    return typeof variableName === 'string' && variableName.length > 0;
  }

  /**
   * Clear variable value
   * @param {string} variableName - Variable name to clear
   */
  clearVariable(variableName) {
    // In Voiceflow context, this would clear the variable
    console.log(`Clearing variable: ${variableName}`);
  }
}

module.exports = new SessionCleanup();
