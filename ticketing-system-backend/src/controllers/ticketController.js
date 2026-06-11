const { db } = require('../config/firebase');
const { sendEmail } = require('../config/mailer');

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

const createTicket = async (req, res) => {
    const { title, description, category, subcategory } = req.body;
    const { uid, role, email } = req.user;

    try {
        const agentArea = mapCategoryToArea(category);

        let slaHours = 24;

        const categoryQuery = await db.collection('categories').where('name', '==', category).get();
        if (!categoryQuery.empty) {
            const catDoc = categoryQuery.docs[0];
            const catData = catDoc.data();

            if (catData.subcategoriesSla && catData.subcategoriesSla[subcategory] !== undefined) {
                slaHours = Number(catData.subcategoriesSla[subcategory]);
            } else if (catData.defaultSla !== undefined) {
                slaHours = Number(catData.defaultSla);
            }
        } else {
            if (agentArea === 'Redes' || agentArea === 'Cuentas y Accesos' || agentArea === 'Seguridad Informática') {
                slaHours = 4;
            } else if (agentArea === 'Hardware') {
                slaHours = 48;
            }
        }

        let priority = 'medio';
        if (slaHours <= 4) {
            priority = 'urgente';
        } else if (slaHours > 24) {
            priority = 'baja';
        }

        const now = new Date();
        const dueDate = new Date(now.getTime() + slaHours * 60 * 60 * 1000);

        const agentsSnapshot = await db.collection('users')
            .where('role', '==', 'agent')
            .where('area', '==', agentArea)
            .get();

        let assignedAgentId = null;

        if (!agentsSnapshot.empty) {
            let minTickets = Infinity;
            let selectedAgent = null;

            for (const agentDoc of agentsSnapshot.docs) {
                const agentId = agentDoc.id;
                const agentData = agentDoc.data();

                const workloadSnap = await db.collection('tickets')
                    .where('assigned_agent_id', '==', agentId)
                    .where('status', 'in', ['abierto', 'en_progreso'])
                    .get();

                const activeTicketsCount = workloadSnap.size;

                if (activeTicketsCount < minTickets) {
                    minTickets = activeTicketsCount;
                    selectedAgent = { id: agentId, ...agentData };
                }
            }

            assignedAgentId = selectedAgent.id;

            const agentHtml = `
            <h2>Nuevo ticket asignado por el balanceador de carga</h2>
            <p>Se te ha asignado el ticket: <strong>"${title}"</strong></p>
            <p>Prioridad: <strong style="color: red;">${priority.toUpperCase()}</strong></p>
            <p>Actualmente tienes ${minTickets} tickets activos previos a este.</p>
          `;
            sendEmail(selectedAgent.email, `ASIGNACIÓN: ${title}`, `Ticket nuevo`, agentHtml);
        }

        const newTicket = {
            title,
            description,
            category,
            subcategory,
            status: 'abierto',
            priority,
            sla_hours: slaHours,
            due_date: dueDate.toISOString(),
            created_by_id: uid,
            assigned_agent_id: assignedAgentId,
            created_at: now.toISOString(),
            updated_at: now.toISOString()
        };

        const docRef = await db.collection('tickets').add(newTicket);

        const userHtml = `
      <h2>Tu reporte ha sido registrado</h2>
      <p>Asunto: <strong>"${title}"</strong></p>
      <p>Prioridad asignada: <strong>${priority.toUpperCase()}</strong></p>
      <p>Tiempo máximo de respuesta comprometido: <strong>${slaHours} horas</strong>.</p>
    `;
        sendEmail(email, `Ticket Registrado #${docRef.id}`, `Tu ticket fue creado.`, userHtml);

        res.status(201).json({ message: 'Ticket creado', ticketId: docRef.id });

    } catch (error) {
        res.status(500).json({ error: 'Error', details: error.message });
    }
};
module.exports = { createTicket };

const getTickets = async (req, res) => {
    const { uid, role } = req.user;

    try {
        let ticketsQuery = db.collection('tickets');

        if (role === 'user') {
            ticketsQuery = ticketsQuery.where('created_by_id', '==', uid);
        } else if (role === 'agent') {
            ticketsQuery = ticketsQuery.where('assigned_agent_id', '==', uid);
        }


        const snapshot = await ticketsQuery.get();
        const tickets = [];

        snapshot.forEach(doc => {
            tickets.push({ id: doc.id, ...doc.data() });
        });

        res.status(200).json(tickets);
    } catch (error) {
        res.status(500).json({ error: 'Error al obtener los tickets', details: error.message });
    }
};

