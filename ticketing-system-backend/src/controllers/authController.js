const { auth, db } = require('../config/firebase');

const registerUser = async (req, res) => {
    const { email, password, name } = req.body;

    try {
        if (!email.endsWith('@tecllanos.com')) {
            return res.status(403).json({
                error: 'Acceso denegado. Solo se permiten correos del dominio @tecllanos.com'
            });
        }

        const userRecord = await auth.createUser({
            email: email,
            password: password,
            displayName: name,
        });

        await db.collection('users').doc(userRecord.uid).set({
            email: userRecord.email,
            name: name,
            role: 'user',
            createdAt: new Date().toISOString()
        });

        res.status(201).json({
            message: 'Usuario registrado exitosamente',
            uid: userRecord.uid
        });

    } catch (error) {
        res.status(400).json({ error: error.message });
    }
};

const deleteUser = async (req, res) => {
    const { role } = req.user;

    if (role !== 'admin') {
        return res.status(403).json({ error: 'Acceso denegado. Solo administradores pueden eliminar usuarios.' });
    }

    try {
        const { id } = req.params;
        await db.collection('users').doc(id).delete();
        await auth.deleteUser(id);

        res.status(200).json({ message: 'Usuario eliminado del sistema' });
    } catch (error) {
        res.status(500).json({ error: 'Error al eliminar usuario', details: error.message });
    }
};

const updateUser = async (req, res) => {
    const { role } = req.user;

    if (role !== 'admin') {
        return res.status(403).json({ error: 'Acceso denegado. Solo administradores pueden modificar usuarios.' });
    }

    try {
        const { id } = req.params;
        const { role: newRole, area: newArea } = req.body;

        const updates = {};
        if (newRole !== undefined) updates.role = newRole;
        if (newArea !== undefined) updates.area = newArea;

        await db.collection('users').doc(id).update(updates);

        res.status(200).json({ message: 'Usuario actualizado exitosamente' });
    } catch (error) {
        res.status(500).json({ error: 'Error al actualizar usuario', details: error.message });
    }
};

module.exports = { registerUser, deleteUser, updateUser };