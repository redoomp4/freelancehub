const express = require('express');
const kategoriController = require('../controllers/kategori.controller');
const { authenticateToken } = require('../middlewares/auth.middleware');

const router = express.Router();

router.get('/', (req, res, next) => kategoriController.list(req, res, next));
router.post('/', authenticateToken, (req, res, next) => kategoriController.create(req, res, next));
router.put('/:id_kategori', authenticateToken, (req, res, next) => kategoriController.update(req, res, next));
router.delete('/:id_kategori', authenticateToken, (req, res, next) => kategoriController.remove(req, res, next));

module.exports = router;
