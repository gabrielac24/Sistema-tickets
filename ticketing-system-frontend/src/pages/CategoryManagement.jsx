import { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { Navigate, useNavigate } from 'react-router-dom';
import api from '../services/api';

const CategoryManagement = () => {
    const { currentUser } = useAuth();
    const navigate = useNavigate();

    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);

    const [newCategoryName, setNewCategoryName] = useState('');
    const [subcategories, setSubcategories] = useState([]);
    const [currentSubcategory, setCurrentSubcategory] = useState('');
    const [saving, setSaving] = useState(false);

    const [isEditing, setIsEditing] = useState(false);
    const [editingId, setEditingId] = useState(null);

    const [defaultSla, setDefaultSla] = useState(24);
    const [subcategoriesSla, setSubcategoriesSla] = useState({});
    const [currentSla, setCurrentSla] = useState(24);

    useEffect(() => {
        if (currentUser?.role === 'admin') {
            fetchCategories();
        }
    }, [currentUser]);

    const fetchCategories = async () => {
        try {
            const response = await api.get('/categories');
            setCategories(response.data);
        } catch (error) {
            console.error('Error al descargar categorías:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleAddSubcategory = (e) => {
        e.preventDefault();
        const trimmed = currentSubcategory.trim();
        if (trimmed && !subcategories.includes(trimmed)) {
            setSubcategories([...subcategories, trimmed]);
            setSubcategoriesSla({
                ...subcategoriesSla,
                [trimmed]: Number(currentSla) || 24
            });
            setCurrentSubcategory('');
            setCurrentSla(24);
        }
    };

    const handleRemoveSubcategory = (subToRemove) => {
        setSubcategories(subcategories.filter(sub => sub !== subToRemove));
        const copySla = { ...subcategoriesSla };
        delete copySla[subToRemove];
        setSubcategoriesSla(copySla);
    };

    const handleEditClick = (category) => {
        setIsEditing(true);
        setEditingId(category.id);
        setNewCategoryName(category.name);
        setSubcategories(category.subcategories.filter(sub => sub !== 'Otro'));
        setSubcategoriesSla(category.subcategoriesSla || {});
        setDefaultSla(category.defaultSla || 24);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleCancelEdit = () => {
        setIsEditing(false);
        setEditingId(null);
        setNewCategoryName('');
        setSubcategories([]);
        setSubcategoriesSla({});
        setDefaultSla(24);
        setCurrentSubcategory('');
        setCurrentSla(24);
    };

    const handleSaveCategory = async (e) => {
        e.preventDefault();
        if (!newCategoryName.trim()) return;

        setSaving(true);
        try {
            if (isEditing) {
                await api.put(`/categories/${editingId}`, {
                    name: newCategoryName,
                    subcategories: subcategories,
                    subcategoriesSla: subcategoriesSla,
                    defaultSla: defaultSla
                });
                alert('Categoría actualizada exitosamente.');
            } else {
                await api.post('/categories', {
                    name: newCategoryName,
                    subcategories: subcategories,
                    subcategoriesSla: subcategoriesSla,
                    defaultSla: defaultSla
                });
                alert('Categoría guardada exitosamente.');
            }

            handleCancelEdit();
            fetchCategories();
        } catch (error) {
            console.error('Error al procesar categoría:', error);
            alert('Hubo un error al guardar los cambios.');
        } finally {
            setSaving(false);
        }
    };

    const handleDeleteCategory = async (id, name) => {
        const confirmDelete = window.confirm(`¿Estás seguro de que deseas eliminar la categoría "${name}"? Esta acción no se puede deshacer y podría afectar a los nuevos tickets.`);

        if (!confirmDelete) return;

        try {
            await api.delete(`/categories/${id}`);
            alert('Categoría eliminada correctamente.');

            if (editingId === id) {
                handleCancelEdit();
            }

            fetchCategories();
        } catch (error) {
            console.error('Error al eliminar categoría:', error);
            alert('Hubo un error al eliminar la categoría.');
        }
    };

    if (currentUser?.role !== 'admin') {
        return <Navigate to="/" replace />;
    }

    return (
        <div className="min-h-screen bg-gray-100">
            <Navbar />
            <main className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">

                <button onClick={() => navigate('/admin')} className="mb-4 text-indigo-600 hover:text-indigo-800 font-medium">
                    &larr; Regresar al Dashboard
                </button>

                <div className="mb-6">
                    <h1 className="text-2xl font-bold text-gray-900">Gestión de Categorías</h1>
                    <p className="text-gray-600">Configura las áreas de soporte y sus motivos detallados para el autoenrutamiento.</p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

                    <div className={`lg:col-span-1 bg-white shadow rounded-lg p-6 h-fit border-t-4 transition-all duration-300 ${isEditing ? 'border-amber-500 shadow-md bg-amber-50/10' : 'border-indigo-500'}`}>
                        <h2 className="text-lg font-bold text-gray-800 mb-4">
                            {isEditing ? '✏️ Editar Categoría' : 'Nueva Categoría'}
                        </h2>

                        <form onSubmit={handleSaveCategory} className="space-y-4">
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-1">Nombre Principal</label>
                                <input
                                    type="text"
                                    required
                                    value={newCategoryName}
                                    onChange={(e) => setNewCategoryName(e.target.value)}
                                    placeholder="Ej. Impresoras"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none bg-white"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-1">Horas SLA por Defecto (Categoría)</label>
                                <input
                                    type="number"
                                    min="1"
                                    required
                                    value={defaultSla}
                                    onChange={(e) => setDefaultSla(Number(e.target.value))}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none bg-white"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-1">Subcategorías (Detalles)</label>
                                <div className="flex gap-2">
                                    <input
                                        type="text"
                                        value={currentSubcategory}
                                        onChange={(e) => setCurrentSubcategory(e.target.value)}
                                        placeholder="Ej. Atasco de papel"
                                        className="flex-1 min-w-0 px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none text-sm bg-white"
                                    />
                                    <input
                                        type="number"
                                        min="1"
                                        value={currentSla}
                                        onChange={(e) => setCurrentSla(Number(e.target.value))}
                                        placeholder="SLA (h)"
                                        className="w-20 px-2 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none text-sm bg-white"
                                    />
                                    <button
                                        onClick={handleAddSubcategory}
                                        type="button"
                                        className="bg-gray-200 hover:bg-gray-300 text-gray-800 px-3 py-2 rounded-md text-sm font-medium transition-colors shrink-0"
                                    >
                                        Añadir
                                    </button>
                                </div>
                            </div>

                            {subcategories.length > 0 && (
                                <div className="flex flex-wrap gap-2 mt-2 p-3 bg-white rounded-md border border-gray-200">
                                    {subcategories.map((sub, idx) => {
                                        const hrs = subcategoriesSla[sub] || defaultSla;
                                        return (
                                            <span key={idx} className="bg-indigo-100 text-indigo-800 text-xs font-semibold px-2 py-1 rounded-full flex items-center gap-1">
                                                {sub} ({hrs}h)
                                                <button type="button" onClick={() => handleRemoveSubcategory(sub)} className="text-indigo-500 hover:text-red-500 font-bold ml-1">
                                                    &times;
                                                </button>
                                            </span>
                                        );
                                    })}
                                </div>
                            )}

                            <div className="flex flex-col gap-2 pt-2">
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className={`w-full text-white py-2 px-4 rounded-md font-medium shadow transition-colors ${saving ? 'bg-gray-400' : isEditing ? 'bg-amber-500 hover:bg-amber-600' : 'bg-indigo-600 hover:bg-indigo-700'
                                        }`}
                                >
                                    {saving ? 'Guardando...' : isEditing ? 'Actualizar Categoría' : 'Guardar Categoría'}
                                </button>

                                {isEditing && (
                                    <button
                                        type="button"
                                        onClick={handleCancelEdit}
                                        className="w-full bg-gray-100 text-gray-600 py-2 px-4 rounded-md font-medium border border-gray-200 hover:bg-gray-200 transition-colors text-sm"
                                    >
                                        Cancelar Edición
                                    </button>
                                )}
                            </div>
                        </form>
                    </div>

                    <div className="lg:col-span-2 bg-white shadow rounded-lg p-6">
                        <h2 className="text-lg font-bold text-gray-800 mb-4">Categorías Activas en el Sistema</h2>

                        {loading ? (
                            <p className="text-center py-4 text-gray-500">Cargando datos...</p>
                        ) : categories.length === 0 ? (
                            <p className="text-center py-4 text-gray-500">No hay categorías registradas.</p>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {categories.map((cat) => (
                                    <div key={cat.id} className={`border rounded-lg p-4 flex flex-col justify-between transition-all ${editingId === cat.id ? 'border-amber-500 bg-amber-50/5 ring-2 ring-amber-500/20' : 'border-gray-200 hover:shadow-md'}`}>
                                        <div>
                                            <h3 className="font-bold text-indigo-700 text-lg border-b pb-2 mb-2 flex justify-between items-center">
                                                {cat.name}
                                                <span className="text-xs font-normal text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                                                    SLA Defecto: {cat.defaultSla || 24}h
                                                </span>
                                            </h3>
                                            <ul className="list-disc list-inside text-sm text-gray-600 space-y-1 mb-4">
                                                {cat.subcategories.map((sub, idx) => {
                                                    const subSla = cat.subcategoriesSla?.[sub] ?? cat.defaultSla ?? 24;
                                                    return (
                                                        <li key={idx}>
                                                            {sub} <span className="text-gray-400 text-xs">({subSla}h)</span>
                                                        </li>
                                                    );
                                                })}
                                            </ul>
                                        </div>

                                        <div className="flex gap-2 justify-end border-t pt-3 mt-auto">
                                            <button
                                                onClick={() => handleEditClick(cat)}
                                                className="text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 px-3 py-1.5 rounded hover:bg-amber-100 transition-colors"
                                            >
                                                Editar
                                            </button>
                                            <button
                                                onClick={() => handleDeleteCategory(cat.id, cat.name)}
                                                className="text-xs font-semibold bg-red-50 text-red-700 border border-red-200 px-3 py-1.5 rounded hover:bg-red-100 transition-colors"
                                            >
                                                Eliminar
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                </div>
            </main>
        </div>
    );
};

export default CategoryManagement;