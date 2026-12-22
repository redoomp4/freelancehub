const express = require('express');
const pesananController = require('../controllers/pesanan.controller');
const { authenticateToken, authorizeRole } = require('../middlewares/auth.middleware');

const router = express.Router();

router.get('/', authenticateToken, authorizeRole('Klien'), (req, res, next) => pesananController.list(req, res, next));
router.get('/masuk', authenticateToken, authorizeRole('Freelancer'), (req, res, next) => pesananController.listIncoming(req, res, next));
router.post('/', authenticateToken, authorizeRole('Klien'), (req, res, next) => pesananController.create(req, res, next));
router.patch('/:id_pesanan', authenticateToken, authorizeRole('Klien', 'Freelancer'), (req, res, next) => pesananController.update(req, res, next));
router.delete('/:id_pesanan', authenticateToken, authorizeRole('Klien'), (req, res, next) => pesananController.remove(req, res, next));

module.exports = router;
