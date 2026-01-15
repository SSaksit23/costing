import { Router, Request, Response } from 'express';
import {
  generateCompleteForecast,
  generateRevenueForecast,
  generateCostTrendAnalysis,
  generateProfitabilityForecast,
  generateExchangeRateImpact,
  ForecastResult,
  RevenueForecast,
  CostTrendAnalysis,
  ProfitabilityForecast,
} from '../services/forecastingService.js';
import { queryOne } from '../db/database.js';

const router = Router();

// ============================================
// GET /api/forecasting - Get complete forecast
// ============================================
router.get('/', (req: Request, res: Response) => {
  try {
    const forecastPeriods = parseInt(req.query.periods as string) || 6;
    
    // Get current exchange rate from database
    const rateData = queryOne(`
      SELECT rate FROM exchange_rates
      WHERE from_currency = 'RMB' OR from_currency = 'CNY'
      ORDER BY effective_date DESC
      LIMIT 1
    `) as { rate: number } | null;
    
    const exchangeRate = rateData?.rate || 5.0;
    
    const forecast = generateCompleteForecast(exchangeRate, forecastPeriods);
    
    res.json({ success: true, data: forecast });
  } catch (error) {
    console.error('Error generating forecast:', error);
    res.status(500).json({ success: false, error: 'Failed to generate forecast' });
  }
});

// ============================================
// GET /api/forecasting/revenue - Revenue forecast only
// ============================================
router.get('/revenue', (req: Request, res: Response) => {
  try {
    const forecastPeriods = parseInt(req.query.periods as string) || 6;
    const forecast = generateCompleteForecast(5.0, forecastPeriods);
    
    res.json({ success: true, data: forecast.revenueForecast });
  } catch (error) {
    console.error('Error generating revenue forecast:', error);
    res.status(500).json({ success: false, error: 'Failed to generate revenue forecast' });
  }
});

// ============================================
// GET /api/forecasting/costs - Cost trend analysis only
// ============================================
router.get('/costs', (req: Request, res: Response) => {
  try {
    const forecastPeriods = parseInt(req.query.periods as string) || 6;
    
    // Get current exchange rate
    const rateData = queryOne(`
      SELECT rate FROM exchange_rates
      WHERE from_currency = 'RMB' OR from_currency = 'CNY'
      ORDER BY effective_date DESC
      LIMIT 1
    `) as { rate: number } | null;
    
    const exchangeRate = rateData?.rate || 5.0;
    const forecast = generateCompleteForecast(exchangeRate, forecastPeriods);
    
    res.json({ success: true, data: forecast.costTrendAnalysis });
  } catch (error) {
    console.error('Error generating cost trend analysis:', error);
    res.status(500).json({ success: false, error: 'Failed to generate cost trend analysis' });
  }
});

// ============================================
// GET /api/forecasting/profitability - Profitability forecast only
// ============================================
router.get('/profitability', (req: Request, res: Response) => {
  try {
    const forecastPeriods = parseInt(req.query.periods as string) || 6;
    const forecast = generateCompleteForecast(5.0, forecastPeriods);
    
    res.json({ success: true, data: forecast.profitabilityForecast });
  } catch (error) {
    console.error('Error generating profitability forecast:', error);
    res.status(500).json({ success: false, error: 'Failed to generate profitability forecast' });
  }
});

// ============================================
// GET /api/forecasting/exchange-rate-impact - Exchange rate sensitivity
// ============================================
router.get('/exchange-rate-impact', (req: Request, res: Response) => {
  try {
    const forecastPeriods = parseInt(req.query.periods as string) || 6;
    
    // Get current exchange rate
    const rateData = queryOne(`
      SELECT rate FROM exchange_rates
      WHERE from_currency = 'RMB' OR from_currency = 'CNY'
      ORDER BY effective_date DESC
      LIMIT 1
    `) as { rate: number } | null;
    
    const exchangeRate = rateData?.rate || 5.0;
    const forecast = generateCompleteForecast(exchangeRate, forecastPeriods);
    
    res.json({ success: true, data: forecast.exchangeRateImpact });
  } catch (error) {
    console.error('Error generating exchange rate impact:', error);
    res.status(500).json({ success: false, error: 'Failed to generate exchange rate impact' });
  }
});

