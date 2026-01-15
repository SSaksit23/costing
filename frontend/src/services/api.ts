import type {
  ApiResponse,
  TourPackage,
  TourDetails,
  ExchangeRate,
  Quotation,
  DashboardStats,
  CalculationResponse,
  CLVAnalysisResult,
  CLVSummary,
  ForecastResult,
  ForecastSummary,
  RevenueForecast,
  CostTrendAnalysis,
  ProfitabilityForecast,
  ExchangeRateImpact,
} from '../types';

const API_BASE = '/api';

async function fetchApi<T>(endpoint: string, options?: RequestInit): Promise<ApiResponse<T>> {
  try {
    const response = await fetch(`${API_BASE}${endpoint}`, {
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
      ...options,
    });
    
    const data = await response.json();
    return data;
  } catch (error) {
    console.error(`API Error [${endpoint}]:`, error);
    return { success: false, error: 'Network error' };
  }
}

// ============================================
// Dashboard
// ============================================

export async function getStats(): Promise<ApiResponse<DashboardStats>> {
  return fetchApi('/stats');
}

// ============================================
// Tours
// ============================================

export async function getTours(): Promise<ApiResponse<TourPackage[]>> {
  return fetchApi('/tours');
}

export async function getTour(id: string): Promise<ApiResponse<TourDetails>> {
  return fetchApi(`/tours/${id}`);
}

