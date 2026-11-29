const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const JWT_SECRET = process.env.JWT_SECRET || 'changeme_long_and_random';
const TOKEN_EXPIRES_IN = '7d';

const generateOTP = () => Math.floor(100000 + Math.random() * 900000).toString();

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;
    if (!username || !email || !password) {
      return res.status(400).json({ message: 'username, email and password are required' });
    }

    // Basic validations
    if (password.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters' });
    }

    const existing = await User.findOne({ username });
    if (existing) {
      return res.status(409).json({ message: 'Username already in use' });
    }

    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(password, salt);

    const user = new User({
      username,
      email: email.toLowerCase(),
      password: hash,
      isVerified: true
    });

    await user.save();

    return res.status(200).json({
      message: 'Registration successful',
      user: { id: user._id, username: user.username, email: user.email, isAdmin: user.isAdmin }
    });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ message: 'username and password are required' });
    }

    const user = await User.findOne({ username });
    if (!user) return res.status(401).json({ message: 'Invalid credentials' });

    const matched = await bcrypt.compare(password, user.password);
    if (!matched) return res.status(401).json({ message: 'Invalid credentials' });

    user.isVerified = true;
    await user.save();

    const token = jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn: TOKEN_EXPIRES_IN });
    return res.status(200).json({
      token,
      user: { id: user._id, username: user.username, email: user.email, isAdmin: user.isAdmin }
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/auth/verify-mfa
router.post('/verify-mfa', async (req, res) => {
  try {
    const { email, username, otp } = req.body;
    if (!otp) return res.status(400).json({ message: 'Verification code is required' });
    if (!email && !username) return res.status(400).json({ message: 'Email or username is required' });

    const user = username
      ? await User.findOne({ username })
      : await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (!user.mfaSecret || user.mfaSecret !== otp.toString()) {
      return res.status(401).json({ message: 'Invalid or incorrect verification code' });
    }

    if (user.mfaExpiresAt < new Date()) {
      return res.status(401).json({ message: 'Verification code expired. Please attempt login again.' });
    }

    // Success
    user.isVerified = true;
    user.mfaSecret = undefined;
    user.mfaExpiresAt = undefined;
    await user.save();

    const token = jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn: TOKEN_EXPIRES_IN });

    return res.status(200).json({
      token,
      user: { id: user._id, username: user.username, email: user.email, isAdmin: user.isAdmin }
    });
  } catch (err) {
    console.error('MFA verify error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/auth/users – list all users (passwords stripped)
// NOTE: in a real app you would protect this endpoint with authentication/roles.
router.get('/users', async (req, res) => {
  try {
    const users = await User.find({}, '-password').lean();
    return res.status(200).json({ users });
  } catch (err) {
    console.error('List users error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