// ============================================
// POST /api/forecasting/simulate - Custom simulation
// ============================================
router.post('/simulate', (req: Request, res: Response) => {
  try {
    const {
      exchangeRate = 5.0,
      forecastPeriods = 6,
      growthScenario = 'moderate', // 'conservative', 'moderate', 'optimistic'
    } = req.body;

    const forecast = generateCompleteForecast(exchangeRate, forecastPeriods);
    
    // Apply growth scenario adjustments
    let growthMultiplier = 1.0;
    switch (growthScenario) {
      case 'conservative':
        growthMultiplier = 0.7;
        break;
      case 'optimistic':
        growthMultiplier = 1.3;
        break;
      default:
        growthMultiplier = 1.0;
    }

    // Adjust forecast values based on scenario
    const adjustedRevenueForecast = {
      ...forecast.revenueForecast,
      forecast: forecast.revenueForecast.forecast.map(f => ({
        ...f,
        value: Math.round(f.value * growthMultiplier),
        confidence: {
          low: Math.round(f.confidence.low * growthMultiplier),
          high: Math.round(f.confidence.high * growthMultiplier),
        },
      })),
      summary: {
        ...forecast.revenueForecast.summary,
        projectedTotal: Math.round(forecast.revenueForecast.summary.projectedTotal * growthMultiplier),
      },
    };

    res.json({
      success: true,
      data: {
        ...forecast,
        revenueForecast: adjustedRevenueForecast,
        scenario: growthScenario,
      },
    });
  } catch (error) {
    console.error('Error running simulation:', error);
    res.status(500).json({ success: false, error: 'Failed to run simulation' });
  }
});

// ============================================
// GET /api/forecasting/summary - Quick summary numbers
// ============================================
router.get('/summary', (req: Request, res: Response) => {
  try {
    // Get current exchange rate
    const rateData = queryOne(`
      SELECT rate FROM exchange_rates
      WHERE from_currency = 'RMB' OR from_currency = 'CNY'
      ORDER BY effective_date DESC
      LIMIT 1
    `) as { rate: number } | null;
    
    const exchangeRate = rateData?.rate || 5.0;
    const forecast = generateCompleteForecast(exchangeRate, 6);

    // Generate a compact summary
    const summary = {
      generatedAt: forecast.generatedAt,
      currentExchangeRate: exchangeRate,
      revenue: {
        averageMonthly: forecast.revenueForecast.summary.averageRevenue,
        growthRate: forecast.revenueForecast.summary.growthRate,
        projectedNextMonth: forecast.revenueForecast.forecast[0]?.value || 0,
        projected6Months: forecast.revenueForecast.summary.projectedTotal,
        trend: forecast.revenueForecast.summary.trend,
      },
      costs: {
        averageMonthly: forecast.costTrendAnalysis.summary.averageCost,
        growthRate: forecast.costTrendAnalysis.summary.costGrowthRate,
        projectedNextMonth: forecast.costTrendAnalysis.forecast[0]?.value || 0,
        projected6Months: forecast.costTrendAnalysis.summary.projectedTotal,
        trend: forecast.costTrendAnalysis.summary.trend,
        topDrivers: forecast.costTrendAnalysis.summary.majorCostDrivers,
      },
      profitability: {
        averageMargin: forecast.profitabilityForecast.summary.averageMargin,
        projectedMargin: forecast.profitabilityForecast.summary.projectedMargin,
        breakEvenPax: forecast.profitabilityForecast.summary.breakEvenPoint,
        trend: forecast.profitabilityForecast.summary.trend,
      },
      exchangeRate: {
        current: exchangeRate,
        projected: forecast.exchangeRateImpact.projectedRate,
        sensitivityRange: {
          min: forecast.exchangeRateImpact.sensitivity[0],
          max: forecast.exchangeRateImpact.sensitivity[forecast.exchangeRateImpact.sensitivity.length - 1],
        },
      },
    };

    res.json({ success: true, data: summary });
  } catch (error) {
    console.error('Error generating summary:', error);
    res.status(500).json({ success: false, error: 'Failed to generate summary' });
  }
});

export default router;
