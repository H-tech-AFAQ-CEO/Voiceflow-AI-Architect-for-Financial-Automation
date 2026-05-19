/**
 * LLM Output Validation Module
 * Ensures LLM responses meet quality and accuracy standards
 */

class LLMValidator {
  constructor() {
    this.maxWordCount = 100;
    this.requiredSections = 3;
    this.financialTerms = ['revenue', 'profit', 'margin', 'cost', 'percentage', 'gross'];
    this.prohibitedPatterns = [
      /\b(approximately|roughly|about|around)\b/gi,
      /\b(probably|maybe|perhaps|likely)\b/gi,
      /\b(definitely|certainly|absolutely)\b/gi
    ];
  }

  /**
   * Validate LLM output against quality standards
   * @param {string} output - LLM generated output
   * @param {Object} context - Context data for validation
   * @returns {Object} Validation result
   */
  validateLLMOutput(output, context = {}) {
    const validation = {
      isValid: true,
      errors: [],
      warnings: [],
      metrics: this.calculateMetrics(output),
      suggestions: []
    };

    // Basic validation
    this.validateBasicStructure(output, validation);
    
    // Content validation
    this.validateContent(output, context, validation);
    
    // Quality validation
    this.validateQuality(output, validation);
    
    // Hallucination detection
    this.detectHallucinations(output, context, validation);
    
    // Business logic validation
    this.validateBusinessLogic(output, context, validation);

    return validation;
  }

  /**
   * Validate basic structure of LLM output
   * @param {string} output - LLM output
   * @param {Object} validation - Validation object
   */
  validateBasicStructure(output, validation) {
    if (!output || typeof output !== 'string') {
      validation.errors.push('Output is empty or not a string');
      validation.isValid = false;
      return;
    }

    // Word count validation
    const wordCount = this.countWords(output);
    if (wordCount > this.maxWordCount) {
      validation.errors.push(`Output exceeds ${this.maxWordCount} word limit (${wordCount} words)`);
      validation.isValid = false;
    }

    // Structure validation (check for required sections)
    const sections = this.parseSections(output);
    if (sections.length < this.requiredSections) {
      validation.errors.push(`Output must contain ${this.requiredSections} distinct sections (found ${sections.length})`);
      validation.isValid = false;
    }

    // Length validation for each section
    sections.forEach((section, index) => {
      if (section.length < 10) {
        validation.errors.push(`Section ${index + 1} is too short (${section.length} characters)`);
        validation.isValid = false;
      }
    });
  }

  /**
   * Validate content quality and relevance
   * @param {string} output - LLM output
   * @param {Object} context - Context data
   * @param {Object} validation - Validation object
   */
  validateContent(output, context, validation) {
    // Check for financial terminology
    const hasFinancialTerms = this.financialTerms.some(term => 
      output.toLowerCase().includes(term)
    );
    
    if (!hasFinancialTerms && context.financialData) {
      validation.warnings.push('Output lacks financial terminology');
    }

    // Check for actionable insights
    const actionablePatterns = [
      /\b(should|must|recommend|suggest|consider|implement)\b/gi,
      /\b(increase|decrease|reduce|optimize|improve)\b/gi
    ];
    
    const hasActionableContent = actionablePatterns.some(pattern => 
      pattern.test(output)
    );
    
    if (!hasActionableContent) {
      validation.warnings.push('Output lacks actionable recommendations');
    }

    // Check for specificity
    const vaguePatterns = [
      /\b(good|bad|better|worse|nice|great)\b/gi,
      /\b(thing|stuff|something|anything)\b/gi
    ];
    
    const vagueMatches = vaguePatterns.reduce((count, pattern) => {
      const matches = output.match(pattern);
      return count + (matches ? matches.length : 0);
    }, 0);
    
    if (vagueMatches > 2) {
      validation.warnings.push('Output contains vague language');
      validation.suggestions.push('Use more specific and quantitative language');
    }
  }

