const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();

// Middlewares
app.use(cors()); // Permite peticiones desde otros dominios (
app.use(express.json()); // Permite recibir datos en formato JSON en el body de la petición

// Ruta de prueba
app.get('/api/health', (req, res) => {
    res.status(200).json({ status: 'OK', message: 'Servidor de Tickets en línea' });
});

// Importar rutas
const authRoutes = require('./routes/authRoutes');

// Usar rutas
app.use('/api/auth', authRoutes);

// Importar rutas de tickets
const ticketRoutes = require('./routes/ticketRoutes');

// Usar rutas de tickets
app.use('/api/tickets', ticketRoutes);

// Importar rutas de reportes
const reportRoutes = require('./routes/reportRoutes');

// Usar rutas de reportes
app.use('/api/reports', reportRoutes);

// Importar rutas de categorías
const categoryRoutes = require('./routes/categoryRoutes');

// Usar rutas de categorías
app.use('/api/categories', categoryRoutes);

// Inicialización del servidor
const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
    console.log(`Servidor corriendo en el puerto ${PORT}`);
});