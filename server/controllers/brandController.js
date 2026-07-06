const Brand = require('../models/Brand');
const Activity = require('../models/Activity');
const { calculateStatus } = require('../utils/statusCalc');

// Helper to sync brand statuses dynamically on load
const syncBrandStatuses = async () => {
  try {
    const brands = await Brand.find({ status: { $ne: 'Inactive' } });
    const bulkOps = brands
      .map(brand => {
        const calculated = calculateStatus(brand);
        if (brand.status !== calculated) {
          return {
            updateOne: {
              filter: { _id: brand._id },
              update: { $set: { status: calculated } }
            }
          };
        }
        return null;
      })
      .filter(Boolean);

    if (bulkOps.length > 0) {
      await Brand.bulkWrite(bulkOps);
      console.log(`Synced statuses for ${bulkOps.length} brands`);
    }
  } catch (error) {
    console.error('Error syncing brand statuses:', error.message);
  }
};

// @desc    Get all brands with search, filtering, sorting, pagination
// @route   GET /api/brands
// @access  Protected
const getBrands = async (req, res) => {
  try {
    // 1. Sync brand statuses in the database to ensure correct filters
    await syncBrandStatuses();

    const { search, status, sortBy = 'name', sortOrder = 'asc', page = 1, limit = 10 } = req.query;

    const query = {};

    // 2. Search logic
    if (search) {
      const searchRegex = new RegExp(search, 'i');
      query.$or = [
        { name: searchRegex },
        { rmlUsername: searchRegex },
        { clientId: searchRegex }
      ];
    }

    // 3. Filter logic
    if (status) {
      query.status = status;
    }

    // 4. Pagination math
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const pageSize = parseInt(limit);

    // 5. Sorting configuration
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    // 6. Execute queries
    const brands = await Brand.find(query)
      .populate('latestRenewal')
      .sort(sort)
      .skip(skip)
      .limit(pageSize);

    const total = await Brand.countDocuments(query);

    res.json({
      success: true,
      data: brands,
      pagination: {
        total,
        page: parseInt(page),
        limit: pageSize,
        pages: Math.ceil(total / pageSize)
      }
    });
  } catch (error) {
    console.error('Get Brands Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error retrieving brands list'
    });
  }
};

// @desc    Get brand details by ID
// @route   GET /api/brands/:id
// @access  Protected
const getBrandById = async (req, res) => {
  try {
    // Sync to ensure up-to-date status details
    const brand = await Brand.findById(req.params.id).populate('latestRenewal');
    if (!brand) {
      return res.status(404).json({
        success: false,
        message: 'Brand not found'
      });
    }

    // If status calculation changes, save it
    const calculated = calculateStatus(brand);
    if (brand.status !== calculated) {
      brand.status = calculated;
      await brand.save();
    }

    res.json({
      success: true,
      data: brand
    });
  } catch (error) {
    console.error('Get Brand By ID Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error retrieving brand details'
    });
  }
};

// @desc    Create a new brand client
// @route   POST /api/brands
// @access  Protected (Admin only)
const createBrand = async (req, res) => {
  const {
    name,
    clientId,
    provider = 'Route Mobile',
    rmlUsername,
    primaryToken = '',
    secondaryToken = '',
    primaryExpiry,
    secondaryExpiry,
    status = 'Healthy',
    notes = ''
  } = req.body;

  try {
    // Check if Client ID is already taken
    const existing = await Brand.findOne({ clientId: clientId.trim() });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: `Client ID '${clientId}' is already assigned to brand '${existing.name}'`
      });
    }

    // Create the Brand
    const newBrand = new Brand({
      name,
      clientId,
      provider,
      rmlUsername,
      primaryToken,
      secondaryToken,
      primaryExpiry: primaryExpiry || null,
      secondaryExpiry: secondaryExpiry || null,
      status, // Will be overridden by pre-save status calc unless Inactive
      notes
    });

    const savedBrand = await newBrand.save();

    // Log Activity
    await Activity.create({
      brandId: savedBrand._id,
      brandName: savedBrand.name,
      action: 'CREATE',
      description: `Created brand client '${savedBrand.name}' with Client ID: ${savedBrand.clientId}`,
      performedBy: req.user.username
    });

    res.status(201).json({
      success: true,
      data: savedBrand
    });
  } catch (error) {
    console.error('Create Brand Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error creating brand'
    });
  }
};

