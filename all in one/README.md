# All In One App - Backend

A Node.js/Express backend for attendance tracking and standup management with PostgreSQL database integration via Retool.

## 🚀 Features

- **User Authentication** with JWT tokens
- **Attendance Tracking** (check-in/check-out)
- **Standup Management** (daily, weekly, monthly)
- **Work Email Validation** (@globalcitizenshipfoundation.org)
- **RESTful API** with comprehensive endpoints
- **PostgreSQL Database** integration
- **Security Features** (rate limiting, CORS, helmet)

## 📋 Prerequisites

- Node.js (v14 or higher)
- PostgreSQL database (via Retool)
- npm or yarn package manager

## 🛠️ Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Environment Configuration

1. Copy the environment template:
```bash
cp env.example .env
```

2. Update `.env` with your database credentials:
```env
# Server Configuration
PORT=3000
NODE_ENV=development

# Database Configuration (PostgreSQL via Retool)
DB_HOST=your-retool-postgres-host
DB_PORT=5432
DB_NAME=your-database-name
DB_USER=your-database-user
DB_PASSWORD=your-database-password

# JWT Secret for authentication
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

# CORS Configuration
CORS_ORIGIN=http://localhost:5500

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

### 3. Retool PostgreSQL Setup

1. **Create a new Retool app**
2. **Add PostgreSQL resource:**
   - Go to Resources → Create New Resource
   - Select PostgreSQL
   - Enter your database credentials
   - Test the connection

3. **Get connection details:**
   - Host: Your PostgreSQL host
   - Port: 5432 (default)
   - Database: Your database name
   - Username: Your database user
   - Password: Your database password

### 4. Initialize Database

```bash
npm run init-db
```

This will create all necessary tables and indexes.

### 5. Start the Server

**Development mode:**
```bash
npm run dev
```

**Production mode:**
```bash
npm start
```

The server will start on `http://localhost:3000`

## 📊 Database Schema

### Users Table
```sql
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  role VARCHAR(100) DEFAULT 'Employee',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Attendance Table
```sql
CREATE TABLE attendance (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  check_in_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  check_out_time TIMESTAMP NULL,
  status VARCHAR(50) DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Standups Table
```sql
CREATE TABLE standups (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  type VARCHAR(50) NOT NULL CHECK (type IN ('daily', 'weekly', 'monthly')),
  content TEXT NOT NULL,
  external_link VARCHAR(500) NULL,
  submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## 🔗 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/profile` - Get user profile

### Attendance
- `POST /api/attendance/check-in` - Check in
- `POST /api/attendance/check-out` - Check out
- `GET /api/attendance/today` - Get today's attendance
- `GET /api/attendance/history` - Get attendance history

### Standups
- `POST /api/standups/submit` - Submit standup
- `GET /api/standups/today` - Get today's standups
- `GET /api/standups/history` - Get standup history
- `GET /api/standups/stats` - Get standup statistics

### Users
- `GET /api/users` - Get all users (admin)
- `GET /api/users/:id` - Get user by ID
- `PUT /api/users/profile` - Update user profile
- `GET /api/users/:id/stats` - Get user statistics

## 🔐 Authentication

All protected endpoints require a JWT token in the Authorization header:
```
Authorization: Bearer <your-jwt-token>
```

## 📝 Usage Examples

### Register a User
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "alex@globalcitizenshipfoundation.org",
    "name": "Alex Johnson",
    "role": "UI Designer"
  }'
```

### Login
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "alex@globalcitizenshipfoundation.org"
  }'
```

### Check In
```bash
curl -X POST http://localhost:3000/api/attendance/check-in \
  -H "Authorization: Bearer <your-jwt-token>"
```

### Submit Standup
```bash
curl -X POST http://localhost:3000/api/standups/submit \
  -H "Authorization: Bearer <your-jwt-token>" \
  -H "Content-Type: application/json" \
  -d '{
    "type": "daily",
    "content": "Completed dashboard UI. Working on responsive design.",
    "externalLink": "https://dailyupdates.paperform.co/"
  }'
```

## 🔧 Development

### Project Structure
```
├── config/
│   └── database.js          # Database configuration
├── routes/
│   ├── auth.js             # Authentication routes
│   ├── attendance.js       # Attendance routes
│   ├── standups.js         # Standup routes
│   └── users.js            # User routes
├── scripts/
│   └── init-database.js    # Database initialization
├── server.js               # Main server file
├── package.json            # Dependencies
└── README.md              # This file
```

### Available Scripts
- `npm start` - Start production server
- `npm run dev` - Start development server with nodemon
- `npm run init-db` - Initialize database tables

## 🚨 Security Features

- **Rate Limiting** - Prevents abuse
- **CORS Protection** - Controls cross-origin requests
- **Helmet** - Security headers
- **JWT Authentication** - Secure token-based auth
- **Input Validation** - Prevents injection attacks
- **SQL Parameterization** - Prevents SQL injection

## 🔍 Health Check

Check if the server is running:
```bash
curl http://localhost:3000/health
```

## 📞 Support

For issues or questions:
1. Check the console logs for error messages
2. Verify your database connection
3. Ensure all environment variables are set correctly

## 🎯 Next Steps

1. **Frontend Integration** - Connect your HTML pages to the API
2. **Google OAuth** - Add Google login for work emails
3. **Email Notifications** - Add reminder emails for standups
4. **Admin Dashboard** - Create admin interface in Retool
5. **Analytics** - Add detailed reporting features 