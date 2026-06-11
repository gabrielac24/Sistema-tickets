import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { getTicket, getComments, addComment, updateTicketData } from '../services/ticketService';
import { useAuth } from '../context/AuthContext';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../config/firebaseClient';

const TicketDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { currentUser } = useAuth();

    const [ticket, setTicket] = useState(null);
    const [comments, setComments] = useState([]);
    const [newComment, setNewComment] = useState('');
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [agents, setAgents] = useState([]);

    useEffect(() => {
        fetchTicketData();
        if (currentUser?.role === 'admin') {
            fetchAgents();
        }
    }, [id, currentUser]);

    const fetchTicketData = async () => {
        try {
            const ticketData = await getTicket(id);
            const commentsData = await getComments(id);
            setTicket(ticketData);
            setComments(commentsData);
        } catch (error) {
            console.error("Error al cargar el ticket", error);
        } finally {
            setLoading(false);
        }
    };

    const fetchAgents = async () => {
        try {
            const q = query(collection(db, 'users'), where('role', '==', 'agent'));
            const snap = await getDocs(q);
            const agentsData = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setAgents(agentsData);
        } catch (error) {
            console.error("Error al cargar agentes:", error);
        }
    };

    const handleSendComment = async (e) => {
        e.preventDefault();
        if (!newComment.trim()) return;

        setSending(true);
        try {
            await addComment(id, newComment);
            setNewComment('');
            const commentsData = await getComments(id);
            setComments(commentsData);
        } catch (error) {
            console.error("Error al enviar comentario", error);
        } finally {
            setSending(false);
        }
    };

    const handleStatusChange = async (newStatus) => {
        if (newStatus === 'cerrado') {
            const confirmClose = window.confirm("¿Estás seguro de que deseas cerrar este ticket? Una vez cerrado, ya no se podrá volver a abrir.");
            if (!confirmClose) {
                setTicket(prev => ({ ...prev }));
                return;
            }
        }

        try {
            await updateTicketData(id, { status: newStatus });
            setTicket({ ...ticket, status: newStatus });
        } catch (error) {
            console.error("Error al actualizar estado", error);
            alert("Hubo un error al cambiar el estado.");
        }
    };

    const handleAssignAgent = async (newAgentId) => {
        try {
            await updateTicketData(id, { assigned_agent_id: newAgentId });
            setTicket({ ...ticket, assigned_agent_id: newAgentId });
        } catch (error) {
            console.error("Error al asignar agente", error);
            alert("Hubo un error al asignar el ticket.");
        }
    };

    if (loading) return <div className="text-center mt-20">Cargando ticket...</div>;
    if (!ticket) return <div className="text-center mt-20 text-red-500">Ticket no encontrado.</div>;

    return (
        <div className="min-h-screen bg-gray-100 pb-10">
            <Navbar />
            <main className="max-w-5xl mx-auto py-8 px-4 sm:px-6 lg:px-8">

                <button onClick={() => navigate(-1)} className="mb-4 text-indigo-600 hover:text-indigo-800 font-medium">
                    &larr; Regresar al panel
                </button>

                <div className="bg-white shadow-lg rounded-xl overflow-hidden">
                    <div className="bg-gray-50 border-b border-gray-200 px-6 py-5">
                        <div className="flex justify-between items-center">
                            <h1 className="text-2xl font-bold text-gray-900">{ticket.title}</h1>
                            {currentUser.role === 'user' || ticket.status === 'cerrado' ? (
                                <span className={`px-3 py-1 rounded-full text-sm font-semibold uppercase 
                   ${ticket.status === 'abierto' ? 'bg-green-100 text-green-800' : 
                    ticket.status === 'en_progreso' ? 'bg-yellow-100 text-yellow-800' : 'bg-gray-100 text-gray-800'}`}>
                                    {ticket.status}
                                </span>
                            ) : (
                                <select
                                    value={ticket.status}
                                    onChange={(e) => handleStatusChange(e.target.value)}
                                    className={`font-semibold text-sm uppercase rounded-lg border-2 px-3 py-1 cursor-pointer transition-colors outline-none
                    ${ticket.status === 'abierto' ? 'border-green-500 text-green-700 bg-green-50' : 
                      ticket.status === 'en_progreso' ? 'border-yellow-500 text-yellow-700 bg-yellow-50' : 
                      'border-gray-500 text-gray-700 bg-gray-50'}`}
                                >
                                    <option value="abierto">ABIERTO</option>
                                    <option value="en_progreso">EN PROGRESO</option>
                                    <option value="cerrado">CERRADO</option>
                                </select>
                            )}
                        </div>
                        <p className="text-sm text-gray-500 mt-2">
                            Categoría: <strong>{ticket.category} ({ticket.subcategory})</strong> | Creado el: {new Date(ticket.created_at).toLocaleString()}
                        </p>

                        {currentUser?.role === 'admin' && (
                            <div className="mt-4 p-3 bg-indigo-50 border border-indigo-100 rounded-lg flex items-center gap-3">
                                <label className="text-sm font-semibold text-indigo-900">Agente Asignado:</label>
                                <select
                                    value={ticket.assigned_agent_id || ''}
                                    onChange={(e) => handleAssignAgent(e.target.value)}
                                    disabled={ticket.status === 'cerrado'}
                                    className="text-sm rounded border border-indigo-300 px-3 py-1 outline-none focus:ring-2 focus:ring-indigo-500 bg-white disabled:bg-gray-100 disabled:text-gray-400"
                                >
                                    <option value="" disabled>Selecciona un agente...</option>
                                    {agents.map(agent => (
                                        <option key={agent.id} value={agent.id}>
                                            {agent.name || agent.email} ({agent.area || 'Sin área'})
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}
                    </div>

                    <div className="px-6 py-6 border-b border-gray-200">
                        <h3 className="text-lg font-semibold text-gray-800 mb-2">Descripción del Reporte:</h3>
                        <p className="text-gray-700 whitespace-pre-wrap bg-gray-50 p-4 rounded-lg border border-gray-100">
                            {ticket.description}
                        </p>
                    </div>

                    <div className="px-6 py-6 bg-gray-50">
                        <h3 className="text-lg font-semibold text-gray-800 mb-4">Comentarios y Actualizaciones</h3>

                        <div className="space-y-4 mb-6 max-h-96 overflow-y-auto">
                            {comments.length === 0 ? (
                                <p className="text-gray-500 text-sm italic">No hay comentarios aún. El área de TI responderá pronto.</p>
                            ) : (
                                comments.map(c => (
                                    <div key={c.id} className={`flex flex-col ${c.author_id === currentUser.uid ? 'items-end' : 'items-start'}`}>
                                        <div className={`max-w-[80%] rounded-lg p-4 ${c.author_id === currentUser.uid ? 'bg-indigo-100 text-indigo-900' : 'bg-white border border-gray-200 text-gray-800 shadow-sm'}`}>
                                            <p className="text-xs text-gray-500 mb-1 font-semibold uppercase">{c.author_role}</p>
                                            <p className="text-sm">{c.text}</p>
                                            <p className="text-xs text-gray-400 mt-2 text-right">{new Date(c.created_at).toLocaleString()}</p>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>

                        {ticket.status !== 'cerrado' ? (
                            <form onSubmit={handleSendComment} className="flex gap-4">
                                <input
                                    type="text"
                                    value={newComment}
                                    onChange={(e) => setNewComment(e.target.value)}
                                    placeholder="Escribe un mensaje o actualización..."
                                    className="flex-1 rounded-lg border-gray-300 border px-4 py-2 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
                                    required
                                />
                                <button
                                    type="submit"
                                    disabled={sending}
                                    className="bg-indigo-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-indigo-700 disabled:bg-indigo-400"
                                >
                                    {sending ? 'Enviando...' : 'Enviar'}
                                </button>
                            </form>
                        ) : (
                            <div className="bg-gray-200 text-gray-600 text-center py-3 rounded-lg font-medium">
                                Este ticket está cerrado. No se pueden agregar más comentarios.
                            </div>
                        )}
                    </div>
                </div>
            </main>
        </div>
    );
};

export default TicketDetail;