import { Router, Request, Response } from 'express';
import { queryAll, queryOne, execute } from '../db/database.js';
import { v4 as uuidv4 } from 'uuid';
import { calculateAllTiers, calculateBreakEvenPrice, generatePriceComparisonTable } from '../services/calculationEngine.js';
import type { TourPackage, CostComponent, TourLeaderCost, CommissionRule } from '../types/index.js';

const router = Router();

// ============================================
// POST /api/quotations/calculate - Calculate quotation (preview)
// ============================================
router.post('/calculate', (req: Request, res: Response) => {
  try {
    const { tourId, exchangeRate, sellingPrices } = req.body;
    
    if (!tourId) {
      return res.status(400).json({ success: false, error: 'Tour ID is required' });
    }
    
    // Get tour details
    const tour = queryOne<TourPackage>(`
      SELECT 
        id, code, name, destination, airport_code as airportCode, 
        airline, land_operator as landOperator, duration, 
        is_active as isActive, created_at as createdAt, updated_at as updatedAt
      FROM tour_packages
      WHERE id = ?
    `, [tourId]);
    
    if (!tour) {
      return res.status(404).json({ success: false, error: 'Tour not found' });
    }
    
    // Get cost components
    const costComponents = queryAll<CostComponent>(`
      SELECT 
        id, tour_id as tourId, type, name, name_en as nameEn, 
        amount, currency, is_per_person as isPerPerson, 
        is_per_day as isPerDay, notes
      FROM cost_components
      WHERE tour_id = ?
    `, [tourId]);
    
    // Get tour leader costs (NEW)
    const tourLeaderCosts = queryAll<TourLeaderCost>(`
      SELECT 
        id, tour_id as tourId, type, name, name_en as nameEn, 
        amount, currency, is_per_day as isPerDay, formula, notes
      FROM tour_leader_costs
      WHERE tour_id = ?
    `, [tourId]);
    
    // Get commission rules
    const commissionRules = queryAll<CommissionRule>(`
      SELECT 
        id, tour_id as tourId, type, name, amount, percentage, 
        is_percentage as isPercentage, is_active as isActive
      FROM commission_rules
      WHERE tour_id = ?
    `, [tourId]);
    
    // Get ticket penalty
    const penalty = queryOne<{ penalty_per_pax: number; currency: string }>(`
      SELECT penalty_per_pax, currency FROM ticket_penalties WHERE tour_id = ?
    `, [tourId]);
    const penaltyPerPax = penalty?.penalty_per_pax || 0;
    
    // Get exchange rate (use provided or fetch current)
    let rate = exchangeRate;
    if (!rate) {
      const rateRecord = queryOne<{ rate: number }>(`
        SELECT rate FROM exchange_rates 
        WHERE from_currency = 'RMB' AND to_currency = 'THB'
        ORDER BY effective_date DESC LIMIT 1
      `);
      rate = rateRecord?.rate || 4.7;
    }
    
    // Use provided selling prices or default
    const prices = sellingPrices || {
      '10+1': 0,
      '15+1': 0,
      '20+1': 0,
      '25+1': 0,
    };
    
    // Calculate all tiers
    const results = calculateAllTiers(
      tour,
      costComponents.map(c => ({ ...c, isPerPerson: Boolean(c.isPerPerson), isPerDay: Boolean(c.isPerDay) })),
      tourLeaderCosts.map(c => ({ ...c, isPerDay: Boolean(c.isPerDay) })),
      commissionRules.map(r => ({ ...r, isPercentage: Boolean(r.isPercentage), isActive: Boolean(r.isActive) })),
      rate,
      prices,
      penaltyPerPax
    );
    
    // Calculate break-even prices for each tier
    const breakEvenPrices: Record<string, number> = {};
    const paxTiers = [
      { passengers: 10, freeSlots: 1, label: '10+1' },
      { passengers: 15, freeSlots: 1, label: '15+1' },
      { passengers: 20, freeSlots: 1, label: '20+1' },
      { passengers: 25, freeSlots: 1, label: '25+1' },
    ];
    
    for (const tier of paxTiers) {
      breakEvenPrices[tier.label] = calculateBreakEvenPrice(
        tour,
        costComponents.map(c => ({ ...c, isPerPerson: Boolean(c.isPerPerson), isPerDay: Boolean(c.isPerDay) })),
        tourLeaderCosts.map(c => ({ ...c, isPerDay: Boolean(c.isPerDay) })),
        commissionRules.map(r => ({ ...r, isPercentage: Boolean(r.isPercentage), isActive: Boolean(r.isActive) })),
        rate,
        tier,
        penaltyPerPax
      );
    }
    
    // Find recommended tier (highest profit margin with positive profit)
    const profitableTiers = results.filter(r => r.profit.net > 0);
    const recommendedTier = profitableTiers.length > 0
      ? profitableTiers.reduce((best, current) => 
          current.profit.margin > best.profit.margin ? current : best
        ).paxTier
      : 'N/A';
    
    res.json({
      success: true,
      data: {
        tour,
        exchangeRate: rate,
        results,
        breakEvenPrices,
        tourLeaderCosts: tourLeaderCosts.map(c => ({ ...c, isPerDay: Boolean(c.isPerDay) })),
        penaltyPerPax,
        summary: {
          costRange: `฿${Math.min(...results.map(r => r.costs.perPerson)).toLocaleString()} - ฿${Math.max(...results.map(r => r.costs.perPerson)).toLocaleString()}`,
          recommendedTier,
        },
      },
    });
  } catch (error) {
    console.error('Error calculating quotation:', error);
    res.status(500).json({ success: false, error: 'Failed to calculate quotation' });
  }
});

