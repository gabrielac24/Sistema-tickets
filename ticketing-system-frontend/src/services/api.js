import axios from 'axios';
import { auth } from '../config/firebaseClient';

// Creamos una instancia de Axios apuntando a tu backend
const api = axios.create({
    baseURL: 'http://localhost:8081/api'
});

// Interceptor: Antes de que salga CUALQUIER petición, ejecuta esto:
api.interceptors.request.use(async (config) => {
    const user = auth.currentUser;

    if (user) {
        // Pedimos el token fresco a Firebase
        const token = await user.getIdToken();
        // Se lo pegamos a los headers de la petición
        config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
}, (error) => {
    return Promise.reject(error);
});

export default api;