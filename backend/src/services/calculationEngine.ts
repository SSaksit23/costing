// ============================================
// Tour Costing Calculation Engine
// Replicates Excel calculation logic
// ============================================

import type {
  TourPackage,
  CostComponent,
  TourLeaderCost,
  CommissionRule,
  PaxTier,
  CalculationResult,
  CostComponentType,
  TourLeaderCostType,
  ForfeitScenario,
} from '../types/index.js';

export interface CalculationInput {
  tour: TourPackage;
  costComponents: CostComponent[];
  tourLeaderCosts: TourLeaderCost[];
  commissionRules: CommissionRule[];
  exchangeRate: number;       // RMB to THB
  paxTier: PaxTier;
  sellingPricePerPerson: number;
  penaltyPerPax?: number;     // Penalty in RMB per PAX
}

/**
 * Main calculation function that processes tour costs for a specific pax tier
 */
export function calculateQuotation(input: CalculationInput): CalculationResult {
  const { 
    tour, 
    costComponents, 
    tourLeaderCosts, 
    commissionRules, 
    exchangeRate, 
    paxTier, 
    sellingPricePerPerson,
    penaltyPerPax = 0,
  } = input;
  
  const totalPeople = paxTier.passengers + paxTier.freeSlots;
  
  // ============================================
  // TOUR LEADER COST CALCULATIONS (Shared costs)
  // ============================================
  
  const tourLeaderBreakdown = calculateTourLeaderCosts(
    tourLeaderCosts,
    tour.duration,
    exchangeRate
  );
  
  // Tour leader costs are spread across paying passengers only
  const tourLeaderPerPerson = tourLeaderBreakdown.total / paxTier.passengers;
  
  // ============================================
  // CLIENT COST CALCULATIONS
  // ============================================
  
  // Calculate each cost component
  const costs = {
    airTicket: calculateCostByType(costComponents, 'AIR_TICKET', exchangeRate, tour.duration, totalPeople, paxTier.passengers),
    land: calculateCostByType(costComponents, 'LAND_PACKAGE', exchangeRate, tour.duration, totalPeople, paxTier.passengers),
    advertising: calculateCostByType(costComponents, 'ADVERTISING', exchangeRate, tour.duration, totalPeople, paxTier.passengers),
    insurance: calculateCostByType(costComponents, 'INSURANCE', exchangeRate, tour.duration, totalPeople, paxTier.passengers),
    guideDriverTip: calculateCostByType(costComponents, 'GUIDE_DRIVER_TIP', exchangeRate, tour.duration, totalPeople, paxTier.passengers),
    officeExpense: calculateCostByType(costComponents, 'OFFICE_EXPENSE', exchangeRate, tour.duration, totalPeople, paxTier.passengers),
    tourLeaderTip: calculateCostByType(costComponents, 'TOUR_LEADER_TIP', exchangeRate, tour.duration, totalPeople, paxTier.passengers),
    commissionOpSale: calculateCostByType(costComponents, 'COMMISSION_OP_SALE', exchangeRate, tour.duration, totalPeople, paxTier.passengers),
    vat: 0, // Calculated after subtotal
    penalty: penaltyPerPax * exchangeRate * paxTier.passengers, // Penalty for all passengers
    other: calculateCostByType(costComponents, 'OTHER', exchangeRate, tour.duration, totalPeople, paxTier.passengers),
    tourLeaderShared: tourLeaderBreakdown.total,
    total: 0,
    perPerson: 0,
  };
  
  // Calculate subtotal before VAT (รวม (1) in Excel)
  const subtotal = costs.airTicket + costs.land + costs.advertising + costs.insurance +
                   costs.guideDriverTip + costs.officeExpense + costs.tourLeaderTip +
                   costs.commissionOpSale + costs.other + costs.tourLeaderShared;
  
  // Calculate VAT
  const vatComponent = costComponents.find(c => c.type === 'VAT');
  if (vatComponent) {
    const vatPercentage = vatComponent.amount; // e.g., 4 for 4%
    costs.vat = subtotal * (vatPercentage / 100);
  }
  
  // Calculate totals (รวมจ่าย in Excel)
  costs.total = subtotal + costs.vat + costs.penalty;
  costs.perPerson = costs.total / paxTier.passengers;
  
  // ============================================
  // REVENUE CALCULATIONS (รายรับ)
  // ============================================
  
  const revenue = {
    sellingPrice: sellingPricePerPerson,
    total: sellingPricePerPerson * paxTier.passengers,
  };
  
  // ============================================
  // COMMISSION CALCULATIONS (รวม (2))
  // ============================================
  
  const commissions = {
    qe: calculateCommission(commissionRules, 'QE', paxTier.passengers, sellingPricePerPerson),
    special: calculateCommission(commissionRules, 'SPECIAL', paxTier.passengers, sellingPricePerPerson),
    agent: calculateCommission(commissionRules, 'AGENT', paxTier.passengers, sellingPricePerPerson),
    sale: calculateCommission(commissionRules, 'SALE', paxTier.passengers, sellingPricePerPerson),
    total: 0,
  };
  commissions.total = commissions.qe + commissions.special + commissions.agent + commissions.sale;
  
  // ============================================
  // PROFIT CALCULATIONS (กำไร)
  // ============================================
  
  // รายจ่าย = Total costs (costs.total)
  // รายรับ = Total revenue (revenue.total)
  // กำไร = รายรับ - รายจ่าย - commissions
  
  const grossProfit = revenue.total - costs.total;
  const netProfit = grossProfit - commissions.total;
  const profitMargin = revenue.total > 0 ? (netProfit / revenue.total) * 100 : 0;
  
  const profit = {
    gross: Math.round(grossProfit * 100) / 100,
    net: Math.round(netProfit * 100) / 100,
    margin: Math.round(profitMargin * 100) / 100,
  };
  
  return {
    paxTier: paxTier.label,
    passengers: paxTier.passengers,
    freeSlots: paxTier.freeSlots,
    costs: roundCosts(costs),
    tourLeaderBreakdown: {
      ...tourLeaderBreakdown,
      perPerson: Math.round(tourLeaderPerPerson * 100) / 100,
    },
    revenue,
    commissions: roundCommissions(commissions),
    profit,
  };
}