// ============================================
// POST /api/quotations/price-comparison - Generate price comparison table
// ============================================
router.post('/price-comparison', (req: Request, res: Response) => {
  try {
    const { tourId, exchangeRate, priceOptions } = req.body;
    
    if (!tourId || !priceOptions || !Array.isArray(priceOptions)) {
      return res.status(400).json({ success: false, error: 'Tour ID and price options are required' });
    }
    
    // Get tour details
    const tour = queryOne<TourPackage>(`
      SELECT id, code, name, destination, airport_code as airportCode, 
             airline, land_operator as landOperator, duration, 
             is_active as isActive, created_at as createdAt, updated_at as updatedAt
      FROM tour_packages WHERE id = ?
    `, [tourId]);
    
    if (!tour) {
      return res.status(404).json({ success: false, error: 'Tour not found' });
    }
    
    // Get all cost data
    const costComponents = queryAll<CostComponent>(`
      SELECT id, tour_id as tourId, type, name, name_en as nameEn, 
             amount, currency, is_per_person as isPerPerson, is_per_day as isPerDay, notes
      FROM cost_components WHERE tour_id = ?
    `, [tourId]);
    
    const tourLeaderCosts = queryAll<TourLeaderCost>(`
      SELECT id, tour_id as tourId, type, name, name_en as nameEn, 
             amount, currency, is_per_day as isPerDay, formula, notes
      FROM tour_leader_costs WHERE tour_id = ?
    `, [tourId]);
    
    const commissionRules = queryAll<CommissionRule>(`
      SELECT id, tour_id as tourId, type, name, amount, percentage, 
             is_percentage as isPercentage, is_active as isActive
      FROM commission_rules WHERE tour_id = ?
    `, [tourId]);
    
    const penalty = queryOne<{ penalty_per_pax: number }>(`
      SELECT penalty_per_pax FROM ticket_penalties WHERE tour_id = ?
    `, [tourId]);
    
    // Get exchange rate
    let rate = exchangeRate;
    if (!rate) {
      const rateRecord = queryOne<{ rate: number }>(`
        SELECT rate FROM exchange_rates 
        WHERE from_currency = 'RMB' AND to_currency = 'THB'
        ORDER BY effective_date DESC LIMIT 1
      `);
      rate = rateRecord?.rate || 4.7;
    }
    
    // Generate comparison table
    const comparison = generatePriceComparisonTable(
      tour,
      costComponents.map(c => ({ ...c, isPerPerson: Boolean(c.isPerPerson), isPerDay: Boolean(c.isPerDay) })),
      tourLeaderCosts.map(c => ({ ...c, isPerDay: Boolean(c.isPerDay) })),
      commissionRules.map(r => ({ ...r, isPercentage: Boolean(r.isPercentage), isActive: Boolean(r.isActive) })),
      rate,
      priceOptions,
      penalty?.penalty_per_pax || 0
    );
    
    res.json({ success: true, data: comparison });
  } catch (error) {
    console.error('Error generating price comparison:', error);
    res.status(500).json({ success: false, error: 'Failed to generate price comparison' });
  }
});

