import { auth, signInWithEmailAndPassword, createUserWithEmailAndPassword, onAuthStateChanged, signOut } from './firebase-config.js';

const loginForm = document.getElementById('loginForm');
const logoutBtn = document.getElementById('logout-btn');
const errorMessage = document.getElementById('error-message');

// Verificar estado de autenticação
onAuthStateChanged(auth, (user) => {
    const isLoginPage = window.location.pathname.endsWith('index.html') || window.location.pathname === '/' || window.location.pathname.endsWith('/MindForge/');
    const isDashboard = window.location.pathname.includes('dashboard.html');

    if (user) {
        console.log('Usuário logado:', user.email);
        if (isLoginPage) {
            window.location.href = 'dashboard.html';
        }

        // Se estiver no dashboard, atualizar UI
        const userEmailSpan = document.getElementById('user-email');
        if (userEmailSpan) userEmailSpan.textContent = user.email;

    } else {
        console.log('Nenhum usuário logado');
        if (isDashboard) {
            // Previne loop de redirecionamento se já estiver no index
            window.location.href = 'index.html';
        }
    }
});

// Lógica de Login e Registro
if (loginForm) {
    // LOGIN
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const btn = document.getElementById('login-btn');

        if (!email || !password) {
            errorMessage.textContent = 'Preencha e-mail e senha.';
            return;
        }

        try {
            btn.textContent = 'Entrando...';
            btn.disabled = true;
            errorMessage.textContent = '';

            await signInWithEmailAndPassword(auth, email, password);
            // Sucesso! O redirecionamento acontece no onAuthStateChanged
        } catch (error) {
            console.error('Erro Login:', error);
            handleAuthError(error, btn, 'Entrar');
        }
    });

    // REGISTER (CRIAR CONTA)
    const registerBtn = document.getElementById('register-btn');
    if (registerBtn) {
        registerBtn.addEventListener('click', async () => {
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;

            if (!email || !password) {
                errorMessage.textContent = 'Preencha e-mail e senha para criar conta.';
                return;
            }

            try {
                registerBtn.textContent = 'Criando...';
                registerBtn.disabled = true;
                errorMessage.textContent = '';

                await createUserWithEmailAndPassword(auth, email, password);
                console.log('Conta criada com sucesso!');
                // Sucesso! O redirecionamento acontece no onAuthStateChanged
            } catch (error) {
                console.error('Erro Registro:', error);
                handleAuthError(error, registerBtn, 'Criar nova conta');
            }
        });
    }
}

// Lógica de Logout
if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
        try {
            await signOut(auth);
            window.location.href = 'index.html';
        } catch (error) {
            console.error('Erro ao sair:', error);
        }
    });
}

// Helper para mensagens de erro
function handleAuthError(error, buttonElement, buttonText) {
    let msg = 'Ocorreu um erro. Tente novamente.';

    switch (error.code) {
        case 'auth/invalid-credential':
        case 'auth/user-not-found':
        case 'auth/wrong-password':
            msg = 'E-mail ou senha incorretos.';
            break;
        case 'auth/email-already-in-use':
            msg = 'Este e-mail já está cadastrado.';
            break;
        case 'auth/weak-password':
            msg = 'A senha deve ter pelo menos 6 caracteres.';
            break;
        case 'auth/too-many-requests':
            msg = 'Muitas tentativas. Aguarde um pouco.';
            break;
        case 'auth/invalid-email':
            msg = 'Formato de e-mail inválido.';
            break;
    }

    if (errorMessage) errorMessage.textContent = msg;
    if (buttonElement) {
        buttonElement.textContent = buttonText;
        buttonElement.disabled = false;
    }
}
