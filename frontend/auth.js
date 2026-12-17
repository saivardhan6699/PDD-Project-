async function parseAuthResponse(res) {
    const text = await res.text();
    if (!text) {
        throw new Error('No response from server.');
    }
    try {
        return JSON.parse(text);
    } catch {
        throw new Error('Invalid response format.');
    }
}

async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;
    const errorEl = document.getElementById('login-error');
    const btn = document.getElementById('login-btn');

    errorEl.hidden = true;
    errorEl.textContent = '';

    // Validation: Strict @gmail.com
    const gmailRegex = /^[a-zA-Z0-9._%+-]+@gmail\.com$/i;
    if (!gmailRegex.test(email)) {
        errorEl.textContent = 'Please enter a valid Gmail address ending with @gmail.com';
        errorEl.hidden = false;
        return;
    }

    if (password.length < 6) {
        errorEl.textContent = 'Password must be at least 6 digits/characters';
        errorEl.hidden = false;
        return;
    }

    btn.disabled = true;
    btn.textContent = 'Signing in...';

    try {
        const res = await fetch(window.NUTRIBMI_API_URL('/api/auth/login'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await parseAuthResponse(res);
        if (!res.ok) {
            throw new Error(data.error || 'Login failed');
        }
        localStorage.setItem('nutribmi_token', data.token);
        window.location.href = 'index.html';
    } catch (err) {
        btn.disabled = false;
        btn.textContent = 'Sign In';
        errorEl.textContent = err.message || 'Login failed';
        errorEl.hidden = false;
    }
}

async function handleSignup(e) {
    e.preventDefault();
    const name = document.getElementById('signup-name').value.trim();
    const email = document.getElementById('signup-email').value.trim();
    const phoneInput = document.getElementById('signup-phone');
    const phone = phoneInput ? phoneInput.value.trim() : '';
    const password = document.getElementById('signup-password').value;
    const confirm = document.getElementById('signup-confirm').value;
    const errorEl = document.getElementById('signup-error');
    const btn = document.getElementById('signup-btn');

    errorEl.hidden = true;
    errorEl.textContent = '';

    // Validation 1: Name required
    if (!name) {
        errorEl.textContent = 'Please enter your full name at top';
        errorEl.hidden = false;
        return;
    }

    // Validation 2: Strict @gmail.com only (No @gm or typos allowed)
    const gmailRegex = /^[a-zA-Z0-9._%+-]+@gmail\.com$/i;
    if (!gmailRegex.test(email)) {
        errorEl.textContent = 'Email must end strictly with @gmail.com (e.g. yourname@gmail.com)';
        errorEl.hidden = false;
        return;
    }

    // Validation 3: 10-digit Phone number required
    const phoneRegex = /^[0-9]{10}$/;
    if (!phoneRegex.test(phone)) {
        errorEl.textContent = 'Mobile phone number must consist of exactly 10 digits (e.g. 9876543210)';
        errorEl.hidden = false;
        return;
    }

    // Validation 4: Password min length 6
    if (password.length < 6) {
        errorEl.textContent = 'Password must consist of at least 6 digits/characters';
        errorEl.hidden = false;
        return;
    }

    // Validation 5: Password confirmation
    if (password !== confirm) {
        errorEl.textContent = 'Passwords do not match';
        errorEl.hidden = false;
        return;
    }

    btn.disabled = true;
    btn.textContent = 'Creating Account...';

    try {
        const res = await fetch(window.NUTRIBMI_API_URL('/api/auth/register'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, phone, password })
        });
        const data = await parseAuthResponse(res);
        if (!res.ok) {
            throw new Error(data.error || 'Registration failed');
        }
        localStorage.setItem('nutribmi_token', data.token);
        window.location.href = 'index.html';
    } catch (err) {
        btn.disabled = false;
        btn.textContent = 'Create Account';
        errorEl.textContent = err.message || 'Registration failed';
        errorEl.hidden = false;
    }
}

function triggerGoogleSignIn() {
    alert('Google Sign-In integration ready. Please sign up using your @gmail.com email.');
}

function triggerGoogleSignUp() {
    alert('Google Sign-Up integration ready. Please register using your @gmail.com email.');
}

function showForgotPassword() {
    alert('Please contact support or register a new account with your @gmail.com email.');
}
