const { auth, db } = require('../config/firebase');

const verifyToken = async (req, res, next) => {
    const bearerHeader = req.headers.authorization;

    if (!bearerHeader || !bearerHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Acceso denegado. No se proporcionó un token válido.' });
    }

    const token = bearerHeader.split(' ')[1];

    try {
        const decodedToken = await auth.verifyIdToken(token);

        const userDoc = await db.collection('users').doc(decodedToken.uid).get();

        let role = 'user';
        if (userDoc.exists) {
            role = userDoc.data().role;
        }

        req.user = {
            uid: decodedToken.uid,
            email: decodedToken.email,
            role: role
        };

        next();
    } catch (error) {
        res.status(401).json({ error: 'Token inválido o expirado.', details: error.message });
    }
};

module.exports = { verifyToken };