import initSqlJs, { Database as SqlJsDatabase } from 'sql.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { schema, defaultExchangeRate, sampleTourData, sampleCustomers } from './schema.js';
import { v4 as uuidv4 } from 'uuid';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Database file path
const DB_PATH = path.join(__dirname, '..', '..', 'data', 'tour_costing.db');

// Singleton database instance
let db: SqlJsDatabase | null = null;
let SQL: initSqlJs.SqlJsStatic | null = null;

export async function initDatabase(): Promise<SqlJsDatabase> {
  if (db) return db;
  
  // Initialize SQL.js
  SQL = await initSqlJs();
  
  // Ensure data directory exists
  const dataDir = path.dirname(DB_PATH);
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  
  // Load existing database or create new one
  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }
  
  // Initialize schema
  db.run(schema);
  
  // Initialize default data
  initializeDefaultData(db);
  
  // Save to file
  saveDatabase();
  
  return db;
}

export function getDatabase(): SqlJsDatabase {
  if (!db) {
    throw new Error('Database not initialized. Call initDatabase() first.');
  }
  return db;
}

export function saveDatabase(): void {
  if (!db) return;
  
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(DB_PATH, buffer);
}

function initializeDefaultData(db: SqlJsDatabase): void {
  // Check if exchange rate exists
  const rateResult = db.exec('SELECT COUNT(*) as count FROM exchange_rates');
  const rateCount = rateResult.length > 0 ? rateResult[0].values[0][0] as number : 0;
  
  if (rateCount === 0) {
    const id = uuidv4();
    const now = new Date().toISOString();
    db.run(`
      INSERT INTO exchange_rates (id, from_currency, to_currency, rate, effective_date, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [
      id,
      defaultExchangeRate.fromCurrency,
      defaultExchangeRate.toCurrency,
      defaultExchangeRate.rate,
      now.split('T')[0],
      now,
      now
    ]);
    console.log('✅ Default exchange rate initialized (1 RMB = 4.7 THB)');
  }
  
  // Check if sample tour exists
  const tourResult = db.exec(`SELECT COUNT(*) as count FROM tour_packages WHERE code = '${sampleTourData.code}'`);
  const tourCount = tourResult.length > 0 ? tourResult[0].values[0][0] as number : 0;
  
  if (tourCount === 0) {
    insertSampleTour(db);
    console.log('✅ Sample tour package created (XIY-9C002)');
  }
  
  // Check if sample customers exist
  const customerResult = db.exec('SELECT COUNT(*) as count FROM customers');
  const customerCount = customerResult.length > 0 ? customerResult[0].values[0][0] as number : 0;
  
  if (customerCount === 0) {
    insertSampleCustomers(db);
    console.log('✅ Sample customers created for CLV analysis');
  }
}

function insertSampleTour(db: SqlJsDatabase): void {
  const tourId = uuidv4();
  const now = new Date().toISOString();
  
  // Insert tour package
  db.run(`
    INSERT INTO tour_packages (id, code, name, destination, airport_code, airline, land_operator, duration, is_active, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, [
    tourId,
    sampleTourData.code,
    sampleTourData.name,
    sampleTourData.destination,
    sampleTourData.airportCode,
    sampleTourData.airline,
    sampleTourData.landOperator,
    sampleTourData.duration,
    1,
    now,
    now
  ]);
  
  // Insert cost components
  for (const component of sampleTourData.costComponents) {
    db.run(`
      INSERT INTO cost_components (id, tour_id, type, name, name_en, amount, currency, is_per_person, is_per_day, notes, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      uuidv4(),
      tourId,
      component.type,
      component.name,
      component.nameEn,
      component.amount,
      component.currency,
      component.isPerPerson ? 1 : 0,
      component.isPerDay ? 1 : 0,
      component.notes,
      now,
      now
    ]);
  }
  
  // Insert tour leader costs
  for (const cost of sampleTourData.tourLeaderCosts) {
    db.run(`
      INSERT INTO tour_leader_costs (id, tour_id, type, name, name_en, amount, currency, is_per_day, formula, notes, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      uuidv4(),
      tourId,
      cost.type,
      cost.name,
      cost.nameEn,
      cost.amount,
      cost.currency,
      cost.isPerDay ? 1 : 0,
      cost.formula,
      cost.notes,
      now,
      now
    ]);
  }
  
  // Insert commission rules
  for (const rule of sampleTourData.commissionRules) {
    db.run(`
      INSERT INTO commission_rules (id, tour_id, type, name, amount, percentage, is_percentage, is_active, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      uuidv4(),
      tourId,
      rule.type,
      rule.name,
      rule.amount,
      rule.percentage,
      rule.isPercentage ? 1 : 0,
      rule.isActive ? 1 : 0,
      now,
      now
    ]);
  }
  
  // Insert ticket penalty configuration
  if (sampleTourData.ticketPenalty) {
    const penaltyId = uuidv4();
    db.run(`
      INSERT INTO ticket_penalties (id, tour_id, penalty_per_pax, currency, notes, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [
      penaltyId,
      tourId,
      sampleTourData.ticketPenalty.penaltyPerPax,
      sampleTourData.ticketPenalty.currency,
      sampleTourData.ticketPenalty.notes,
      now,
      now
    ]);
    
    // Insert forfeit scenarios
    for (const scenario of sampleTourData.ticketPenalty.forfeitScenarios) {
      db.run(`
        INSERT INTO forfeit_scenarios (id, penalty_id, tickets_forfeited, ticket_forfeit_amount, deposit_forfeit_amount, per_person_average, total_amount_thb, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        uuidv4(),
        penaltyId,
        scenario.ticketsForfeited,
        scenario.ticketForfeitAmount,
        scenario.depositForfeitAmount,
        scenario.perPersonAverage,
        scenario.totalAmountThb,
        now
      ]);
    }
  }
}

function insertSampleCustomers(db: SqlJsDatabase): void {
  const now = new Date().toISOString();
  const oneYearAgo = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString();
  const sixMonthsAgo = new Date(Date.now() - 180 * 24 * 60 * 60 * 1000).toISOString();
  const oneMonthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  
  for (const customer of sampleCustomers) {
    const customerId = uuidv4();
    const avgOrderValue = customer.totalBookings > 0 ? customer.totalRevenue / customer.totalBookings : 0;
    
    db.run(`
      INSERT INTO customers (id, name, email, phone, type, first_booking_date, total_bookings, total_revenue, total_profit, average_order_value, last_booking_date, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      customerId,
      customer.name,
      customer.email,
      customer.phone,
      customer.type,
      oneYearAgo,
      customer.totalBookings,
      customer.totalRevenue,
      customer.totalProfit,
      avgOrderValue,
      customer.totalBookings > 3 ? oneMonthAgo : sixMonthsAgo,
      customer.status,
      now,
      now
    ]);
  }
}

export function closeDatabase(): void {
  if (db) {
    saveDatabase();
    db.close();
    db = null;
  }
}

// Helper function to run queries and return results as objects
export function queryAll<T>(sql: string, params: unknown[] = []): T[] {
  const db = getDatabase();
  const stmt = db.prepare(sql);
  if (params.length > 0) {
    stmt.bind(params);
  }
  
  const results: T[] = [];
  while (stmt.step()) {
    const row = stmt.getAsObject() as T;
    results.push(row);
  }
  stmt.free();
  return results;
}

export function queryOne<T>(sql: string, params: unknown[] = []): T | undefined {
  const results = queryAll<T>(sql, params);
  return results[0];
}

export function execute(sql: string, params: unknown[] = []): void {
  const db = getDatabase();
  db.run(sql, params);
  saveDatabase();
}
