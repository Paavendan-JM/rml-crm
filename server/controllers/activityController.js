const Activity = require('../models/Activity');

// @desc    Get activity logs with pagination
// @route   GET /api/activities
// @access  Protected
const getActivities = async (req, res) => {
  try {
    const { page = 1, limit = 20, brandId } = req.query;

    const query = brandId ? { brandId } : {};

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const pageSize = parseInt(limit);

    const activities = await Activity.find(query)
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(pageSize);

    const total = await Activity.countDocuments(query);

    res.json({
      success: true,
      data: activities,
      pagination: {
        total,
        page: parseInt(page),
        limit: pageSize,
        pages: Math.ceil(total / pageSize)
      }
    });
  } catch (error) {
    console.error('Get Activities Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error retrieving activity logs'
    });
  }
};

module.exports = { getActivities };
