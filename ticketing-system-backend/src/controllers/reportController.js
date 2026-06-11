const { db } = require('../config/firebase');

const calculateSLA = (createdAt) => {
    const createdDate = new Date(createdAt);
    const now = new Date();

    const diffMs = now - createdDate;

    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);
    const remainingHours = diffHours % 24;

    let isBreached = false;
    if (diffDays >= 5) {
        isBreached = true;
    }

    return { diffDays, remainingHours, isBreached };
};

const getAdminDashboard = async (req, res) => {
    const { role } = req.user;

    if (role !== 'admin') {
        return res.status(403).json({ error: 'Acceso denegado. Solo administradores.' });
    }

    try {
        const snapshot = await db.collection('tickets').get();

        const stats = {
            total_tickets: snapshot.size,
            by_status: { abierto: 0, en_progreso: 0, cerrado: 0 },
            by_category: {},
            by_agent: {},
            sla_breached: 0
        };

        const ticketsDetail = [];

        snapshot.forEach(doc => {
            const data = doc.data();

            if (stats.by_status[data.status] !== undefined) {
                stats.by_status[data.status]++;
            }
            if (!stats.by_category[data.category]) {
                stats.by_category[data.category] = 0;
            }
            stats.by_category[data.category]++;

            const agent = data.assigned_agent_id || 'sin_asignar';
            if (!stats.by_agent[agent]) {
                stats.by_agent[agent] = 0;
            }
            stats.by_agent[agent]++;

            let slaData = null;
            if (data.status !== 'cerrado') {
                slaData = calculateSLA(data.created_at);
                if (slaData.isBreached) {
                    stats.sla_breached++;
                }
            }

            ticketsDetail.push({
                id: doc.id,
                title: data.title,
                status: data.status,
                agent: agent,
                sla: slaData
            });
        });

        res.status(200).json({
            metrics: stats,
            active_tickets_sla: ticketsDetail.filter(t => t.status !== 'cerrado')
        });

    } catch (error) {
        res.status(500).json({ error: 'Error al generar reportes', details: error.message });
    }
};

module.exports = { getAdminDashboard };