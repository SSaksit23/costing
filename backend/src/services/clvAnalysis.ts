import { queryAll, queryOne } from '../db/database.js';
import type { CLVAnalysisResult, QuotationHistory, CustomerSegment, CLVProjection } from '../types/index.js';

// ============================================
// Calculate Customer Lifetime Value (CLV)
// ============================================

/**
 * Calculate CLV using a simplified model:
 * CLV = (Average Profit per Tour × Purchase Frequency × Customer Lifespan) - Acquisition Cost
 * 
 * The model considers:
 * 1. Historical purchase data (quotations)
 * 2. Profit margins per booking
 * 3. Booking frequency patterns
 * 4. Customer retention probability
 */

// Get customer's historical quotations/bookings
export const getCustomerHistory = (customerName: string): QuotationHistory[] => {
  const rows = queryAll<{
    quotationId: string;
    tourCode: string;
    tourName: string;
    paxTier: string;
    passengers: number;
    sellingPrice: number;
    totalRevenue: number;
    totalProfit: number;
    profitMargin: number;
    createdAt: string;
  }>(`
    SELECT 
      q.id as quotationId,
      q.tour_code as tourCode,
      q.tour_name as tourName,
      qli.pax_tier as paxTier,
      qli.passengers,
      qli.selling_price_per_person as sellingPrice,
      qli.total_revenue as totalRevenue,
      qli.net_profit as totalProfit,
      qli.profit_margin as profitMargin,
      q.created_at as createdAt
    FROM quotations q
    JOIN quotation_line_items qli ON q.id = qli.quotation_id
    WHERE q.customer_name = ? AND q.status IN ('CONFIRMED', 'COMPLETED')
    ORDER BY q.created_at DESC
  `, [customerName]);
  
  return rows.map(r => ({
    quotationId: r.quotationId,
    tourCode: r.tourCode,
    tourName: r.tourName,
    paxTier: r.paxTier,
    passengers: r.passengers,
    sellingPrice: r.sellingPrice,
    totalRevenue: r.totalRevenue,
    totalProfit: r.totalProfit,
    profitMargin: r.profitMargin,
    createdAt: r.createdAt,
  }));
};

// Get agent's customer data for aggregation
export const getAgentCustomers = (agentName: string) => {
  return queryAll<{ customerName: string; bookingCount: number; totalRevenue: number; totalProfit: number }>(`
    SELECT 
      q.customer_name as customerName,
      COUNT(DISTINCT q.id) as bookingCount,
      SUM(qli.total_revenue) as totalRevenue,
      SUM(qli.net_profit) as totalProfit
    FROM quotations q
    JOIN quotation_line_items qli ON q.id = qli.quotation_id
    WHERE q.agent_name = ? AND q.status IN ('CONFIRMED', 'COMPLETED')
    GROUP BY q.customer_name
    ORDER BY totalProfit DESC
  `, [agentName]);
};

// Calculate CLV for a specific customer
export const calculateCLV = (
  customerName: string,
  history: QuotationHistory[],
  discountRate: number = 0.10,  // 10% annual discount rate
  customerLifespan: number = 3,  // Expected customer lifespan in years
  acquisitionCost: number = 0    // Customer acquisition cost
): CLVAnalysisResult => {
  if (history.length === 0) {
    return {
      customerName,
      totalBookings: 0,
      totalRevenue: 0,
      totalProfit: 0,
      averageProfitPerBooking: 0,
      averageBookingValue: 0,
      purchaseFrequency: 0,
      estimatedCLV: 0,
      segment: 'NEW',
      projection: [],
      recommendations: ['No booking history available. Focus on conversion.'],
    };
  }

  // Calculate basic metrics
  const totalBookings = history.length;
  const totalRevenue = history.reduce((sum, h) => sum + h.totalRevenue, 0);
  const totalProfit = history.reduce((sum, h) => sum + h.totalProfit, 0);
  const averageProfitPerBooking = totalProfit / totalBookings;
  const averageBookingValue = totalRevenue / totalBookings;

  // Calculate purchase frequency (bookings per year)
  const firstDate = new Date(history[history.length - 1].createdAt);
  const lastDate = new Date(history[0].createdAt);
  const yearsDiff = Math.max((lastDate.getTime() - firstDate.getTime()) / (365.25 * 24 * 60 * 60 * 1000), 1);
  const purchaseFrequency = totalBookings / yearsDiff;

  // Calculate CLV using DCF (Discounted Cash Flow) method
  // CLV = Σ (Profit × Frequency) / (1 + r)^t for each year t
  let estimatedCLV = 0;
  const projection: CLVProjection[] = [];

  for (let year = 1; year <= customerLifespan; year++) {
    // Apply retention probability (decreases each year)
    const retentionProbability = Math.pow(0.85, year - 1); // 85% retention rate
    const expectedProfit = averageProfitPerBooking * purchaseFrequency * retentionProbability;
    const discountedProfit = expectedProfit / Math.pow(1 + discountRate, year);
    
    estimatedCLV += discountedProfit;
    
    projection.push({
      year,
      expectedBookings: purchaseFrequency * retentionProbability,
      expectedRevenue: averageBookingValue * purchaseFrequency * retentionProbability,
      expectedProfit: expectedProfit,
      discountedValue: discountedProfit,
      cumulativeCLV: estimatedCLV,
    });
  }

  // Subtract acquisition cost
  estimatedCLV -= acquisitionCost;

  // Determine customer segment
  const segment = determineSegment(totalBookings, averageProfitPerBooking, purchaseFrequency);

  // Generate recommendations
  const recommendations = generateRecommendations(segment, history, purchaseFrequency);

  return {
    customerName,
    totalBookings,
    totalRevenue,
    totalProfit,
    averageProfitPerBooking,
    averageBookingValue,
    purchaseFrequency,
    estimatedCLV,
    segment,
    projection,
    recommendations,
    history,
  };
};