/**
 * Calculate Tour Leader costs (shared costs)
 */
function calculateTourLeaderCosts(
  tourLeaderCosts: TourLeaderCost[],
  duration: number,
  exchangeRate: number
): CalculationResult['tourLeaderBreakdown'] {
  const breakdown = {
    airTicket: 0,
    insurance: 0,
    sendingFee: 0,
    allowance: 0,
    taxi: 0,
    shopping: 0,
    other: 0,
    total: 0,
    perPerson: 0,
  };
  
  for (const cost of tourLeaderCosts) {
    let amount = cost.amount;
    
    // Convert currency if RMB
    if (cost.currency === 'RMB') {
      amount = amount * exchangeRate;
    }
    
    // Apply per-day multiplier
    if (cost.isPerDay) {
      amount = amount * duration;
    }
    
    // Assign to correct breakdown category
    switch (cost.type) {
      case 'TL_AIR_TICKET':
        breakdown.airTicket += amount;
        break;
      case 'TL_INSURANCE':
        breakdown.insurance += amount;
        break;
      case 'TL_SENDING_FEE':
        breakdown.sendingFee += amount;
        break;
      case 'TL_ALLOWANCE':
        breakdown.allowance += amount;
        break;
      case 'TL_TAXI':
        breakdown.taxi += amount;
        break;
      case 'TL_SHOPPING':
        breakdown.shopping += amount;
        break;
      default:
        breakdown.other += amount;
    }
  }
  
  breakdown.total = breakdown.airTicket + breakdown.insurance + breakdown.sendingFee +
                    breakdown.allowance + breakdown.taxi + breakdown.shopping + breakdown.other;
  
  return {
    airTicket: Math.round(breakdown.airTicket * 100) / 100,
    insurance: Math.round(breakdown.insurance * 100) / 100,
    sendingFee: Math.round(breakdown.sendingFee * 100) / 100,
    allowance: Math.round(breakdown.allowance * 100) / 100,
    taxi: Math.round(breakdown.taxi * 100) / 100,
    shopping: Math.round(breakdown.shopping * 100) / 100,
    other: Math.round(breakdown.other * 100) / 100,
    total: Math.round(breakdown.total * 100) / 100,
    perPerson: 0,
  };
}

/**
 * Calculate cost for a specific component type
 */
function calculateCostByType(
  components: CostComponent[],
  type: CostComponentType,
  exchangeRate: number,
  duration: number,
  totalPeople: number,
  payingPassengers: number
): number {
  const matchingComponents = components.filter(c => c.type === type);
  
  let total = 0;
  
  for (const component of matchingComponents) {
    let amount = component.amount;
    
    // Convert currency if RMB
    if (component.currency === 'RMB') {
      amount = amount * exchangeRate;
    }
    
    // Apply multipliers based on flags
    if (component.isPerPerson && component.isPerDay) {
      // Per person per day (e.g., tips)
      total += amount * totalPeople * duration;
    } else if (component.isPerPerson) {
      // Per person only (e.g., air ticket, land package)
      total += amount * totalPeople;
    } else if (component.isPerDay) {
      // Per day only (fixed daily cost for group)
      total += amount * duration;
    } else {
      // Fixed cost (e.g., office expenses)
      total += amount;
    }
  }
  
  return total;
}

/**
 * Calculate commission based on rules
 */
function calculateCommission(
  rules: CommissionRule[],
  type: 'QE' | 'SPECIAL' | 'AGENT' | 'SALE',
  passengers: number,
  sellingPrice: number
): number {
  const rule = rules.find(r => r.type === type && r.isActive);
  
  if (!rule) return 0;
  
  if (rule.isPercentage) {
    return (sellingPrice * passengers) * (rule.percentage / 100);
  } else {
    return rule.amount * passengers;
  }
}

/**
 * Round all cost values to 2 decimal places
 */
