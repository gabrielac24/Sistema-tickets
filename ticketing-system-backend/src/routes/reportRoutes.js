const express = require('express');
const router = express.Router();
const { getAdminDashboard } = require('../controllers/reportController');
const { verifyToken } = require('../middlewares/authMiddleware');

// Ruta: GET /api/reports/dashboard
// verifyToken comprobará la sesión y getAdminDashboard comprobará si es Admin
router.get('/dashboard', verifyToken, getAdminDashboard);

module.exports = router;