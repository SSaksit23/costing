import { Router, Request, Response } from 'express';
import { queryAll, queryOne, execute } from '../db/database.js';
import { v4 as uuidv4 } from 'uuid';
import { fetchRMBtoTHBRate, fetchMultipleRates } from '../services/exchangeRateApi.js';

const router = Router();

// ============================================
// GET /api/exchange-rates - Get current rate
// ============================================
router.get('/', (req: Request, res: Response) => {
  try {
    // Try with source column first, fallback without it
    let rate;
    try {
      rate = queryOne(`
        SELECT 
          id, from_currency as fromCurrency, to_currency as toCurrency,
          rate, effective_date as effectiveDate, source,
          created_at as createdAt, updated_at as updatedAt
        FROM exchange_rates
        WHERE from_currency = 'RMB' AND to_currency = 'THB'
        ORDER BY effective_date DESC
        LIMIT 1
      `);
    } catch {
      // Fallback without source column for older schemas
      rate = queryOne(`
        SELECT 
          id, from_currency as fromCurrency, to_currency as toCurrency,
          rate, effective_date as effectiveDate, 'Manual' as source,
          created_at as createdAt, updated_at as updatedAt
        FROM exchange_rates
        WHERE from_currency = 'RMB' AND to_currency = 'THB'
        ORDER BY effective_date DESC
        LIMIT 1
      `);
    }
    
    res.json({ success: true, data: rate });
  } catch (error) {
    console.error('Error fetching exchange rate:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch exchange rate' });
  }
});

// ============================================
// GET /api/exchange-rates/history - Get rate history
// ============================================
router.get('/history', (req: Request, res: Response) => {
  try {
    const limit = parseInt(req.query.limit as string) || 30;
    
    let rates;
    try {
      rates = queryAll(`
        SELECT 
          id, from_currency as fromCurrency, to_currency as toCurrency,
          rate, effective_date as effectiveDate, source,
          created_at as createdAt
        FROM exchange_rates
        WHERE from_currency = 'RMB' AND to_currency = 'THB'
        ORDER BY effective_date DESC
        LIMIT ?
      `, [limit]);
    } catch {
      // Fallback without source column
      rates = queryAll(`
        SELECT 
          id, from_currency as fromCurrency, to_currency as toCurrency,
          rate, effective_date as effectiveDate, 'Manual' as source,
          created_at as createdAt
        FROM exchange_rates
        WHERE from_currency = 'RMB' AND to_currency = 'THB'
        ORDER BY effective_date DESC
        LIMIT ?
      `, [limit]);
    }
    
    res.json({ success: true, data: rates });
  } catch (error) {
    console.error('Error fetching exchange rate history:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch exchange rate history' });
  }
});

// ============================================
// POST /api/exchange-rates - Update rate manually
// ============================================
router.post('/', (req: Request, res: Response) => {
  try {
    const { rate, effectiveDate } = req.body;
    
    if (!rate || rate <= 0) {
      return res.status(400).json({ success: false, error: 'Valid rate is required' });
    }
    
    const id = uuidv4();
    const now = new Date().toISOString();
    const dateStr = effectiveDate || now.split('T')[0];
    
    try {
      // Try with source column
      execute(`
        INSERT INTO exchange_rates (id, from_currency, to_currency, rate, effective_date, source, created_at, updated_at)
        VALUES (?, 'RMB', 'THB', ?, ?, 'Manual', ?, ?)
      `, [id, rate, dateStr, now, now]);
    } catch {
      // Fallback without source column
      execute(`
        INSERT INTO exchange_rates (id, from_currency, to_currency, rate, effective_date, created_at, updated_at)
        VALUES (?, 'RMB', 'THB', ?, ?, ?, ?)
      `, [id, rate, dateStr, now, now]);
    }
    
    res.status(201).json({
      success: true,
      data: {
        id,
        fromCurrency: 'RMB',
        toCurrency: 'THB',
        rate,
        effectiveDate: dateStr,
        source: 'Manual',
      },
    });
  } catch (error) {
    console.error('Error updating exchange rate:', error);
    res.status(500).json({ success: false, error: 'Failed to update exchange rate' });
  }
});

