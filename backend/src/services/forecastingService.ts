/**
 * Forecasting Service
 * Provides revenue forecasting and cost trend analysis
 * Uses linear regression and statistical methods for numerical predictions
 */

import * as XLSX from 'xlsx';
import * as path from 'path';
import * as fs from 'fs';

// ============================================
// Type Definitions
// ============================================

export interface HistoricalData {
  period: string; // e.g., "2024-01", "2024-02"
  revenue: number;
  cost: number;
  profit: number;
  paxCount: number;
  tourCount: number;
}

export interface CostComponent {
  name: string;
  nameEn: string;
  values: number[]; // Historical values
  trend: 'increasing' | 'decreasing' | 'stable';
  averageChange: number; // Percentage
  forecast: number[]; // Projected values
}

export interface RevenueForecast {
  historicalData: { period: string; value: number }[];
  forecast: { period: string; value: number; confidence: { low: number; high: number } }[];
  summary: {
    averageRevenue: number;
    growthRate: number; // Percentage
    projectedTotal: number;
    trend: 'increasing' | 'decreasing' | 'stable';
  };
}

export interface CostTrendAnalysis {
  historicalData: { period: string; totalCost: number }[];
  componentBreakdown: CostComponent[];
  forecast: { period: string; value: number; confidence: { low: number; high: number } }[];
  summary: {
    averageCost: number;
    costGrowthRate: number; // Percentage
    projectedTotal: number;
    trend: 'increasing' | 'decreasing' | 'stable';
    majorCostDrivers: string[];
  };
}

export interface ProfitabilityForecast {
  historicalData: { period: string; revenue: number; cost: number; profit: number; margin: number }[];
  forecast: { period: string; revenue: number; cost: number; profit: number; margin: number }[];
  summary: {
    averageMargin: number;
    projectedMargin: number;
    breakEvenPoint: number; // Pax count needed
    trend: 'improving' | 'declining' | 'stable';
  };
}

export interface ForecastResult {
  generatedAt: string;
  forecastPeriods: number;
  revenueForecast: RevenueForecast;
  costTrendAnalysis: CostTrendAnalysis;
  profitabilityForecast: ProfitabilityForecast;
  exchangeRateImpact: {
    currentRate: number;
    historicalRates: { period: string; rate: number }[];
    projectedRate: number;
    sensitivity: { rate: number; costImpact: number; profitImpact: number }[];
  };
}

// ============================================
// Statistical Helper Functions
// ============================================

/**
 * Calculate linear regression coefficients (y = mx + b)
 */
function linearRegression(x: number[], y: number[]): { slope: number; intercept: number; rSquared: number } {
  const n = x.length;
  if (n === 0 || n !== y.length) {
    return { slope: 0, intercept: 0, rSquared: 0 };
  }

  const sumX = x.reduce((a, b) => a + b, 0);
  const sumY = y.reduce((a, b) => a + b, 0);
  const sumXY = x.reduce((total, xi, i) => total + xi * y[i], 0);
  const sumX2 = x.reduce((total, xi) => total + xi * xi, 0);
  const sumY2 = y.reduce((total, yi) => total + yi * yi, 0);

  const denominator = n * sumX2 - sumX * sumX;
  if (denominator === 0) {
    return { slope: 0, intercept: sumY / n, rSquared: 0 };
  }

  const slope = (n * sumXY - sumX * sumY) / denominator;
  const intercept = (sumY - slope * sumX) / n;

  // Calculate R-squared
  const meanY = sumY / n;
  const ssTotal = y.reduce((total, yi) => total + Math.pow(yi - meanY, 2), 0);
  const ssResidual = y.reduce((total, yi, i) => total + Math.pow(yi - (slope * x[i] + intercept), 2), 0);
  const rSquared = ssTotal === 0 ? 0 : 1 - ssResidual / ssTotal;

  return { slope, intercept, rSquared };
}

/**
 * Calculate moving average
 */
function movingAverage(data: number[], windowSize: number): number[] {
  const result: number[] = [];
  for (let i = 0; i < data.length; i++) {
    const start = Math.max(0, i - windowSize + 1);
    const window = data.slice(start, i + 1);
    result.push(window.reduce((a, b) => a + b, 0) / window.length);
  }
  return result;
}

