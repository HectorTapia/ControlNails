document.addEventListener('DOMContentLoaded', () => {

    // --- Configuración de Firebase ---
    const firebaseConfig = { apiKey: "AIzaSyBpkR4rhFL0hVS_NRTeDCQj3Qsfmk71E8A", authDomain: "controlnails-62516005-33953.firebaseapp.com", projectId: "controlnails-62516005-33953", storageBucket: "controlnails-62516005-33953.appspot.com", messagingSenderId: "105921930245", appId: "1:105921930245:web:eeb775f0935e70cd89286c" };
    firebase.initializeApp(firebaseConfig);
    const db = firebase.firestore();

    // --- Selectores de Vistas y Elementos ---
    const loadingView = document.getElementById('loading-view');
    const decisionView = document.getElementById('decision-view');
    const paymentInstructionView = document.getElementById('payment-instruction-view');
    const statusView = document.getElementById('status-view');

    let citaRef;
    let citaData;
    let manicuristaData;

    async function main() {
        const params = new URLSearchParams(window.location.search);
        const token = params.get('token');

        if (!token) {
            showStatus('Error', 'No se ha proporcionado un token de cita válido.');
            return;
        }

        try {
            citaRef = db.collection('citas').doc(token);
            const citaDoc = await citaRef.get();

            if (!citaDoc.exists) {
                showStatus('Error', 'La cita no existe o el enlace ha expirado.');
                return;
            }

            citaData = citaDoc.data();
            const manicuristaDoc = await db.collection('manicuristas').doc(citaData.manicuristaId).get();
            manicuristaData = manicuristaDoc.data();

            updateUI();
        } catch (error) {
            console.error("Error al cargar datos: ", error);
            showStatus('Error', 'No se pudieron cargar los datos de la cita. Inténtalo de nuevo.');
        }
    }

    function updateUI() {
        hideAllViews();
        switch (citaData.estado) {
            case 'pendiente-de-confirmacion':
                showDecisionView();
                break;
            case 'cita-confirmada-por-cliente':
                showPaymentInstructionView();
                break;
            case 'pendiente-validacion-pago':
                showStatus('Esperando Validación', '¡Gracias! Has confirmado el envío de tu comprobante. Recibirás una notificación por WhatsApp cuando validemos tu pago.');
                break;
            case 'pago-aprobado':
                const fecha = new Date(citaData.timestamp.seconds * 1000).toLocaleDateString('es-ES', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
                showStatus('¡Cita Confirmada!', `Tu pago ha sido aprobado. Tu cita para el ${fecha} está 100% confirmada. ¡Te esperamos!`);
                break;
            case 'cancelada':
                showStatus('Cita Cancelada', 'Has cancelado tu cita. Si fue un error, por favor, contacta directamente con nosotros.');
                break;
            default:
                showStatus('Error', 'El estado de esta cita no es reconocido.');
        }
    }

    function hideAllViews() {
        loadingView.style.display = 'none';
        decisionView.style.display = 'none';
        paymentInstructionView.style.display = 'none';
        statusView.style.display = 'none';
    }

    function showStatus(header, message) {
        document.getElementById('status-header').textContent = header;
        document.getElementById('status-message').textContent = message;
        statusView.style.display = 'block';
    }

    function showDecisionView() {
        const fecha = new Date(citaData.timestamp.seconds * 1000);
        const fechaFormateada = `${fecha.toLocaleDateString('es-ES', {weekday: 'long', day: 'numeric', month: 'long'})}`;
        document.getElementById('cliente-nombre').textContent = citaData.nombreCliente;
        document.getElementById('salon-nombre').textContent = citaData.nombreSalon;
        document.getElementById('servicios-cita').textContent = citaData.servicios.join(', ');
        document.getElementById('total-cita').textContent = `$${citaData.total.toFixed(2)}`;
        decisionView.style.display = 'block';
    }

    function showPaymentInstructionView() {
        if (manicuristaData && manicuristaData.instruccionesPago) {
            document.getElementById('instrucciones-pago').innerHTML = manicuristaData.instruccionesPago.replace(/\n/g, '<br>');
        }
        paymentInstructionView.style.display = 'block';
    }

    // --- Manejadores de Eventos ---
    document.getElementById('confirm-btn').addEventListener('click', async () => {
        await citaRef.update({ estado: 'cita-confirmada-por-cliente' });
        citaData.estado = 'cita-confirmada-por-cliente';
        updateUI();
    });

    document.getElementById('cancel-btn').addEventListener('click', async () => {
        if (confirm('¿Estás seguro de que quieres cancelar tu cita?')) {
            await citaRef.update({ estado: 'cancelada' });
            citaData.estado = 'cancelada';
            updateUI();
        }
    });

    document.getElementById('comprobante-enviado-btn').addEventListener('click', async () => {
        const btn = document.getElementById('comprobante-enviado-btn');
        btn.disabled = true;
        btn.textContent = 'Procesando...';
        try {
            await citaRef.update({ estado: 'pendiente-validacion-pago' });
            citaData.estado = 'pendiente-validacion-pago';
            updateUI();
        } catch(error) {
            console.error("Error al actualizar el estado: ", error);
            alert("Hubo un error al procesar tu confirmación. Inténtalo de nuevo.");
            btn.disabled = false;
            btn.textContent = '✅ Ya envié mi comprobante por WhatsApp';
        }
    });

    main();
});