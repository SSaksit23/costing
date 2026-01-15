import { Router, Request, Response } from 'express';
import { queryAll, queryOne, execute } from '../db/database.js';
import { v4 as uuidv4 } from 'uuid';
import type { TourPackage, CostComponent, CommissionRule } from '../types/index.js';

const router = Router();

// ============================================
// GET /api/tours - List all tour packages
// ============================================
router.get('/', (req: Request, res: Response) => {
  try {
    const tours = queryAll<TourPackage>(`
      SELECT 
        id, code, name, destination, airport_code as airportCode, 
        airline, land_operator as landOperator, duration, 
        is_active as isActive, created_at as createdAt, updated_at as updatedAt
      FROM tour_packages
      WHERE is_active = 1
      ORDER BY code
    `);
    
    res.json({ success: true, data: tours });
  } catch (error) {
    console.error('Error fetching tours:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch tours' });
  }
});

// ============================================
// GET /api/tours/:id - Get tour with details
// ============================================
router.get('/:id', (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    // Get tour
    const tour = queryOne<TourPackage>(`
      SELECT 
        id, code, name, destination, airport_code as airportCode, 
        airline, land_operator as landOperator, duration, 
        is_active as isActive, created_at as createdAt, updated_at as updatedAt
      FROM tour_packages
      WHERE id = ?
    `, [id]);
    
    if (!tour) {
      return res.status(404).json({ success: false, error: 'Tour not found' });
    }
    
    // Get cost components
    const costComponents = queryAll<CostComponent>(`
      SELECT 
        id, tour_id as tourId, type, name, name_en as nameEn, 
        amount, currency, is_per_person as isPerPerson, 
        is_per_day as isPerDay, notes, created_at as createdAt, updated_at as updatedAt
      FROM cost_components
      WHERE tour_id = ?
      ORDER BY type
    `, [id]);
    
    // Get commission rules
    const commissionRules = queryAll<CommissionRule>(`
      SELECT 
        id, tour_id as tourId, type, name, amount, percentage, 
        is_percentage as isPercentage, is_active as isActive,
        created_at as createdAt, updated_at as updatedAt
      FROM commission_rules
      WHERE tour_id = ?
      ORDER BY type
    `, [id]);
    
    res.json({
      success: true,
      data: {
        tour,
        costComponents: costComponents.map(c => ({
          ...c,
          isPerPerson: Boolean(c.isPerPerson),
          isPerDay: Boolean(c.isPerDay),
        })),
        commissionRules: commissionRules.map(r => ({
          ...r,
          isPercentage: Boolean(r.isPercentage),
          isActive: Boolean(r.isActive),
        })),
      },
    });
  } catch (error) {
    console.error('Error fetching tour:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch tour' });
  }
});

