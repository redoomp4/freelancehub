const express = require('express');
const authController = require('../controllers/auth.controller');

const router = express.Router();

// POST /api/auth/login - Login pengguna dan menghasilkan token JWT
router.post('/login', (req, res, next) => authController.login(req, res, next));

module.exports = router;
