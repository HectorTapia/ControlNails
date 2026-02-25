document.addEventListener('DOMContentLoaded', () => {
    // --- Firebase & Auth Initialization ---
    const firebaseConfig = { apiKey: "AIzaSyBpkR4rhFL0hVS_NRTeDCQj3Qsfmk71E8A", authDomain: "controlnails-62516005-33953.firebaseapp.com", projectId: "controlnails-62516005-33953", storageBucket: "controlnails-62516005-33953.appspot.com", messagingSenderId: "105921930245", appId: "1:105921930245:web:eeb775f0935e70cd89286c" };
    firebase.initializeApp(firebaseConfig);
    const db = firebase.firestore();
    const auth = firebase.auth();

    // --- Global State ---
    let currentManicurista = null;
    const calculatorState = { quantities: {} };

    // --- Service Data ---
    const serviceData = {
        tecnicas: [{ id: 'acrilico', nombre: 'Acrílico y Soft Gel' }, { id: 'gel', nombre: 'Gel Semipermanente' }, { id: 'rubber', nombre: 'Rubber Gel', precio: 270 }],
        largos: [{ nombre: 'Largo 1', precio: 320 }, { nombre: 'Largo 2', precio: 340 }, { nombre: 'Largo 3', precio: 360 }, { nombre: 'Largo 4', precio: 400 }, { nombre: 'Largo 5', precio: 440 }, { nombre: 'Largo 6', precio: 480 }, { nombre: 'Largo 7', precio: 520 }, { nombre: 'Largo 8', precio: 560 }, { nombre: 'Largo 9', precio: 600 }],
        gelOptions: [{ nombre: 'Manos', precio: 200 }, { nombre: 'Pies', precio: 250 }],
        decoraciones: [{ nombre: 'Tono Extra', precio: 5 }, { nombre: 'Espejo', precio: 5 }, { nombre: 'Aurora', precio: 5 }, { nombre: 'Azúcar', precio: 5 }, { nombre: 'Sueter', precio: 5 }, { nombre: 'Perla', precio: 5 }, { nombre: 'Glitter', precio: 5 }, { nombre: 'Carey', precio: 5 }, { nombre: 'Blooming', precio: 5 }, { nombre: 'Ojo de Gato', precio: 5 }, { nombre: 'Relieve', precio: 5 }, { nombre: '3D', precio: 10 }, { nombre: 'Francés', precio: 5 }, { nombre: 'Nail art simple', precio: 10 }, { nombre: 'Nail art complicado', precio: 15 }, { nombre: 'Encapsulado', precio: 5 }, { nombre: 'Naturaleza muerta', precio: 10 }, { nombre: 'Dijes', precio: 10 }, { nombre: 'Sticker', precio: 5 }, { nombre: 'Baby Boomer', precio: 10 }, { nombre: 'Diseño Cristales Ch', precio: 20 }, { nombre: 'Diseño Cristales M', precio: 30 }, { nombre: 'Diseño Cristales G', precio: 40 }, { nombre: 'Uña completa cristal Ch (1-3)', precio: 50 }, { nombre: 'Uña completa cristal M (4-6)', precio: 80 }, { nombre: 'Uña completa cristal G (7-9)', precio: 100 }],
        otros: [{ nombre: 'Cambio de forma', precio: 20, porUña: false }, { nombre: 'Retiro Acrílico', precio: 10, porUña: true }, { nombre: 'Retiro Gel', precio: 8, porUña: true }, { nombre: 'Reposición Acrílico', precio: 30, porUña: true }, { nombre: 'Reposición Gel', precio: 20, porUña: true }]
    };

    // --- App Initialization ---
    auth.onAuthStateChanged(async (user) => {
        const appLoader = document.getElementById('app-loader');
        const appContainer = document.getElementById('app-container');
        if (user) {
            try {
                const doc = await db.collection('manicuristas').doc(user.uid).get();
                if (doc.exists) {
                    currentManicurista = { uid: user.uid, ...doc.data() };
                    document.getElementById('salon-name-header').textContent = currentManicurista.nombreSalon;
                    document.getElementById('manicurista-name-header').textContent = `Manicurista: ${currentManicurista.nombre}`;
                    initializeCalculator();
                    appLoader.style.display = 'none';
                    appContainer.style.display = 'block';
                } else { auth.signOut(); }
            } catch (error) { console.error("Auth Error:", error); auth.signOut(); }
        } else { window.location.href = 'login.html'; }
    });

    // --- MAIN CALCULATOR AND APP LOGIC ---
    function initializeCalculator() {
        // --- DOM Element References ---
        const form = document.getElementById('calculator-form');
        const scheduleBtn = document.getElementById('schedule-btn');
        const scheduleModal = document.getElementById('schedule-modal');
        const notificationModal = document.getElementById('notification-modal');
        const scheduleForm = document.getElementById('schedule-form');
        const dateInput = document.getElementById('cita-date');
        const timeSelect = document.getElementById('cita-time');
        const totalCostSpan = document.getElementById('total-cost');

        // --- Render the initial UI ---
        function render() {
            const tecnicaContainer = document.getElementById('tecnica-container');
            const decoracionesContainer = document.getElementById('decoraciones-container');
            const otrosContainer = document.getElementById('otros-servicios-container');
            
            tecnicaContainer.innerHTML = serviceData.tecnicas.map(t => `<div class="option-item"><label><input type="radio" name="tecnica" value="${t.id}" data-precio="${t.precio || 0}"> ${t.nombre}</label><span class="price-tag">${t.precio ? `$${t.precio}` : ''}</span></div>`).join('');
            decoracionesContainer.innerHTML = '';
            otrosContainer.innerHTML = '';
            serviceData.decoraciones.forEach(d => renderQuantitySelector(decoracionesContainer, d, 'decoration-item'));
            serviceData.otros.forEach(o => renderQuantitySelector(otrosContainer, o, 'other-item'));
        }

        function renderQuantitySelector(container, item, itemClass) {
            const id = item.nombre.replace(/[\s\(\)]+/g, '-');
            calculatorState.quantities[id] = 0;
            const div = document.createElement('div');
            div.className = itemClass;
            div.innerHTML = `
                <div class="${itemClass}-info"><label>${item.nombre}</label><div class="price-per-nail">$${item.precio} ${item.porUña === false ? '' : 'c/u'}</div></div>
                <div class="quantity-selector" data-id="${id}" data-price="${item.precio}" data-name="${item.nombre}">
                    <button type="button" class="quantity-btn minus-btn" style="display: none;">-</button>
                    <span class="quantity-display">0</span>
                    <button type="button" class="quantity-btn plus-btn">+</button>
                </div>`;
            container.appendChild(div);
        }
        
        // --- Event Handlers ---
        form.addEventListener('change', e => {
            if (e.target.name === 'tecnica' || e.target.name === 'largo') {
                if (e.target.name === 'tecnica') updateDynamicOptions(e.target.value);
                calculateTotal();
            }
        });

        form.addEventListener('click', e => {
            if (e.target.classList.contains('quantity-btn')) {
                const selector = e.target.closest('.quantity-selector');
                const id = selector.dataset.id;
                if (e.target.classList.contains('plus-btn') && calculatorState.quantities[id] < 10) calculatorState.quantities[id]++;
                if (e.target.classList.contains('minus-btn') && calculatorState.quantities[id] > 0) calculatorState.quantities[id]--;
                updateQuantityDisplay(selector, id);
                calculateTotal();
            }
        });
        
        scheduleBtn.addEventListener('click', () => {
            openScheduleModal();
        });

        dateInput.addEventListener('change', updateAvailableTimes);

        scheduleForm.addEventListener('submit', handleAppointmentSubmit);

        // --- Modal Closing Logic ---
        [scheduleModal, notificationModal].forEach(modal => {
            modal.querySelector('.close-btn').addEventListener('click', () => modal.style.display = 'none');
        });
        document.getElementById('finish-process-btn').addEventListener('click', () => {
            notificationModal.style.display = 'none';
            resetCalculator();
        });

        // --- Core Functions ---
        function updateDynamicOptions(tecnicaId) {
            const container = document.getElementById('largo-container');
            const title = document.getElementById('largo-title');
            const options = document.getElementById('largo-options');
            options.innerHTML = '';
            let items, name, text;
            if (tecnicaId === 'acrilico') { items = serviceData.largos; name = 'largo'; text = '1.1. Largo de la uña'; }
            else if (tecnicaId === 'gel') { items = serviceData.gelOptions; name = 'largo'; text = '1.1. Tipo de Gel'; }
            else { container.style.display = 'none'; return; }
            title.textContent = text;
            options.innerHTML = items.map(opt => `<div class="option-item"><label><input type="radio" name="${name}" value="${opt.precio}" data-name="${opt.nombre}"> ${opt.nombre}</label><span class="price-tag">$${opt.precio}</span></div>`).join('');
            container.style.display = 'block';
        }

        function calculateTotal() {
            let total = 0;
            const tecnica = form.querySelector('input[name="tecnica"]:checked');
            const largo = form.querySelector('input[name="largo"]:checked');
            if (tecnica) {
                if (tecnica.value === 'rubber') total += parseFloat(tecnica.dataset.precio);
                else if (largo) total += parseFloat(largo.value);
            }
            for (const id in calculatorState.quantities) {
                if (calculatorState.quantities[id] > 0) {
                    const selector = document.querySelector(`[data-id="${id}"]`);
                    total += calculatorState.quantities[id] * parseFloat(selector.dataset.price);
                }
            }
            totalCostSpan.textContent = `$${total.toFixed(2)}`;
            scheduleBtn.disabled = total === 0;
        }
        
        function updateQuantityDisplay(selector, id) {
            selector.querySelector('.quantity-display').textContent = calculatorState.quantities[id];
            selector.querySelector('.minus-btn').style.display = calculatorState.quantities[id] > 0 ? 'flex' : 'none';
            selector.querySelector('.plus-btn').style.display = calculatorState.quantities[id] < 10 ? 'flex' : 'none';
        }

        async function updateAvailableTimes() {
            const selectedDate = dateInput.value;
            if (!selectedDate) return;
            timeSelect.innerHTML = '<option>Cargando...</option>';
            timeSelect.disabled = true;
            const startOfDay = new Date(`${selectedDate}T00:00:00`);
            const endOfDay = new Date(`${selectedDate}T23:59:59`);
            try {
                const q = db.collection('citas').where('manicuristaId', '==', currentManicurista.uid).where('timestamp', '>=', startOfDay).where('timestamp', '<=', endOfDay);
                const snapshot = await q.get();
                const bookedHours = snapshot.docs.map(doc => doc.data().timestamp.toDate().getHours());
                const availableSlots = [];
                for (let hour = 10; hour <= 19; hour++) { // 10 AM to 7 PM
                    if (!bookedHours.includes(hour)) availableSlots.push(`${hour.toString().padStart(2, '0')}:00`);
                }
                timeSelect.innerHTML = availableSlots.length > 0 ? availableSlots.map(slot => `<option value="${slot}">${slot}</option>`).join('') : '<option value="">No hay horas</option>';
                timeSelect.disabled = availableSlots.length === 0;
            } catch (error) {
                console.error("Error fetching times: ", error);
                timeSelect.innerHTML = '<option value="">Error al cargar</option>';
            }
        }

        function openScheduleModal() {
            scheduleForm.reset();
            timeSelect.innerHTML = '<option value="">Selecciona una fecha primero</option>';
            const list = document.getElementById('modal-servicios-list');
            const summary = [];
            const tecnica = form.querySelector('input[name="tecnica"]:checked');
            const largo = form.querySelector('input[name="largo"]:checked');
            if (tecnica) {
                const tecnicaName = serviceData.tecnicas.find(t => t.id === tecnica.value).nombre;
                if (tecnica.value === 'rubber') summary.push({ text: `Técnica: ${tecnicaName}`, price: parseFloat(tecnica.dataset.precio) });
                else if (largo) summary.push({ text: `${tecnicaName}: ${largo.dataset.name}`, price: parseFloat(largo.value) });
            }
            for (const id in calculatorState.quantities) {
                if (calculatorState.quantities[id] > 0) {
                    const selector = document.querySelector(`[data-id="${id}"]`);
                    const price = calculatorState.quantities[id] * parseFloat(selector.dataset.price);
                    summary.push({ text: `${selector.dataset.name} (x${calculatorState.quantities[id]})`, price: price });
                }
            }
            list.innerHTML = summary.map(item => `<li>${item.text} - $${item.price.toFixed(2)}</li>`).join('');
            document.getElementById('modal-total').textContent = totalCostSpan.textContent;
            scheduleModal.style.display = 'block';
        }
        
        async function handleAppointmentSubmit(e) {
            e.preventDefault();
            const btn = e.target.querySelector('button[type="submit"]');
            btn.disabled = true; btn.textContent = "Guardando...";
            const clientName = document.getElementById('client-name').value;
            const clientPhone = document.getElementById('client-phone').value;
            const date = dateInput.value, time = timeSelect.value;
            const finalDate = new Date(`${date}T${time}`);
            const total = parseFloat(totalCostSpan.textContent.replace('$',''));
            const services = Array.from(document.getElementById('modal-servicios-list').children).map(li => li.textContent);

            try {
                const citaRef = db.collection('citas').doc();
                await citaRef.set({ manicuristaId: currentManicurista.uid, nombreSalon: currentManicurista.nombreSalon, nombreCliente: clientName, telefonoCliente: clientPhone, servicios: services, total: total, timestamp: firebase.firestore.Timestamp.fromDate(finalDate), estado: 'pendiente-de-confirmacion', confirmationToken: citaRef.id });
                
                const link = `${window.location.origin}/confirmar.html?token=${citaRef.id}`;
                const manicuristMsg = `🔔 Nueva Cita Agendada 🔔\n\nCliente: ${clientName}\nTeléfono: ${clientPhone}\nFecha: ${date} a las ${time}\nTotal: $${total.toFixed(2)}`;
                document.getElementById('notify-manicurist-btn').href = `https://wa.me/${currentManicurista.telefono}?text=${encodeURIComponent(manicuristMsg)}`;
                
                const clientMsg = `¡Hola ${clientName}! Prueba confirma tu cita. 💅\n\nFecha: ${date} a las ${time}\n\nPor favor, confirma o cancela tu cita usando este enlace único:\n${link}\n\nResumen de tu Servicio:\n- ${services.join('\n- ')}\nTotal Estimado: $${total.toFixed(2)}`;
                document.getElementById('notify-client-btn').href = `https://wa.me/521${clientPhone}?text=${encodeURIComponent(clientMsg)}`;
                
                scheduleModal.style.display = 'none';
                notificationModal.style.display = 'block';
            } catch (error) { alert("Error al guardar la cita."); console.error(error); } 
            finally { btn.disabled = false; btn.textContent = "Confirmar y Notificar"; }
        }

        function resetCalculator() {
            form.reset();
            document.getElementById('largo-container').style.display = 'none';
            Object.keys(calculatorState.quantities).forEach(id => {
                calculatorState.quantities[id] = 0;
                const selector = document.querySelector(`[data-id="${id}"]`);
                if (selector) updateQuantityDisplay(selector, id);
            });
            calculateTotal();
        }

        // --- Initial Render ---
        render();
    }
});