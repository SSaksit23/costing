/**
 * ExchangeRate-API Service
 * https://www.exchangerate-api.com/
 * 
 * A reliable currency conversion API with high uptime
 */

// API Configuration
const API_KEY = '60b9f6293a0664d19957a65f';
const API_BASE_URL = `https://v6.exchangerate-api.com/v6/${API_KEY}`;

// Response interfaces
interface ExchangeRateAPIResponse {
  result: 'success' | 'error';
  documentation: string;
  terms_of_use: string;
  time_last_update_unix: number;
  time_last_update_utc: string;
  time_next_update_unix: number;
  time_next_update_utc: string;
  base_code: string;
  conversion_rates: Record<string, number>;
}

interface PairConversionResponse {
  result: 'success' | 'error';
  documentation: string;
  terms_of_use: string;
  time_last_update_unix: number;
  time_last_update_utc: string;
  time_next_update_unix: number;
  time_next_update_utc: string;
  base_code: string;
  target_code: string;
  conversion_rate: number;
}

interface ErrorResponse {
  result: 'error';
  'error-type': string;
}

/**
 * Fetch the latest exchange rates for a base currency
 */
export async function fetchLatestRates(baseCurrency: string = 'CNY'): Promise<{
  success: boolean;
  rates?: Record<string, number>;
  lastUpdate?: string;
  nextUpdate?: string;
  error?: string;
}> {
  try {
    const url = `${API_BASE_URL}/latest/${baseCurrency}`;
    console.log(`📡 Fetching exchange rates from ExchangeRate-API...`);
    console.log(`   URL: ${url}`);

    const response = await fetch(url);
    const data = await response.json() as ExchangeRateAPIResponse | ErrorResponse;

    if (data.result === 'error') {
      const errorData = data as ErrorResponse;
      console.error(`❌ ExchangeRate-API Error: ${errorData['error-type']}`);
      return {
        success: false,
        error: `API Error: ${errorData['error-type']}`,
      };
    }

    const successData = data as ExchangeRateAPIResponse;
    console.log(`✅ Exchange rates fetched successfully`);
    console.log(`   Last update: ${successData.time_last_update_utc}`);

    return {
      success: true,
      rates: successData.conversion_rates,
      lastUpdate: successData.time_last_update_utc,
      nextUpdate: successData.time_next_update_utc,
    };
  } catch (error) {
    console.error('❌ Error fetching exchange rates:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Fetch exchange rate for a specific currency pair
 */
export async function fetchPairRate(
  fromCurrency: string = 'CNY',
  toCurrency: string = 'THB'
): Promise<{
  success: boolean;
  rate?: number;
  fromCurrency: string;
  toCurrency: string;
  lastUpdate?: string;
  nextUpdate?: string;
  source: string;
  error?: string;
}> {
  try {
    const url = `${API_BASE_URL}/pair/${fromCurrency}/${toCurrency}`;
    console.log(`📡 Fetching ${fromCurrency}/${toCurrency} rate from ExchangeRate-API...`);

    const response = await fetch(url);
    const data = await response.json() as PairConversionResponse | ErrorResponse;

    if (data.result === 'error') {
      const errorData = data as ErrorResponse;
      console.error(`❌ ExchangeRate-API Error: ${errorData['error-type']}`);
      return {
        success: false,
        fromCurrency,
        toCurrency,
        source: 'ExchangeRate-API',
        error: `API Error: ${errorData['error-type']}`,
      };
    }

    const successData = data as PairConversionResponse;
    console.log(`✅ Rate fetched: 1 ${fromCurrency} = ${successData.conversion_rate} ${toCurrency}`);

    return {
      success: true,
      rate: successData.conversion_rate,
      fromCurrency: successData.base_code,
      toCurrency: successData.target_code,
      lastUpdate: successData.time_last_update_utc,
      nextUpdate: successData.time_next_update_utc,
      source: 'ExchangeRate-API',
    };
  } catch (error) {
    console.error('❌ Error fetching pair rate:', error);
    return {
      success: false,
      fromCurrency,
      toCurrency,
      source: 'ExchangeRate-API',
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Fetch RMB (CNY) to THB exchange rate
 */
export async function fetchRMBtoTHBRate(): Promise<{
  success: boolean;
  rate?: number;
  fromCurrency: string;
  toCurrency: string;
  lastUpdate?: string;
  nextUpdate?: string;
  source: string;
  error?: string;
}> {
  return fetchPairRate('CNY', 'THB');
}

/**
 * Fetch multiple currency rates from a base currency
 */
export async function fetchMultipleRates(
  baseCurrency: string = 'CNY',
  targetCurrencies: string[] = ['THB', 'USD', 'EUR', 'JPY', 'GBP']
): Promise<{
  success: boolean;
  baseCurrency: string;
  rates: Record<string, number>;
  lastUpdate?: string;
  source: string;
  error?: string;
}> {
  const result = await fetchLatestRates(baseCurrency);

  if (!result.success || !result.rates) {
    return {
      success: false,
      baseCurrency,
      rates: {},
      source: 'ExchangeRate-API',
      error: result.error,
    };
  }

  // Filter to only requested currencies
  const filteredRates: Record<string, number> = {};
  for (const currency of targetCurrencies) {
    if (result.rates[currency] !== undefined) {
      filteredRates[currency] = result.rates[currency];
    }
  }

  return {
    success: true,
    baseCurrency,
    rates: filteredRates,
    lastUpdate: result.lastUpdate,
    source: 'ExchangeRate-API',
  };
}