// ============================================
// POST /api/quotations - Save quotation
// ============================================
router.post('/', (req: Request, res: Response) => {
  try {
    const { tourId, customerName, agentName, exchangeRate, sellingPrices, notes } = req.body;
    
    if (!tourId || !sellingPrices) {
      return res.status(400).json({ success: false, error: 'Tour ID and selling prices are required' });
    }
    
    // Get tour details
    const tour = queryOne<{ id: string; code: string; name: string; duration: number }>(`
      SELECT id, code, name, duration FROM tour_packages WHERE id = ?
    `, [tourId]);
    
    if (!tour) {
      return res.status(404).json({ success: false, error: 'Tour not found' });
    }
    
    // Get cost components and tour leader costs
    const costComponents = queryAll<CostComponent>(`
      SELECT id, tour_id as tourId, type, name, name_en as nameEn, 
             amount, currency, is_per_person as isPerPerson, is_per_day as isPerDay, notes
      FROM cost_components WHERE tour_id = ?
    `, [tourId]);
    
    const tourLeaderCosts = queryAll<TourLeaderCost>(`
      SELECT id, tour_id as tourId, type, name, name_en as nameEn, 
             amount, currency, is_per_day as isPerDay, formula, notes
      FROM tour_leader_costs WHERE tour_id = ?
    `, [tourId]);
    
    const commissionRules = queryAll<CommissionRule>(`
      SELECT id, tour_id as tourId, type, name, amount, percentage, 
             is_percentage as isPercentage, is_active as isActive
      FROM commission_rules WHERE tour_id = ?
    `, [tourId]);
    
    const penalty = queryOne<{ penalty_per_pax: number }>(`
      SELECT penalty_per_pax FROM ticket_penalties WHERE tour_id = ?
    `, [tourId]);
    
    // Get exchange rate
    let rate = exchangeRate;
    if (!rate) {
      const rateRecord = queryOne<{ rate: number }>(`
        SELECT rate FROM exchange_rates 
        WHERE from_currency = 'RMB' AND to_currency = 'THB'
        ORDER BY effective_date DESC LIMIT 1
      `);
      rate = rateRecord?.rate || 4.7;
    }
    
    // Calculate all tiers
    const results = calculateAllTiers(
      { ...tour, destination: '', airportCode: '', airline: '', landOperator: '', isActive: true, createdAt: '', updatedAt: '' },
      costComponents.map(c => ({ ...c, isPerPerson: Boolean(c.isPerPerson), isPerDay: Boolean(c.isPerDay) })),
      tourLeaderCosts.map(c => ({ ...c, isPerDay: Boolean(c.isPerDay) })),
      commissionRules.map(r => ({ ...r, isPercentage: Boolean(r.isPercentage), isActive: Boolean(r.isActive) })),
      rate,
      sellingPrices,
      penalty?.penalty_per_pax || 0
    );
    
    const quotationId = uuidv4();
    const now = new Date().toISOString();
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    
    // Insert quotation
    execute(`
      INSERT INTO quotations (id, tour_id, tour_code, tour_name, customer_name, agent_name, exchange_rate, created_at, expires_at, status, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'DRAFT', ?)
    `, [quotationId, tourId, tour.code, tour.name, customerName || '', agentName || '', rate, now, expiresAt, notes || '']);
    
    // Insert line items
    for (const result of results) {
      execute(`
        INSERT INTO quotation_line_items (
          id, quotation_id, pax_tier, passengers, free_slots,
          air_ticket_cost, land_cost, advertising_cost, insurance_cost, guide_driver_tip,
          office_expense, tour_leader_tip, commission_op_sale, vat_amount, penalty_cost, other_costs,
          tour_leader_shared_cost, total_cost_per_person, total_cost, 
          selling_price_per_person, total_revenue,
          qe_commission, special_commission, agent_commission, sale_commission, total_commission,
          gross_profit, net_profit, profit_margin
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        uuidv4(),
        quotationId,
        result.paxTier,
        result.passengers,
        result.freeSlots,
        result.costs.airTicket,
        result.costs.land,
        result.costs.advertising,
        result.costs.insurance,
        result.costs.guideDriverTip,
        result.costs.officeExpense,
        result.costs.tourLeaderTip,
        result.costs.commissionOpSale,
        result.costs.vat,
        result.costs.penalty,
        result.costs.other,
        result.costs.tourLeaderShared,
        result.costs.perPerson,
        result.costs.total,
        result.revenue.sellingPrice,
        result.revenue.total,
        result.commissions.qe,
        result.commissions.special,
        result.commissions.agent,
        result.commissions.sale,
        result.commissions.total,
        result.profit.gross,
        result.profit.net,
        result.profit.margin
      ]);
    }
    
    res.status(201).json({
      success: true,
      data: { id: quotationId, results },
    });
  } catch (error) {
    console.error('Error saving quotation:', error);
    res.status(500).json({ success: false, error: 'Failed to save quotation' });
  }
});

// ============================================
// GET /api/quotations - List quotations
// ============================================
router.get('/', (req: Request, res: Response) => {
  try {
    const quotations = queryAll(`
      SELECT 
        id, tour_id as tourId, tour_code as tourCode, tour_name as tourName,
        customer_name as customerName, agent_name as agentName, exchange_rate as exchangeRate,
        created_at as createdAt, expires_at as expiresAt, status, notes
      FROM quotations
      ORDER BY created_at DESC
      LIMIT 100
    `);
    
    res.json({ success: true, data: quotations });
  } catch (error) {
    console.error('Error fetching quotations:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch quotations' });
  }
});

// ============================================
// GET /api/quotations/:id - Get quotation details
// ============================================
router.get('/:id', (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    const quotation = queryOne(`
      SELECT 
        id, tour_id as tourId, tour_code as tourCode, tour_name as tourName,
        customer_name as customerName, agent_name as agentName, exchange_rate as exchangeRate,
        created_at as createdAt, expires_at as expiresAt, status, notes
      FROM quotations
      WHERE id = ?
    `, [id]);
    
    if (!quotation) {
      return res.status(404).json({ success: false, error: 'Quotation not found' });
    }
    
    const lineItems = queryAll(`
      SELECT 
        id, quotation_id as quotationId, pax_tier as paxTier, passengers, free_slots as freeSlots,
        air_ticket_cost as airTicketCost, land_cost as landCost, advertising_cost as advertisingCost,
        insurance_cost as insuranceCost, guide_driver_tip as guideDriverTip, office_expense as officeExpense,
        tour_leader_tip as tourLeaderTip, commission_op_sale as commissionOpSale, vat_amount as vatAmount,
        penalty_cost as penaltyCost, other_costs as otherCosts, tour_leader_shared_cost as tourLeaderSharedCost,
        total_cost_per_person as totalCostPerPerson, total_cost as totalCost,
        selling_price_per_person as sellingPricePerPerson, total_revenue as totalRevenue,
        qe_commission as qeCommission, special_commission as specialCommission, agent_commission as agentCommission,
        sale_commission as saleCommission, total_commission as totalCommission,
        gross_profit as grossProfit, net_profit as netProfit, profit_margin as profitMargin
      FROM quotation_line_items
      WHERE quotation_id = ?
      ORDER BY passengers
    `, [id]);
    
    res.json({ success: true, data: { quotation, lineItems } });
  } catch (error) {
    console.error('Error fetching quotation:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch quotation' });
  }
});

// ============================================
// DELETE /api/quotations/:id - Delete quotation
// ============================================
router.delete('/:id', (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    execute('DELETE FROM quotation_line_items WHERE quotation_id = ?', [id]);
    execute('DELETE FROM quotations WHERE id = ?', [id]);
    
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting quotation:', error);
    res.status(500).json({ success: false, error: 'Failed to delete quotation' });
  }
});

export default router;
