const express = require('express');
const router = express.Router();
const {
  getBrands,
  getBrandById,
  createBrand,
  updateBrand,
  deleteBrand
} = require('../controllers/brandController');
const { protect, authorize } = require('../middleware/auth');
const { validateBrand } = require('../validators/brandValidator');

// All routes are protected by JWT auth
router.use(protect);

router.route('/')
  .get(getBrands)
  .post(authorize('admin'), validateBrand, createBrand);

router.route('/:id')
  .get(getBrandById)
  .put(authorize('admin'), validateBrand, updateBrand)
  .delete(authorize('admin'), deleteBrand);

module.exports = router;