  /**
   * Validate overall quality metrics
   * @param {string} output - LLM output
   * @param {Object} validation - Validation object
   */
  validateQuality(output, validation) {
    // Check for prohibited patterns
    this.prohibitedPatterns.forEach((pattern, index) => {
      const matches = output.match(pattern);
      if (matches && matches.length > 0) {
        validation.warnings.push(`Contains uncertain language: ${matches.join(', ')}`);
      }
    });

    // Check sentence structure
    const sentences = this.splitIntoSentences(output);
    const shortSentences = sentences.filter(s => s.split(' ').length < 5);
    
    if (shortSentences.length > sentences.length * 0.5) {
      validation.warnings.push('Many sentences are very short');
      validation.suggestions.push('Combine short sentences for better flow');
    }

    // Check for repetition
    const words = output.toLowerCase().split(/\s+/);
    const uniqueWords = new Set(words);
    const repetitionRatio = uniqueWords.size / words.length;
    
    if (repetitionRatio < 0.6) {
      validation.warnings.push('High word repetition detected');
    }

    // Check for proper formatting
    if (!/^[A-Z]/.test(output.trim())) {
      validation.warnings.push('Output should start with capital letter');
    }
    
    if (!output.trim().endsWith('.') && !output.trim().endsWith('!') && !output.trim().endsWith('?')) {
      validation.warnings.push('Output should end with proper punctuation');
    }
  }

  /**
   * Detect potential hallucinations in LLM output
   * @param {string} output - LLM output
   * @param {Object} context - Context data
   * @param {Object} validation - Validation object
   */
  detectHallucinations(output, context, validation) {
    if (!context.financialData) return;

    // Extract numbers from output
    const outputNumbers = this.extractNumbers(output);
    
    // Get allowed numbers from context
    const allowedNumbers = this.getAllowedNumbers(context.financialData);
    
    // Check for hallucinated numbers
    const hallucinatedNumbers = outputNumbers.filter(num => 
      !allowedNumbers.some(allowed => this.isCloseMatch(num, allowed))
    );
    
    if (hallucinatedNumbers.length > 0) {
      validation.errors.push(`Hallucinated numbers detected: ${hallucinatedNumbers.join(', ')}`);
      validation.isValid = false;
    }

    // Check for hallucinated metrics
    const hallucinatedMetrics = this.detectHallucinatedMetrics(output, context.financialData);
    if (hallucinatedMetrics.length > 0) {
      validation.errors.push(`Hallucinated metrics detected: ${hallucinatedMetrics.join(', ')}`);
      validation.isValid = false;
    }
  }

  /**
   * Validate business logic in LLM output
   * @param {string} output - LLM output
   * @param {Object} context - Context data
   * @param {Object} validation - Validation object
   */
  validateBusinessLogic(output, context, validation) {
    if (!context.financialData) return;

    const { revenue_usd, operating_costs_usd, gross_margin, margin_percentage } = context.financialData;

    // Check profitability assessment
    const isProfitable = parseFloat(gross_margin) > 0;
    const mentionsProfitable = /\b(profitable|profit|gain|positive)\b/i.test(output);
    const mentionsUnprofitable = /\b(unprofitable|loss|negative|deficit)\b/i.test(output);

    if (isProfitable && mentionsUnprofitable) {
      validation.errors.push('Output incorrectly describes company as unprofitable');
      validation.isValid = false;
    }

    if (!isProfitable && mentionsProfitable) {
      validation.errors.push('Output incorrectly describes company as profitable');
      validation.isValid = false;
    }

    // Check margin percentage references
    const marginMentions = output.match(/(\d+(?:\.\d+)?)\s*%?/g);
    if (marginMentions) {
      marginMentions.forEach(mention => {
        const num = parseFloat(mention.replace('%', ''));
        if (Math.abs(num - parseFloat(margin_percentage)) > 5) {
          validation.warnings.push(`Margin percentage reference (${num}%) differs significantly from actual (${margin_percentage}%)`);
        }
      });
    }
  }

  /**
   * Calculate metrics for LLM output
   * @param {string} output - LLM output
   * @returns {Object} Metrics object
   */
  calculateMetrics(output) {
    return {
      wordCount: this.countWords(output),
      characterCount: output.length,
      sentenceCount: this.splitIntoSentences(output).length,
      averageWordsPerSentence: this.calculateAverageWordsPerSentence(output),
      readabilityScore: this.calculateReadabilityScore(output),
      sentimentScore: this.calculateSentimentScore(output)
    };
  }

  /**
   * Count words in text
   * @param {string} text - Text to analyze
   * @returns {number} Word count
   */
  countWords(text) {
    return text.trim().split(/\s+/).filter(word => word.length > 0).length;
  }

  /**
   * Parse sections from output (split by | or similar delimiters)
   * @param {string} output - LLM output
   * @returns {Array} Array of sections
   */
  parseSections(output) {
    // Try different delimiters
    const delimiters = ['|', '•', '1.', '2.', '3.'];
    
    for (const delimiter of delimiters) {
      if (output.includes(delimiter)) {
        return output.split(delimiter)
          .map(section => section.trim())
          .filter(section => section.length > 0);
      }
    }
    
    // If no delimiters found, split by sentences
    return this.splitIntoSentences(output)
      .map(sentence => sentence.trim())
      .filter(sentence => sentence.length > 0);
  }

