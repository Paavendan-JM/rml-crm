const Brand = require('../models/Brand');
const Activity = require('../models/Activity');
const { syncBrandStatuses } = require('./brandController');

// @desc    Get dashboard metrics, charts, and activity streams
// @route   GET /api/dashboard
// @access  Protected
const getDashboardStats = async (req, res) => {
  try {
    // 1. Sync brand statuses to ensure dashboard metrics are up to date
    await syncBrandStatuses();

    // 2. Fetch aggregate status counts
    const totalBrands = await Brand.countDocuments();
    const healthyCount = await Brand.countDocuments({ status: 'Healthy' });
    const expiringSoonCount = await Brand.countDocuments({ status: 'Expiring Soon' });
    const expiredCount = await Brand.countDocuments({ status: 'Expired' });
    const inactiveCount = await Brand.countDocuments({ status: 'Inactive' });

    // 3. Fetch latest 5 activities
    const recentActivities = await Activity.find()
      .sort({ timestamp: -1 })
      .limit(5);

    // 4. Fetch 5 latest updated brands
    const latestUpdatedBrands = await Brand.find()
      .sort({ updatedAt: -1 })
      .limit(5);

    // 5. Fetch up to 5 brands expiring soon or expired (sorted by closest expiry)
    // We look at primaryExpiry and secondaryExpiry
    const expiringBrands = await Brand.find({
      status: { $in: ['Expiring Soon', 'Expired'] }
    })
      .sort({ primaryExpiry: 1, secondaryExpiry: 1 })
      .limit(5);

    res.json({
      success: true,
      data: {
        summary: {
          totalBrands,
          healthy: healthyCount,
          expiringSoon: expiringSoonCount,
          expired: expiredCount,
          inactive: inactiveCount
        },
        recentActivities,
        latestUpdatedBrands,
        expiringBrands
      }
    });
  } catch (error) {
    console.error('Dashboard Stats Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error retrieving dashboard statistics'
    });
  }
};

module.exports = { getDashboardStats };
