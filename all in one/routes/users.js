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

// Get all users (admin only)
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { limit = 50, offset = 0, role } = req.query;

    let query = 'SELECT id, email, name, role, created_at FROM users';
    let params = [];
    let paramIndex = 1;

    if (role) {
      query += ` WHERE role = $${paramIndex}`;
      params.push(role);
      paramIndex++;
    }

    query += ` ORDER BY created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(parseInt(limit), parseInt(offset));

    const users = await getRows(query, params);

    res.json({
      users: users.map(user => ({
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        created_at: user.created_at
      })),
      total: users.length
    });

  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({
      error: 'Failed to get users',
      message: 'Failed to retrieve users'
    });
  }
});

// Get user by ID
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const userId = req.params.id;

    const user = await getRow(
      'SELECT id, email, name, role, created_at FROM users WHERE id = $1',
      [userId]
    );

    if (!user) {
      return res.status(404).json({
        error: 'User not found',
        message: 'User with this ID does not exist'
      });
    }

    res.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        created_at: user.created_at
      }
    });

  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      error: 'Failed to get user',
      message: 'Failed to retrieve user information'
    });
  }
});

// Update user profile
router.put('/profile', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { name, role } = req.body;

    // Validate required fields
    if (!name) {
      return res.status(400).json({
        error: 'Missing required fields',
        message: 'Name is required'
      });
    }

    // Update user profile
    const result = await query(
      'UPDATE users SET name = $1, role = COALESCE($2, role) WHERE id = $3 RETURNING id, email, name, role, created_at',
      [name, role, userId]
    );

    const user = result.rows[0];

    res.json({
      message: 'Profile updated successfully',
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        created_at: user.created_at
      }
    });

  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      error: 'Profile update failed',
      message: 'Failed to update profile'
    });
  }
});

// Get user statistics
router.get('/:id/stats', authenticateToken, async (req, res) => {
  try {
    const userId = req.params.id;
    const { days = 30 } = req.query;

    // Get attendance stats
    const attendanceStats = await getRow(
      `SELECT 
        COUNT(*) as total_days,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_days,
        COUNT(CASE WHEN status = 'active' THEN 1 END) as active_days
       FROM attendance 
       WHERE user_id = $1 
       AND check_in_time >= NOW() - INTERVAL '${days} days'`,
      [userId]
    );

    // Get standup stats
    const standupStats = await getRow(
      `SELECT 
        COUNT(*) as total_standups,
        COUNT(CASE WHEN type = 'daily' THEN 1 END) as daily_standups,
        COUNT(CASE WHEN type = 'weekly' THEN 1 END) as weekly_standups,
        COUNT(CASE WHEN type = 'monthly' THEN 1 END) as monthly_standups
       FROM standups 
       WHERE user_id = $1 
       AND submitted_at >= NOW() - INTERVAL '${days} days'`,
      [userId]
    );

    // Calculate attendance percentage
    const attendancePercentage = attendanceStats.total_days > 0 
      ? Math.round((attendanceStats.completed_days / attendanceStats.total_days) * 100)
      : 0;

    res.json({
      period: `${days} days`,
      attendance: {
        totalDays: parseInt(attendanceStats.total_days),
        completedDays: parseInt(attendanceStats.completed_days),
        activeDays: parseInt(attendanceStats.active_days),
        percentage: attendancePercentage
      },
      standups: {
        total: parseInt(standupStats.total_standups),
        daily: parseInt(standupStats.daily_standups),
        weekly: parseInt(standupStats.weekly_standups),
        monthly: parseInt(standupStats.monthly_standups)
      }
    });

  } catch (error) {
    console.error('Get user stats error:', error);
    res.status(500).json({
      error: 'Failed to get user statistics',
      message: 'Failed to retrieve user statistics'
    });
  }
});

module.exports = router; 