// Determine customer segment based on RFM-like analysis
const determineSegment = (
  bookings: number,
  avgProfit: number,
  frequency: number
): CustomerSegment => {
  // High value: many bookings, high profit, frequent
  if (bookings >= 3 && avgProfit >= 10000 && frequency >= 1.5) {
    return 'CHAMPION';
  }
  
  // Loyal: regular bookings, decent profit
  if (bookings >= 2 && avgProfit >= 5000 && frequency >= 1) {
    return 'LOYAL';
  }
  
  // Potential: good first impression
  if (bookings >= 1 && avgProfit >= 8000) {
    return 'POTENTIAL';
  }
  
  // At Risk: was active but slowing down
  if (bookings >= 2 && frequency < 0.5) {
    return 'AT_RISK';
  }
  
  // New: just started
  if (bookings === 1) {
    return 'NEW';
  }
  
  return 'DORMANT';
};

// Generate actionable recommendations
const generateRecommendations = (
  segment: CustomerSegment,
  history: QuotationHistory[],
  frequency: number
): string[] => {
  const recommendations: string[] = [];

  switch (segment) {
    case 'CHAMPION':
      recommendations.push('Offer VIP exclusive packages and early access to new tours');
      recommendations.push('Consider loyalty rewards or referral incentives');
      recommendations.push('Request testimonials or case studies');
      break;
      
    case 'LOYAL':
      recommendations.push('Introduce premium upgrade options');
      recommendations.push('Offer bundle deals to increase booking value');
      recommendations.push('Personalized tour recommendations based on history');
      break;
      
    case 'POTENTIAL':
      recommendations.push('Follow up with personalized offers');
      recommendations.push('Provide exceptional service to increase retention');
      recommendations.push('Cross-sell complementary destinations');
      break;
      
    case 'AT_RISK':
      recommendations.push('Reach out with win-back campaign');
      recommendations.push('Survey for feedback on past experiences');
      recommendations.push('Offer special discount to re-engage');
      break;
      
    case 'NEW':
      recommendations.push('Send welcome sequence with company highlights');
      recommendations.push('Ensure smooth first experience');
      recommendations.push('Follow up after trip for feedback');
      break;
      
    case 'DORMANT':
      recommendations.push('Re-engagement campaign with new offerings');
      recommendations.push('Limited-time special offer');
      recommendations.push('Update contact preferences');
      break;
  }

  // Add destination-based recommendations
  const destinations = [...new Set(history.map(h => h.tourCode.split('-')[0]))];
  if (destinations.length > 0) {
    recommendations.push(`Consider promoting similar destinations to: ${destinations.join(', ')}`);
  }

  return recommendations;
};

// Calculate CLV for all customers (for overview/ranking)
export const calculateAllCustomersCLV = (): CLVAnalysisResult[] => {
  const customers = queryAll<{ customerName: string }>(`
    SELECT DISTINCT customer_name as customerName 
    FROM quotations 
    WHERE customer_name != '' AND status IN ('CONFIRMED', 'COMPLETED')
  `);

  return customers
    .map(c => {
      const history = getCustomerHistory(c.customerName);
      return calculateCLV(c.customerName, history);
    })
    .sort((a, b) => b.estimatedCLV - a.estimatedCLV);
};

// Calculate aggregate CLV metrics
export const getCLVSummary = () => {
  const allCLV = calculateAllCustomersCLV();
  
  if (allCLV.length === 0) {
    return {
      totalCustomers: 0,
      totalEstimatedCLV: 0,
      averageCLV: 0,
      segmentBreakdown: {},
      topCustomers: [],
    };
  }

  const totalEstimatedCLV = allCLV.reduce((sum, c) => sum + c.estimatedCLV, 0);
  const averageCLV = totalEstimatedCLV / allCLV.length;

  // Segment breakdown
  const segmentBreakdown: Record<CustomerSegment, number> = {
    CHAMPION: 0,
    LOYAL: 0,
    POTENTIAL: 0,
    AT_RISK: 0,
    NEW: 0,
    DORMANT: 0,
  };
  
  allCLV.forEach(c => {
    segmentBreakdown[c.segment]++;
  });

  return {
    totalCustomers: allCLV.length,
    totalEstimatedCLV,
    averageCLV,
    segmentBreakdown,
    topCustomers: allCLV.slice(0, 10),
  };
};
