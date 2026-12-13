const express = require('express');
const penggunaController = require('../controllers/pengguna.controller');
const { authenticateToken } = require('../middlewares/auth.middleware');

const router = express.Router();

// POST /api/pengguna - Use Case: Membuat Akun
router.post('/', (req, res, next) => penggunaController.register(req, res, next));

// DELETE /api/pengguna/:id - Hapus akun sendiri (Demo Cascade Delete + log_aktivitas)
router.delete('/:id', authenticateToken, (req, res, next) => penggunaController.remove(req, res, next));

module.exports = router;