// ============================================
// POST /api/tours - Create new tour package
// ============================================
router.post('/', (req: Request, res: Response) => {
  try {
    const { code, name, destination, airportCode, airline, landOperator, duration, costComponents, commissionRules } = req.body;
    
    // Validate required fields
    if (!code || !name || !destination || !duration) {
      return res.status(400).json({ success: false, error: 'Missing required fields' });
    }
    
    // Check for duplicate code
    const existing = queryOne<{ id: string }>('SELECT id FROM tour_packages WHERE code = ?', [code]);
    if (existing) {
      return res.status(400).json({ success: false, error: 'Tour code already exists' });
    }
    
    const tourId = uuidv4();
    const now = new Date().toISOString();
    
    // Insert tour
    execute(`
      INSERT INTO tour_packages (id, code, name, destination, airport_code, airline, land_operator, duration, is_active, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
    `, [tourId, code, name, destination, airportCode || '', airline || '', landOperator || '', duration, now, now]);
    
    // Insert cost components
    if (costComponents && Array.isArray(costComponents)) {
      for (const component of costComponents) {
        execute(`
          INSERT INTO cost_components (id, tour_id, type, name, name_en, amount, currency, is_per_person, is_per_day, notes, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
          uuidv4(),
          tourId,
          component.type,
          component.name,
          component.nameEn || '',
          component.amount || 0,
          component.currency || 'THB',
          component.isPerPerson ? 1 : 0,
          component.isPerDay ? 1 : 0,
          component.notes || '',
          now,
          now
        ]);
      }
    }
    
    // Insert commission rules
    if (commissionRules && Array.isArray(commissionRules)) {
      for (const rule of commissionRules) {
        execute(`
          INSERT INTO commission_rules (id, tour_id, type, name, amount, percentage, is_percentage, is_active, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
          uuidv4(),
          tourId,
          rule.type,
          rule.name,
          rule.amount || 0,
          rule.percentage || 0,
          rule.isPercentage ? 1 : 0,
          rule.isActive !== false ? 1 : 0,
          now,
          now
        ]);
      }
    }
    
    res.status(201).json({ success: true, data: { id: tourId } });
  } catch (error) {
    console.error('Error creating tour:', error);
    res.status(500).json({ success: false, error: 'Failed to create tour' });
  }
});

// ============================================
// PUT /api/tours/:id - Update tour package
// ============================================
router.put('/:id', (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { code, name, destination, airportCode, airline, landOperator, duration, costComponents, commissionRules } = req.body;
    
    // Check tour exists
    const existing = queryOne<{ id: string }>('SELECT id FROM tour_packages WHERE id = ?', [id]);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Tour not found' });
    }
    
    const now = new Date().toISOString();
    
    // Update tour
    execute(`
      UPDATE tour_packages 
      SET code = ?, name = ?, destination = ?, airport_code = ?, airline = ?, land_operator = ?, duration = ?, updated_at = ?
      WHERE id = ?
    `, [code, name, destination, airportCode || '', airline || '', landOperator || '', duration, now, id]);
    
    // Replace cost components
    if (costComponents !== undefined) {
      execute('DELETE FROM cost_components WHERE tour_id = ?', [id]);
      
      if (Array.isArray(costComponents)) {
        for (const component of costComponents) {
          execute(`
            INSERT INTO cost_components (id, tour_id, type, name, name_en, amount, currency, is_per_person, is_per_day, notes, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `, [
            uuidv4(),
            id,
            component.type,
            component.name,
            component.nameEn || '',
            component.amount || 0,
            component.currency || 'THB',
            component.isPerPerson ? 1 : 0,
            component.isPerDay ? 1 : 0,
            component.notes || '',
            now,
            now
          ]);
        }
      }
    }
    
    // Replace commission rules
    if (commissionRules !== undefined) {
      execute('DELETE FROM commission_rules WHERE tour_id = ?', [id]);
      
      if (Array.isArray(commissionRules)) {
        for (const rule of commissionRules) {
          execute(`
            INSERT INTO commission_rules (id, tour_id, type, name, amount, percentage, is_percentage, is_active, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `, [
            uuidv4(),
            id,
            rule.type,
            rule.name,
            rule.amount || 0,
            rule.percentage || 0,
            rule.isPercentage ? 1 : 0,
            rule.isActive !== false ? 1 : 0,
            now,
            now
          ]);
        }
      }
    }
    
    res.json({ success: true, data: { id } });
  } catch (error) {
    console.error('Error updating tour:', error);
    res.status(500).json({ success: false, error: 'Failed to update tour' });
  }
});

// ============================================
// DELETE /api/tours/:id - Delete tour package
// ============================================
router.delete('/:id', (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    // Soft delete by setting is_active to 0
    execute('UPDATE tour_packages SET is_active = 0, updated_at = ? WHERE id = ?', [new Date().toISOString(), id]);
    
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting tour:', error);
    res.status(500).json({ success: false, error: 'Failed to delete tour' });
  }
});

export default router;
