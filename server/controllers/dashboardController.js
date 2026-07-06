const Brand = require('../models/Brand');
const Activity = require('../models/Activity');
const Renewal = require('../models/Renewal');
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

    // 3. Fetch renewal metrics
    const renewalsInProgress = await Renewal.countDocuments({ 
      status: { $nin: ['Completed', 'Cancelled', 'Healthy'] } 
    });
    const waitingForRML = await Renewal.countDocuments({ status: 'Waiting for RML' });
    const pendingApproval = await Renewal.countDocuments({ status: 'Pending Approval' });
    
    // Completed this month
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);
    const completedThisMonth = await Renewal.countDocuments({
      status: 'Completed',
      completedDate: { $gte: startOfMonth }
    });

    const cancelledCount = await Renewal.countDocuments({ status: 'Cancelled' });

    // 4. Fetch latest 5 activities
    const recentActivities = await Activity.find()
      .sort({ timestamp: -1 })
      .limit(5);

    // 5. Fetch 5 latest updated brands
    const latestUpdatedBrands = await Brand.find()
      .sort({ updatedAt: -1 })
      .limit(5);

    // 6. Fetch up to 5 brands expiring soon or expired (sorted by closest expiry)
    const expiringBrands = await Brand.find({
      status: { $in: ['Expiring Soon', 'Expired'] }
    })
      .sort({ primaryExpiry: 1, secondaryExpiry: 1 })
      .limit(5);

    // 7. Fetch latest 5 renewals
    const recentRenewals = await Renewal.find()
      .populate('brandId')
      .sort({ updatedAt: -1 })
      .limit(5);

    // 8. Fetch upcoming renewals (brands expiring/expired with no active renewal)
    const activeRenewals = await Renewal.find({
      status: { $nin: ['Completed', 'Cancelled'] }
    }).select('brandId');
    const activeBrandIds = activeRenewals.map(r => r.brandId);

    const upcomingRenewals = await Brand.find({
      status: { $in: ['Expiring Soon', 'Expired'] },
      _id: { $nin: activeBrandIds }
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
          inactive: inactiveCount,
          renewalsInProgress,
          waitingForRML,
          pendingApproval,
          completedThisMonth,
          cancelled: cancelledCount
        },
        recentActivities,
        latestUpdatedBrands,
        expiringBrands,
        recentRenewals,
        upcomingRenewals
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
