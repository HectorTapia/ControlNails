// --- CONFIGURACIÓN DE FIREBASE ---
const firebaseConfig = {
    apiKey: "AIzaSyBpkR4rhFL0hVS_NRTeDCQj3Qsfmk71E8A",
    authDomain: "controlnails-62516005-33953.firebaseapp.com",
    projectId: "controlnails-62516005-33953",
    storageBucket: "controlnails-62516005-33953.appspot.com",
    messagingSenderId: "105921930245",
    appId: "1:105921930245:web:eeb775f0935e70cd89286c"
};
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();

// --- MANEJO DE LA INTERFAZ ---
document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const showLoginBtn = document.getElementById('show-login');
    const showRegisterBtn = document.getElementById('show-register');
    const errorMessage = document.getElementById('error-message');

    showLoginBtn.addEventListener('click', () => {
        loginForm.style.display = 'block';
        registerForm.style.display = 'none';
        showLoginBtn.classList.add('active');
        showRegisterBtn.classList.remove('active');
        errorMessage.textContent = '';
    });

    showRegisterBtn.addEventListener('click', () => {
        loginForm.style.display = 'none';
        registerForm.style.display = 'block';
        showRegisterBtn.classList.add('active');
        showLoginBtn.classList.remove('active');
        errorMessage.textContent = '';
    });

    // --- LÓGICA DE REGISTRO ---
    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const salon = document.getElementById('register-salon').value;
        const nombre = document.getElementById('register-nombre').value;
        const telefono = document.getElementById('register-telefono').value.replace(/[^0-9]/g, '');
        const password = document.getElementById('register-password').value;
        const instruccionesPago = document.getElementById('register-instrucciones').value;
        errorMessage.textContent = '';

        if (!salon || !nombre || !telefono || !password || !instruccionesPago) {
            errorMessage.textContent = 'Todos los campos son obligatorios.';
            return;
        }
        if (telefono.length < 10) {
            errorMessage.textContent = 'El número de teléfono debe tener al menos 10 dígitos.';
            return;
        }
        if (password.length < 6) {
            errorMessage.textContent = 'La contraseña debe tener al menos 6 caracteres.';
            return;
        }

        const email = `${telefono}@jennyhnails.com`;

        try {
            const userCredential = await auth.createUserWithEmailAndPassword(email, password);
            const user = userCredential.user;

            await db.collection('manicuristas').doc(user.uid).set({
                nombreSalon: salon,
                nombreManicurista: nombre,
                telefono: telefono,
                email: email,
                instruccionesPago: instruccionesPago,
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            });
            
            await user.updateProfile({ displayName: nombre });

            window.location.href = 'admin.html';

        } catch (error) {
            console.error("Error en el registro: ", error);
            if (error.code === 'auth/email-already-in-use') {
                errorMessage.textContent = 'Este número de teléfono ya pertenece a otra cuenta.';
            } else {
                errorMessage.textContent = 'Ocurrió un error al crear la cuenta. Revisa los datos.';
            }
        }
    });

    // --- LÓGICA DE INICIO DE SESIÓN ---
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const telefono = document.getElementById('login-telefono').value.replace(/[^0-9]/g, '');
        const password = document.getElementById('login-password').value;
        errorMessage.textContent = '';
        
        const email = `${telefono}@jennyhnails.com`;

        try {
            await auth.signInWithEmailAndPassword(email, password);
            window.location.href = 'admin.html';
        } catch (error) {
            console.error("Error en el inicio de sesión: ", error);
            errorMessage.textContent = 'Teléfono o contraseña incorrectos.';
        }
    });
});