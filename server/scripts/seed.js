require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const User = require('../models/User');
const Brand = require('../models/Brand');
const Activity = require('../models/Activity');

const seedData = async () => {
  try {
    const mongoUri = process.env.MONGODB_URI;
    if (!mongoUri) {
      console.error('Error: MONGODB_URI is not defined in environment variables.');
      process.exit(1);
    }

    console.log('Connecting to database for seeding...');
    await mongoose.connect(mongoUri);
    console.log('Connected! Cleaning collections...');

    // Clear existing collections
    await User.deleteMany({});
    await Brand.deleteMany({});
    await Activity.deleteMany({});
    console.log('Cleared existing users, brands, and activities.');

    // 1. Seed Users
    console.log('Seeding users...');
    const adminPassword = process.env.ADMIN_PASSWORD || 'AdminPass123!';
    const admin = new User({
      username: process.env.ADMIN_USERNAME || 'admin',
      password: adminPassword,
      role: 'admin'
    });
    await admin.save();

    const viewer = new User({
      username: 'viewer',
      password: 'ViewerPass123!',
      role: 'viewer'
    });
    await viewer.save();

    console.log(`Users seeded successfully:`);
    console.log(`- Admin: username: '${admin.username}', password: '${adminPassword}'`);
    console.log(`- Viewer: username: 'viewer', password: 'ViewerPass123!'`);

    // 2. Define dates relative to "current time" (July 5th, 2026)
    // Healthy: expiry in > 7 days (e.g. 15 days, 30 days)
    // Expiring Soon: expiry in <= 7 days (e.g. 3 days, 5 days)
    // Expired: expiry in past (e.g. -2 days, -10 days)

    const baseDate = new Date('2026-07-05T00:00:00Z');

    const addDays = (date, days) => {
      const result = new Date(date);
      result.setDate(result.getDate() + days);
      return result;
    };

    console.log('Seeding brands...');
    const brandsData = [
      {
        name: 'Nike India',
        clientId: 'NIKE-IN-WA-01',
        provider: 'Route Mobile',
        rmlUsername: 'nike_rml_user',
        primaryToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.nike_token_1.xyz',
        secondaryToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.nike_token_2.abc',
        primaryExpiry: addDays(baseDate, 30), // 30 days from now (Healthy)
        secondaryExpiry: addDays(baseDate, 60), // 60 days from now (Healthy)
        status: 'Healthy',
        notes: 'Nike India retail WhatsApp notifications client. Clean traffic.'
      },
      {
        name: 'Amazon Prime IN',
        clientId: 'AMZN-PRIME-WA',
        provider: 'Route Mobile',
        rmlUsername: 'amazon_prime_rml',
        primaryToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.amzn_token_1.xyz',
        secondaryToken: '',
        primaryExpiry: addDays(baseDate, 4), // 4 days from now (Expiring Soon)
        secondaryExpiry: null,
        status: 'Healthy', // Will be recalculated to 'Expiring Soon'
        notes: 'Needs primary token renewal. Secondary token not configured yet.'
      },
      {
        name: 'Uber Technologies India',
        clientId: 'UBER-IN-RML-02',
        provider: 'Route Mobile',
        rmlUsername: 'uber_india_rml',
        primaryToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.uber_token_1.xyz',
        secondaryToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.uber_token_2.abc',
        primaryExpiry: addDays(baseDate, -2), // Expired 2 days ago
        secondaryExpiry: addDays(baseDate, -15), // Expired 15 days ago
        status: 'Healthy', // Will be recalculated to 'Expired'
        notes: 'WhatsApp ride status notifications. High traffic client. Requires immediate renewal.'
      },
      {
        name: 'Zomato Delivery',
        clientId: 'ZOMATO-WA-DLV',
        provider: 'Route Mobile',
        rmlUsername: 'zomato_wa_user',
        primaryToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.zomato_token_1.xyz',
        secondaryToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.zomato_token_2.abc',
        primaryExpiry: addDays(baseDate, 45), // Healthy
        secondaryExpiry: addDays(baseDate, 3), // Secondary expiring soon
        status: 'Healthy', // Overall Status will be Expiring Soon because secondary is expiring in 3 days!
        notes: 'Delivery alert messages. Primary token renewed recently. Secondary token requires renewal soon.'
      },
      {
        name: 'HDFC Bank OTP Service',
        clientId: 'HDFC-OTP-WA-99',
        provider: 'Route Mobile',
        rmlUsername: 'hdfc_otp_rml',
        primaryToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.hdfc_token_1.xyz',
        secondaryToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.hdfc_token_2.abc',
        primaryExpiry: addDays(baseDate, 120), // Healthy
        secondaryExpiry: addDays(baseDate, 150), // Healthy
        status: 'Healthy',
        notes: 'Critical high priority OTP services. Expiry monitored closely.'
      },
      {
        name: 'Flipkart Logistics',
        clientId: 'FK-LOG-WA-04',
        provider: 'Route Mobile',
        rmlUsername: 'flipkart_log_user',
        primaryToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.fk_token_1.xyz',
        secondaryToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.fk_token_2.abc',
        primaryExpiry: addDays(baseDate, 14), // Healthy
        secondaryExpiry: addDays(baseDate, 18), // Healthy
        status: 'Healthy',
        notes: 'Order status notifications.'
      },
      {
        name: 'Tata Sky Support',
        clientId: 'TATA-SKY-SUPP',
        provider: 'Route Mobile',
        rmlUsername: 'tatasky_supp_rml',
        primaryToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.tata_token_1.xyz',
        secondaryToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.tata_token_2.abc',
        primaryExpiry: addDays(baseDate, -40), // Expired
        secondaryExpiry: addDays(baseDate, 20), // Healthy secondary
        status: 'Healthy', // Overall Status will be 'Expired' because primary is expired!
        notes: 'Support system. Primary token is expired.'
      },
      {
        name: 'MakeMyTrip Alerts',
        clientId: 'MMT-ALERTS-WA',
        provider: 'Route Mobile',
        rmlUsername: 'mmt_alerts_rml',
        primaryToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.mmt_token_1.xyz',
        secondaryToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.mmt_token_2.abc',
        primaryExpiry: addDays(baseDate, 30),
        secondaryExpiry: addDays(baseDate, 40),
        status: 'Inactive', // Manually set to Inactive, must remain Inactive
        notes: 'Client account suspended. Deactivated WhatsApp API gateway.'
      }
    ];

    const seededBrands = [];
    for (const b of brandsData) {
      const brandDoc = new Brand(b);
      const saved = await brandDoc.save();
      seededBrands.push(saved);
    }
    console.log(`Seeded ${seededBrands.length} brands.`);

    // 3. Seed Activity Logs
    console.log('Seeding activity logs...');
    const activities = [
      {
        brandId: seededBrands[0]._id,
        brandName: seededBrands[0].name,
        action: 'CREATE',
        description: `Created brand client 'Nike India' with Client ID: NIKE-IN-WA-01`,
        performedBy: 'admin',
        timestamp: addDays(baseDate, -10)
      },
      {
        brandId: seededBrands[1]._id,
        brandName: seededBrands[1].name,
        action: 'CREATE',
        description: `Created brand client 'Amazon Prime IN' with Client ID: AMZN-PRIME-WA`,
        performedBy: 'admin',
        timestamp: addDays(baseDate, -8)
      },
      {
        brandId: seededBrands[2]._id,
        brandName: seededBrands[2].name,
        action: 'CREATE',
        description: `Created brand client 'Uber Technologies India' with Client ID: UBER-IN-RML-02`,
        performedBy: 'admin',
        timestamp: addDays(baseDate, -6)
      },
      {
        brandId: seededBrands[2]._id,
        brandName: seededBrands[2].name,
        action: 'EDIT',
        description: `Updated brand 'Uber Technologies India'. Changes: notes: 'None' → 'WhatsApp ride status notifications...'`,
        performedBy: 'admin',
        timestamp: addDays(baseDate, -4)
      },
      {
        brandId: seededBrands[7]._id,
        brandName: seededBrands[7].name,
        action: 'CREATE',
        description: `Created brand client 'MakeMyTrip Alerts' with Client ID: MMT-ALERTS-WA`,
        performedBy: 'admin',
        timestamp: addDays(baseDate, -3)
      },
      {
        brandId: seededBrands[7]._id,
        brandName: seededBrands[7].name,
        action: 'EDIT',
        description: `Updated brand 'MakeMyTrip Alerts'. Changes: status: 'Healthy' → 'Inactive'`,
        performedBy: 'admin',
        timestamp: addDays(baseDate, -2)
      }
    ];

    await Activity.insertMany(activities);
    console.log('Seeded activity logs.');

    console.log('Database seeding process completed successfully!');
    mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('Error seeding database:', error.message);
    mongoose.connection.close();
    process.exit(1);
  }
};

seedData();
