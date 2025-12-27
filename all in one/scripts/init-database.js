require('dotenv').config();
const { query } = require('../config/database');

async function initializeDatabase() {
  try {
    console.log('🚀 Starting database initialization...');

    // Create users table
    console.log('📝 Creating users table...');
    await query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        name VARCHAR(255) NOT NULL,
        role VARCHAR(100) DEFAULT 'Employee',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✅ Users table created successfully');

    // Create attendance table
    console.log('📝 Creating attendance table...');
    await query(`
      CREATE TABLE IF NOT EXISTS attendance (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        check_in_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        check_out_time TIMESTAMP NULL,
        status VARCHAR(50) DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✅ Attendance table created successfully');

    // Create standups table
    console.log('📝 Creating standups table...');
    await query(`
      CREATE TABLE IF NOT EXISTS standups (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        type VARCHAR(50) NOT NULL CHECK (type IN ('daily', 'weekly', 'monthly')),
        content TEXT NOT NULL,
        external_link VARCHAR(500) NULL,
        submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✅ Standups table created successfully');

    // Create indexes for better performance
    console.log('📝 Creating indexes...');
    
    // Users table indexes
    await query('CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)');
    await query('CREATE INDEX IF NOT EXISTS idx_users_role ON users(role)');
    
    // Attendance table indexes
    await query('CREATE INDEX IF NOT EXISTS idx_attendance_user_id ON attendance(user_id)');
    await query('CREATE INDEX IF NOT EXISTS idx_attendance_check_in_time ON attendance(check_in_time)');
    await query('CREATE INDEX IF NOT EXISTS idx_attendance_status ON attendance(status)');
    
    // Standups table indexes
    await query('CREATE INDEX IF NOT EXISTS idx_standups_user_id ON standups(user_id)');
    await query('CREATE INDEX IF NOT EXISTS idx_standups_type ON standups(type)');
    await query('CREATE INDEX IF NOT EXISTS idx_standups_submitted_at ON standups(submitted_at)');
    
    console.log('✅ Indexes created successfully');

    // Insert sample data (optional)
    console.log('📝 Inserting sample data...');
    
    // Sample user
    const sampleUser = await query(`
      INSERT INTO users (email, name, role) 
      VALUES ($1, $2, $3) 
      ON CONFLICT (email) DO NOTHING 
      RETURNING id`,
      ['alex@globalcitizenshipfoundation.org', 'Alex Johnson', 'UI Designer']
    );

    if (sampleUser.rows.length > 0) {
      const userId = sampleUser.rows[0].id;
      
      // Sample attendance record
      await query(`
        INSERT INTO attendance (user_id, check_in_time, status) 
        VALUES ($1, NOW(), 'active')
        ON CONFLICT DO NOTHING`,
        [userId]
      );

      // Sample standup
      await query(`
        INSERT INTO standups (user_id, type, content) 
        VALUES ($1, $2, $3)
        ON CONFLICT DO NOTHING`,
        [userId, 'daily', 'Completed UI design for dashboard. Working on responsive layout.']
      );

      console.log('✅ Sample data inserted successfully');
    } else {
      console.log('ℹ️ Sample user already exists, skipping sample data');
    }

    console.log('🎉 Database initialization completed successfully!');
    console.log('\n📊 Database Schema:');
    console.log('├── users (id, email, name, role, created_at)');
    console.log('├── attendance (id, user_id, check_in_time, check_out_time, status)');
    console.log('└── standups (id, user_id, type, content, external_link, submitted_at)');
    
    console.log('\n🔗 API Endpoints:');
    console.log('├── POST /api/auth/register - Register new user');
    console.log('├── POST /api/auth/login - Login user');
    console.log('├── GET /api/auth/profile - Get user profile');
    console.log('├── POST /api/attendance/check-in - Check in');
    console.log('├── POST /api/attendance/check-out - Check out');
    console.log('├── GET /api/attendance/today - Get today\'s attendance');
    console.log('├── POST /api/standups/submit - Submit standup');
    console.log('└── GET /api/standups/today - Get today\'s standups');

  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    process.exit(1);
  }
}

// Run initialization if this file is executed directly
if (require.main === module) {
  initializeDatabase()
    .then(() => {
      console.log('\n✨ Ready to start the server!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Initialization failed:', error);
      process.exit(1);
    });
}

module.exports = { initializeDatabase }; 