const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../config/db');
const { verifyToken, requireAdmin } = require('../middleware/authMiddleware');

const router = express.Router();

// GET /api/users (ADMIN lihat semua, DRIVER lihat profil sendiri)
router.get('/', verifyToken, async (req, res) => {
  try {
    if (req.user.role !== 'ADMIN') {
      const [rows] = await db.query('SELECT id, nama_lengkap, email, no_telepon, role, created_at FROM Users WHERE id = ?', [req.user.id]);
      return res.json({ success: true, message: 'Profil pengguna diambil', data: rows });
    }
    const q = req.query.q ? `%${req.query.q}%` : null;
    let query = 'SELECT id, nama_lengkap, email, no_telepon, role, created_at FROM Users';
    let params = [];
    if (q) {
      query += ' WHERE nama_lengkap LIKE ? OR email LIKE ? OR role LIKE ?';
      params = [q, q, q];
    }
    query += ' ORDER BY id DESC';
    const [rows] = await db.query(query, params);
    res.json({ success: true, message: 'Daftar pengguna berhasil diambil', data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message, data: null });
  }
});

// GET /api/users/:id
router.get('/:id', verifyToken, async (req, res) => {
  try {
    if (req.user.role !== 'ADMIN' && Number(req.params.id) !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Akses ditolak', data: null });
    }
    const [rows] = await db.query('SELECT id, nama_lengkap, email, no_telepon, role, created_at FROM Users WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan', data: null });
    res.json({ success: true, message: 'Detail pengguna ditemukan', data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message, data: null });
  }
});

// POST /api/users (ADMIN)
router.post('/', verifyToken, requireAdmin, async (req, res) => {
  try {
    const { nama_lengkap, email, password, no_telepon, role } = req.body;
    if (!nama_lengkap || !email || !password || !no_telepon) {
      return res.status(400).json({ success: false, message: 'Semua field wajib diisi', data: null });
    }
    const password_hash = await bcrypt.hash(password, 10);
    const userRole = role === 'ADMIN' ? 'ADMIN' : 'DRIVER';
    const [result] = await db.query(
      'INSERT INTO Users (nama_lengkap, email, password_hash, no_telepon, role) VALUES (?, ?, ?, ?, ?)',
      [nama_lengkap, email, password_hash, no_telepon, userRole]
    );
    res.status(201).json({
      success: true,
      message: 'Pengguna berhasil ditambahkan',
      data: { id: result.insertId, nama_lengkap, email, no_telepon, role: userRole }
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ success: false, message: 'Email sudah digunakan', data: null });
    res.status(500).json({ success: false, message: err.message, data: null });
  }
});

// PUT /api/users/:id (ADMIN ubah semua; DRIVER ubah profil sendiri)
router.put('/:id', verifyToken, async (req, res) => {
  try {
    const targetId = Number(req.params.id);
    if (req.user.role !== 'ADMIN' && targetId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Akses ditolak', data: null });
    }
    const { nama_lengkap, no_telepon, role } = req.body;
    if (req.user.role === 'ADMIN' && role) {
      await db.query('UPDATE Users SET nama_lengkap = ?, no_telepon = ?, role = ? WHERE id = ?', [nama_lengkap, no_telepon, role, targetId]);
    } else {
      await db.query('UPDATE Users SET nama_lengkap = ?, no_telepon = ? WHERE id = ?', [nama_lengkap, no_telepon, targetId]);
    }
    res.json({ success: true, message: 'Data pengguna berhasil diperbarui', data: { id: targetId, nama_lengkap, no_telepon } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message, data: null });
  }
});

// DELETE /api/users/:id (ADMIN)
router.delete('/:id', verifyToken, requireAdmin, async (req, res) => {
  try {
    const [result] = await db.query('DELETE FROM Users WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan', data: null });
    res.json({ success: true, message: 'Pengguna berhasil dihapus', data: null });
  } catch (err) {
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({ success: false, message: 'Pengguna tidak dapat dihapus karena masih terikat pada data penugasan', data: null });
    }
    res.status(500).json({ success: false, message: err.message, data: null });
  }
});

module.exports = router;
