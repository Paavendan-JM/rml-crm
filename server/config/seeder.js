const User = require('../models/User');
const Brand = require('../models/Brand');
const Activity = require('../models/Activity');
const Renewal = require('../models/Renewal');

const seedDatabase = async () => {
  try {
    const userCount = await User.countDocuments();
    const brandCount = await Brand.countDocuments();
    
    if (userCount > 0 || brandCount > 0) {
      console.log('[SEED] Database already has data. Skipping automatic seeding.');
      return;
    }
    
    console.log('[SEED] Database is empty. Starting automatic database seeding...');
    
    // 1. Seed Users
    console.log('[SEED] Seeding users...');
    const adminPassword = process.env.ADMIN_PASSWORD || 'AdminPass123!';
    const adminUsername = process.env.ADMIN_USERNAME || 'admin';
    const admin = new User({
      username: adminUsername,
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

    console.log(`[SEED] Users seeded: Admin ('${adminUsername}'), Viewer ('viewer')`);

    // 2. Seed Brands
    const baseDate = new Date('2026-07-05T00:00:00Z');
    const addDays = (date, days) => {
      const result = new Date(date);
      result.setDate(result.getDate() + days);
      return result;
    };

    console.log('[SEED] Seeding brands...');
    const brandsData = [
      {
        name: 'Nike India',
        clientId: 'NIKE-IN-WA-01',
        provider: 'Route Mobile',
        rmlUsername: 'nike_rml_user',
        primaryToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.nike_token_1.xyz',
        secondaryToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.nike_token_2.abc',
        primaryExpiry: addDays(baseDate, 30),
        secondaryExpiry: addDays(baseDate, 60),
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
        primaryExpiry: addDays(baseDate, 4),
        secondaryExpiry: null,
        status: 'Healthy',
        notes: 'Needs primary token renewal. Secondary token not configured yet.'
      },
      {
        name: 'Uber Technologies India',
        clientId: 'UBER-IN-RML-02',
        provider: 'Route Mobile',
        rmlUsername: 'uber_india_rml',
        primaryToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.uber_token_1.xyz',
        secondaryToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.uber_token_2.abc',
        primaryExpiry: addDays(baseDate, -2),
        secondaryExpiry: addDays(baseDate, -15),
        status: 'Healthy',
        notes: 'WhatsApp ride status notifications. High traffic client. Requires immediate renewal.'
      },
      {
        name: 'Zomato Delivery',
        clientId: 'ZOMATO-WA-DLV',
        provider: 'Route Mobile',
        rmlUsername: 'zomato_wa_user',
        primaryToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.zomato_token_1.xyz',
        secondaryToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.zomato_token_2.abc',
        primaryExpiry: addDays(baseDate, 45),
        secondaryExpiry: addDays(baseDate, 3),
        status: 'Healthy',
        notes: 'Delivery alert messages. Primary token renewed recently. Secondary token requires renewal soon.'
      },
      {
        name: 'HDFC Bank OTP Service',
        clientId: 'HDFC-OTP-WA-99',
        provider: 'Route Mobile',
        rmlUsername: 'hdfc_otp_rml',
        primaryToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.hdfc_token_1.xyz',
        secondaryToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.hdfc_token_2.abc',
        primaryExpiry: addDays(baseDate, 120),
        secondaryExpiry: addDays(baseDate, 150),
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
        primaryExpiry: addDays(baseDate, 14),
        secondaryExpiry: addDays(baseDate, 18),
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
        primaryExpiry: addDays(baseDate, -40),
        secondaryExpiry: addDays(baseDate, 20),
        status: 'Healthy',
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
        status: 'Inactive',
        notes: 'Client account suspended. Deactivated WhatsApp API gateway.'
      }
    ];

    const seededBrands = [];
    for (const b of brandsData) {
      const brandDoc = new Brand(b);
      const saved = await brandDoc.save();
      seededBrands.push(saved);
    }
    console.log(`[SEED] Seeded ${seededBrands.length} brands.`);

    // 3. Seed Renewals
    console.log('[SEED] Seeding renewals...');
    const renewalsData = [
      {
        brandId: seededBrands[0]._id,
        currentPrimaryToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.nike_token_old_1.xyz',
        currentSecondaryToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.nike_token_old_2.abc',
        newPrimaryToken: seededBrands[0].primaryToken,
        newSecondaryToken: seededBrands[0].secondaryToken,
        currentPrimaryExpiry: addDays(baseDate, -30),
        currentSecondaryExpiry: addDays(baseDate, -15),
        newPrimaryExpiry: seededBrands[0].primaryExpiry,
        newSecondaryExpiry: seededBrands[0].secondaryExpiry,
        status: 'Completed',
        requestedBy: 'admin',
        requestedDate: addDays(baseDate, -20),
        mailSent: true,
        mailSentDate: addDays(baseDate, -20),
        responseReceived: true,
        responseReceivedDate: addDays(baseDate, -18),
        approvedBy: 'admin',
        approvedDate: addDays(baseDate, -17),
        completedDate: addDays(baseDate, -17),
        remarks: 'Previous tokens were expired. Fully renewed and verified.'
      },
      {
        brandId: seededBrands[1]._id,
        currentPrimaryToken: seededBrands[1].primaryToken,
        currentSecondaryToken: '',
        currentPrimaryExpiry: seededBrands[1].primaryExpiry,
        currentSecondaryExpiry: null,
        status: 'Waiting for RML',
        requestedBy: 'admin',
        requestedDate: addDays(baseDate, -2),
        requestMethod: 'MANUAL',
        requestEmailSubject: 'WhatsApp API Token Renewal Request: Amazon Prime IN',
        requestEmailBody: 'Hi Route Mobile Team, please renew the JWT token for Amazon Prime IN account.',
        mailSent: true,
        mailSentDate: addDays(baseDate, -2),
        remarks: 'Sent request to RML team support. Waiting for response.'
      },
      {
        brandId: seededBrands[3]._id,
        currentPrimaryToken: seededBrands[3].primaryToken,
        currentSecondaryToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.zomato_token_old_2.abc',
        newPrimaryToken: seededBrands[3].primaryToken,
        newSecondaryToken: seededBrands[3].secondaryToken,
        currentPrimaryExpiry: seededBrands[3].primaryExpiry,
        currentSecondaryExpiry: addDays(baseDate, -10),
        newPrimaryExpiry: seededBrands[3].primaryExpiry,
        newSecondaryExpiry: seededBrands[3].secondaryExpiry,
        status: 'Pending Approval',
        requestedBy: 'admin',
        requestedDate: addDays(baseDate, -4),
        mailSent: true,
        mailSentDate: addDays(baseDate, -4),
        responseReceived: true,
        responseReceivedDate: addDays(baseDate, -1),
        remarks: 'New secondary token received. Awaiting admin approval and apply.'
      },
      {
        brandId: seededBrands[6]._id,
        currentPrimaryToken: seededBrands[6].primaryToken,
        currentSecondaryToken: seededBrands[6].secondaryToken,
        currentPrimaryExpiry: seededBrands[6].primaryExpiry,
        currentSecondaryExpiry: seededBrands[6].secondaryExpiry,
        status: 'Cancelled',
        requestedBy: 'admin',
        requestedDate: addDays(baseDate, -15),
        completedDate: addDays(baseDate, -14),
        remarks: 'Cancelled because client support plan is being restructured.'
      }
    ];

    const seededRenewals = [];
    for (const r of renewalsData) {
      const renewalDoc = new Renewal(r);
      const saved = await renewalDoc.save();
      seededRenewals.push(saved);

      await Brand.updateOne(
        { _id: r.brandId },
        { $set: { latestRenewal: saved._id } }
      );
    }
    console.log(`[SEED] Seeded ${seededRenewals.length} renewals.`);

    // 4. Seed Activity Logs
    console.log('[SEED] Seeding activity logs...');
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
      },
      {
        brandId: seededBrands[0]._id,
        brandName: seededBrands[0].name,
        action: 'COMPLETED',
        description: `Renewal completed. Applied new tokens to brand 'Nike India' (Renewal ID: ${seededRenewals[0].renewalId})`,
        performedBy: 'admin',
        timestamp: addDays(baseDate, -17)
      },
      {
        brandId: seededBrands[1]._id,
        brandName: seededBrands[1].name,
        action: 'MAIL_SENT',
        description: `Renewal request email sent to Route Mobile for brand 'Amazon Prime IN' (Renewal ID: ${seededRenewals[1].renewalId})`,
        performedBy: 'admin',
        timestamp: addDays(baseDate, -2)
      },
      {
        brandId: seededBrands[3]._id,
        brandName: seededBrands[3].name,
        action: 'RESPONSE_RECEIVED',
        description: `Received renewed secondary token from Route Mobile for brand 'Zomato Delivery' (Renewal ID: ${seededRenewals[2].renewalId})`,
        performedBy: 'admin',
        timestamp: addDays(baseDate, -1)
      }
    ];

    await Activity.insertMany(activities);
    console.log('[SEED] Seeding activity logs completed.');
    console.log('[SEED] Database auto-seeding finished successfully.');
  } catch (error) {
    console.error('[SEED] Error during database auto-seeding:', error.message);
  }
};

module.exports = { seedDatabase };
