const express = require('express');
const db = require('../config/db');
const { verifyToken, requireAdmin } = require('../middleware/authMiddleware');

const router = express.Router();

// GET /api/assignments (ADMIN lihat semua; DRIVER lihat tugas miliknya)
router.get('/', verifyToken, async (req, res) => {
  try {
    const q = req.query.q ? `%${req.query.q}%` : null;
    let query = `
      SELECT a.*, b.nomor_plat, b.merk_karoseri, u.nama_lengkap AS nama_driver
      FROM Assignments a
      JOIN Buses b ON a.bus_id = b.id
      JOIN Users u ON a.driver_id = u.id
    `;
    let conditions = [];
    let params = [];

    if (req.user.role !== 'ADMIN') {
      conditions.push('a.driver_id = ?');
      params.push(req.user.id);
    }
    if (q) {
      conditions.push('(a.rute_asal LIKE ? OR a.rute_tujuan LIKE ? OR b.nomor_plat LIKE ? OR u.nama_lengkap LIKE ? OR a.status_tugas LIKE ?)');
      params.push(q, q, q, q, q);
    }
    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }
    query += ' ORDER BY a.tanggal_berangkat DESC, a.id DESC';

    const [rows] = await db.query(query, params);
    res.json({ success: true, message: 'Data penugasan berhasil diambil', data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message, data: null });
  }
});

// GET /api/assignments/:id
router.get('/:id', verifyToken, async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT a.*, b.nomor_plat, b.merk_karoseri, u.nama_lengkap AS nama_driver
      FROM Assignments a
      JOIN Buses b ON a.bus_id = b.id
      JOIN Users u ON a.driver_id = u.id
      WHERE a.id = ?
    `, [req.params.id]);

    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Penugasan tidak ditemukan', data: null });
    if (req.user.role !== 'ADMIN' && rows[0].driver_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Akses ditolak', data: null });
    }
    res.json({ success: true, message: 'Detail penugasan ditemukan', data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message, data: null });
  }
});

// POST /api/assignments (ADMIN)
router.post('/', verifyToken, requireAdmin, async (req, res) => {
  try {
    const { bus_id, driver_id, rute_asal, rute_tujuan, tanggal_berangkat, catatan_tugas, status_tugas } = req.body;
    if (!bus_id || !driver_id || !rute_asal || !rute_tujuan || !tanggal_berangkat) {
      return res.status(400).json({ success: false, message: 'Bus, driver, rute asal/tujuan, dan tanggal berangkat wajib diisi', data: null });
    }
    const [result] = await db.query(
      'INSERT INTO Assignments (bus_id, driver_id, rute_asal, rute_tujuan, tanggal_berangkat, catatan_tugas, status_tugas) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [bus_id, driver_id, rute_asal, rute_tujuan, tanggal_berangkat, catatan_tugas || null, status_tugas || 'Terjadwal']
    );
    res.status(201).json({
      success: true,
      message: 'Penugasan berhasil dibuat',
      data: { id: result.insertId, bus_id, driver_id, rute_asal, rute_tujuan, tanggal_berangkat, catatan_tugas, status_tugas: status_tugas || 'Terjadwal' }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message, data: null });
  }
});

// PUT /api/assignments/:id (ADMIN)
router.put('/:id', verifyToken, requireAdmin, async (req, res) => {
  try {
    const { bus_id, driver_id, rute_asal, rute_tujuan, tanggal_berangkat, catatan_tugas, status_tugas } = req.body;
    const [result] = await db.query(
      'UPDATE Assignments SET bus_id = ?, driver_id = ?, rute_asal = ?, rute_tujuan = ?, tanggal_berangkat = ?, catatan_tugas = ?, status_tugas = ? WHERE id = ?',
      [bus_id, driver_id, rute_asal, rute_tujuan, tanggal_berangkat, catatan_tugas || null, status_tugas, req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'Penugasan tidak ditemukan', data: null });
    res.json({ success: true, message: 'Penugasan berhasil diperbarui', data: { id: Number(req.params.id), bus_id, driver_id, rute_asal, rute_tujuan, tanggal_berangkat, catatan_tugas, status_tugas } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message, data: null });
  }
});

// PATCH /api/assignments/:id/status (ADMIN & DRIVER pemilik tugas)
router.patch('/:id/status', verifyToken, async (req, res) => {
  try {
    const { status_tugas } = req.body;
    const allowed = ['Terjadwal', 'Berjalan', 'Selesai', 'Dibatalkan'];
    if (!allowed.includes(status_tugas)) {
      return res.status(400).json({ success: false, message: 'Status tugas tidak valid', data: null });
    }

    const [rows] = await db.query('SELECT * FROM Assignments WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Penugasan tidak ditemukan', data: null });

    if (req.user.role !== 'ADMIN' && rows[0].driver_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Anda hanya dapat mengubah status tugas milik sendiri', data: null });
    }

    await db.query('UPDATE Assignments SET status_tugas = ? WHERE id = ?', [status_tugas, req.params.id]);
    res.json({ success: true, message: 'Status penugasan diperbarui', data: { id: Number(req.params.id), status_tugas } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message, data: null });
  }
});

// DELETE /api/assignments/:id (ADMIN)
router.delete('/:id', verifyToken, requireAdmin, async (req, res) => {
  try {
    const [result] = await db.query('DELETE FROM Assignments WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'Penugasan tidak ditemukan', data: null });
    res.json({ success: true, message: 'Penugasan berhasil dihapus', data: null });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message, data: null });
  }
});

module.exports = router;
