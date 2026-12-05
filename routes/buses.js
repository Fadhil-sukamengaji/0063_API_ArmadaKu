const express = require('express');
const db = require('../config/db');
const { verifyToken, requireAdmin } = require('../middleware/authMiddleware');

const router = express.Router();

// GET /api/buses (Read & Search)
router.get('/', verifyToken, async (req, res) => {
  try {
    const q = req.query.q ? `%${req.query.q}%` : null;
    let query = 'SELECT * FROM Buses';
    let params = [];
    if (q) {
      query += ' WHERE nomor_plat LIKE ? OR merk_karoseri LIKE ? OR status_bus LIKE ?';
      params = [q, q, q];
    }
    query += ' ORDER BY id DESC';
    const [rows] = await db.query(query, params);
    res.json({ success: true, message: 'Data bus berhasil diambil', data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message, data: null });
  }
});

// GET /api/buses/:id
router.get('/:id', verifyToken, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM Buses WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Bus tidak ditemukan', data: null });
    res.json({ success: true, message: 'Detail bus ditemukan', data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message, data: null });
  }
});

// POST /api/buses (ADMIN)
router.post('/', verifyToken, requireAdmin, async (req, res) => {
  try {
    const { nomor_plat, merk_karoseri, kapasitas_kursi, status_bus } = req.body;
    if (!nomor_plat || !merk_karoseri || !kapasitas_kursi) {
      return res.status(400).json({ success: false, message: 'Nomor plat, merk karoseri, dan kapasitas kursi wajib diisi', data: null });
    }
    const [result] = await db.query(
      'INSERT INTO Buses (nomor_plat, merk_karoseri, kapasitas_kursi, status_bus) VALUES (?, ?, ?, ?)',
      [nomor_plat, merk_karoseri, kapasitas_kursi, status_bus || 'Tersedia']
    );
    res.status(201).json({
      success: true,
      message: 'Armada bus berhasil ditambahkan',
      data: { id: result.insertId, nomor_plat, merk_karoseri, kapasitas_kursi, status_bus: status_bus || 'Tersedia' }
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ success: false, message: 'Nomor plat sudah terdaftar', data: null });
    }
    res.status(500).json({ success: false, message: err.message, data: null });
  }
});

// PUT /api/buses/:id (ADMIN)
router.put('/:id', verifyToken, requireAdmin, async (req, res) => {
  try {
    const { nomor_plat, merk_karoseri, kapasitas_kursi, status_bus } = req.body;
    const [result] = await db.query(
      'UPDATE Buses SET nomor_plat = ?, merk_karoseri = ?, kapasitas_kursi = ?, status_bus = ? WHERE id = ?',
      [nomor_plat, merk_karoseri, kapasitas_kursi, status_bus, req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'Bus tidak ditemukan', data: null });
    res.json({ success: true, message: 'Data bus berhasil diperbarui', data: { id: Number(req.params.id), nomor_plat, merk_karoseri, kapasitas_kursi, status_bus } });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ success: false, message: 'Nomor plat sudah digunakan bus lain', data: null });
    }
    res.status(500).json({ success: false, message: err.message, data: null });
  }
});

// DELETE /api/buses/:id (ADMIN)
router.delete('/:id', verifyToken, requireAdmin, async (req, res) => {
  try {
    const [result] = await db.query('DELETE FROM Buses WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'Bus tidak ditemukan', data: null });
    res.json({ success: true, message: 'Armada bus berhasil dihapus', data: null });
  } catch (err) {
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({ success: false, message: 'Bus tidak dapat dihapus karena masih memiliki riwayat penugasan', data: null });
    }
    res.status(500).json({ success: false, message: err.message, data: null });
  }
});

module.exports = router;
