const express = require('express');
const authController = require('../controllers/auth.controller');

const router = express.Router();

router.post('/', (req, res, next) => authController.login(req, res, next));

module.exports = router;
