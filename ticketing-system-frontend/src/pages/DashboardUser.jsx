import { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { Navigate, useNavigate } from 'react-router-dom';
import { getMyTickets } from '../services/ticketService';

const DashboardUser = () => {
    const { currentUser } = useAuth();
    const [tickets, setTickets] = useState([]);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        if (currentUser && currentUser.role !== 'admin' && currentUser.role !== 'agent') {
            fetchTickets();
        }
    }, [currentUser]);

    const fetchTickets = async () => {
        try {
            const data = await getMyTickets();
            setTickets(data);
        } catch (error) {
            console.error('Error al descargar los tickets:', error);
        } finally {
            setLoading(false);
        }
    };

    const getUserSLAStatus = (dueDate, status) => {
        if (status === 'cerrado') {
            return <span className="bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full text-xs font-bold">RESUELTO</span>;
        }

        const diffMs = new Date(dueDate) - new Date();
        
        if (diffMs <= 0) {
            return <span className="bg-red-200 text-red-900 px-2.5 py-1 rounded-full text-xs font-black animate-pulse">00:00 VENCIDO</span>;
        }

        const hours = Math.floor(diffMs / (1000 * 60 * 60));
        const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
        
        const timeString = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')} hrs`;

        if (hours < 4) {
            return <span className="bg-red-100 text-red-700 px-2.5 py-1 rounded-full text-xs font-bold">⚠️ {timeString}</span>;
        }
        if (hours < 24) {
            return <span className="bg-yellow-100 text-yellow-800 px-2.5 py-1 rounded-full text-xs font-bold">⏱️ {timeString}</span>;
        }
        return <span className="bg-green-100 text-green-800 px-2.5 py-1 rounded-full text-xs font-bold">✅ {timeString}</span>;
    };

    if (currentUser?.role === 'admin') return <Navigate to="/admin" replace />;
    if (currentUser?.role === 'agent') return <Navigate to="/agent" replace />;

    return (
        <div className="min-h-screen bg-gray-100">
            <Navbar />
            <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
                <div className="px-4 py-6 sm:px-0">

                    <div className="flex justify-between items-center mb-6">
                        <h1 className="text-2xl font-bold text-gray-900">Mis Tickets de Soporte</h1>
                        <button
                            onClick={() => navigate('/create-ticket')}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md font-medium shadow transition-colors"
                        >
                            + Nuevo Ticket
                        </button>
                    </div>

                    <div className="bg-white shadow rounded-lg p-6">
                        {loading ? (
                            <p className="text-gray-500 text-center py-4">Cargando tus tickets...</p>
                        ) : tickets.length === 0 ? (
                            <div className="text-center py-12">
                                <h3 className="text-lg font-medium text-gray-900">No tienes tickets activos</h3>
                                <p className="mt-1 text-sm text-gray-500">¿Tienes algún problema con tus servicios de TI? Levanta un reporte nuevo.</p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200">
                                    <thead className="bg-gray-50">
                                        <tr>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Detalle del Reporte</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Estado</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Resolución Estimada</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fecha de Creación</th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-200">
                                        {tickets.map((ticket) => (
                                            <tr
                                                key={ticket.id}
                                                onClick={() => navigate(`/ticket/${ticket.id}`)}
                                                className="hover:bg-gray-50 cursor-pointer transition-colors"
                                            >
                                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                                    <div>{ticket.title}</div>
                                                    <span className="text-xs text-gray-400 font-normal">ID: {ticket.id.slice(0, 8)}...</span>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                                                            ${ticket.status === 'abierto' ? 'bg-green-100 text-green-800' :
                                                            ticket.status === 'en_progreso' ? 'bg-indigo-100 text-indigo-800' :
                                                                'bg-gray-100 text-gray-800'}`}>
                                                        {ticket.status.toUpperCase()}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm">
                                                    {getUserSLAStatus(ticket.due_date, ticket.status)}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                    {new Date(ticket.created_at).toLocaleDateString()}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>

                </div>
            </main>
        </div>
    );
};

export default DashboardUser;