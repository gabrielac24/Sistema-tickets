const { db } = require('../config/firebase');

const createCategory = async (req, res) => {
    const { role } = req.user;
    const { name, subcategories, subcategoriesSla, defaultSla } = req.body;

    if (role !== 'admin') {
        return res.status(403).json({ error: 'Acceso denegado. Solo administradores pueden crear categorías.' });
    }

    try {
        let finalSubcategories = subcategories && Array.isArray(subcategories) ? subcategories : [];

        if (!finalSubcategories.includes('Otro')) {
            finalSubcategories.push('Otro');
        }

        const newCategory = {
            name: name,
            subcategories: finalSubcategories,
            subcategoriesSla: subcategoriesSla || {},
            defaultSla: Number(defaultSla) || 24
        };

        const docRef = await db.collection('categories').add(newCategory);

        res.status(201).json({
            message: 'Categoría agregada exitosamente',
            categoryId: docRef.id
        });

    } catch (error) {
        res.status(500).json({ error: 'Error al crear la categoría', details: error.message });
    }
};

const getCategories = async (req, res) => {
    try {
        const snapshot = await db.collection('categories').get();
        const categories = [];

        snapshot.forEach(doc => {
            categories.push({ id: doc.id, ...doc.data() });
        });

        res.status(200).json(categories);
    } catch (error) {
        res.status(500).json({ error: 'Error al obtener las categorías', details: error.message });
    }
};

const updateCategory = async (req, res) => {
    const { role } = req.user;
    const { id } = req.params;
    const { name, subcategories, subcategoriesSla, defaultSla } = req.body;

    if (role !== 'admin') {
        return res.status(403).json({ error: 'Acceso denegado. Solo administradores pueden editar categorías.' });
    }

    try {
        let finalSubcategories = subcategories && Array.isArray(subcategories) ? subcategories : [];
        if (!finalSubcategories.includes('Otro')) {
            finalSubcategories.push('Otro');
        }

        await db.collection('categories').doc(id).update({
            name: name,
            subcategories: finalSubcategories,
            subcategoriesSla: subcategoriesSla || {},
            defaultSla: Number(defaultSla) || 24
        });

        res.status(200).json({ message: 'Categoría actualizada exitosamente' });
    } catch (error) {
        res.status(500).json({ error: 'Error al actualizar la categoría', details: error.message });
    }
};

const deleteCategory = async (req, res) => {
    const { role } = req.user;
    const { id } = req.params;

    if (role !== 'admin') {
        return res.status(403).json({ error: 'Acceso denegado. Solo administradores pueden eliminar categorías.' });
    }

    try {
        await db.collection('categories').doc(id).delete();
        res.status(200).json({ message: 'Categoría eliminada exitosamente' });
    } catch (error) {
        res.status(500).json({ error: 'Error al eliminar la categoría', details: error.message });
    }
};

module.exports = { createCategory, getCategories, updateCategory, deleteCategory };