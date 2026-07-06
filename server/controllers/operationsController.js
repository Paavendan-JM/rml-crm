const Brand = require('../models/Brand');
const Renewal = require('../models/Renewal');
const renewalService = require('../services/renewalService');
const emailService = require('../services/emailService');
const { syncBrandStatuses } = require('./brandController');

// @desc    Scan for expiring tokens (expiry <= 7 days)
// @route   POST /api/operations/check-expiring
// @access  Protected
const checkExpiring = async (req, res) => {
  try {
    // Sync statuses first
    await syncBrandStatuses();

    const brands = await Brand.find({ status: { $ne: 'Inactive' } }).populate('latestRenewal');
    
    const now = new Date();
    now.setHours(0, 0, 0, 0);

    const expiringBrands = [];

    for (const brand of brands) {
      const pExp = brand.primaryExpiry ? new Date(brand.primaryExpiry) : null;
      const sExp = brand.secondaryExpiry ? new Date(brand.secondaryExpiry) : null;

      let minDiffDays = Infinity;
      let targetExpiry = null;

      if (pExp) {
        pExp.setHours(0, 0, 0, 0);
        const diff = Math.floor((pExp.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        if (diff < minDiffDays) {
          minDiffDays = diff;
          targetExpiry = pExp;
        }
      }

      if (sExp) {
        sExp.setHours(0, 0, 0, 0);
        const diff = Math.floor((sExp.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        if (diff < minDiffDays) {
          minDiffDays = diff;
          targetExpiry = sExp;
        }
      }

      // Check if it expires or is expired in <= 7 days
      if (minDiffDays <= 7) {
        // Check if there is an active renewal (status not Completed or Cancelled)
        const activeRenewal = await Renewal.findOne({
          brandId: brand._id,
          status: { $nin: ['Completed', 'Cancelled'] }
        });

        let actionRequired = 'Needs Renewal';
        if (brand.ignoredForRenewal) {
          actionRequired = 'Ignored';
        } else if (activeRenewal) {
          actionRequired = `Active Renewal (${activeRenewal.status})`;
        }

        expiringBrands.push({
          brandId: brand._id,
          name: brand.name,
          clientId: brand.clientId,
          status: brand.status,
          primaryExpiry: brand.primaryExpiry,
          secondaryExpiry: brand.secondaryExpiry,
          daysRemaining: minDiffDays === Infinity ? -1 : minDiffDays,
          actionRequired,
          ignoredForRenewal: brand.ignoredForRenewal || false,
          hasActiveRenewal: !!activeRenewal,
          activeRenewalId: activeRenewal ? activeRenewal._id : null
        });
      }
    }

    res.json({
      success: true,
      totalFound: expiringBrands.length,
      data: expiringBrands
    });
  } catch (error) {
    console.error('Check Expiring Tokens Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Toggle ignore flag for a brand
// @route   POST /api/operations/toggle-ignore/:brandId
// @access  Protected
const toggleIgnore = async (req, res) => {
  try {
    const brand = await Brand.findById(req.params.brandId);
    if (!brand) {
      return res.status(404).json({ success: false, message: 'Brand not found' });
    }

    brand.ignoredForRenewal = !brand.ignoredForRenewal;
    await brand.save();

    res.json({
      success: true,
      message: `Brand '${brand.name}' is now ${brand.ignoredForRenewal ? 'ignored' : 'unignored'} for renewal checks`,
      data: brand
    });
  } catch (error) {
    console.error('Toggle Ignore Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Generate renewal queue records (only for soon-to-expire, active, not ignored brands without active renewals)
// @route   POST /api/operations/generate-renewals
// @access  Protected
const generateRenewals = async (req, res) => {
  try {
    await syncBrandStatuses();

    // Find brands that are Expiring Soon or Expired
    const brands = await Brand.find({
      status: { $in: ['Expiring Soon', 'Expired'] },
      ignoredForRenewal: { $ne: true }
    });

    let createdCount = 0;
    const createdRenewals = [];

    for (const brand of brands) {
      // Double check active renewals
      const activeRenewal = await Renewal.findOne({
        brandId: brand._id,
        status: { $nin: ['Completed', 'Cancelled'] }
      });

      if (!activeRenewal) {
        const renewal = await renewalService.createRenewal(
          brand._id,
          'Auto-generated via manual Operations Panel',
          req.user.username
        );
        createdRenewals.push(renewal);
        createdCount++;
      }
    }

    res.json({
      success: true,
      message: `Generated ${createdCount} renewal queue records.`,
      count: createdCount,
      data: createdRenewals
    });
  } catch (error) {
    console.error('Generate Renewals Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Generate emails in bulk for pending renewals
// @route   POST /api/operations/generate-emails
// @access  Protected
const generateEmails = async (req, res) => {
  try {
    const pendingRenewals = await Renewal.find({
      status: { $in: ['Healthy', 'Renewal Requested'] },
      requestEmailSubject: ''
    });

    let generatedCount = 0;

    for (const renewal of pendingRenewals) {
      await emailService.generateEmail(
        renewal.brandId,
        null,
        renewal._id,
        req.user.username
      );
      generatedCount++;
    }

    res.json({
      success: true,
      message: `Generated email drafts for ${generatedCount} renewals.`,
      count: generatedCount
    });
  } catch (error) {
    console.error('Generate Emails Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Force database status synchronization
// @route   POST /api/operations/sync
// @access  Protected
const syncStatus = async (req, res) => {
  try {
    await syncBrandStatuses();
    res.json({ success: true, message: 'All brand statuses synchronized successfully.' });
  } catch (error) {
    console.error('Sync Status Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Refresh dashboard statistics (forces status sync first)
// @route   POST /api/operations/refresh-dashboard
// @access  Protected
const refreshDashboard = async (req, res) => {
  try {
    await syncBrandStatuses();
    res.json({ success: true, message: 'Dashboard statuses synced and data refreshed.' });
  } catch (error) {
    console.error('Refresh Dashboard Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  checkExpiring,
  toggleIgnore,
  generateRenewals,
  generateEmails,
  syncStatus,
  refreshDashboard
};
