document.addEventListener('DOMContentLoaded', () => {

    const firebaseConfig = { apiKey: "AIzaSyBpkR4rhFL0hVS_NRTeDCQj3Qsfmk71E8A", authDomain: "controlnails-62516005-33953.firebaseapp.com", projectId: "controlnails-62516005-33953", storageBucket: "controlnails-62516005-33953.appspot.com", messagingSenderId: "105921930245", appId: "1:105921930245:web:eeb775f0935e70cd89286c" };
    firebase.initializeApp(firebaseConfig);
    const db = firebase.firestore();
    const auth = firebase.auth();

    const adminLoader = document.getElementById('admin-loader');
    const adminContainer = document.getElementById('admin-container');
    const welcomeMessage = document.getElementById('welcome-message');
    const logoutBtn = document.getElementById('logout-btn');
    const citasActivasTbody = document.getElementById('citas-activas-tbody');
    const citasCanceladasTbody = document.getElementById('citas-canceladas-tbody');
    const gananciasList = document.getElementById('ganancias-semanales-list');

    let currentManicurista = null;
    const ESTADOS_POSIBLES = {
        'agendada': 'Agendada',
        'pendiente-de-confirmacion': 'Pendiente de Confirmación',
        'cita-confirmada-por-cliente': 'Confirmada por Cliente',
        'pendiente-validacion-pago': 'Pendiente de Validar Pago',
        'pago-aprobado': 'Pago Aprobado',
        'completada': 'Completada', // Estado reintroducido
        'cancelada': 'Cancelada'
    };

    auth.onAuthStateChanged(async (user) => {
        if (user) {
            try {
                const manicuristaDoc = await db.collection('manicuristas').doc(user.uid).get();
                if (manicuristaDoc.exists) {
                    currentManicurista = { uid: user.uid, ...manicuristaDoc.data() };
                    
                    adminLoader.style.display = 'none';
                    adminContainer.style.display = 'block';

                    welcomeMessage.textContent = `Panel de ${currentManicurista.nombreSalon}`;
                    cargarCitas();
                    cargarGanancias(); // Función ahora implementada
                } else {
                    console.error('No se encontró el documento de la manicurista.');
                    auth.signOut();
                }
            } catch (error) {
                console.error('Error al obtener datos de la manicurista:', error);
                auth.signOut();
            }
        } else {
            window.location.href = 'login.html';
        }
    });

    function cargarCitas() {
        db.collection('citas').where('manicuristaId', '==', currentManicurista.uid).orderBy('timestamp', 'desc')
            .onSnapshot(querySnapshot => {
                citasActivasTbody.innerHTML = '';
                citasCanceladasTbody.innerHTML = '';
                let hayActivas = false, hayCanceladas = false;

                querySnapshot.forEach(doc => {
                    const cita = { id: doc.id, ...doc.data() };
                    const fila = renderizarFila(cita);
                    // Las citas completadas ahora se quedan en la tabla de "activas" para visibilidad.
                    if (cita.estado === 'cancelada') {
                        citasCanceladasTbody.appendChild(fila);
                        hayCanceladas = true;
                    } else {
                        citasActivasTbody.appendChild(fila);
                        hayActivas = true;
                    }
                });

                if (!hayActivas) citasActivasTbody.innerHTML = '<tr><td colspan="7">No hay citas activas.</td></tr>';
                if (!hayCanceladas) citasCanceladasTbody.innerHTML = '<tr><td colspan="7">No hay citas canceladas.</td></tr>';
            }, error => console.error("Error al cargar citas: ", error));
    }

    function renderizarFila(cita) {
        const fecha = new Date(cita.timestamp.seconds * 1000);
        const fechaFormateada = `${fecha.toLocaleDateString('es-ES', {day: '2-digit', month: 'short'})} ${fecha.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}`;
        const opcionesEstado = Object.keys(ESTADOS_POSIBLES).map(key => `<option value="${key}" ${cita.estado === key ? 'selected' : ''}>${ESTADOS_POSIBLES[key]}</option>`).join('');
        
        const fila = document.createElement('tr');
        fila.dataset.citaId = cita.id;
        const accionesHTML = '';

        fila.innerHTML = `
            <td>${fechaFormateada}</td>
            <td>${cita.nombreCliente}</td>
            <td><a href="https://wa.me/521${cita.telefonoCliente}" target="_blank">${cita.telefonoCliente}</a></td>
            <td>${cita.servicios.join(', <br>')}</td>
            <td>$${cita.total.toFixed(2)}</td>
            <td><select class="status-select status-${cita.estado}" data-cita-id="${cita.id}" data-cliente-tel="${cita.telefonoCliente}" data-cliente-nombre="${cita.nombreCliente}" data-cita-fecha="${fechaFormateada}">${opcionesEstado}</select></td>
            <td>${accionesHTML}</td>
        `;
        return fila;
    }

    document.body.addEventListener('change', async (e) => {
        if (e.target.classList.contains('status-select')) {
            const select = e.target;
            const citaId = select.dataset.citaId;
            const nuevoEstado = select.value;
            await actualizarEstadoCita(citaId, nuevoEstado);

            if (nuevoEstado === 'pago-aprobado') {
                 const tel = select.dataset.clienteTel;
                const nombre = select.dataset.clienteNombre;
                const fecha = select.dataset.citaFecha;
                const mensaje = `¡Hola ${nombre}! Tu pago ha sido aprobado y tu cita para el ${fecha} en ${currentManicurista.nombreSalon} está 100% confirmada. ¡Te esperamos!`;
                if (confirm('¿Quieres enviar una notificación de pago aprobado por WhatsApp al cliente?')) {
                    window.open(`https://wa.me/521${tel}?text=${encodeURIComponent(mensaje)}`, '_blank');
                }
            }
        }
    });

    function actualizarEstadoCita(citaId, nuevoEstado) {
        return db.collection('citas').doc(citaId).update({ estado: nuevoEstado })
            .catch(error => console.error("Error al actualizar estado: ", error));
    }

    // Función de cálculo de ganancias implementada
    function cargarGanancias() {
        const sieteDiasAtras = new Date();
        sieteDiasAtras.setDate(sieteDiasAtras.getDate() - 7);
        const timestampSieteDias = firebase.firestore.Timestamp.fromDate(sieteDiasAtras);

        db.collection('citas')
            .where('manicuristaId', '==', currentManicurista.uid)
            .where('estado', '==', 'completada')
            .where('timestamp', '>=', timestampSieteDias)
            .onSnapshot(querySnapshot => {
                let totalGanancias = 0;
                querySnapshot.forEach(doc => {
                    totalGanancias += doc.data().total;
                });

                if (gananciasList) {
                    gananciasList.innerHTML = `<li>Total de los últimos 7 días: <strong>$${totalGanancias.toFixed(2)}</strong></li>`;
                }
            }, error => {
                console.error("Error al cargar ganancias: ", error);
                if (gananciasList) {
                    gananciasList.innerHTML = '<li>Error al calcular las ganancias.</li>';
                }
            });
    }

    if(logoutBtn) {
        logoutBtn.addEventListener('click', () => auth.signOut());
    }
});