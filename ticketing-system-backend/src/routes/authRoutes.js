const express = require('express');
const router = express.Router();
const { registerUser, deleteUser, updateUser } = require('../controllers/authController');
const { verifyToken } = require('../middlewares/authMiddleware');

// Cuando alguien haga un POST a /register, se ejecuta nuestro controlador
router.post('/register', registerUser);

// Ruta para eliminar un usuario (requiere token y ser Admin)
router.delete('/users/:id', verifyToken, deleteUser);

// Ruta para actualizar rol/área de un usuario (requiere token y ser Admin)
router.put('/users/:id', verifyToken, updateUser);

module.exports = router;