const express = require('express');
const router = express.Router();
const { createCategory, getCategories, updateCategory, deleteCategory } = require('../controllers/categoryController');
const { verifyToken } = require('../middlewares/authMiddleware');

// Ruta: POST /api/categories -> Solo el Admin puede usarla (el controlador hace la validación final)
router.post('/', verifyToken, createCategory);

// Ruta: GET /api/categories -> Cualquier usuario con sesión puede leerlas para llenar su formulario
router.get('/', verifyToken, getCategories);

// Ruta: PUT /api/categories/:id -> Solo el Admin puede editar categorías
router.put('/:id', verifyToken, updateCategory);

// Ruta: DELETE /api/categories/:id -> Solo el Admin puede eliminar categorías
router.delete('/:id', verifyToken, deleteCategory);

module.exports = router;