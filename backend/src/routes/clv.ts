import { Router, Request, Response } from 'express';
import { 
  getCustomerHistory, 
  getAgentCustomers, 
  calculateCLV, 
  calculateAllCustomersCLV, 
  getCLVSummary 
} from '../services/clvAnalysis.js';

const router = Router();

// ============================================
// GET /api/clv/summary - Get CLV overview/summary
// ============================================
router.get('/summary', (req: Request, res: Response) => {
  try {
    const summary = getCLVSummary();
    res.json({ success: true, data: summary });
  } catch (error) {
    console.error('Error getting CLV summary:', error);
    res.status(500).json({ success: false, error: 'Failed to get CLV summary' });
  }
});

// ============================================
// GET /api/clv/customers - Get all customers CLV ranking
// ============================================
router.get('/customers', (req: Request, res: Response) => {
  try {
    const { limit = 50 } = req.query;
    const customers = calculateAllCustomersCLV();
    const limitedCustomers = customers.slice(0, Number(limit));
    
    res.json({ 
      success: true, 
      data: {
        total: customers.length,
        customers: limitedCustomers.map(c => ({
          customerName: c.customerName,
          totalBookings: c.totalBookings,
          totalRevenue: c.totalRevenue,
          totalProfit: c.totalProfit,
          estimatedCLV: c.estimatedCLV,
          segment: c.segment,
          averageBookingValue: c.averageBookingValue,
          purchaseFrequency: c.purchaseFrequency,
        })),
      },
    });
  } catch (error) {
    console.error('Error getting customers CLV:', error);
    res.status(500).json({ success: false, error: 'Failed to get customers CLV' });
  }
});

// ============================================
// GET /api/clv/customer/:name - Get specific customer CLV analysis
// ============================================
router.get('/customer/:name', (req: Request, res: Response) => {
  try {
    const { name } = req.params;
    const decodedName = decodeURIComponent(name);
    
    // Get customer history
    const history = getCustomerHistory(decodedName);
    
    // Calculate CLV with custom parameters if provided
    const discountRate = parseFloat(req.query.discountRate as string) || 0.10;
    const customerLifespan = parseInt(req.query.customerLifespan as string) || 3;
    
    const analysis = calculateCLV(decodedName, history, discountRate, customerLifespan);
    
    res.json({ success: true, data: analysis });
  } catch (error) {
    console.error('Error getting customer CLV:', error);
    res.status(500).json({ success: false, error: 'Failed to get customer CLV' });
  }
});

// ============================================
// GET /api/clv/agent/:name - Get agent's customers CLV
// ============================================
router.get('/agent/:name', (req: Request, res: Response) => {
  try {
    const { name } = req.params;
    const decodedName = decodeURIComponent(name);
    
    const customers = getAgentCustomers(decodedName);
    
    // Calculate CLV for each of agent's customers
    const customerAnalyses = customers.map(c => {
      const history = getCustomerHistory(c.customerName);
      return calculateCLV(c.customerName, history);
    });
    
    // Aggregate metrics
    const totalCustomers = customers.length;
    const totalCLV = customerAnalyses.reduce((sum, c) => sum + c.estimatedCLV, 0);
    const averageCLV = totalCustomers > 0 ? totalCLV / totalCustomers : 0;
    
    // Segment distribution
    const segmentCounts: Record<string, number> = {};
    customerAnalyses.forEach(c => {
      segmentCounts[c.segment] = (segmentCounts[c.segment] || 0) + 1;
    });
    
    res.json({
      success: true,
      data: {
        agentName: decodedName,
        totalCustomers,
        totalCLV,
        averageCLV,
        segmentDistribution: segmentCounts,
        customers: customerAnalyses.map(c => ({
          customerName: c.customerName,
          totalBookings: c.totalBookings,
          totalProfit: c.totalProfit,
          estimatedCLV: c.estimatedCLV,
          segment: c.segment,
        })),
      },
    });
  } catch (error) {
    console.error('Error getting agent CLV:', error);
    res.status(500).json({ success: false, error: 'Failed to get agent CLV' });
  }
});

// ============================================
// GET /api/clv/segments - Get segment breakdown
// ============================================
router.get('/segments', (req: Request, res: Response) => {
  try {
    const customers = calculateAllCustomersCLV();
    
    const segments: Record<string, { count: number; totalCLV: number; customers: any[] }> = {
      CHAMPION: { count: 0, totalCLV: 0, customers: [] },
      LOYAL: { count: 0, totalCLV: 0, customers: [] },
      POTENTIAL: { count: 0, totalCLV: 0, customers: [] },
      AT_RISK: { count: 0, totalCLV: 0, customers: [] },
      NEW: { count: 0, totalCLV: 0, customers: [] },
      DORMANT: { count: 0, totalCLV: 0, customers: [] },
    };
    
    customers.forEach(c => {
      const segment = segments[c.segment];
      if (segment) {
        segment.count++;
        segment.totalCLV += c.estimatedCLV;
        segment.customers.push({
          customerName: c.customerName,
          estimatedCLV: c.estimatedCLV,
          totalBookings: c.totalBookings,
        });
      }
    });
    
    // Calculate averages
    const segmentData = Object.entries(segments).map(([name, data]) => ({
      segment: name,
      count: data.count,
      totalCLV: data.totalCLV,
      averageCLV: data.count > 0 ? data.totalCLV / data.count : 0,
      percentage: customers.length > 0 ? (data.count / customers.length) * 100 : 0,
      topCustomers: data.customers.slice(0, 5),
    }));
    
    res.json({ success: true, data: segmentData });
  } catch (error) {
    console.error('Error getting segments:', error);
    res.status(500).json({ success: false, error: 'Failed to get segments' });
  }
});

// ============================================
// POST /api/clv/calculate - Calculate CLV with custom parameters
// ============================================
router.post('/calculate', (req: Request, res: Response) => {
  try {
    const { 
      customerName, 
      discountRate = 0.10, 
      customerLifespan = 3, 
      acquisitionCost = 0 
    } = req.body;
    
    if (!customerName) {
      return res.status(400).json({ success: false, error: 'Customer name is required' });
    }
    
    const history = getCustomerHistory(customerName);
    const analysis = calculateCLV(
      customerName, 
      history, 
      discountRate, 
      customerLifespan, 
      acquisitionCost
    );
    
    res.json({ success: true, data: analysis });
  } catch (error) {
    console.error('Error calculating CLV:', error);
    res.status(500).json({ success: false, error: 'Failed to calculate CLV' });
  }
});

export default router;
