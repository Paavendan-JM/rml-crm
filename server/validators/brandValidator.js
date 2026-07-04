const { body, validationResult } = require('express-validator');

// Validation rules for Brand operations
const validateBrand = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Brand name is required')
    .isLength({ max: 100 })
    .withMessage('Brand name cannot exceed 100 characters'),

  body('clientId')
    .trim()
    .notEmpty()
    .withMessage('Client ID is required')
    .isLength({ max: 50 })
    .withMessage('Client ID cannot exceed 50 characters'),

  body('provider')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Provider cannot be empty'),

  body('rmlUsername')
    .trim()
    .notEmpty()
    .withMessage('Route Mobile Username is required'),

  body('primaryToken')
    .optional()
    .trim(),

  body('secondaryToken')
    .optional()
    .trim(),

  body('primaryExpiry')
    .optional({ checkFalsy: true })
    .isISO8601()
    .withMessage('Primary Expiry must be a valid date'),

  body('secondaryExpiry')
    .optional({ checkFalsy: true })
    .isISO8601()
    .withMessage('Secondary Expiry must be a valid date'),

  body('status')
    .optional()
    .isIn(['Healthy', 'Expiring Soon', 'Expired', 'Inactive'])
    .withMessage('Invalid status value'),

  body('notes')
    .optional()
    .trim(),

  // Middleware to capture and return validation errors
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array().map(err => ({ field: err.path, message: err.msg }))
      });
    }
    next();
  }
];

module.exports = { validateBrand };
