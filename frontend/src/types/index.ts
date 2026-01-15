// ============================================
// Tour Costing Frontend Types
// ============================================

export interface TourPackage {
  id: string;
  code: string;
  name: string;
  destination: string;
  airportCode: string;
  airline: string;
  landOperator: string;
  duration: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CostComponent {
  id: string;
  tourId: string;
  type: CostComponentType;
  name: string;
  nameEn: string;
  amount: number;
  currency: 'THB' | 'RMB';
  isPerPerson: boolean;
  isPerDay: boolean;
  notes: string;
}

export type CostComponentType = 
  | 'AIR_TICKET'
  | 'LAND_PACKAGE'
  | 'ADVERTISING'
  | 'INSURANCE'
  | 'GUIDE_DRIVER_TIP'
  | 'OFFICE_EXPENSE'
  | 'TOUR_LEADER_TIP'
  | 'COMMISSION_OP_SALE'
  | 'VAT'
  | 'OTHER';

// Tour Leader Cost (Shared Cost)
export interface TourLeaderCost {
  id: string;
  tourId: string;
  type: TourLeaderCostType;
  name: string;
  nameEn: string;
  amount: number;
  currency: 'THB' | 'RMB';
  isPerDay: boolean;
  formula?: string;
  notes?: string;
}

export type TourLeaderCostType = 
  | 'AIR_TICKET'
  | 'INSURANCE'
  | 'SENDING_FEE'
  | 'ALLOWANCE'
  | 'TAXI'
  | 'SHOPPING'
  | 'OTHER';

// Ticket Penalty
export interface TicketPenalty {
  id: string;
  tourId: string;
  penaltyPerPax: number;
  currency: 'RMB' | 'THB';
  forfeitScenario: 'NONE' | 'PARTIAL' | 'FULL';
  description?: string;
}

export interface CommissionRule {
  id: string;
  tourId: string;
  type: 'QE' | 'SPECIAL' | 'AGENT' | 'SALE';
  name: string;
  amount: number;
  percentage: number;
  isPercentage: boolean;
  isActive: boolean;
}

export interface ExchangeRate {
  id: string;
  fromCurrency: string;
  toCurrency: string;
  rate: number;
  effectiveDate: string;
  createdAt: string;
}

export interface CalculationResult {
  paxTier: string;
  passengers: number;
  freeSlots: number;
  costs: {
    airTicket: number;
    land: number;
    advertising: number;
    insurance: number;
    guideDriverTip: number;
    officeExpense: number;
    tourLeaderTip: number;
    commissionOpSale: number;
    vat: number;
    penalty: number;
    other: number;
    tourLeaderShared: number;
    total: number;
    perPerson: number;
  };
  revenue: {
    sellingPrice: number;
    total: number;
  };
  commissions: {
    qe: number;
    special: number;
    agent: number;
    sale: number;
    total: number;
  };
  profit: {
    gross: number;
    net: number;
    margin: number;
  };
}

export interface Quotation {
  id: string;
  tourId: string;
  tourCode: string;
  tourName: string;
  customerName: string;
  agentName: string;
  exchangeRate: number;
  createdAt: string;
  expiresAt: string;
  status: string;
  notes: string;
}

export interface DashboardStats {
  totalTours: number;
  totalQuotations: number;
  currentExchangeRate: number;
  recentQuotations: Array<{
    id: string;
    tourCode: string;
    tourName: string;
    customerName: string;
    createdAt: string;
    bestProfit: number;
    bestMargin: number;
  }>;
}

export interface TourDetails {
  tour: TourPackage;
  costComponents: CostComponent[];
  tourLeaderCosts: TourLeaderCost[];
  commissionRules: CommissionRule[];
  ticketPenalty?: TicketPenalty;
}

export interface CalculationResponse {
  tour: TourPackage;
  exchangeRate: number;
  results: CalculationResult[];
  breakEvenPrices: Record<string, number>;
  tourLeaderCosts: TourLeaderCost[];
  penaltyPerPax: number;
  summary: {
    costRange: string;
    recommendedTier: string;
  };
}

// CLV Analysis Types
export type CustomerSegment = 'CHAMPION' | 'LOYAL' | 'POTENTIAL' | 'AT_RISK' | 'NEW' | 'DORMANT';

export interface CLVProjection {
  year: number;
  expectedBookings: number;
  expectedRevenue: number;
  expectedProfit: number;
  discountedValue: number;
  cumulativeCLV: number;
}

export interface QuotationHistory {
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
}

export interface CLVAnalysisResult {
  customerName: string;
  totalBookings: number;
  totalRevenue: number;
  totalProfit: number;
  averageProfitPerBooking: number;
  averageBookingValue: number;
  purchaseFrequency: number;
  estimatedCLV: number;
  segment: CustomerSegment;
  projection: CLVProjection[];
  recommendations: string[];
  history?: QuotationHistory[];
}

export interface CLVSummary {
  totalCustomers: number;
  totalEstimatedCLV: number;
  averageCLV: number;
  segmentBreakdown: Record<CustomerSegment, number>;
  topCustomers: CLVAnalysisResult[];
}

// ============================================
// Forecasting Types
// ============================================

export interface ForecastDataPoint {
  period: string;
  value: number;
  confidence?: {
    low: number;
    high: number;
  };
}

export interface CostComponentForecast {
  name: string;
  nameEn: string;
  values: number[];
  trend: 'increasing' | 'decreasing' | 'stable';
  averageChange: number;
  forecast: number[];
}

export interface RevenueForecast {
  historicalData: { period: string; value: number }[];
  forecast: { period: string; value: number; confidence: { low: number; high: number } }[];
  summary: {
    averageRevenue: number;
    growthRate: number;
    projectedTotal: number;
    trend: 'increasing' | 'decreasing' | 'stable';
  };
}

export interface CostTrendAnalysis {
  historicalData: { period: string; totalCost: number }[];
  componentBreakdown: CostComponentForecast[];
  forecast: { period: string; value: number; confidence: { low: number; high: number } }[];
  summary: {
    averageCost: number;
    costGrowthRate: number;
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
    breakEvenPoint: number;
    trend: 'improving' | 'declining' | 'stable';
  };
}

export interface ExchangeRateImpact {
  currentRate: number;
  historicalRates: { period: string; rate: number }[];
  projectedRate: number;
  sensitivity: { rate: number; costImpact: number; profitImpact: number }[];
}

export interface ForecastResult {
  generatedAt: string;
  forecastPeriods: number;
  revenueForecast: RevenueForecast;
  costTrendAnalysis: CostTrendAnalysis;
  profitabilityForecast: ProfitabilityForecast;
  exchangeRateImpact: ExchangeRateImpact;
}

export interface ForecastSummary {
  generatedAt: string;
  currentExchangeRate: number;
  revenue: {
    averageMonthly: number;
    growthRate: number;
    projectedNextMonth: number;
    projected6Months: number;
    trend: 'increasing' | 'decreasing' | 'stable';
  };
  costs: {
    averageMonthly: number;
    growthRate: number;
    projectedNextMonth: number;
    projected6Months: number;
    trend: 'increasing' | 'decreasing' | 'stable';
    topDrivers: string[];
  };
  profitability: {
    averageMargin: number;
    projectedMargin: number;
    breakEvenPax: number;
    trend: 'improving' | 'declining' | 'stable';
  };
  exchangeRate: {
    current: number;
    projected: number;
    sensitivityRange: {
      min: { rate: number; costImpact: number; profitImpact: number };
      max: { rate: number; costImpact: number; profitImpact: number };
    };
  };
}

// API Response wrapper
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}