  /**
   * Split text into sentences
   * @param {string} text - Text to split
   * @returns {Array} Array of sentences
   */
  splitIntoSentences(text) {
    return text.split(/[.!?]+/)
      .map(sentence => sentence.trim())
      .filter(sentence => sentence.length > 0);
  }

  /**
   * Extract numbers from text
   * @param {string} text - Text to analyze
   * @returns {Array} Array of numbers
   */
  extractNumbers(text) {
    const matches = text.match(/\d+(?:\.\d+)?/g);
    return matches ? matches.map(num => parseFloat(num)) : [];
  }

  /**
   * Get allowed numbers from financial data
   * @param {Object} financialData - Financial data object
   * @returns {Array} Array of allowed numbers
   */
  getAllowedNumbers(financialData) {
    const numbers = [];
    
    Object.values(financialData).forEach(value => {
      if (typeof value === 'string') {
        const extracted = this.extractNumbers(value);
        numbers.push(...extracted);
      } else if (typeof value === 'number') {
        numbers.push(value);
      }
    });
    
    return numbers;
  }

  /**
   * Check if two numbers are close matches
   * @param {number} num1 - First number
   * @param {number} num2 - Second number
   * @returns {boolean} True if close match
   */
  isCloseMatch(num1, num2) {
    const tolerance = 0.01; // 1% tolerance
    return Math.abs(num1 - num2) <= Math.max(num1, num2) * tolerance;
  }

  /**
   * Detect hallucinated metrics
   * @param {string} output - LLM output
   * @param {Object} financialData - Financial data
   * @returns {Array} Array of hallucinated metrics
   */
  detectHallucinatedMetrics(output, financialData) {
    const hallucinated = [];
    const knownMetrics = Object.keys(financialData);
    
    // Common financial metrics to check
    const commonMetrics = [
      'roi', 'roe', 'roa', 'ebitda', 'net_income', 'cash_flow',
      'debt_ratio', 'current_ratio', 'quick_ratio', 'inventory_turnover'
    ];
    
    commonMetrics.forEach(metric => {
      if (output.toLowerCase().includes(metric) && !knownMetrics.includes(metric)) {
        hallucinated.push(metric);
      }
    });
    
    return hallucinated;
  }

  /**
   * Calculate average words per sentence
   * @param {string} text - Text to analyze
   * @returns {number} Average words per sentence
   */
  calculateAverageWordsPerSentence(text) {
    const sentences = this.splitIntoSentences(text);
    if (sentences.length === 0) return 0;
    
    const totalWords = sentences.reduce((count, sentence) => {
      return count + this.countWords(sentence);
    }, 0);
    
    return totalWords / sentences.length;
  }

  /**
   * Calculate readability score (simplified Flesch Reading Ease)
   * @param {string} text - Text to analyze
   * @returns {number} Readability score
   */
  calculateReadabilityScore(text) {
    const sentences = this.splitIntoSentences(text);
    const words = this.countWords(text);
    const syllables = this.countSyllables(text);
    
    if (sentences.length === 0 || words === 0) return 0;
    
    const score = 206.835 - (1.015 * (words / sentences.length)) - (84.6 * (syllables / words));
    return Math.max(0, Math.min(100, score));
  }

  /**
   * Count syllables in text (simplified)
   * @param {string} text - Text to analyze
   * @returns {number} Syllable count
   */
  countSyllables(text) {
    const words = text.toLowerCase().split(/\s+/);
    let syllableCount = 0;
    
    words.forEach(word => {
      const syllables = word.match(/[aeiouy]+/g);
      syllableCount += syllables ? syllables.length : 1;
    });
    
    return syllableCount;
  }

  /**
   * Calculate sentiment score (simplified)
   * @param {string} text - Text to analyze
   * @returns {number} Sentiment score (-1 to 1)
   */
  calculateSentimentScore(text) {
    const positiveWords = ['good', 'great', 'excellent', 'positive', 'strong', 'healthy', 'improve', 'growth'];
    const negativeWords = ['bad', 'poor', 'weak', 'negative', 'decline', 'loss', 'risk', 'concern'];
    
    const words = text.toLowerCase().split(/\s+/);
    let score = 0;
    
    words.forEach(word => {
      if (positiveWords.includes(word)) score += 1;
      if (negativeWords.includes(word)) score -= 1;
    });
    
    return Math.max(-1, Math.min(1, score / words.length));
  }
}

module.exports = new LLMValidator();