function roundCosts(costs: CalculationResult['costs']): CalculationResult['costs'] {
  return {
    airTicket: Math.round(costs.airTicket * 100) / 100,
    land: Math.round(costs.land * 100) / 100,
    advertising: Math.round(costs.advertising * 100) / 100,
    insurance: Math.round(costs.insurance * 100) / 100,
    guideDriverTip: Math.round(costs.guideDriverTip * 100) / 100,
    officeExpense: Math.round(costs.officeExpense * 100) / 100,
    tourLeaderTip: Math.round(costs.tourLeaderTip * 100) / 100,
    commissionOpSale: Math.round(costs.commissionOpSale * 100) / 100,
    vat: Math.round(costs.vat * 100) / 100,
    penalty: Math.round(costs.penalty * 100) / 100,
    other: Math.round(costs.other * 100) / 100,
    tourLeaderShared: Math.round(costs.tourLeaderShared * 100) / 100,
    total: Math.round(costs.total * 100) / 100,
    perPerson: Math.round(costs.perPerson * 100) / 100,
  };
}

/**
 * Round all commission values to 2 decimal places
 */
function roundCommissions(commissions: CalculationResult['commissions']): CalculationResult['commissions'] {
  return {
    qe: Math.round(commissions.qe * 100) / 100,
    special: Math.round(commissions.special * 100) / 100,
    agent: Math.round(commissions.agent * 100) / 100,
    sale: Math.round(commissions.sale * 100) / 100,
    total: Math.round(commissions.total * 100) / 100,
  };
}

/**
 * Calculate all pax tiers at once
 */
export function calculateAllTiers(
  tour: TourPackage,
  costComponents: CostComponent[],
  tourLeaderCosts: TourLeaderCost[],
  commissionRules: CommissionRule[],
  exchangeRate: number,
  sellingPrices: Record<string, number>,
  penaltyPerPax: number = 0
): CalculationResult[] {
  const paxTiers: PaxTier[] = [
    { passengers: 10, freeSlots: 1, label: '10+1' },
    { passengers: 15, freeSlots: 1, label: '15+1' },
    { passengers: 20, freeSlots: 1, label: '20+1' },
    { passengers: 25, freeSlots: 1, label: '25+1' },
  ];
  
  return paxTiers.map(tier => calculateQuotation({
    tour,
    costComponents,
    tourLeaderCosts,
    commissionRules,
    exchangeRate,
    paxTier: tier,
    sellingPricePerPerson: sellingPrices[tier.label] || 0,
    penaltyPerPax,
  }));
}

/**
 * Calculate break-even price for a given pax tier
 */
export function calculateBreakEvenPrice(
  tour: TourPackage,
  costComponents: CostComponent[],
  tourLeaderCosts: TourLeaderCost[],
  commissionRules: CommissionRule[],
  exchangeRate: number,
  paxTier: PaxTier,
  penaltyPerPax: number = 0
): number {
  // Calculate with zero selling price to get base costs
  const testResult = calculateQuotation({
    tour,
    costComponents,
    tourLeaderCosts,
    commissionRules,
    exchangeRate,
    paxTier,
    sellingPricePerPerson: 0,
    penaltyPerPax,
  });
  
  // Cost per person + average commission per person = break-even
  const totalCommissionRules = commissionRules.filter(r => r.isActive);
  let commissionPerPerson = 0;
  
  for (const rule of totalCommissionRules) {
    commissionPerPerson += rule.amount;
  }
  
  return testResult.costs.perPerson + commissionPerPerson;
}

/**
 * Generate price comparison table (สรุปรวมทั้งกรุ๊ป)
 * Shows different selling prices and their profit margins
 */
export function generatePriceComparisonTable(
  tour: TourPackage,
  costComponents: CostComponent[],
  tourLeaderCosts: TourLeaderCost[],
  commissionRules: CommissionRule[],
  exchangeRate: number,
  sellingPriceOptions: number[], // e.g., [10888, 11888, 12888, 13888, 14888, 15888]
  penaltyPerPax: number = 0
): Array<{
  sellingPrice: number;
  tiers: Record<string, { revenue: number; expenses: number; profit: number }>;
}> {
  const paxTiers: PaxTier[] = [
    { passengers: 10, freeSlots: 1, label: '10+1' },
    { passengers: 15, freeSlots: 1, label: '15+1' },
    { passengers: 20, freeSlots: 1, label: '20+1' },
    { passengers: 25, freeSlots: 1, label: '25+1' },
  ];
  
  return sellingPriceOptions.map(price => {
    const tiers: Record<string, { revenue: number; expenses: number; profit: number }> = {};
    
    for (const tier of paxTiers) {
      const result = calculateQuotation({
        tour,
        costComponents,
        tourLeaderCosts,
        commissionRules,
        exchangeRate,
        paxTier: tier,
        sellingPricePerPerson: price,
        penaltyPerPax,
      });
      
      tiers[tier.label] = {
        revenue: result.revenue.total,
        expenses: result.costs.total,
        profit: result.profit.net,
      };
    }
    
    return { sellingPrice: price, tiers };
  });
}
