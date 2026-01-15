// ============================================
// Tour Costing & Quotation System - Type Definitions
// ============================================

// Exchange Rate
export interface ExchangeRate {
  id: string;
  fromCurrency: string;
  toCurrency: string;
  rate: number;
  effectiveDate: string;
  createdAt: string;
  updatedAt: string;
}

// Tour Package
export interface TourPackage {
  id: string;
  code: string;              // e.g., "XIY-9C002"
  name: string;
  destination: string;       // e.g., "China - Xi'an"
  airportCode: string;       // e.g., "XIY"
  airline: string;           // e.g., "9C"
  landOperator: string;      // DMC name e.g., "พี่มิว"
  duration: number;          // Number of days
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// Cost Component Types - Main costs
export type CostComponentType = 
  | 'AIR_TICKET'           // ตั๋วเครื่องบิน (ตั๋ว + แลนด์)
  | 'LAND_PACKAGE'         // แลนด์
  | 'ADVERTISING'          // โฆษณา
  | 'INSURANCE'            // ประกัน
  | 'GUIDE_DRIVER_TIP'     // ทิปไกด์ + คนขับ
  | 'OFFICE_EXPENSE'       // ค่าใช้จ่ายออฟฟิส
  | 'TOUR_LEADER_TIP'      // ทิปหัวหน้าทัวร์
  | 'COMMISSION_OP_SALE'   // คอม OP + SALE
  | 'VAT'                  // VAT (4%)
  | 'PENALTY'              // Penalty per PAX (RMB)
  | 'OTHER';               // Other costs

// Tour Leader Cost Types - Shared costs (spread across passengers)
export type TourLeaderCostType =
  | 'TL_AIR_TICKET'        // ตั๋วเครื่องบิน (Tour Leader)
  | 'TL_INSURANCE'         // ประกัน
  | 'TL_SENDING_FEE'       // ส่งทัวร์
  | 'TL_ALLOWANCE'         // เบี้ยเลี้ยง (daily allowance)
  | 'TL_TAXI'              // แท็กซี่
  | 'TL_SHOPPING'          // ซื้อของ (shopping/gifts)
  | 'TL_OTHER';            // Other tour leader costs

// Cost Component
export interface CostComponent {
  id: string;
  tourId: string;
  type: CostComponentType;
  name: string;             // Thai name
  nameEn: string;           // English name
  amount: number;           // Amount in original currency
  currency: 'THB' | 'RMB';  // Currency
  isPerPerson: boolean;     // Whether cost is per person
  isPerDay: boolean;        // Whether cost is per day
  notes: string;
  createdAt: string;
  updatedAt: string;
}

// Tour Leader Cost Component (shared costs)
export interface TourLeaderCost {
  id: string;
  tourId: string;
  type: TourLeaderCostType;
  name: string;
  nameEn: string;
  amount: number;
  currency: 'THB' | 'RMB';
  isPerDay: boolean;        // e.g., allowance is per day
  formula: string;          // Formula description e.g., "5 วัน x 2,500 บาท"
  notes: string;
  createdAt: string;
  updatedAt: string;
}

// Ticket Penalty Configuration
export interface TicketPenalty {
  id: string;
  tourId: string;
  penaltyPerPax: number;    // Penalty amount per PAX
  currency: 'THB' | 'RMB';
  
  // Forfeit scenarios (โดนยึดตั๋ว)
  forfeitScenarios: ForfeitScenario[];
  
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface ForfeitScenario {
  ticketsForfeited: number;  // จำนวนใบที่ถูกยึด (e.g., 20, 16, 11, 0, -5)
  ticketForfeitAmount: number;  // โดนยึดตั๋ว (THB)
  depositForfeitAmount: number; // โดนยึดมัดจำ (THB)
  perPersonAverage: number;     // เฉลี่ยรายหัว
  totalAmountThb: number;       // ยอดเงิน THB
}

// Commission Rule
export interface CommissionRule {
  id: string;
  tourId: string;
  type: 'QE' | 'SPECIAL' | 'AGENT' | 'SALE';
  name: string;
  amount: number;           // Fixed amount
  percentage: number;       // Or percentage of selling price
  isPercentage: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// Pax Tier (e.g., 10+1, 15+1)
export interface PaxTier {
  passengers: number;       // Number of paying passengers
  freeSlots: number;        // Number of free tour leader slots
  label: string;            // e.g., "10+1"
}

// Quotation
export interface Quotation {
  id: string;
  tourId: string;
  tourCode: string;
  tourName: string;
  customerName: string;
  agentName: string;
  exchangeRate: number;     // RMB to THB rate used
  createdAt: string;
  expiresAt: string;
  status: 'DRAFT' | 'SENT' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED';
  notes: string;
}

// Quotation Line Item (calculated for each pax tier)
export interface QuotationLineItem {
  id: string;
  quotationId: string;
  paxTier: string;          // e.g., "10+1"
  passengers: number;
  freeSlots: number;
  