// ============================================
// GET /api/exchange-rates/live - Fetch live rate from ExchangeRate-API (preview)
// ============================================
router.get('/live', async (req: Request, res: Response) => {
  try {
    console.log('🔄 Fetching live exchange rate from ExchangeRate-API...');
    const result = await fetchRMBtoTHBRate();
    
    if (!result.success || !result.rate) {
      return res.status(502).json({
        success: false,
        error: result.error || 'Failed to fetch rate from ExchangeRate-API',
      });
    }
    
    res.json({
      success: true,
      data: {
        fromCurrency: 'RMB',
        toCurrency: 'THB',
        rate: result.rate,
        lastUpdate: result.lastUpdate,
        nextUpdate: result.nextUpdate,
        source: result.source,
        fetchedAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('Error fetching live exchange rate:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch live exchange rate' });
  }
});

// ============================================
// POST /api/exchange-rates/sync - Fetch from API and save to database
// ============================================
router.post('/sync', async (req: Request, res: Response) => {
  try {
    console.log('🔄 Syncing exchange rate from ExchangeRate-API...');
    const result = await fetchRMBtoTHBRate();
    
    if (!result.success || !result.rate) {
      return res.status(502).json({
        success: false,
        error: result.error || 'Failed to fetch rate from ExchangeRate-API',
      });
    }
    
    const id = uuidv4();
    const now = new Date().toISOString();
    const dateStr = now.split('T')[0];
    
    // Check if we already have a rate from ExchangeRate-API for today
    let existing: { id: string } | undefined;
    try {
      existing = queryOne<{ id: string }>(`
        SELECT id FROM exchange_rates
        WHERE from_currency = 'RMB' AND to_currency = 'THB' 
        AND effective_date = ? AND source = 'ExchangeRate-API'
      `, [dateStr]);
    } catch {
      existing = undefined;
    }
    
    if (existing) {
      // Update existing record
      execute(`
        UPDATE exchange_rates 
        SET rate = ?, updated_at = ?
        WHERE id = ?
      `, [result.rate, now, existing.id]);
      
      console.log(`✅ Updated existing rate for ${dateStr}: ${result.rate} THB`);
    } else {
      // Insert new record
      try {
        execute(`
          INSERT INTO exchange_rates (id, from_currency, to_currency, rate, effective_date, source, created_at, updated_at)
          VALUES (?, 'RMB', 'THB', ?, ?, 'ExchangeRate-API', ?, ?)
        `, [id, result.rate, dateStr, now, now]);
      } catch {
        execute(`
          INSERT INTO exchange_rates (id, from_currency, to_currency, rate, effective_date, created_at, updated_at)
          VALUES (?, 'RMB', 'THB', ?, ?, ?, ?)
        `, [id, result.rate, dateStr, now, now]);
      }
      
      console.log(`✅ Saved new rate for ${dateStr}: ${result.rate} THB`);
    }
    
    res.json({
      success: true,
      data: {
        id: existing?.id || id,
        fromCurrency: 'RMB',
        toCurrency: 'THB',
        rate: result.rate,
        effectiveDate: dateStr,
        lastUpdate: result.lastUpdate,
        nextUpdate: result.nextUpdate,
        source: result.source,
        action: existing ? 'updated' : 'created',
        syncedAt: now,
      },
    });
  } catch (error) {
    console.error('Error syncing exchange rate:', error);
    res.status(500).json({ success: false, error: 'Failed to sync exchange rate' });
  }
});

// ============================================
// GET /api/exchange-rates/live/multi - Fetch multiple currency rates
// ============================================
router.get('/live/multi', async (req: Request, res: Response) => {
  try {
    const currencies = (req.query.currencies as string)?.split(',') || ['THB', 'USD', 'EUR', 'JPY', 'GBP'];
    
    console.log(`🔄 Fetching multiple exchange rates from ExchangeRate-API...`);
    const result = await fetchMultipleRates('CNY', currencies);
    
    if (!result.success) {
      return res.status(502).json({
        success: false,
        error: result.error || 'Failed to fetch rates',
      });
    }
    
    res.json({
      success: true,
      data: {
        baseCurrency: result.baseCurrency,
        rates: result.rates,
        lastUpdate: result.lastUpdate,
        source: result.source,
        fetchedAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('Error fetching multiple exchange rates:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch exchange rates' });
  }
});

export default router;
