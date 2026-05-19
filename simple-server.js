/**
 * Simple Server Demo
 * A minimal version to showcase the financial automation system
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

// Import utilities
const calculations = require('./utils/calculations');
const templates = require('./utils/templates');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'demo')));

// Routes
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'demo', 'index.html'));
});

app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: '1.0.0-demo'
  });
});

// Financial analysis endpoint
app.post('/api/analyze', (req, res) => {
  try {
    const { company_name, country, currency, revenue, operating_costs } = req.body;
    
    // Basic validation
    if (!company_name || !country || !currency || !revenue || !operating_costs) {
      return res.status(400).json({
        error: 'Missing required fields',
        required: ['company_name', 'country', 'currency', 'revenue', 'operating_costs']
      });
    }

    // Perform calculations
    const results = calculations.calculateFinancialMetrics(
      { company_name, country, currency, revenue, operating_costs },
      { conversion_rate_usd: 1.0 },
      {}
    );

    // Generate analysis
    const analysis = templates.generateDynamicTemplate(results);

    res.json({
      success: true,
      company: company_name,
      metrics: {
        revenue_usd: results.revenue_usd,
        operating_costs_usd: results.operating_costs_usd,
        gross_margin: results.gross_margin,
        margin_percentage: results.margin_percentage,
        profitability_status: results.profitability_status,
        efficiency_score: results.efficiency_score
      },
      analysis: analysis,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Analysis error:', error);
    res.status(500).json({
      error: 'Analysis failed',
      message: error.message
    });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Voiceflow Financial Automation Demo`);
  console.log(`🌐 Server running on http://localhost:${PORT}`);
  console.log(`📊 Demo interface: http://localhost:${PORT}`);
  console.log(`⏰ Started at: ${new Date().toISOString()}`);
});
