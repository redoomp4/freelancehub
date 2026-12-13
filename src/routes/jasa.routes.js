const express = require('express');
const jasaController = require('../controllers/jasa.controller');

const router = express.Router();

// GET /api/jasa - Use Case: Mencari Jasa Freelancer
router.get('/', (req, res, next) => jasaController.search(req, res, next));

module.exports = router;
