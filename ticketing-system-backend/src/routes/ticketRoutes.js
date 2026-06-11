const express = require('express');
const router = express.Router();
// Actualiza la importación para incluir addComment, getComments y getTicketById
const {
    createTicket,
    getTickets,
    updateTicket,
    addComment,
    getComments,
    getTicketById
} = require('../controllers/ticketController');
const { verifyToken } = require('../middlewares/authMiddleware');

// ... (rutas anteriores)
router.post('/', verifyToken, createTicket);
router.get('/', verifyToken, getTickets);
router.get('/:id', verifyToken, getTicketById);
router.put('/:id', verifyToken, updateTicket);

// NUEVAS RUTAS: Comentarios
// POST /api/tickets/:id/comments -> Agrega un comentario
router.post('/:id/comments', verifyToken, addComment);

// GET /api/tickets/:id/comments -> Lee los comentarios
router.get('/:id/comments', verifyToken, getComments);

module.exports = router;