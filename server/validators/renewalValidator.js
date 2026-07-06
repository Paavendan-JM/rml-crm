const { body, validationResult } = require('express-validator');

// Validation rules for creating a renewal
const validateRenewal = [
  body('brandId')
    .trim()
    .notEmpty()
    .withMessage('Brand ID is required')
    .isMongoId()
    .withMessage('Invalid Brand ID format'),
  body('remarks')
    .optional()
    .trim(),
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

// Validation rules for receiving new tokens
const validateReceiveToken = [
  body('newPrimaryToken')
    .optional()
    .trim(),
  body('newSecondaryToken')
    .optional()
    .trim(),
  body('newPrimaryExpiry')
    .optional({ checkFalsy: true })
    .isISO8601()
    .withMessage('New Primary Expiry must be a valid date'),
  body('newSecondaryExpiry')
    .optional({ checkFalsy: true })
    .isISO8601()
    .withMessage('New Secondary Expiry must be a valid date'),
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

module.exports = { validateRenewal, validateReceiveToken };