  // Cost breakdown
  airTicketCost: number;
  landCost: number;
  advertisingCost: number;
  insuranceCost: number;
  guideDriverTip: number;
  officeExpense: number;
  tourLeaderTip: number;
  commissionOpSale: number;
  vatAmount: number;
  penaltyCost: number;      // NEW: Penalty cost
  otherCosts: number;
  
  // Tour Leader shared costs
  tourLeaderSharedCost: number;  // NEW: Total TL costs spread across pax
  
  // Totals
  totalCostPerPerson: number;
  totalCost: number;
  
  // Pricing
  sellingPricePerPerson: number;
  totalRevenue: number;
  
  // Commissions
  qeCommission: number;
  specialCommission: number;
  agentCommission: number;
  saleCommission: number;
  totalCommission: number;
  
  // Profit
  grossProfit: number;
  netProfit: number;
  profitMargin: number;     // Percentage
}

// ============================================
// CLV (Customer Lifetime Value) Types
// ============================================

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  type: 'DIRECT' | 'AGENT';
  agentId?: string;
  firstBookingDate: string;
  totalBookings: number;
  totalRevenue: number;
  totalProfit: number;
  averageOrderValue: number;
  lastBookingDate: string;
  status: 'ACTIVE' | 'INACTIVE' | 'CHURNED';
  createdAt: string;
  updatedAt: string;
}

export interface CLVAnalysis {
  customerId: string;
  customerName: string;
  
  // Historical Data
  totalBookings: number;
  totalRevenue: number;
  totalProfit: number;
  averageOrderValue: number;
  bookingFrequency: number;  // Bookings per year
  
  // CLV Metrics
  customerLifespanMonths: number;
  historicalCLV: number;     // Total value so far
  predictedCLV: number;      // Predicted lifetime value
  
  // Retention Metrics
  retentionRate: number;     // Probability of returning
  churnRisk: 'LOW' | 'MEDIUM' | 'HIGH';
  daysSinceLastBooking: number;
  
  // Profitability
  profitMargin: number;
  acquisitionCost: number;
  roi: number;               // Return on customer acquisition
  
  // Segmentation
  segment: 'VIP' | 'REGULAR' | 'OCCASIONAL' | 'NEW' | 'AT_RISK';
  
  // Recommendations
  recommendedActions: string[];
}

export interface CLVSummary {
  totalCustomers: number;
  activeCustomers: number;
  averageCLV: number;
  totalHistoricalValue: number;
  totalPredictedValue: number;
  
  segmentBreakdown: {
    vip: number;
    regular: number;
    occasional: number;
    new: number;
    atRisk: number;
  };
  
  churnRiskBreakdown: {
    low: number;
    medium: number;
    high: number;
  };
}

// ============================================
// API Request/Response Types
// ============================================

export interface CreateTourRequest {
  code: string;
  name: string;
  destination: string;
  airportCode: string;
  airline: string;
  landOperator: string;
  duration: number;
  costComponents: Omit<CostComponent, 'id' | 'tourId' | 'createdAt' | 'updatedAt'>[];
  tourLeaderCosts: Omit<TourLeaderCost, 'id' | 'tourId' | 'createdAt' | 'updatedAt'>[];
  commissionRules: Omit<CommissionRule, 'id' | 'tourId' | 'createdAt' | 'updatedAt'>[];
  ticketPenalty?: Omit<TicketPenalty, 'id' | 'tourId' | 'createdAt' | 'updatedAt'>;
}

export interface GenerateQuotationRequest {
  tourId: string;
  customerName?: string;
  agentName?: string;
  exchangeRate?: number;    // Optional override
  sellingPrices: {          // Selling price per person for each tier
    '10+1': number;
    '15+1': number;
    '20+1': number;
    '25+1': number;
  };
  notes?: string;
}

export interface QuotationResponse {
  quotation: Quotation;
  lineItems: QuotationLineItem[];
  tour: TourPackage;
  summary: {
    totalCostRange: string;
    profitRange: string;
    recommendedTier: string;
  };
}

// ============================================
// Calculation Types
// ============================================

export interface CalculationInput {
  tour: TourPackage;
  costComponents: CostComponent[];
  tourLeaderCosts: TourLeaderCost[];
  commissionRules: CommissionRule[];
  ticketPenalty?: TicketPenalty;
  exchangeRate: number;
  paxTier: PaxTier;
  sellingPricePerPerson: number;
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
    tourLeaderShared: number;  // NEW: Tour leader shared costs
    total: number;
    perPerson: number;
  };
  
  // Tour Leader Cost Breakdown
  tourLeaderBreakdown: {
    airTicket: number;
    insurance: number;
    sendingFee: number;
    allowance: number;
    taxi: number;
    shopping: number;
    other: number;
    total: number;
    perPerson: number;  // Spread across passengers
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
  
  // Penalty scenario analysis
  penaltyScenarios?: ForfeitScenario[];
}
