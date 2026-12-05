const express = require('express');
const db = require('../config/db');
const { verifyToken, requireAdmin } = require('../middleware/authMiddleware');

const router = express.Router();

// GET /api/maintenances (Read & Search)
router.get('/', verifyToken, async (req, res) => {
  try {
    const q = req.query.q ? `%${req.query.q}%` : null;
    let query = `
      SELECT m.*, b.nomor_plat, b.merk_karoseri
      FROM MaintenanceLogs m
      JOIN Buses b ON m.bus_id = b.id
    `;
    let params = [];
    if (q) {
      query += ' WHERE b.nomor_plat LIKE ? OR m.jenis_perawatan LIKE ? OR m.status_servis LIKE ?';
      params = [q, q, q];
    }
    query += ' ORDER BY m.tanggal_servis DESC, m.id DESC';
    const [rows] = await db.query(query, params);
    res.json({ success: true, message: 'Riwayat perawatan berhasil diambil', data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message, data: null });
  }
});

// GET /api/maintenances/:id
router.get('/:id', verifyToken, async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT m.*, b.nomor_plat, b.merk_karoseri
      FROM MaintenanceLogs m
      JOIN Buses b ON m.bus_id = b.id
      WHERE m.id = ?
    `, [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Log perawatan tidak ditemukan', data: null });
    res.json({ success: true, message: 'Detail perawatan ditemukan', data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message, data: null });
  }
});

// POST /api/maintenances (ADMIN)
router.post('/', verifyToken, requireAdmin, async (req, res) => {
  try {
    const { bus_id, tanggal_servis, jenis_perawatan, keterangan_teknis, odometer_km, status_servis } = req.body;
    if (!bus_id || !tanggal_servis || !jenis_perawatan || odometer_km === undefined) {
      return res.status(400).json({ success: false, message: 'Bus, tanggal servis, jenis perawatan, dan odometer wajib diisi', data: null });
    }
    const [result] = await db.query(
      'INSERT INTO MaintenanceLogs (bus_id, tanggal_servis, jenis_perawatan, keterangan_teknis, odometer_km, status_servis) VALUES (?, ?, ?, ?, ?, ?)',
      [bus_id, tanggal_servis, jenis_perawatan, keterangan_teknis || null, odometer_km, status_servis || 'Dijadwalkan']
    );
    res.status(201).json({
      success: true,
      message: 'Log perawatan bus berhasil ditambahkan',
      data: { id: result.insertId, bus_id, tanggal_servis, jenis_perawatan, keterangan_teknis, odometer_km, status_servis: status_servis || 'Dijadwalkan' }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message, data: null });
  }
});

// PUT /api/maintenances/:id (ADMIN)
router.put('/:id', verifyToken, requireAdmin, async (req, res) => {
  try {
    const { bus_id, tanggal_servis, jenis_perawatan, keterangan_teknis, odometer_km, status_servis } = req.body;
    const [result] = await db.query(
      'UPDATE MaintenanceLogs SET bus_id = ?, tanggal_servis = ?, jenis_perawatan = ?, keterangan_teknis = ?, odometer_km = ?, status_servis = ? WHERE id = ?',
      [bus_id, tanggal_servis, jenis_perawatan, keterangan_teknis || null, odometer_km, status_servis, req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'Log perawatan tidak ditemukan', data: null });
    res.json({ success: true, message: 'Log perawatan berhasil diperbarui', data: { id: Number(req.params.id), bus_id, tanggal_servis, jenis_perawatan, keterangan_teknis, odometer_km, status_servis } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message, data: null });
  }
});

// DELETE /api/maintenances/:id (ADMIN)
router.delete('/:id', verifyToken, requireAdmin, async (req, res) => {
  try {
    const [result] = await db.query('DELETE FROM MaintenanceLogs WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'Log perawatan tidak ditemukan', data: null });
    res.json({ success: true, message: 'Log perawatan berhasil dihapus', data: null });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message, data: null });
  }
});

module.exports = router;
