require('dotenv').config({ path: require('path').resolve(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const User = require('./models/User');

// Route Imports
const authRoutes = require('./routes/authRoutes');
const brandRoutes = require('./routes/brandRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const activityRoutes = require('./routes/activityRoutes');
const renewalRoutes = require('./routes/renewalRoutes');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Database Connection
connectDB().then(() => {
  // Auto-seed admin user after database connection is established
  seedAdminUser();
});

// Seed default administrator if users collection is empty
const seedAdminUser = async () => {
  try {
    const userCount = await User.countDocuments();
    if (userCount === 0) {
      const username = process.env.ADMIN_USERNAME || 'admin';
      const password = process.env.ADMIN_PASSWORD || 'AdminPass123!';
      
      const admin = new User({
        username,
        password,
        role: 'admin'
      });
      await admin.save();
      console.log(`[SEED] Automatically seeded default administrator user:`);
      console.log(`       Username: ${username}`);
      console.log(`       Password: ${password}`);
    }
  } catch (error) {
    console.error('[SEED] Error seeding default administrator user:', error.message);
  }
};

// Route Registrations
app.use('/api/auth', authRoutes);
app.use('/api/brands', brandRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/activities', activityRoutes);
app.use('/api/renewals', renewalRoutes);

// Root Endpoint for sanity checks
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date(),
    uptime: process.uptime()
  });
});

// Serve static assets in production
if (process.env.NODE_ENV === 'production') {
  const path = require('path');
  app.use(express.static(path.join(__dirname, '../client/dist')));

  app.get('*', (req, res) => {
    res.sendFile(path.resolve(__dirname, '..', 'client', 'dist', 'index.html'));
  });
}

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled Server Error:', err.stack);
  res.status(500).json({
    success: false,
    message: 'An unexpected internal server error occurred'
  });
});

const PORT = process.env.PORT || 5001;

if (process.env.NODE_ENV !== 'production' || !process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`Route Mobile Token CRM Server is running on port ${PORT}`);
    console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  });
}

module.exports = app;
