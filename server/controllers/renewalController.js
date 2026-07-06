const Renewal = require('../models/Renewal');
const Brand = require('../models/Brand');
const Activity = require('../models/Activity');
const renewalService = require('../services/renewalService');

// @desc    Get all renewals with search, filters, pagination, sorting
// @route   GET /api/renewals
// @access  Protected
const getRenewals = async (req, res) => {
  try {
    const { search, status, brandId, dateFilter, sortBy = 'createdAt', sortOrder = 'desc', page = 1, limit = 10 } = req.query;

    const query = {};

    // 0. Filter by brandId if specified
    if (brandId) {
      query.brandId = brandId;
    }

    // 1. Filter by status
    if (status) {
      query.status = status;
    }

    // 2. Date filtering (Current Month / Previous Month)
    if (dateFilter === 'current_month') {
      const start = new Date();
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
      const end = new Date(start);
      end.setMonth(end.getMonth() + 1);
      query.requestedDate = { $gte: start, $lt: end };
    } else if (dateFilter === 'previous_month') {
      const end = new Date();
      end.setDate(1);
      end.setHours(0, 0, 0, 0);
      const start = new Date(end);
      start.setMonth(start.getMonth() - 1);
      query.requestedDate = { $gte: start, $lt: end };
    }

    // 3. Search logic (Brand name, renewal ID, username, status)
    if (search) {
      const searchRegex = new RegExp(search, 'i');
      
      // Find matching brands to get their IDs
      const matchingBrands = await Brand.find({ name: searchRegex }).select('_id');
      const brandIds = matchingBrands.map(b => b._id);

      query.$or = [
        { renewalId: searchRegex },
        { requestedBy: searchRegex },
        { status: searchRegex },
        { brandId: { $in: brandIds } }
      ];
    }

    // 4. Pagination math
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const pageSize = parseInt(limit);

    // 5. Sorting
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    // 6. Execute query
    const renewals = await Renewal.find(query)
      .populate('brandId')
      .sort(sort)
      .skip(skip)
      .limit(pageSize);

    const total = await Renewal.countDocuments(query);

    res.json({
      success: true,
      data: renewals,
      pagination: {
        total,
        page: parseInt(page),
        limit: pageSize,
        pages: Math.ceil(total / pageSize)
      }
    });
  } catch (error) {
    console.error('Get Renewals Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error retrieving renewals list'
    });
  }
};

// @desc    Get single renewal by ID
// @route   GET /api/renewals/:id
// @access  Protected
const getRenewalById = async (req, res) => {
  try {
    const renewal = await Renewal.findById(req.params.id).populate('brandId');
    if (!renewal) {
      return res.status(404).json({
        success: false,
        message: 'Renewal not found'
      });
    }

    res.json({
      success: true,
      data: renewal
    });
  } catch (error) {
    console.error('Get Renewal By ID Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error retrieving renewal details'
    });
  }
};

// @desc    Initiate renewal process for a brand client
// @route   POST /api/renewals
// @access  Protected
const createRenewal = async (req, res) => {
  const { brandId, remarks } = req.body;

  try {
    const renewal = await renewalService.createRenewal(brandId, remarks, req.user.username);
    res.status(201).json({
      success: true,
      data: renewal
    });
  } catch (error) {
    console.error('Create Renewal Error:', error);
    res.status(400).json({
      success: false,
      message: error.message || 'Error initiating renewal workflow'
    });
  }
};