/**
 * Calculate standard deviation
 */
function standardDeviation(data: number[]): number {
  const n = data.length;
  if (n === 0) return 0;
  const mean = data.reduce((a, b) => a + b, 0) / n;
  const variance = data.reduce((total, x) => total + Math.pow(x - mean, 2), 0) / n;
  return Math.sqrt(variance);
}

/**
 * Calculate percentage growth rate
 */
function calculateGrowthRate(data: number[]): number {
  if (data.length < 2) return 0;
  const first = data[0];
  const last = data[data.length - 1];
  if (first === 0) return 0;
  return ((last - first) / first) * 100;
}

/**
 * Determine trend direction
 */
function determineTrend(slope: number, threshold: number = 0.01): 'increasing' | 'decreasing' | 'stable' {
  if (slope > threshold) return 'increasing';
  if (slope < -threshold) return 'decreasing';
  return 'stable';
}

/**
 * Generate future periods (YYYY-MM format)
 */
function generateFuturePeriods(lastPeriod: string, count: number): string[] {
  const periods: string[] = [];
  let [year, month] = lastPeriod.split('-').map(Number);
  
  for (let i = 0; i < count; i++) {
    month++;
    if (month > 12) {
      month = 1;
      year++;
    }
    periods.push(`${year}-${month.toString().padStart(2, '0')}`);
  }
  return periods;
}

// ============================================
// Sample Data Generation (Based on Excel Analysis)
// ============================================

/**
 * Generate sample historical data based on the Excel file structure
 * This simulates 12 months of historical data
 */
function generateSampleHistoricalData(): HistoricalData[] {
  const baseRevenue = 850000; // Base monthly revenue in THB
  const baseCost = 680000; // Base monthly cost in THB
  const basePax = 120; // Base monthly passengers
  const baseTourCount = 8; // Base monthly tour count

  // Seasonal factors (higher in winter/cool season for China tours)
  const seasonalFactors = [
    1.1,  // Jan - High season
    0.9,  // Feb - CNY effect
    0.85, // Mar
    0.8,  // Apr
    0.75, // May - Low season
    0.7,  // Jun - Low season
    0.75, // Jul
    0.8,  // Aug
    0.9,  // Sep
    1.0,  // Oct - Golden week
    1.15, // Nov - High season
    1.2,  // Dec - High season
  ];

  const currentDate = new Date();
  const data: HistoricalData[] = [];

  for (let i = 11; i >= 0; i--) {
    const date = new Date(currentDate);
    date.setMonth(date.getMonth() - i);
    const period = `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}`;
    
    const monthIndex = date.getMonth();
    const seasonalFactor = seasonalFactors[monthIndex];
    
    // Add some random variation (±10%)
    const randomFactor = 0.9 + Math.random() * 0.2;
    
    // Apply growth trend (2% monthly growth)
    const growthFactor = 1 + (12 - i) * 0.02;
    
    const revenue = Math.round(baseRevenue * seasonalFactor * randomFactor * growthFactor);
    const cost = Math.round(baseCost * seasonalFactor * (randomFactor * 0.95) * (growthFactor * 0.98)); // Costs grow slightly slower
    const paxCount = Math.round(basePax * seasonalFactor * randomFactor);
    const tourCount = Math.round(baseTourCount * seasonalFactor);

    data.push({
      period,
      revenue,
      cost,
      profit: revenue - cost,
      paxCount,
      tourCount,
    });
  }

  return data;
}

/**
 * Generate sample cost components based on Excel analysis
 */
