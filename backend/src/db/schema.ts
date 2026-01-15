// Database Schema for Tour Costing System
// Using SQLite for local development

export const schema = `
-- Exchange Rates Table
CREATE TABLE IF NOT EXISTS exchange_rates (
  id TEXT PRIMARY KEY,
  from_currency TEXT NOT NULL DEFAULT 'RMB',
  to_currency TEXT NOT NULL DEFAULT 'THB',
  rate REAL NOT NULL,
  effective_date TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'Manual',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Tour Packages Table
CREATE TABLE IF NOT EXISTS tour_packages (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  destination TEXT NOT NULL,
  airport_code TEXT NOT NULL,
  airline TEXT NOT NULL,
  land_operator TEXT NOT NULL,
  duration INTEGER NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Cost Components Table (Client costs per person)
CREATE TABLE IF NOT EXISTS cost_components (
  id TEXT PRIMARY KEY,
  tour_id TEXT NOT NULL,
  type TEXT NOT NULL,
  name TEXT NOT NULL,
  name_en TEXT NOT NULL,
  amount REAL NOT NULL,
  currency TEXT NOT NULL DEFAULT 'THB',
  is_per_person INTEGER NOT NULL DEFAULT 0,
  is_per_day INTEGER NOT NULL DEFAULT 0,
  notes TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (tour_id) REFERENCES tour_packages(id) ON DELETE CASCADE
);

-- Tour Leader Costs Table (Shared costs spread across passengers)
CREATE TABLE IF NOT EXISTS tour_leader_costs (
  id TEXT PRIMARY KEY,
  tour_id TEXT NOT NULL,
  type TEXT NOT NULL,
  name TEXT NOT NULL,
  name_en TEXT NOT NULL,
  amount REAL NOT NULL,
  currency TEXT NOT NULL DEFAULT 'THB',
  is_per_day INTEGER NOT NULL DEFAULT 0,
  formula TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (tour_id) REFERENCES tour_packages(id) ON DELETE CASCADE
);

-- Ticket Penalty Configuration Table
CREATE TABLE IF NOT EXISTS ticket_penalties (
  id TEXT PRIMARY KEY,
  tour_id TEXT NOT NULL UNIQUE,
  penalty_per_pax REAL NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'RMB',
  notes TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (tour_id) REFERENCES tour_packages(id) ON DELETE CASCADE
);

-- Ticket Forfeit Scenarios Table
CREATE TABLE IF NOT EXISTS forfeit_scenarios (
  id TEXT PRIMARY KEY,
  penalty_id TEXT NOT NULL,
  tickets_forfeited INTEGER NOT NULL,
  ticket_forfeit_amount REAL NOT NULL DEFAULT 0,
  deposit_forfeit_amount REAL NOT NULL DEFAULT 0,
  per_person_average REAL NOT NULL DEFAULT 0,
  total_amount_thb REAL NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (penalty_id) REFERENCES ticket_penalties(id) ON DELETE CASCADE
);

-- Commission Rules Table
CREATE TABLE IF NOT EXISTS commission_rules (
  id TEXT PRIMARY KEY,
  tour_id TEXT NOT NULL,
  type TEXT NOT NULL,
  name TEXT NOT NULL,
  amount REAL NOT NULL DEFAULT 0,
  percentage REAL NOT NULL DEFAULT 0,
  is_percentage INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (tour_id) REFERENCES tour_packages(id) ON DELETE CASCADE
);

-- Customers Table (for CLV Analysis)
CREATE TABLE IF NOT EXISTS customers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT DEFAULT '',
  phone TEXT DEFAULT '',
  type TEXT NOT NULL DEFAULT 'DIRECT',
  agent_id TEXT,
  first_booking_date TEXT,
  total_bookings INTEGER NOT NULL DEFAULT 0,
  total_revenue REAL NOT NULL DEFAULT 0,
  total_profit REAL NOT NULL DEFAULT 0,
  average_order_value REAL NOT NULL DEFAULT 0,
  last_booking_date TEXT,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Customer Bookings Table (for CLV tracking)
CREATE TABLE IF NOT EXISTS customer_bookings (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL,
  quotation_id TEXT,
  tour_id TEXT NOT NULL,
  booking_date TEXT NOT NULL,
  travel_date TEXT,
  pax_count INTEGER NOT NULL DEFAULT 1,
  total_revenue REAL NOT NULL DEFAULT 0,
  total_profit REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'CONFIRMED',
  notes TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
  FOREIGN KEY (tour_id) REFERENCES tour_packages(id)
);

-- Quotations Table
CREATE TABLE IF NOT EXISTS quotations (
  id TEXT PRIMARY KEY,
  tour_id TEXT NOT NULL,
  tour_code TEXT NOT NULL,
  tour_name TEXT NOT NULL,
  customer_name TEXT DEFAULT '',
  agent_name TEXT DEFAULT '',
  exchange_rate REAL NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  expires_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'DRAFT',
  notes TEXT DEFAULT '',
  FOREIGN KEY (tour_id) REFERENCES tour_packages(id)
);

-- Quotation Line Items Table
CREATE TABLE IF NOT EXISTS quotation_line_items (
  id TEXT PRIMARY KEY,
  quotation_id TEXT NOT NULL,
  pax_tier TEXT NOT NULL,
  passengers INTEGER NOT NULL,
  free_slots INTEGER NOT NULL,
  
  -- Cost breakdown
  air_ticket_cost REAL NOT NULL DEFAULT 0,
  land_cost REAL NOT NULL DEFAULT 0,
  advertising_cost REAL NOT NULL DEFAULT 0,
  insurance_cost REAL NOT NULL DEFAULT 0,
  guide_driver_tip REAL NOT NULL DEFAULT 0,
  office_expense REAL NOT NULL DEFAULT 0,
  tour_leader_tip REAL NOT NULL DEFAULT 0,
  commission_op_sale REAL NOT NULL DEFAULT 0,
  vat_amount REAL NOT NULL DEFAULT 0,
  penalty_cost REAL NOT NULL DEFAULT 0,
  other_costs REAL NOT NULL DEFAULT 0,
  tour_leader_shared_cost REAL NOT NULL DEFAULT 0,
  
  -- Totals
  total_cost_per_person REAL NOT NULL DEFAULT 0,
  total_cost REAL NOT NULL DEFAULT 0,
  
  -- Pricing
  selling_price_per_person REAL NOT NULL DEFAULT 0,
  total_revenue REAL NOT NULL DEFAULT 0,
  
  -- Commissions
  qe_commission REAL NOT NULL DEFAULT 0,
  special_commission REAL NOT NULL DEFAULT 0,
  agent_commission REAL NOT NULL DEFAULT 0,
  sale_commission REAL NOT NULL DEFAULT 0,
  total_commission REAL NOT NULL DEFAULT 0,
  
  -- Profit
  gross_profit REAL NOT NULL DEFAULT 0,
  net_profit REAL NOT NULL DEFAULT 0,
  profit_margin REAL NOT NULL DEFAULT 0,
  
  FOREIGN KEY (quotation_id) REFERENCES quotations(id) ON DELETE CASCADE
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_tour_packages_code ON tour_packages(code);
CREATE INDEX IF NOT EXISTS idx_cost_components_tour_id ON cost_components(tour_id);
CREATE INDEX IF NOT EXISTS idx_tour_leader_costs_tour_id ON tour_leader_costs(tour_id);
CREATE INDEX IF NOT EXISTS idx_commission_rules_tour_id ON commission_rules(tour_id);
CREATE INDEX IF NOT EXISTS idx_quotations_tour_id ON quotations(tour_id);
CREATE INDEX IF NOT EXISTS idx_quotation_line_items_quotation_id ON quotation_line_items(quotation_id);
CREATE INDEX IF NOT EXISTS idx_exchange_rates_effective_date ON exchange_rates(effective_date);
CREATE INDEX IF NOT EXISTS idx_customers_status ON customers(status);
CREATE INDEX IF NOT EXISTS idx_customer_bookings_customer_id ON customer_bookings(customer_id);
`;

