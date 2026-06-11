import api from './api';

// Función para obtener los tickets (el backend ya sabe filtrar por rol gracias al token)
export const getMyTickets = async () => {
    const response = await api.get('/tickets');
    return response.data;
};

// Función para crear un nuevo ticket
export const createTicket = async (ticketData) => {
    const response = await api.post('/tickets', ticketData);
    return response.data;
};

// Obtener un ticket por su ID
export const getTicket = async (id) => {
  const response = await api.get(`/tickets/${id}`);
  return response.data;
};

// Obtener los comentarios de un ticket
export const getComments = async (id) => {
  const response = await api.get(`/tickets/${id}/comments`);
  return response.data;
};

// Enviar un nuevo comentario
export const addComment = async (id, text) => {
  const response = await api.post(`/tickets/${id}/comments`, { text });
  return response.data;
};

// Actualizar datos de un ticket (como el estado o el agente asignado)
export const updateTicketData = async (id, updates) => {
  const response = await api.put(`/tickets/${id}`, updates);
  return response.data;
};

// Obtener todos los tickets (Solo Admin)
export const getAllTickets = async () => {
  const response = await api.get('/tickets');
  return response.data;
};

// Obtener las métricas del Dashboard (Solo Admin)
export const getAdminMetrics = async () => {
  const response = await api.get('/reports/dashboard');
  return response.data;
};