import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { createTicket } from '../services/ticketService';
import api from '../services/api';

const CreateTicket = () => {
    const [description, setDescription] = useState('');
    const [category, setCategory] = useState('');
    const [subcategory, setSubcategory] = useState('');

    const [categoriesDb, setCategoriesDb] = useState([]);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const navigate = useNavigate();

    useEffect(() => {
        const fetchCategories = async () => {
            try {
                const response = await api.get('/categories');
                setCategoriesDb(response.data);
            } catch (err) {
                console.error("Error al cargar categorías", err);
            }
        };
        fetchCategories();
    }, []);

    const getSubcategories = () => {
        const selectedCat = categoriesDb.find(c => c.name === category);
        return selectedCat ? selectedCat.subcategories : [];
    };

    const mapCategoryToArea = (categoryName) => {
        if (!categoryName) return 'Sin área';
        const name = categoryName.toLowerCase();
        if (name.includes('hardware')) return 'Hardware';
        if (name.includes('software')) return 'Software';
        if (name.includes('rede')) return 'Redes';
        if (name.includes('seguridad')) return 'Seguridad Informática';
        if (name.includes('cuenta')) return 'Cuentas y Accesos';
        if (name.includes('telefon') || name.includes('comunicaci')) return 'Telefonía y Comunicaciones';
        return 'Sin área';
    };

    const getEstimatedSLA = () => {
        if (!category) return null;
        
        const selectedCat = categoriesDb.find(c => c.name === category);
        let slaHours = 24;

        if (selectedCat) {
            if (subcategory && selectedCat.subcategoriesSla && selectedCat.subcategoriesSla[subcategory] !== undefined) {
                slaHours = Number(selectedCat.subcategoriesSla[subcategory]);
            } else if (selectedCat.defaultSla !== undefined) {
                slaHours = Number(selectedCat.defaultSla);
            }
        } else {
            const area = mapCategoryToArea(category);
            if (area === 'Redes' || area === 'Cuentas y Accesos' || area === 'Seguridad Informática') {
                slaHours = 4;
            } else if (area === 'Hardware') {
                slaHours = 48;
            }
        }

        let priority = 'Prioridad Media';
        let color = 'yellow';

        if (slaHours <= 4) {
            priority = 'Prioridad Alta';
            color = 'red';
        } else if (slaHours > 24) {
            priority = 'Prioridad Baja';
            color = 'green';
        }

        const hoursStr = slaHours.toString().padStart(2, '0');
        return { time: `${hoursStr}:00 horas`, priority, color };
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        const autoTitle = `${category} - ${subcategory}`;

        const finalDescription = description.trim() === ''
            ? 'Sin descripción adicional.'
            : description;

        try {
            await createTicket({
                title: autoTitle,
                description: finalDescription,
                category,
                subcategory
            });
            navigate('/');
        } catch (err) {
            console.error(err);
            setError('Hubo un error al crear el reporte. Intenta de nuevo.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-100">
            <Navbar />

            <main className="max-w-3xl mx-auto py-10 px-4 sm:px-6 lg:px-8">
                <div className="bg-white shadow-xl rounded-2xl overflow-hidden">

                    <div className="bg-indigo-600 py-6 px-8 text-white">
                        <h1 className="text-2xl font-bold">Levantar Nuevo Ticket</h1>
                        <p className="text-indigo-200 mt-1 text-sm">Selecciona el área de tu problema para que un agente pueda ayudarte.</p>
                    </div>

                    <form onSubmit={handleSubmit} className="py-8 px-8 space-y-6">
                        {error && (
                            <div className="bg-red-50 text-red-700 p-4 rounded-md border border-red-200">
                                {error}
                            </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-2">Categoría</label>
                                <select
                                    required
                                    value={category}
                                    onChange={(e) => {
                                        setCategory(e.target.value);
                                        setSubcategory('');
                                    }}
                                    className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-600 focus:border-transparent bg-white"
                                >
                                    <option value="" disabled>Selecciona una opción</option>
                                    {categoriesDb.map(cat => (
                                        <option key={cat.id} value={cat.name}>{cat.name}</option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-2">Detalle (Subcategoría)</label>
                                <select
                                    required
                                    value={subcategory}
                                    onChange={(e) => setSubcategory(e.target.value)}
                                    disabled={!category}
                                    className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-600 focus:border-transparent bg-white disabled:bg-gray-100 disabled:text-gray-400"
                                >
                                    <option value="" disabled>Primero selecciona una categoría</option>
                                    {getSubcategories().map((sub, idx) => (
                                        <option key={idx} value={sub}>{sub}</option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {category && (() => {
                            const sla = getEstimatedSLA();
                            if (!sla) return null;
                            return (
                                <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all">
                                    <div className="space-y-1">
                                        <h4 className="text-sm font-bold text-indigo-950">Acuerdo de Nivel de Servicio (SLA)</h4>
                                        <p className="text-xs text-indigo-700 max-w-md">
                                            Según la categoría seleccionada, nuestro equipo se compromete a resolver este reporte en:
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <span className="bg-indigo-600 text-white font-extrabold px-4 py-2 rounded-lg text-base shadow-sm">
                                            {sla.time}
                                        </span>
                                        <span className={`text-xs font-bold px-3 py-2 rounded-lg border shadow-sm
                                            ${sla.color === 'red' ? 'bg-red-50 text-red-700 border-red-200' :
                                              sla.color === 'yellow' ? 'bg-yellow-50 text-yellow-800 border-yellow-200' :
                                              'bg-green-50 text-green-700 border-green-200'}`}>
                                            {sla.priority}
                                        </span>
                                    </div>
                                </div>
                            );
                        })()}

                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">Descripción detallada (Opcional)</label>
                            <textarea
                                rows="5"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-indigo-600 focus:border-transparent transition-all resize-none"
                                placeholder="Si necesitas dar más detalles sobre el problema, escríbelos aquí..."
                            ></textarea>
                        </div>

                        <div className="flex items-center justify-end space-x-4 pt-4 border-t border-gray-100">
                            <button
                                type="button"
                                onClick={() => navigate('/')}
                                className="px-6 py-3 text-gray-600 font-medium hover:text-gray-900 hover:bg-gray-50 rounded-lg transition-colors"
                            >
                                Cancelar
                            </button>
                            <button
                                type="submit"
                                disabled={loading}
                                className={`px-6 py-3 rounded-lg font-medium text-white shadow-md transition-all ${loading ? 'bg-indigo-400 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-700 hover:shadow-lg'
                                    }`}
                            >
                                {loading ? 'Enviando...' : 'Enviar Reporte'}
                            </button>
                        </div>
                    </form>

                </div>
            </main>
        </div>
    );
};

export default CreateTicket;