// Default exchange rate (RMB to THB)
export const defaultExchangeRate = {
  fromCurrency: 'RMB',
  toCurrency: 'THB',
  rate: 4.7,  // From the Excel: 1 RMB = 4.7 THB
};

// Standard pax tiers
export const standardPaxTiers = [
  { passengers: 10, freeSlots: 1, label: '10+1' },
  { passengers: 15, freeSlots: 1, label: '15+1' },
  { passengers: 20, freeSlots: 1, label: '20+1' },
  { passengers: 25, freeSlots: 1, label: '25+1' },
  { passengers: 30, freeSlots: 1, label: '30+1' },
];

// Sample tour data matching the Excel (XIY-9C002)
export const sampleTourData = {
  code: 'XIY-9C002',
  name: "Xi'an Classic Tour",
  destination: "China - Xi'an",
  airportCode: 'XIY',
  airline: '9C',
  landOperator: 'พี่มิว',
  duration: 5,
  costComponents: [
    {
      type: 'AIR_TICKET',
      name: 'ตั๋ว + แลนด์',
      nameEn: 'Air Ticket + Land',
      amount: 16500,
      currency: 'THB',
      isPerPerson: true,
      isPerDay: false,
      notes: 'แลนด์ 16500 RMB x Rate',
    },
    {
      type: 'ADVERTISING',
      name: 'โฆษณา',
      nameEn: 'Advertising',
      amount: 0,
      currency: 'THB',
      isPerPerson: true,
      isPerDay: false,
      notes: '',
    },
    {
      type: 'INSURANCE',
      name: 'ประกัน',
      nameEn: 'Insurance',
      amount: 300,
      currency: 'THB',
      isPerPerson: true,
      isPerDay: false,
      notes: '',
    },
    {
      type: 'GUIDE_DRIVER_TIP',
      name: 'ทิปไกด์ + คนขับ',
      nameEn: 'Guide & Driver Tips',
      amount: 564,
      currency: 'THB',
      isPerPerson: true,
      isPerDay: false,
      notes: 'ค่าทิปไกด์ 5 วัน x 30 RMB',
    },
    {
      type: 'OFFICE_EXPENSE',
      name: 'ค่าใช้จ่ายออฟฟิส',
      nameEn: 'Office Expenses',
      amount: 0,
      currency: 'THB',
      isPerPerson: false,
      isPerDay: false,
      notes: '',
    },
    {
      type: 'TOUR_LEADER_TIP',
      name: 'ทิปหัวหน้าทัวร์',
      nameEn: 'Tour Leader Tips',
      amount: 200,
      currency: 'THB',
      isPerPerson: true,
      isPerDay: false,
      notes: 'ค่าทิป TL 4 วัน x 50 บาท',
    },
    {
      type: 'COMMISSION_OP_SALE',
      name: 'คอม OP + SALE',
      nameEn: 'Operations & Sales Commission',
      amount: 0,
      currency: 'THB',
      isPerPerson: true,
      isPerDay: false,
      notes: '',
    },
    {
      type: 'VAT',
      name: 'VAT 4%',
      nameEn: 'VAT (4%)',
      amount: 4,
      currency: 'THB',
      isPerPerson: false,
      isPerDay: false,
      notes: 'Percentage applied to total',
    },
    {
      type: 'PENALTY',
      name: 'Penalty',
      nameEn: 'Ticket Penalty',
      amount: 550,
      currency: 'RMB',
      isPerPerson: true,
      isPerDay: false,
      notes: 'RMB per PAX',
    },
  ],
  tourLeaderCosts: [
    {
      type: 'TL_AIR_TICKET',
      name: 'ตั๋วเครื่องบิน (TL)',
      nameEn: 'Air Ticket (Tour Leader)',
      amount: 0,
      currency: 'THB',
      isPerDay: false,
      formula: 'ค่าตั๋ว (บาท) + YQ',
      notes: 'Calculated based on ticket price',
    },
    {
      type: 'TL_INSURANCE',
      name: 'ประกัน (TL)',
      nameEn: 'Insurance (Tour Leader)',
      amount: 300,
      currency: 'THB',
      isPerDay: false,
      formula: '',
      notes: '',
    },
    {
      type: 'TL_SENDING_FEE',
      name: 'ส่งทัวร์',
      nameEn: 'Sending Fee',
      amount: 1000,
      currency: 'THB',
      isPerDay: false,
      formula: '',
      notes: '',
    },
    {
      type: 'TL_ALLOWANCE',
      name: 'เบี้ยเลี้ยง',
      nameEn: 'Daily Allowance',
      amount: 2500,
      currency: 'THB',
      isPerDay: true,
      formula: '5 วัน x 2,500 บาท',
      notes: '= 7,500 total',
    },
    {
      type: 'TL_TAXI',
      name: 'แท็กซี่',
      nameEn: 'Taxi',
      amount: 800,
      currency: 'THB',
      isPerDay: false,
      formula: '',
      notes: '',
    },
    {
      type: 'TL_SHOPPING',
      name: 'ซื้อของ',
      nameEn: 'Shopping/Gifts',
      amount: 50,
      currency: 'THB',
      isPerDay: true,
      formula: 'ซื้อของ 5 วัน x 50 บาท',
      notes: '= 250 total',
    },
  ],
  commissionRules: [
    {
      type: 'SPECIAL',
      name: 'คอมพิเศษ',
      amount: 1000,
      percentage: 0,
      isPercentage: false,
      isActive: true,
    },
    {
      type: 'AGENT',
      name: 'คอม Agent',
      amount: 0,
      percentage: 0,
      isPercentage: false,
      isActive: true,
    },
    {
      type: 'SALE',
      name: 'คอม Sale',
      amount: 0,
      percentage: 0,
      isPercentage: false,
      isActive: true,
    },
  ],
  ticketPenalty: {
    penaltyPerPax: 550,
    currency: 'RMB',
    forfeitScenarios: [
      { ticketsForfeited: 20, ticketForfeitAmount: 2500, depositForfeitAmount: 2495, perPersonAverage: -5, totalAmountThb: 0 },
      { ticketsForfeited: 16, ticketForfeitAmount: 4950, depositForfeitAmount: 1454.06, perPersonAverage: 6834.09, totalAmountThb: 0 },
      { ticketsForfeited: 11, ticketForfeitAmount: 7700, depositForfeitAmount: 3290, perPersonAverage: 15463, totalAmountThb: 0 },
      { ticketsForfeited: 0, ticketForfeitAmount: 2200, depositForfeitAmount: 517, perPersonAverage: 2429.9, totalAmountThb: 0 },
      { ticketsForfeited: -5, ticketForfeitAmount: 8250, depositForfeitAmount: 3877.5, perPersonAverage: 18224.25, totalAmountThb: 0 },
    ],
    notes: '** คืนไม่เสียมัดจำ 2 ที่ -ขึ้นค่า 25.00 Pax Pax',
  },
};

// Sample customers for CLV demo
export const sampleCustomers = [
  {
    name: 'คุณสมชาย ใจดี',
    email: 'somchai@email.com',
    phone: '081-234-5678',
    type: 'DIRECT',
    totalBookings: 5,
    totalRevenue: 150000,
    totalProfit: 22500,
    status: 'ACTIVE',
  },
  {
    name: 'คุณมาลี รักเที่ยว',
    email: 'malee@email.com',
    phone: '082-345-6789',
    type: 'DIRECT',
    totalBookings: 3,
    totalRevenue: 85000,
    totalProfit: 12750,
    status: 'ACTIVE',
  },
  {
    name: 'Travel Plus Agency',
    email: 'booking@travelplus.co.th',
    phone: '02-123-4567',
    type: 'AGENT',
    totalBookings: 25,
    totalRevenue: 750000,
    totalProfit: 75000,
    status: 'ACTIVE',
  },
];
