const express = require('express');
const penggunaController = require('../controllers/pengguna.controller');
const { authenticateToken } = require('../middlewares/auth.middleware');

const router = express.Router();

router.post('/', (req, res, next) => penggunaController.register(req, res, next));
router.delete('/:id_pengguna', authenticateToken, (req, res, next) => penggunaController.remove(req, res, next));

module.exports = router;
