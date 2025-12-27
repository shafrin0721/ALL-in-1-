const express = require('express');
const jwt = require('jsonwebtoken');
const { query, getRow, getRows } = require('../config/database');

const router = express.Router();

// Middleware to verify JWT token
const authenticateToken = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({
      error: 'No token provided',
      message: 'Authentication token is required'
    });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).json({
        error: 'Invalid token',
        message: 'Authentication token is invalid'
      });
    }
    req.user = decoded;
    next();
  });
};

// Submit a standup
router.post('/submit', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { type, content, externalLink } = req.body;

    // Validate required fields
    if (!type || !content) {
      return res.status(400).json({
        error: 'Missing required fields',
        message: 'Type and content are required'
      });
    }

    // Validate standup type
    const validTypes = ['daily', 'weekly', 'monthly'];
    if (!validTypes.includes(type)) {
      return res.status(400).json({
        error: 'Invalid standup type',
        message: 'Type must be daily, weekly, or monthly'
      });
    }

    // Check if user already submitted this type of standup today
    const today = new Date().toISOString().split('T')[0];
    const existingStandup = await getRow(
      'SELECT id FROM standups WHERE user_id = $1 AND type = $2 AND DATE(submitted_at) = $3',
      [userId, type, today]
    );

    if (existingStandup) {
      return res.status(409).json({
        error: 'Standup already submitted',
        message: `You have already submitted a ${type} standup today`
      });
    }

    // Create new standup record
    const result = await query(
      'INSERT INTO standups (user_id, type, content, external_link, submitted_at) VALUES ($1, $2, $3, $4, NOW()) RETURNING id, type, content, external_link, submitted_at',
      [userId, type, content, externalLink || null]
    );

    const standup = result.rows[0];

    res.status(201).json({
      message: 'Standup submitted successfully',
      standup: {
        id: standup.id,
        type: standup.type,
        content: standup.content,
        externalLink: standup.external_link,
        submittedAt: standup.submitted_at
      }
    });

  } catch (error) {
    console.error('Standup submission error:', error);
    res.status(500).json({
      error: 'Standup submission failed',
      message: 'Failed to submit standup'
    });
  }
});

// Get today's standups
router.get('/today', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const today = new Date().toISOString().split('T')[0];

    const standups = await getRows(
      'SELECT id, type, content, external_link, submitted_at FROM standups WHERE user_id = $1 AND DATE(submitted_at) = $2 ORDER BY submitted_at DESC',
      [userId, today]
    );

    res.json({
      standups: standups.map(standup => ({
        id: standup.id,
        type: standup.type,
        content: standup.content,
        externalLink: standup.external_link,
        submittedAt: standup.submitted_at
      })),
      total: standups.length
    });

  } catch (error) {
    console.error('Get standups error:', error);
    res.status(500).json({
      error: 'Failed to get standups',
      message: 'Failed to retrieve standups'
    });
  }
});

// Get standup history
router.get('/history', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { type, limit = 30, offset = 0 } = req.query;

    let query = 'SELECT id, type, content, external_link, submitted_at FROM standups WHERE user_id = $1';
    let params = [userId];
    let paramIndex = 2;

    if (type) {
      query += ` AND type = $${paramIndex}`;
      params.push(type);
      paramIndex++;
    }

    query += ` ORDER BY submitted_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(parseInt(limit), parseInt(offset));

    const standups = await getRows(query, params);

    res.json({
      standups: standups.map(standup => ({
        id: standup.id,
        type: standup.type,
        content: standup.content,
        externalLink: standup.external_link,
        submittedAt: standup.submitted_at
      })),
      total: standups.length
    });

  } catch (error) {
    console.error('Get history error:', error);
    res.status(500).json({
      error: 'Failed to get standup history',
      message: 'Failed to retrieve standup history'
    });
  }
});

// Get standup statistics
router.get('/stats', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { days = 30 } = req.query;

    const stats = await getRows(
      `SELECT 
        type,
        COUNT(*) as count,
        DATE(submitted_at) as date
       FROM standups 
       WHERE user_id = $1 
       AND submitted_at >= NOW() - INTERVAL '${days} days'
       GROUP BY type, DATE(submitted_at)
       ORDER BY date DESC, type`,
      [userId]
    );

    // Group by type
    const statsByType = {
      daily: 0,
      weekly: 0,
      monthly: 0
    };

    stats.forEach(stat => {
      statsByType[stat.type] += parseInt(stat.count);
    });

    res.json({
      stats: statsByType,
      total: Object.values(statsByType).reduce((a, b) => a + b, 0),
      period: `${days} days`
    });

  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({
      error: 'Failed to get standup statistics',
      message: 'Failed to retrieve standup statistics'
    });
  }
});

module.exports = router; 