function generateSampleCostComponents(): { name: string; nameEn: string; baseAmount: number; currency: string; growthRate: number }[] {
  return [
    { name: 'ตั๋วเครื่องบิน', nameEn: 'Air Ticket', baseAmount: 8500, currency: 'THB', growthRate: 3 },
    { name: 'แลนด์', nameEn: 'Land Package', baseAmount: 1800, currency: 'RMB', growthRate: 2 },
    { name: 'โฆษณา', nameEn: 'Advertising', baseAmount: 300, currency: 'THB', growthRate: 5 },
    { name: 'ประกัน', nameEn: 'Insurance', baseAmount: 350, currency: 'THB', growthRate: 1 },
    { name: 'ทิปไกด์+คนขับ', nameEn: 'Guide+Driver Tips', baseAmount: 50, currency: 'RMB', growthRate: 2 },
    { name: 'ค่าใช้จ่ายออฟฟิส', nameEn: 'Office Expense', baseAmount: 200, currency: 'THB', growthRate: 3 },
    { name: 'ทิปหัวหน้าทัวร์', nameEn: 'Tour Leader Tips', baseAmount: 300, currency: 'THB', growthRate: 2 },
    { name: 'คอม OP+SALE', nameEn: 'OP+Sale Commission', baseAmount: 500, currency: 'THB', growthRate: 4 },
    { name: 'VAT', nameEn: 'VAT', baseAmount: 700, currency: 'THB', growthRate: 0 },
  ];
}

// ============================================
// Main Forecasting Functions
// ============================================

/**
 * Generate revenue forecast
 */
export function generateRevenueForecast(historicalData: HistoricalData[], forecastPeriods: number = 6): RevenueForecast {
  const revenueValues = historicalData.map(d => d.revenue);
  const periods = historicalData.map(d => d.period);
  const xValues = revenueValues.map((_, i) => i);

  // Linear regression for trend
  const regression = linearRegression(xValues, revenueValues);
  
  // Calculate statistics
  const avgRevenue = revenueValues.reduce((a, b) => a + b, 0) / revenueValues.length;
  const growthRate = calculateGrowthRate(revenueValues);
  const stdDev = standardDeviation(revenueValues);
  
  // Generate historical data points
  const historicalPoints = periods.map((period, i) => ({
    period,
    value: revenueValues[i],
  }));

  // Generate forecast
  const lastPeriod = periods[periods.length - 1];
  const futurePeriods = generateFuturePeriods(lastPeriod, forecastPeriods);
  const forecast = futurePeriods.map((period, i) => {
    const x = revenueValues.length + i;
    const predicted = regression.slope * x + regression.intercept;
    const confidenceInterval = 1.96 * stdDev; // 95% confidence
    
    return {
      period,
      value: Math.round(predicted),
      confidence: {
        low: Math.round(predicted - confidenceInterval),
        high: Math.round(predicted + confidenceInterval),
      },
    };
  });

  // Calculate projected total
  const projectedTotal = forecast.reduce((sum, f) => sum + f.value, 0);

  return {
    historicalData: historicalPoints,
    forecast,
    summary: {
      averageRevenue: Math.round(avgRevenue),
      growthRate: Math.round(growthRate * 100) / 100,
      projectedTotal: Math.round(projectedTotal),
      trend: determineTrend(regression.slope / avgRevenue),
    },
  };
}

/**
 * Generate cost trend analysis
 */
