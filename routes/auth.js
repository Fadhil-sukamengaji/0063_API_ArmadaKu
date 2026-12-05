const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const { verifyToken } = require('../middleware/authMiddleware');

const router = express.Router();

const generateTokens = (user) => {
  const payload = { id: user.id, email: user.email, role: user.role };
  const accessToken = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '2h' });
  const refreshToken = jwt.sign(payload, process.env.JWT_REFRESH_SECRET, { expiresIn: '7d' });
  return { accessToken, refreshToken };
};

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { nama_lengkap, email, password, no_telepon, role } = req.body;
    if (!nama_lengkap || !email || !password || !no_telepon) {
      return res.status(400).json({ success: false, message: 'Semua field wajib diisi', data: null });
    }
    if (password.length < 8) {
      return res.status(400).json({ success: false, message: 'Password minimal 8 karakter', data: null });
    }

    const [existing] = await db.query('SELECT id FROM Users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(409).json({ success: false, message: 'Email sudah terdaftar', data: null });
    }

    const password_hash = await bcrypt.hash(password, 10);
    const userRole = role === 'ADMIN' ? 'ADMIN' : 'DRIVER';

    const [result] = await db.query(
      'INSERT INTO Users (nama_lengkap, email, password_hash, no_telepon, role) VALUES (?, ?, ?, ?, ?)',
      [nama_lengkap, email, password_hash, no_telepon, userRole]
    );

    res.status(201).json({
      success: true,
      message: 'Registrasi berhasil',
      data: { id: result.insertId, nama_lengkap, email, no_telepon, role: userRole }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message, data: null });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email dan password wajib diisi', data: null });
    }

    const [rows] = await db.query('SELECT * FROM Users WHERE email = ?', [email]);
    if (rows.length === 0) {
      return res.status(401).json({ success: false, message: 'Email atau password salah', data: null });
    }

    const user = rows[0];
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ success: false, message: 'Email atau password salah', data: null });
    }

    const tokens = generateTokens(user);
    res.json({
      success: true,
      message: 'Login berhasil',
      data: {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        user: {
          id: user.id,
          nama_lengkap: user.nama_lengkap,
          email: user.email,
          no_telepon: user.no_telepon,
          role: user.role
        }
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message, data: null });
  }
});

// POST /api/auth/refresh
router.post('/refresh', (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    return res.status(401).json({ success: false, message: 'Refresh token diperlukan', data: null });
  }

  jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET, (err, decoded) => {
    if (err) {
      return res.status(401).json({ success: false, message: 'Refresh token tidak valid', data: null });
    }
    const tokens = generateTokens({ id: decoded.id, email: decoded.email, role: decoded.role });
    res.json({ success: true, message: 'Token diperbarui', data: tokens });
  });
});

// POST /api/auth/logout
router.post('/logout', verifyToken, (req, res) => {
  res.json({ success: true, message: 'Logout berhasil', data: null });
});

module.exports = router;