// @desc    Update general details of a renewal
// @route   PATCH /api/renewals/:id
// @access  Protected
const updateRenewal = async (req, res) => {
  try {
    const renewal = await Renewal.findById(req.params.id);
    if (!renewal) {
      return res.status(404).json({
        success: false,
        message: 'Renewal not found'
      });
    }

    // Direct modifications (like notes, remarks) that don't trigger transitions
    if (req.body.remarks !== undefined) {
      renewal.remarks = req.body.remarks;
    }
    
    // Also support completing or cancelling directly if status is passed and valid
    if (req.body.status !== undefined) {
      const targetStatus = req.body.status;
      if (targetStatus === 'Completed') {
        await renewalService.completeRenewal(renewal._id, req.user.username);
      } else if (targetStatus === 'Cancelled') {
        await renewalService.cancelRenewal(renewal._id, req.body.remarks || '', req.user.username);
      } else {
        return res.status(400).json({
          success: false,
          message: 'Status transitions must be requested via specific transition routes.'
        });
      }
    } else {
      await renewal.save();
    }

    const updated = await Renewal.findById(req.params.id).populate('brandId');
    res.json({
      success: true,
      data: updated
    });
  } catch (error) {
    console.error('Update Renewal Error:', error);
    res.status(400).json({
      success: false,
      message: error.message || 'Server error updating renewal'
    });
  }
};

// @desc    Delete a renewal (Admin only)
// @route   DELETE /api/renewals/:id
// @access  Protected (Admin only)
const deleteRenewal = async (req, res) => {
  try {
    const renewal = await Renewal.findById(req.params.id).populate('brandId');
    if (!renewal) {
      return res.status(404).json({
        success: false,
        message: 'Renewal not found'
      });
    }

    const brandName = renewal.brandId ? renewal.brandId.name : 'Unknown';
    const renewalId = renewal.renewalId;

    await Renewal.deleteOne({ _id: req.params.id });

    // Log activity
    await Activity.create({
      brandId: renewal.brandId ? renewal.brandId._id : null,
      brandName,
      action: 'DELETE',
      description: `Deleted renewal workflow (ID: ${renewalId}) for brand client '${brandName}'`,
      performedBy: req.user.username
    });

    res.json({
      success: true,
      message: `Renewal workflow '${renewalId}' was deleted successfully`
    });
  } catch (error) {
    console.error('Delete Renewal Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error deleting renewal workflow'
    });
  }
};

// @desc    Action: Request Renewal
// @route   POST /api/renewals/:id/request
// @access  Protected
const requestRenewalAction = async (req, res) => {
  try {
    const updated = await renewalService.requestRenewal(req.params.id, req.body, req.user.username);
    res.json({
      success: true,
      data: updated
    });
  } catch (error) {
    console.error('Request Action Error:', error);
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Action: Receive New Tokens
// @route   POST /api/renewals/:id/receive
// @access  Protected
const receiveTokensAction = async (req, res) => {
  try {
    const updated = await renewalService.receiveTokens(req.params.id, req.body, req.user.username);
    res.json({
      success: true,
      data: updated
    });
  } catch (error) {
    console.error('Receive Action Error:', error);
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Action: Approve Renewal
// @route   POST /api/renewals/:id/approve
// @access  Protected
const approveRenewalAction = async (req, res) => {
  try {
    const updated = await renewalService.approveRenewal(req.params.id, req.user.username);
    res.json({
      success: true,
      data: updated
    });
  } catch (error) {
    console.error('Approve Action Error:', error);
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Action: Complete Renewal (apply to brand)
// @route   POST /api/renewals/:id/complete
// @access  Protected
const completeRenewalAction = async (req, res) => {
  try {
    const updated = await renewalService.completeRenewal(req.params.id, req.user.username);
    res.json({
      success: true,
      data: updated
    });
  } catch (error) {
    console.error('Complete Action Error:', error);
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Action: Cancel Renewal Workflow
// @route   POST /api/renewals/:id/cancel
// @access  Protected
const cancelRenewalAction = async (req, res) => {
  const { remarks } = req.body;
  try {
    const updated = await renewalService.cancelRenewal(req.params.id, remarks, req.user.username);
    res.json({
      success: true,
      data: updated
    });
  } catch (error) {
    console.error('Cancel Action Error:', error);
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

module.exports = {
  getRenewals,
  getRenewalById,
  createRenewal,
  updateRenewal,
  deleteRenewal,
  requestRenewalAction,
  receiveTokensAction,
  approveRenewalAction,
  completeRenewalAction,
  cancelRenewalAction
};
