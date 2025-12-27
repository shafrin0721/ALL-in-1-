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

// Check-in user
router.post('/check-in', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD format

    // Check if user already checked in today
    const existingCheckIn = await getRow(
      'SELECT id, check_in_time FROM attendance WHERE user_id = $1 AND DATE(check_in_time) = $2',
      [userId, today]
    );

    if (existingCheckIn) {
      return res.status(409).json({
        error: 'Already checked in',
        message: 'You have already checked in today',
        checkInTime: existingCheckIn.check_in_time
      });
    }

    // Create new attendance record
    const result = await query(
      'INSERT INTO attendance (user_id, check_in_time, status) VALUES ($1, NOW(), $2) RETURNING id, check_in_time, status',
      [userId, 'active']
    );

    const attendance = result.rows[0];

    res.status(201).json({
      message: 'Check-in successful',
      attendance: {
        id: attendance.id,
        checkInTime: attendance.check_in_time,
        status: attendance.status
      }
    });

  } catch (error) {
    console.error('Check-in error:', error);
    res.status(500).json({
      error: 'Check-in failed',
      message: 'Failed to check in'
    });
  }
});

// Check-out user
router.post('/check-out', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD format

    // Find today's attendance record
    const attendance = await getRow(
      'SELECT id, check_in_time, check_out_time, status FROM attendance WHERE user_id = $1 AND DATE(check_in_time) = $2',
      [userId, today]
    );

    if (!attendance) {
      return res.status(404).json({
        error: 'No check-in found',
        message: 'You need to check in first before checking out'
      });
    }

    if (attendance.check_out_time) {
      return res.status(409).json({
        error: 'Already checked out',
        message: 'You have already checked out today',
        checkOutTime: attendance.check_out_time
      });
    }

    // Update attendance with check-out time
    const result = await query(
      'UPDATE attendance SET check_out_time = NOW(), status = $1 WHERE id = $2 RETURNING id, check_in_time, check_out_time, status',
      ['completed', attendance.id]
    );

    const updatedAttendance = result.rows[0];

    // Calculate duration
    const duration = new Date(updatedAttendance.check_out_time) - new Date(updatedAttendance.check_in_time);
    const hours = Math.floor(duration / (1000 * 60 * 60));
    const minutes = Math.floor((duration % (1000 * 60 * 60)) / (1000 * 60));

    res.json({
      message: 'Check-out successful',
      attendance: {
        id: updatedAttendance.id,
        checkInTime: updatedAttendance.check_in_time,
        checkOutTime: updatedAttendance.check_out_time,
        status: updatedAttendance.status,
        duration: `${hours}h ${minutes}m`
      }
    });

  } catch (error) {
    console.error('Check-out error:', error);
    res.status(500).json({
      error: 'Check-out failed',
      message: 'Failed to check out'
    });
  }
});

// Get today's attendance status
router.get('/today', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD format

    const attendance = await getRow(
      'SELECT id, check_in_time, check_out_time, status FROM attendance WHERE user_id = $1 AND DATE(check_in_time) = $2',
      [userId, today]
    );

    if (!attendance) {
      return res.json({
        status: 'not_checked_in',
        message: 'No attendance record for today'
      });
    }

    let duration = null;
    if (attendance.check_out_time) {
      const durationMs = new Date(attendance.check_out_time) - new Date(attendance.check_in_time);
      const hours = Math.floor(durationMs / (1000 * 60 * 60));
      const minutes = Math.floor((durationMs % (1000 * 60 * 60)) / (1000 * 60));
      duration = `${hours}h ${minutes}m`;
    } else {
      const durationMs = new Date() - new Date(attendance.check_in_time);
      const hours = Math.floor(durationMs / (1000 * 60 * 60));
      const minutes = Math.floor((durationMs % (1000 * 60 * 60)) / (1000 * 60));
      duration = `${hours}h ${minutes}m`;
    }

    res.json({
      status: attendance.status,
      checkInTime: attendance.check_in_time,
      checkOutTime: attendance.check_out_time,
      duration,
      canCheckOut: attendance.status === 'active' && !attendance.check_out_time
    });

  } catch (error) {
    console.error('Get attendance error:', error);
    res.status(500).json({
      error: 'Failed to get attendance',
      message: 'Failed to retrieve attendance information'
    });
  }
});

// Get attendance history
router.get('/history', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { limit = 30, offset = 0 } = req.query;

    const attendanceHistory = await getRows(
      `SELECT id, check_in_time, check_out_time, status 
       FROM attendance 
       WHERE user_id = $1 
       ORDER BY check_in_time DESC 
       LIMIT $2 OFFSET $3`,
      [userId, parseInt(limit), parseInt(offset)]
    );

    // Calculate duration for each record
    const historyWithDuration = attendanceHistory.map(record => {
      let duration = null;
      if (record.check_out_time) {
        const durationMs = new Date(record.check_out_time) - new Date(record.check_in_time);
        const hours = Math.floor(durationMs / (1000 * 60 * 60));
        const minutes = Math.floor((durationMs % (1000 * 60 * 60)) / (1000 * 60));
        duration = `${hours}h ${minutes}m`;
      }

      return {
        id: record.id,
        checkInTime: record.check_in_time,
        checkOutTime: record.check_out_time,
        status: record.status,
        duration
      };
    });

    res.json({
      attendance: historyWithDuration,
      total: historyWithDuration.length
    });

  } catch (error) {
    console.error('Get history error:', error);
    res.status(500).json({
      error: 'Failed to get attendance history',
      message: 'Failed to retrieve attendance history'
    });
  }
});

module.exports = router; 