// @desc    Update brand details
// @route   PUT /api/brands/:id
// @access  Protected (Admin only)
const updateBrand = async (req, res) => {
  try {
    const brand = await Brand.findById(req.params.id);
    if (!brand) {
      return res.status(404).json({
        success: false,
        message: 'Brand not found'
      });
    }

    // Check unique Client ID if modified
    if (req.body.clientId && req.body.clientId.trim() !== brand.clientId) {
      const existing = await Brand.findOne({ clientId: req.body.clientId.trim() });
      if (existing) {
        return res.status(400).json({
          success: false,
          message: `Client ID '${req.body.clientId}' is already registered to brand '${existing.name}'`
        });
      }
    }

    // Track changed fields for logging
    const changes = [];
    const fieldsToTrack = [
      'name', 'clientId', 'provider', 'rmlUsername', 
      'primaryToken', 'secondaryToken', 'primaryExpiry', 
      'secondaryExpiry', 'status', 'notes'
    ];

    fieldsToTrack.forEach(field => {
      if (req.body[field] !== undefined) {
        let oldVal = brand[field];
        let newVal = req.body[field];

        // Format dates for comparison
        if (oldVal instanceof Date) oldVal = oldVal.toISOString().split('T')[0];
        if (newVal && (field === 'primaryExpiry' || field === 'secondaryExpiry')) {
          newVal = new Date(newVal).toISOString().split('T')[0];
        }

        if (String(oldVal || '') !== String(newVal || '')) {
          const fieldLabel = field === 'rmlUsername' ? 'RML Username' : field;
          changes.push(`${fieldLabel}: '${oldVal || 'None'}' → '${newVal || 'None'}'`);
        }
      }
    });

    // Update fields
    Object.assign(brand, req.body);

    // Explicitly recalculate status (handles case when user changes expiry date or changes status to Inactive)
    brand.status = calculateStatus(brand);

    const updatedBrand = await brand.save();

    // Log Activity
    if (changes.length > 0) {
      await Activity.create({
        brandId: updatedBrand._id,
        brandName: updatedBrand.name,
        action: 'EDIT',
        description: `Updated brand '${updatedBrand.name}'. Changes: ${changes.join(', ')}`,
        performedBy: req.user.username
      });
    }

    res.json({
      success: true,
      data: updatedBrand
    });
  } catch (error) {
    console.error('Update Brand Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error updating brand'
    });
  }
};

// @desc    Delete brand
// @route   DELETE /api/brands/:id
// @access  Protected (Admin only)
const deleteBrand = async (req, res) => {
  try {
    const brand = await Brand.findById(req.params.id);
    if (!brand) {
      return res.status(404).json({
        success: false,
        message: 'Brand not found'
      });
    }

    // Save details for logs
    const brandId = brand._id;
    const name = brand.name;

    await Brand.deleteOne({ _id: brandId });

    // Log Activity (retain brandId reference as null but log the deleted name)
    await Activity.create({
      brandId: null,
      brandName: name,
      action: 'DELETE',
      description: `Deleted brand client '${name}' (ID: ${brandId})`,
      performedBy: req.user.username
    });

    res.json({
      success: true,
      message: `Brand '${name}' was deleted successfully`
    });
  } catch (error) {
    console.error('Delete Brand Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error deleting brand'
    });
  }
};

module.exports = {
  getBrands,
  getBrandById,
  createBrand,
  updateBrand,
  deleteBrand,
  syncBrandStatuses // exported in case other controllers need it
};