export function generateCostTrendAnalysis(
  historicalData: HistoricalData[],
  forecastPeriods: number = 6,
  exchangeRate: number = 5.0
): CostTrendAnalysis {
  const costValues = historicalData.map(d => d.cost);
  const periods = historicalData.map(d => d.period);
  const xValues = costValues.map((_, i) => i);

  // Linear regression for trend
  const regression = linearRegression(xValues, costValues);
  
  // Calculate statistics
  const avgCost = costValues.reduce((a, b) => a + b, 0) / costValues.length;
  const costGrowthRate = calculateGrowthRate(costValues);
  const stdDev = standardDeviation(costValues);
  
  // Generate component breakdown
  const costComponentDefs = generateSampleCostComponents();
  const componentBreakdown: CostComponent[] = costComponentDefs.map(comp => {
    // Generate historical values for each component
    const baseValue = comp.currency === 'RMB' ? comp.baseAmount * exchangeRate : comp.baseAmount;
    const historicalValues = periods.map((_, i) => {
      const growthFactor = 1 + (i * comp.growthRate / 100 / 12);
      const randomFactor = 0.95 + Math.random() * 0.1;
      return Math.round(baseValue * growthFactor * randomFactor);
    });

    // Calculate component trend
    const compRegression = linearRegression(xValues, historicalValues);
    const compAvgChange = (comp.growthRate / 12);

    // Generate forecast for this component
    const lastValue = historicalValues[historicalValues.length - 1];
    const forecastValues = Array(forecastPeriods).fill(0).map((_, i) => {
      return Math.round(lastValue * (1 + compAvgChange / 100 * (i + 1)));
    });

    return {
      name: comp.name,
      nameEn: comp.nameEn,
      values: historicalValues,
      trend: determineTrend(compRegression.slope / (baseValue || 1)),
      averageChange: Math.round(compAvgChange * 100) / 100,
      forecast: forecastValues,
    };
  });

  // Identify major cost drivers (top 3 by value)
  const sortedComponents = [...componentBreakdown]
    .sort((a, b) => b.values[b.values.length - 1] - a.values[a.values.length - 1]);
  const majorCostDrivers = sortedComponents.slice(0, 3).map(c => c.nameEn);

  // Generate historical data points
  const historicalPoints = periods.map((period, i) => ({
    period,
    totalCost: costValues[i],
  }));

  // Generate forecast
  const lastPeriod = periods[periods.length - 1];
  const futurePeriods = generateFuturePeriods(lastPeriod, forecastPeriods);
  const forecast = futurePeriods.map((period, i) => {
    const x = costValues.length + i;
    const predicted = regression.slope * x + regression.intercept;
    const confidenceInterval = 1.96 * stdDev;
    
    return {
      period,
      value: Math.round(predicted),
      confidence: {
        low: Math.round(predicted - confidenceInterval),
        high: Math.round(predicted + confidenceInterval),
      },
    };
  });

  const projectedTotal = forecast.reduce((sum, f) => sum + f.value, 0);

  return {
    historicalData: historicalPoints,
    componentBreakdown,
    forecast,
    summary: {
      averageCost: Math.round(avgCost),
      costGrowthRate: Math.round(costGrowthRate * 100) / 100,
      projectedTotal: Math.round(projectedTotal),
      trend: determineTrend(regression.slope / avgCost),
      majorCostDrivers,
    },
  };
}

/**
 * Generate profitability forecast
 */
export function generateProfitabilityForecast(
  historicalData: HistoricalData[],
  forecastPeriods: number = 6
): ProfitabilityForecast {
  const periods = historicalData.map(d => d.period);
  
  // Generate historical data with margins
  const historicalPoints = historicalData.map(d => ({
    period: d.period,
    revenue: d.revenue,
    cost: d.cost,
    profit: d.profit,
    margin: d.revenue > 0 ? Math.round((d.profit / d.revenue) * 10000) / 100 : 0,
  }));

  // Calculate average margin
  const avgMargin = historicalPoints.reduce((sum, d) => sum + d.margin, 0) / historicalPoints.length;

  // Generate forecasts using existing functions
  const revenueValues = historicalData.map(d => d.revenue);
  const costValues = historicalData.map(d => d.cost);
  const xValues = revenueValues.map((_, i) => i);

  const revenueRegression = linearRegression(xValues, revenueValues);
  const costRegression = linearRegression(xValues, costValues);

  // Generate forecast
  const lastPeriod = periods[periods.length - 1];
  const futurePeriods = generateFuturePeriods(lastPeriod, forecastPeriods);
  
  const forecast = futurePeriods.map((period, i) => {
    const x = revenueValues.length + i;
    const predictedRevenue = Math.round(revenueRegression.slope * x + revenueRegression.intercept);
    const predictedCost = Math.round(costRegression.slope * x + costRegression.intercept);
    const predictedProfit = predictedRevenue - predictedCost;
    const margin = predictedRevenue > 0 ? Math.round((predictedProfit / predictedRevenue) * 10000) / 100 : 0;
    
    return {
      period,
      revenue: predictedRevenue,
      cost: predictedCost,
      profit: predictedProfit,
      margin,
    };
  });

  // Calculate projected margin and trend
  const projectedMargin = forecast.length > 0 ? forecast[forecast.length - 1].margin : avgMargin;
  const marginTrend = projectedMargin > avgMargin + 1 ? 'improving' : 
                      projectedMargin < avgMargin - 1 ? 'declining' : 'stable';

  // Calculate break-even point (simplified)
  const lastData = historicalData[historicalData.length - 1];
  const avgCostPerPax = lastData.paxCount > 0 ? lastData.cost / lastData.paxCount : 15000;
  const avgRevenuePerPax = lastData.paxCount > 0 ? lastData.revenue / lastData.paxCount : 18000;
  const breakEvenPax = avgRevenuePerPax > avgCostPerPax ? 
    Math.ceil(lastData.cost / (avgRevenuePerPax - avgCostPerPax)) : 0;

  return {
    historicalData: historicalPoints,
    forecast,
    summary: {
      averageMargin: Math.round(avgMargin * 100) / 100,
      projectedMargin: Math.round(projectedMargin * 100) / 100,
      breakEvenPoint: breakEvenPax,
      trend: marginTrend,
    },
  };
}

