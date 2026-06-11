import { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { Navigate, useNavigate } from 'react-router-dom';
import { getMyTickets } from '../services/ticketService';

const DashboardAgent = () => {
    const { currentUser } = useAuth();
    const [tickets, setTickets] = useState([]);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        if (currentUser && currentUser.role === 'agent') {
            fetchTickets();
        }
    }, [currentUser]);

    const fetchTickets = async () => {
        try {
            const data = await getMyTickets();

            const sortedTickets = data.sort((a, b) => {
                if (a.status === 'cerrado' && b.status !== 'cerrado') return 1;
                if (a.status !== 'cerrado' && b.status === 'cerrado') return -1;
                return new Date(a.due_date) - new Date(b.due_date);
            });

            setTickets(sortedTickets);
        } catch (error) {
            console.error('Error al descargar los tickets:', error);
        } finally {
            setLoading(false);
        }
    };

    const getSLABadge = (dueDate, status) => {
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

    if (currentUser?.role !== 'agent') {
        return <Navigate to="/" replace />;
    }

    return (
        <div className="min-h-screen bg-gray-100">
            <Navbar />
            <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
                <div className="px-4 py-6 sm:px-0">

                    <div className="mb-6">
                        <h1 className="text-2xl font-bold text-gray-900">Bandeja Operativa de TI</h1>
                        <p className="text-gray-600">Ordenada automáticamente por tiempo crítico de resolución (SLA).</p>
                    </div>

                    <div className="bg-white shadow rounded-lg overflow-hidden">
                        {loading ? (
                            <p className="text-gray-500 text-center py-8">Cargando bandeja...</p>
                        ) : tickets.length === 0 ? (
                            <div className="text-center py-12">
                                <h3 className="text-lg font-medium text-gray-900">¡Bandeja limpia!</h3>
                                <p className="text-gray-500 text-sm">No tienes pendientes urgentes.</p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200">
                                    <thead className="bg-gray-50">
                                        <tr>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Problema</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Categoría</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Estado operativo</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Tiempo Restante (SLA)</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Acción</th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-200">
                                        {tickets.map((ticket) => (
                                            <tr key={ticket.id} className={`hover:bg-gray-50 transition-colors ${ticket.status !== 'cerrado' && (new Date(ticket.due_date) - new Date() < 0) ? 'bg-red-50' : ''}`}>
                                                <td className="px-6 py-4 text-sm font-bold text-gray-900">{ticket.title}</td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{ticket.category}</td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <span className={`px-2 py-0.5 inline-flex text-xs leading-5 font-semibold rounded-full 
                                                            ${ticket.status === 'abierto' ? 'bg-green-100 text-green-800' :
                                                            ticket.status === 'en_progreso' ? 'bg-indigo-100 text-indigo-800' : 'bg-gray-100 text-gray-800'}`}>
                                                        {ticket.status.toUpperCase()}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm">
                                                    {getSLABadge(ticket.due_date, ticket.status)}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm cursor-pointer" onClick={() => navigate(`/ticket/${ticket.id}`)}>
                                                    {ticket.status === 'cerrado' ? (
                                                        <span className="text-gray-400 hover:text-gray-600 font-medium">Ver Detalles &rarr;</span>
                                                    ) : (
                                                        <span className="text-indigo-600 hover:text-indigo-900 font-bold">Atender &rarr;</span>
                                                    )}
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

export default DashboardAgent;