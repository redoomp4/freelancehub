const express = require('express');
const jasaController = require('../controllers/jasa.controller');
const { authenticateToken, authorizeRole } = require('../middlewares/auth.middleware');

const router = express.Router();

router.get('/', (req, res, next) => jasaController.search(req, res, next));
router.get('/saya', authenticateToken, authorizeRole('Freelancer'), (req, res, next) => jasaController.listMine(req, res, next));
router.get('/:id_jasa', (req, res, next) => jasaController.detail(req, res, next));
router.post('/', authenticateToken, authorizeRole('Freelancer'), (req, res, next) => jasaController.create(req, res, next));
router.put('/:id_jasa', authenticateToken, authorizeRole('Freelancer'), (req, res, next) => jasaController.update(req, res, next));
router.delete('/:id_jasa', authenticateToken, authorizeRole('Freelancer'), (req, res, next) => jasaController.remove(req, res, next));

module.exports = router;
