import express from 'express';
import cors from 'cors';
import { initDatabase, closeDatabase, queryOne, queryAll } from './db/database.js';
import toursRouter from './routes/tours.js';
import quotationsRouter from './routes/quotations.js';
import exchangeRatesRouter from './routes/exchangeRates.js';
import clvRouter from './routes/clv.js';
import forecastingRouter from './routes/forecasting.js';

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/tours', toursRouter);
app.use('/api/quotations', quotationsRouter);
app.use('/api/exchange-rates', exchangeRatesRouter);
app.use('/api/clv', clvRouter);
app.use('/api/forecasting', forecastingRouter);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Dashboard stats endpoint
app.get('/api/stats', (req, res) => {
  try {
    const tourCount = queryOne<{ count: number }>('SELECT COUNT(*) as count FROM tour_packages WHERE is_active = 1');
    const quotationCount = queryOne<{ count: number }>('SELECT COUNT(*) as count FROM quotations');
    
    const recentQuotations = queryAll<{
      id: string;
      tourCode: string;
      tourName: string;
      customerName: string;
      createdAt: string;
      bestProfit: number;
      bestMargin: number;
    }>(`
      SELECT 
        q.id, q.tour_code as tourCode, q.tour_name as tourName,
        q.customer_name as customerName, q.created_at as createdAt,
        MAX(li.net_profit) as bestProfit,
        MAX(li.profit_margin) as bestMargin
      FROM quotations q
      LEFT JOIN quotation_line_items li ON li.quotation_id = q.id
      GROUP BY q.id
      ORDER BY q.created_at DESC
      LIMIT 5
    `);
    
    const exchangeRate = queryOne<{ rate: number }>(`
      SELECT rate FROM exchange_rates 
      WHERE from_currency = 'RMB' AND to_currency = 'THB'
      ORDER BY effective_date DESC LIMIT 1
    `);
    
    res.json({
      success: true,
      data: {
        totalTours: tourCount?.count || 0,
        totalQuotations: quotationCount?.count || 0,
        currentExchangeRate: exchangeRate?.rate || 5.0,
        recentQuotations,
      },
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch stats' });
  }
});

// Error handling
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ success: false, error: 'Internal server error' });
});

// Initialize database and start server
async function start() {
  try {
    console.log('🗄️  Initializing database...');
    await initDatabase();
    console.log('✅ Database ready');
    
    const server = app.listen(PORT, () => {
      console.log(`
╔══════════════════════════════════════════════════════════════╗
║                                                              ║
║   🚀 Tour Costing API Server                                 ║
║                                                              ║
║   Server running at: http://localhost:${PORT}                  ║
║                                                              ║
║   Endpoints:                                                 ║
║   • GET  /api/health          - Health check                 ║
║   • GET  /api/stats           - Dashboard stats              ║
║   • GET  /api/tours           - List tours                   ║
║   • GET  /api/tours/:id       - Get tour details             ║
║   • POST /api/tours           - Create tour                  ║
║   • PUT  /api/tours/:id       - Update tour                  ║
║   • DELETE /api/tours/:id     - Delete tour                  ║
║   • POST /api/quotations/calculate - Calculate quotation     ║
║   • POST /api/quotations      - Save quotation               ║
║   • GET  /api/quotations      - List quotations              ║
║   • GET  /api/quotations/:id  - Get quotation                ║
║   • GET  /api/exchange-rates  - Get current rate             ║
║   • POST /api/exchange-rates  - Update rate                  ║
║   • GET  /api/clv/summary     - CLV summary                  ║
║   • GET  /api/clv/customers   - All customers CLV            ║
║   • GET  /api/clv/segments    - Customer segments            ║
║   • GET  /api/forecasting     - Complete forecast            ║
║   • GET  /api/forecasting/revenue - Revenue forecast         ║
║   • GET  /api/forecasting/costs - Cost trend analysis        ║
║   • GET  /api/forecasting/summary - Quick summary            ║
║                                                              ║
╚══════════════════════════════════════════════════════════════╝
      `);
    });

    // Graceful shutdown
    process.on('SIGINT', () => {
      console.log('\n🛑 Shutting down server...');
      closeDatabase();
      server.close(() => {
        console.log('✅ Server closed');
        process.exit(0);
      });
    });

    process.on('SIGTERM', () => {
      console.log('\n🛑 Shutting down server...');
      closeDatabase();
      server.close(() => {
        console.log('✅ Server closed');
        process.exit(0);
      });
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

start();
