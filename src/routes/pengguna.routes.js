const express = require('express');
const penggunaController = require('../controllers/pengguna.controller');
const { authenticateToken } = require('../middlewares/auth.middleware');

const router = express.Router();

router.get('/me', authenticateToken, (req, res, next) => penggunaController.me(req, res, next));
router.post('/', (req, res, next) => penggunaController.register(req, res, next));
router.put('/:id_pengguna', authenticateToken, (req, res, next) => penggunaController.update(req, res, next));
router.delete('/:id_pengguna', authenticateToken, (req, res, next) => penggunaController.remove(req, res, next));

module.exports = router;
