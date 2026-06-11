import { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { Navigate, useNavigate } from 'react-router-dom';
import { getAdminMetrics, getAllTickets } from '../services/ticketService';
import { db } from '../config/firebaseClient';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const DashboardAdmin = () => {
    const { currentUser } = useAuth();
    const navigate = useNavigate();

    const [metrics, setMetrics] = useState(null);
    const [tickets, setTickets] = useState([]);
    const [agents, setAgents] = useState([]);
    const [loading, setLoading] = useState(true);

    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('todos');
    const [agentFilter, setAgentFilter] = useState('todos');

    const COLORS = ['#4F46E5', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'];

    useEffect(() => {
        if (currentUser && currentUser.role === 'admin') {
            fetchDashboardData();
        }
    }, [currentUser]);

    const fetchDashboardData = async () => {
        try {
            const qAgents = query(collection(db, 'users'), where('role', '==', 'agent'));

            const [metricsData, ticketsData, agentsSnap] = await Promise.all([
                getAdminMetrics(),
                getAllTickets(),
                getDocs(qAgents)
            ]);

            setMetrics(metricsData.metrics);
            setTickets(ticketsData);

            const agentsList = agentsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setAgents(agentsList);
        } catch (error) {
            console.error('Error al cargar el panel:', error);
        } finally {
            setLoading(false);
        }
    };

    const calculateSLAClock = (dueDate, status) => {
        if (status === 'cerrado') return <span className="text-gray-400 font-medium">Resuelto</span>;

        const diffMs = new Date(dueDate) - new Date();

        if (diffMs <= 0) {
            return <span className="text-red-600 font-black animate-pulse">00:00 VENCIDO</span>;
        }

        const hours = Math.floor(diffMs / (1000 * 60 * 60));
        const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
        const timeString = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')} hrs`;

        if (hours < 4) return <span className="text-red-600 font-bold">⚠️ {timeString}</span>;
        if (hours < 24) return <span className="text-yellow-600 font-bold">⏱️ {timeString}</span>;
        return <span className="text-green-600 font-bold">✅ {timeString}</span>;
    };

    const filteredTickets = tickets.filter(ticket => {
        const matchesSearch = ticket.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            ticket.id.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesStatus = statusFilter === 'todos' || ticket.status === statusFilter;

        let matchesAgent = true;
        if (agentFilter === 'unassigned') {
            matchesAgent = !ticket.assigned_agent_id;
        } else if (agentFilter !== 'todos') {
            matchesAgent = ticket.assigned_agent_id === agentFilter;
        }

        return matchesSearch && matchesStatus && matchesAgent;
    });

    const getAgentName = (agentId) => {
        if (!agentId) return <span className="text-orange-500 font-bold">Sin asignar</span>;
        const agent = agents.find(a => a.id === agentId);
        return agent ? (agent.name || agent.email) : 'Agente Desconocido';
    };

    if (currentUser?.role !== 'admin') {
        return <Navigate to="/" replace />;
    }

    const chartDataStatus = metrics ? Object.keys(metrics.by_status).map(key => ({
        name: key.toUpperCase(),
        cantidad: metrics.by_status[key]
    })) : [];

    const chartDataCategory = metrics ? Object.keys(metrics.by_category).map(key => ({
        name: key,
        valor: metrics.by_category[key]
    })) : [];

    return (
        <div className="min-h-screen bg-gray-100">
            <Navbar />
            <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
                <div className="px-4 py-6 sm:px-0">

                    <div className="mb-6 flex justify-between items-center">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900">Panel de Control General</h1>
                            <p className="text-gray-600">Auditoría global y carga de trabajo del equipo.</p>
                        </div>
                        <div className="flex gap-2">
                            <button onClick={() => navigate('/admin/users')} className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded shadow text-sm font-medium">
                                Gestión Usuarios
                            </button>
                            <button onClick={() => navigate('/admin/categories')} className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded shadow text-sm font-medium">
                                Categorías
                            </button>
                        </div>
                    </div>

                    {loading || !metrics ? (
                        <p className="text-center py-10 text-gray-500">Cargando métricas y perfiles...</p>
                    ) : (
                        <>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                                <div className="bg-white p-6 rounded-lg shadow border-l-4 border-indigo-500">
                                    <h3 className="text-gray-500 text-sm font-medium uppercase">Total de Tickets</h3>
                                    <p className="text-3xl font-bold text-gray-900 mt-2">{metrics.total_tickets}</p>
                                </div>
                                <div className="bg-white p-6 rounded-lg shadow border-l-4 border-red-500">
                                    <h3 className="text-gray-500 text-sm font-medium uppercase">SLA Incumplido</h3>
                                    <p className="text-3xl font-bold text-red-600 mt-2">{metrics.sla_breached}</p>
                                </div>
                                <div className="bg-white p-6 rounded-lg shadow border-l-4 border-green-500">
                                    <h3 className="text-gray-500 text-sm font-medium uppercase">Tickets Cerrados</h3>
                                    <p className="text-3xl font-bold text-green-600 mt-2">{metrics.by_status.cerrado || 0}</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                                <div className="bg-white p-6 rounded-lg shadow">
                                    <h3 className="text-lg font-bold text-gray-800 mb-4">Tickets por Estado</h3>
                                    <div className="h-64">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <BarChart data={chartDataStatus}>
                                                <XAxis dataKey="name" />
                                                <YAxis allowDecimals={false} />
                                                <Tooltip />
                                                <Bar dataKey="cantidad" fill="#4F46E5" radius={[4, 4, 0, 0]} />
                                            </BarChart>
                                        </ResponsiveContainer>
                                    </div>
                                </div>
                                <div className="bg-white p-6 rounded-lg shadow">
                                    <h3 className="text-lg font-bold text-gray-800 mb-4">Distribución por Categoría</h3>
                                    <div className="h-64">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <PieChart>
                                                <Pie data={chartDataCategory} cx="50%" cy="50%" labelLine={false} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} outerRadius={80} fill="#8884d8" dataKey="valor">
                                                    {chartDataCategory.map((entry, index) => (
                                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                                    ))}
                                                </Pie>
                                                <Tooltip />
                                            </PieChart>
                                        </ResponsiveContainer>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-white shadow rounded-t-lg p-6 border-b border-gray-200">
                                <h3 className="text-lg font-bold text-gray-800 mb-4">Auditoría y Búsqueda</h3>

                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <input
                                        type="text"
                                        placeholder="Buscar título o ID..."
                                        className="border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-indigo-500 outline-none w-full"
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                    />

                                    <select
                                        className="border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-indigo-500 outline-none w-full"
                                        value={statusFilter}
                                        onChange={(e) => setStatusFilter(e.target.value)}
                                    >
                                        <option value="todos">Todos los estados</option>
                                        <option value="abierto">Abiertos</option>
                                        <option value="en_progreso">En Progreso</option>
                                        <option value="cerrado">Cerrados</option>
                                    </select>

                                    <select
                                        className="border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-indigo-500 outline-none w-full"
                                        value={agentFilter}
                                        onChange={(e) => setAgentFilter(e.target.value)}
                                    >
                                        <option value="todos">Todos los agentes</option>
                                        <option value="unassigned">⚠️ Tickets sin asignar</option>
                                        {agents.map(agent => (
                                            <option key={agent.id} value={agent.id}>
                                                {agent.name || agent.email} ({agent.area || 'General'})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="bg-white shadow rounded-b-lg p-0 overflow-hidden">
                                <div className="overflow-x-auto">
                                    <table className="min-w-full divide-y divide-gray-200">
                                        <thead className="bg-gray-50">
                                            <tr>
                                                <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase">Título del Reporte</th>
                                                <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase">Estado</th>
                                                <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase">Tiempo SLA</th>
                                                <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase">Responsable</th>
                                                <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase">Acción</th>
                                            </tr>
                                        </thead>
                                        <tbody className="bg-white divide-y divide-gray-200">
                                            {filteredTickets.length > 0 ? (
                                                filteredTickets.map((ticket) => (
                                                    <tr key={ticket.id} className="hover:bg-indigo-50 transition-colors">
                                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{ticket.title}</td>
                                                        <td className="px-6 py-4 whitespace-nowrap">
                                                            <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                                 ${ticket.status === 'abierto' ? 'bg-green-100 text-green-800' :
                                                                    ticket.status === 'en_progreso' ? 'bg-indigo-100 text-indigo-800' : 'bg-gray-100 text-gray-800'}`}>
                                                                {ticket.status.toUpperCase()}
                                                            </span>
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                                                            {calculateSLAClock(ticket.due_date, ticket.status)}
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                                            {getAgentName(ticket.assigned_agent_id)}
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-indigo-600 hover:text-indigo-900 font-bold cursor-pointer" onClick={() => navigate(`/ticket/${ticket.id}`)}>
                                                            Ver &rarr;
                                                        </td>
                                                    </tr>
                                                ))
                                            ) : (
                                                <tr>
                                                    <td colSpan="5" className="px-6 py-8 text-center text-gray-500">No se encontraron tickets con la combinación de filtros actual.</td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </main>
        </div>
    );
};

export default DashboardAdmin;