module.exports = { createTicket, getTickets };

const updateTicket = async (req, res) => {
    const ticketId = req.params.id;
    const { status, assigned_agent_id } = req.body;
    const { role, uid } = req.user;

    try {
        const ticketRef = db.collection('tickets').doc(ticketId);
        const ticketDoc = await ticketRef.get();

        if (!ticketDoc.exists) {
            return res.status(404).json({ error: 'Ticket no encontrado' });
        }

        const currentTicketData = ticketDoc.data();

        if (currentTicketData.status === 'cerrado') {
            return res.status(400).json({ error: 'Este ticket está cerrado y no puede ser reabierto ni modificado.' });
        }

        if (role === 'user') {
            return res.status(403).json({ error: 'Los usuarios no pueden modificar el estado del ticket.' });
        }
        const updates = {
            updated_at: new Date().toISOString()
        };

        if (status) updates.status = status;

        if (assigned_agent_id) {
            updates.assigned_agent_id = assigned_agent_id;
        }
        await ticketRef.update(updates);

        res.status(200).json({ message: 'Ticket actualizado correctamente', updates });

    } catch (error) {
        res.status(500).json({ error: 'Error al actualizar el ticket', details: error.message });
    }
};

module.exports = { createTicket, getTickets, updateTicket };

const addComment = async (req, res) => {
    const ticketId = req.params.id;
    const { text } = req.body;
    const { uid, role } = req.user;

    try {
        const ticketRef = db.collection('tickets').doc(ticketId);
        const ticketDoc = await ticketRef.get();

        if (!ticketDoc.exists) {
            return res.status(404).json({ error: 'Ticket no encontrado' });
        }
        const newComment = {
            text: text,
            author_id: uid,
            author_role: role,
            created_at: new Date().toISOString()
        };

        await ticketRef.collection('comments').add(newComment);

        await ticketRef.update({ updated_at: new Date().toISOString() });

        const ticketData = ticketDoc.data();

        if (role === 'agent' || role === 'admin') {
            const creatorDoc = await db.collection('users').doc(ticketData.created_by_id).get();

            if (creatorDoc.exists) {
                const userEmail = creatorDoc.data().email;
                const htmlBody = `
                    <h2>Nueva actualización en tu ticket</h2>
                    <p>Un agente ha respondido a tu ticket <strong>"${ticketData.title}"</strong>.</p>
                    <p><strong>Comentario:</strong> "${text}"</p>
                    <p>Inicia sesión en la plataforma para continuar la conversación.</p>
                    `;
                sendEmail(userEmail, `Actualización en Ticket: ${ticketData.title}`, text, htmlBody);
            }
        }

        res.status(201).json({ message: 'Comentario agregado exitosamente', comment: newComment });

    } catch (error) {
        res.status(500).json({ error: 'Error al agregar comentario', details: error.message });
    }
};

module.exports = { createTicket, getTickets, updateTicket, addComment };

const getComments = async (req, res) => {
    const ticketId = req.params.id;

    try {
        const ticketRef = db.collection('tickets').doc(ticketId);

        const snapshot = await ticketRef.collection('comments').orderBy('created_at', 'asc').get();

        const comments = [];
        snapshot.forEach(doc => {
            comments.push({ id: doc.id, ...doc.data() });
        });

        res.status(200).json(comments);

    } catch (error) {
        res.status(500).json({ error: 'Error al obtener comentarios', details: error.message });
    }
};
const getTicketById = async (req, res) => {
    try {
        const doc = await db.collection('tickets').doc(req.params.id).get();
        if (!doc.exists) {
            return res.status(404).json({ error: 'Ticket no encontrado' });
        }
        res.status(200).json({ id: doc.id, ...doc.data() });
    } catch (error) {
        res.status(500).json({ error: 'Error al obtener el ticket', details: error.message });
    }
};

module.exports = { createTicket, getTickets, updateTicket, addComment, getComments, getTicketById };