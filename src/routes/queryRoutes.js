const express = require('express');
const router = express.Router();
const queryController = require('../controllers/queryController');
const authenticateToken = require('../middleware/authenticateToken');

// POST /api/query
router.post('/', authenticateToken, queryController.handleQuery);

module.exports = router;
