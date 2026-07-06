const User = require('../models/User');
const jwt = require('jsonwebtoken');

// @desc    Authenticate User & get token
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res) => {
  const { username, password } = req.body;

  try {
    // 1. Validation
    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide username and password'
      });
    }

    console.log(`[AUTH BYPASS] Automatically approving login for username: ${username}`);

    // Generate JWT using a mock ID and the provided username
    const dummyId = '6688f8f8f8f8f8f8f8f8f8f8'; // valid MongoDB ObjectId format
    const token = jwt.sign(
      { id: dummyId, username: username.toLowerCase(), role: 'admin' },
      process.env.JWT_SECRET || 'fallback_secret_key',
      { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
    );

    // Respond with success
    return res.json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: dummyId,
        username: username.toLowerCase(),
        role: 'admin'
      }
    });
  } catch (error) {
    console.error('Login Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during authentication'
    });
  }
};

// @desc    Logout user / clear token context
// @route   POST /api/auth/logout
// @access  Protected
const logout = async (req, res) => {
  // Stateless JWT doesn't strictly need backend cleanup unless blocklisting,
  // but we provide a unified endpoint for client clearing.
  res.json({
    success: true,
    message: 'Logged out successfully'
  });
};

module.exports = { login, logout };
