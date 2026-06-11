import { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import { db } from '../config/firebaseClient';
import { collection, getDocs, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import { Navigate, useNavigate } from 'react-router-dom';
import api from '../services/api';

const UserManagement = () => {
    const { currentUser } = useAuth();
    const navigate = useNavigate();

    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [updatingId, setUpdatingId] = useState(null);

    const [showCreateForm, setShowCreateForm] = useState(false);
    const [newEmail, setNewEmail] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [newName, setNewName] = useState('');

    const areas = ['Sin área', 'Hardware', 'Software', 'Redes', 'Seguridad Informática', 'Cuentas y Accesos', 'Telefonía y Comunicaciones'];

    useEffect(() => {
        if (currentUser?.role === 'admin') fetchUsers();
    }, [currentUser]);

    const fetchUsers = async () => {
        try {
            const querySnapshot = await getDocs(collection(db, 'users'));
            const usersList = [];
            querySnapshot.forEach((doc) => {
                usersList.push({ id: doc.id, ...doc.data() });
            });
            setUsers(usersList);
        } catch (error) {
            console.error('Error al descargar usuarios:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleCreateUser = async (e) => {
        e.preventDefault();
        try {
            let finalEmail = newEmail.trim();
            if (!finalEmail.includes('@')) {
                finalEmail = `${finalEmail}@tecllanos.com`;
            }

            await api.post('/auth/register', {
                name: newName,
                email: finalEmail,
                password: newPassword
            });

            alert('Usuario creado exitosamente');
            setNewName(''); setNewEmail(''); setNewPassword('');
            setShowCreateForm(false);
            fetchUsers();
        } catch (error) {
            console.error(error);
            alert('Error al crear usuario. Verifica el correo.');
        }
    };

    const handleUpdateUser = async (userId, newRole, newArea) => {
        setUpdatingId(userId);
        try {
            const finalArea = newRole === 'agent' ? newArea : 'Sin área';

            await api.put(`/auth/users/${userId}`, { role: newRole, area: finalArea });

            setUsers(users.map(u => u.id === userId ? { ...u, role: newRole, area: finalArea } : u));
        } catch (error) {
            console.error(error);
            alert('Hubo un error al guardar los cambios.');
        } finally {
            setUpdatingId(null);
        }
    };

    const handleDeleteUser = async (userId, userEmail) => {
        const confirmDelete = window.confirm(`¿Estás seguro de eliminar el acceso para ${userEmail}?`);
        if (!confirmDelete) return;

        try {
            await api.delete(`/auth/users/${userId}`);

            setUsers(users.filter(u => u.id !== userId));
            alert('Usuario eliminado del sistema.');
        } catch (error) {
            console.error(error);
            alert('Error al eliminar the usuario.');
        }
    };

    if (currentUser?.role !== 'admin') return <Navigate to="/" replace />;

    return (
        <div className="min-h-screen bg-gray-100">
            <Navbar />
            <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">

                <div className="mb-4">
                    <button
                        onClick={() => navigate('/admin')}
                        className="text-indigo-600 hover:text-indigo-800 flex items-center gap-1 font-semibold transition-colors"
                    >
                        ← Volver al Panel
                    </button>
                </div>

                <div className="flex justify-between items-center mb-6">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Control de Accesos</h1>
                        <p className="text-gray-600">Creación, edición y eliminación de personal.</p>
                    </div>
                    <button
                        onClick={() => setShowCreateForm(!showCreateForm)}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded shadow font-medium"
                    >
                        {showCreateForm ? 'Cancelar' : '+ Registrar Nuevo Usuario'}
                    </button>
                </div>

                {showCreateForm && (
                    <div className="bg-white shadow rounded-lg p-6 mb-6 border-l-4 border-indigo-500 animate-fade-in-down">
                        <h2 className="text-lg font-bold text-gray-800 mb-4">Alta de Personal</h2>
                        <form onSubmit={handleCreateUser} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-1">Nombre Completo</label>
                                <input required type="text" value={newName} onChange={(e) => setNewName(e.target.value)} className="w-full px-3 py-2 border rounded focus:ring-2 focus:ring-indigo-500 outline-none" />
                            </div>
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-1">Usuario</label>
                                <div className="flex rounded-md shadow-sm">
                                    <input
                                        required
                                        type="text"
                                        value={newEmail}
                                        onChange={(e) => setNewEmail(e.target.value)}
                                        placeholder="ej. luis244"
                                        className="flex-1 min-w-0 block w-full px-3 py-2 rounded-none rounded-l border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                                    />
                                    <span className="inline-flex items-center px-3 rounded-r border border-l-0 border-gray-300 bg-gray-50 text-gray-500 text-sm">
                                        @tecllanos.com
                                    </span>
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-1">Contraseña Temporal</label>
                                <input required type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="w-full px-3 py-2 border rounded focus:ring-2 focus:ring-indigo-500 outline-none" />
                            </div>
                            <button type="submit" className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded font-bold shadow transition-colors">
                                Crear y Guardar
                            </button>
                        </form>
                    </div>
                )}

                <div className="bg-white shadow rounded-lg p-0 overflow-hidden">
                    {loading ? (
                        <p className="text-center py-10 text-gray-500">Cargando usuarios...</p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase">Personal</th>
                                        <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase">Nivel de Acceso</th>
                                        <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase">Departamento Asignado</th>
                                        <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">Acciones Peligrosas</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                    {users.map((user) => (
                                        <tr key={user.id} className="hover:bg-gray-50">
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="font-bold text-gray-900">{user.name || 'Sin nombre'}</div>
                                                <div className="text-sm text-gray-500">{user.email}</div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <select
                                                    value={user.role}
                                                    onChange={(e) => handleUpdateUser(user.id, e.target.value, user.area)}
                                                    disabled={updatingId === user.id}
                                                    className="text-sm rounded border border-gray-300 px-2 py-1 outline-none focus:ring-2 focus:ring-indigo-500"
                                                >
                                                    <option value="user">Usuario Básico</option>
                                                    <option value="agent">Agente TI</option>
                                                    <option value="admin">Administrador Global</option>
                                                </select>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <select
                                                    value={user.area || 'Sin área'}
                                                    onChange={(e) => handleUpdateUser(user.id, user.role, e.target.value)}
                                                    disabled={user.role !== 'agent' || updatingId === user.id}
                                                    className="text-sm rounded border border-gray-300 px-2 py-1 outline-none focus:ring-2 focus:ring-indigo-500 disabled:bg-gray-100 disabled:text-gray-400"
                                                >
                                                    {areas.map(area => <option key={area} value={area}>{area}</option>)}
                                                </select>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                                                <button
                                                    onClick={() => handleDeleteUser(user.id, user.email)}
                                                    className="text-red-600 hover:text-red-900 font-bold bg-red-50 hover:bg-red-100 px-3 py-1 rounded transition-colors"
                                                    disabled={user.email === currentUser.email}
                                                >
                                                    Borrar Acceso
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
};

export default UserManagement;