export async function createTour(data: Partial<TourPackage> & {
  costComponents?: Array<{
    type: string;
    name: string;
    nameEn: string;
    amount: number;
    currency: string;
    isPerPerson: boolean;
    isPerDay: boolean;
    notes: string;
  }>;
  commissionRules?: Array<{
    type: string;
    name: string;
    amount: number;
    percentage: number;
    isPercentage: boolean;
    isActive: boolean;
  }>;
}): Promise<ApiResponse<{ id: string }>> {
  return fetchApi('/tours', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateTour(id: string, data: Partial<TourPackage>): Promise<ApiResponse<{ id: string }>> {
  return fetchApi(`/tours/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteTour(id: string): Promise<ApiResponse<void>> {
  return fetchApi(`/tours/${id}`, {
    method: 'DELETE',
  });
}

// ============================================
// Quotations
// ============================================

export async function calculateQuotation(data: {
  tourId: string;
  exchangeRate?: number;
  sellingPrices: Record<string, number>;
}): Promise<ApiResponse<CalculationResponse>> {
  return fetchApi('/quotations/calculate', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function saveQuotation(data: {
  tourId: string;
  customerName?: string;
  agentName?: string;
  exchangeRate?: number;
  sellingPrices: Record<string, number>;
  notes?: string;
}): Promise<ApiResponse<{ id: string; results: unknown[] }>> {
  return fetchApi('/quotations', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getQuotations(): Promise<ApiResponse<Quotation[]>> {
  return fetchApi('/quotations');
}

export async function getQuotation(id: string): Promise<ApiResponse<{
  quotation: Quotation;
  lineItems: unknown[];
}>> {
  return fetchApi(`/quotations/${id}`);
}

export async function deleteQuotation(id: string): Promise<ApiResponse<void>> {
  return fetchApi(`/quotations/${id}`, {
    method: 'DELETE',
  });
}

// ============================================
// Exchange Rates
// ============================================

export async function getExchangeRate(): Promise<ApiResponse<ExchangeRate>> {
  return fetchApi('/exchange-rates');
}

export async function getExchangeRateHistory(): Promise<ApiResponse<ExchangeRate[]>> {
  return fetchApi('/exchange-rates/history');
}

export async function updateExchangeRate(data: {
  rate: number;
  effectiveDate?: string;
}): Promise<ApiResponse<ExchangeRate>> {
  return fetchApi('/exchange-rates', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

// ExchangeRate-API Integration
export async function fetchLiveExchangeRate(): Promise<ApiResponse<{
  fromCurrency: string;
  toCurrency: string;
  rate: number;
  lastUpdate: string;
  nextUpdate: string;
  source: string;
  fetchedAt: string;
}>> {
  return fetchApi('/exchange-rates/live');
}

export async function syncExchangeRate(): Promise<ApiResponse<{
  id: string;
  fromCurrency: string;
  toCurrency: string;
  rate: number;
  effectiveDate: string;
  lastUpdate: string;
  nextUpdate: string;
  source: string;
  action: string;
  syncedAt: string;
}>> {
  return fetchApi('/exchange-rates/sync', {
    method: 'POST',
  });
}

export async function fetchMultipleCurrencyRates(
  currencies: string[] = ['THB', 'USD', 'EUR', 'JPY']
): Promise<ApiResponse<{
  baseCurrency: string;
  rates: Record<string, number>;
  lastUpdate: string;
  source: string;
  fetchedAt: string;
}>> {
  return fetchApi(`/exchange-rates/live/multi?currencies=${currencies.join(',')}`);
}

// ============================================
// CLV Analysis
// ============================================

export async function getCLVSummary(): Promise<ApiResponse<CLVSummary>> {
  return fetchApi('/clv/summary');
}

export async function getAllCustomersCLV(limit?: number): Promise<ApiResponse<{
  total: number;
  customers: Array<{
    customerName: string;
    totalBookings: number;
    totalRevenue: number;
    totalProfit: number;
    estimatedCLV: number;
    segment: string;
    averageBookingValue: number;
    purchaseFrequency: number;
  }>;
}>> {
  const query = limit ? `?limit=${limit}` : '';
  return fetchApi(`/clv/customers${query}`);
}

export async function getCustomerCLV(
  customerName: string,
  params?: { discountRate?: number; customerLifespan?: number }
): Promise<ApiResponse<CLVAnalysisResult>> {
  const query = new URLSearchParams();
  if (params?.discountRate) query.set('discountRate', params.discountRate.toString());
  if (params?.customerLifespan) query.set('customerLifespan', params.customerLifespan.toString());
  const queryStr = query.toString() ? `?${query.toString()}` : '';
  return fetchApi(`/clv/customer/${encodeURIComponent(customerName)}${queryStr}`);
}

export async function getAgentCLV(agentName: string): Promise<ApiResponse<{
  agentName: string;
  totalCustomers: number;
  totalCLV: number;
  averageCLV: number;
  segmentDistribution: Record<string, number>;
  customers: Array<{
    customerName: string;
    totalBookings: number;
    totalProfit: number;
    estimatedCLV: number;
    segment: string;
  }>;
}>> {
  return fetchApi(`/clv/agent/${encodeURIComponent(agentName)}`);
}

export async function getCLVSegments(): Promise<ApiResponse<Array<{
  segment: string;
  count: number;
  totalCLV: number;
  averageCLV: number;
  percentage: number;
  topCustomers: Array<{
    customerName: string;
    estimatedCLV: number;
    totalBookings: number;
  }>;
}>>> {
  return fetchApi('/clv/segments');
}

// ============================================
// Forecasting
// ============================================

export async function getCompleteForecast(periods: number = 6): Promise<ApiResponse<ForecastResult>> {
  return fetchApi(`/forecasting?periods=${periods}`);
}

export async function getForecastSummary(): Promise<ApiResponse<ForecastSummary>> {
  return fetchApi('/forecasting/summary');
}

export async function getRevenueForecast(periods: number = 6): Promise<ApiResponse<RevenueForecast>> {
  return fetchApi(`/forecasting/revenue?periods=${periods}`);
}

export async function getCostTrendAnalysis(periods: number = 6): Promise<ApiResponse<CostTrendAnalysis>> {
  return fetchApi(`/forecasting/costs?periods=${periods}`);
}

export async function getProfitabilityForecast(periods: number = 6): Promise<ApiResponse<ProfitabilityForecast>> {
  return fetchApi(`/forecasting/profitability?periods=${periods}`);
}

export async function getExchangeRateImpact(): Promise<ApiResponse<ExchangeRateImpact>> {
  return fetchApi('/forecasting/exchange-rate-impact');
}

export async function runForecastSimulation(params: {
  exchangeRate?: number;
  forecastPeriods?: number;
  growthScenario?: 'conservative' | 'moderate' | 'optimistic';
}): Promise<ApiResponse<ForecastResult & { scenario: string }>> {
  return fetchApi('/forecasting/simulate', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}