/**
 * Generate exchange rate impact analysis
 */
export function generateExchangeRateImpact(
  currentRate: number,
  historicalData: HistoricalData[]
): ForecastResult['exchangeRateImpact'] {
  const periods = historicalData.map(d => d.period);
  
  // Simulate historical exchange rates (based on CNY/THB typical range 4.8-5.2)
  const baseRate = 4.9;
  const historicalRates = periods.map((period, i) => ({
    period,
    rate: Math.round((baseRate + Math.random() * 0.4 + i * 0.01) * 10000) / 10000,
  }));

  // Project future rate using simple trend
  const rateValues = historicalRates.map(r => r.rate);
  const xValues = rateValues.map((_, i) => i);
  const rateRegression = linearRegression(xValues, rateValues);
  const projectedRate = Math.round((rateRegression.slope * (rateValues.length + 3) + rateRegression.intercept) * 10000) / 10000;

  // Calculate sensitivity analysis
  const lastData = historicalData[historicalData.length - 1];
  const baseRmbCost = lastData.cost * 0.4; // Assume 40% of costs are in RMB
  
  const sensitivity = [
    { rate: currentRate - 0.3, costImpact: 0, profitImpact: 0 },
    { rate: currentRate - 0.2, costImpact: 0, profitImpact: 0 },
    { rate: currentRate - 0.1, costImpact: 0, profitImpact: 0 },
    { rate: currentRate, costImpact: 0, profitImpact: 0 },
    { rate: currentRate + 0.1, costImpact: 0, profitImpact: 0 },
    { rate: currentRate + 0.2, costImpact: 0, profitImpact: 0 },
    { rate: currentRate + 0.3, costImpact: 0, profitImpact: 0 },
  ].map(s => {
    const rateDiff = s.rate - currentRate;
    const costImpact = Math.round(baseRmbCost * rateDiff / currentRate);
    return {
      rate: Math.round(s.rate * 100) / 100,
      costImpact,
      profitImpact: -costImpact, // Higher costs = lower profit
    };
  });

  return {
    currentRate,
    historicalRates,
    projectedRate,
    sensitivity,
  };
}

/**
 * Main function to generate complete forecast
 */
export function generateCompleteForecast(
  exchangeRate: number = 5.0,
  forecastPeriods: number = 6
): ForecastResult {
  // Generate sample historical data
  const historicalData = generateSampleHistoricalData();

  // Generate all forecasts
  const revenueForecast = generateRevenueForecast(historicalData, forecastPeriods);
  const costTrendAnalysis = generateCostTrendAnalysis(historicalData, forecastPeriods, exchangeRate);
  const profitabilityForecast = generateProfitabilityForecast(historicalData, forecastPeriods);
  const exchangeRateImpact = generateExchangeRateImpact(exchangeRate, historicalData);

  return {
    generatedAt: new Date().toISOString(),
    forecastPeriods,
    revenueForecast,
    costTrendAnalysis,
    profitabilityForecast,
    exchangeRateImpact,
  };
}

/**
 * Try to read data from Excel file if available
 */
export function tryReadExcelData(filePath: string): HistoricalData[] | null {
  try {
    if (!fs.existsSync(filePath)) {
      console.log('Excel file not found, using sample data');
      return null;
    }

    const workbook = XLSX.readFile(filePath);
    const sheetNames = workbook.SheetNames;
    
    console.log(`Found ${sheetNames.length} sheets in Excel file`);
    
    // For now, return null to use sample data
    // In production, parse the actual Excel data here
    return null;
  } catch (error) {
    console.error('Error reading Excel file:', error);
    return null;
  }
}
