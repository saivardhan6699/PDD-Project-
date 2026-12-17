/* NutriBMI - Live REST API Client (No static offline mocks) */
async function parseJsonResponse(res) {
    const text = await res.text();
    if (!text) return {};
    try {
        return JSON.parse(text);
    } catch {
        throw new Error('Server returned an invalid response. Is the NutriBMI backend server running?');
    }
}

const NutriAPI = {
    getToken() {
        return localStorage.getItem('nutribmi_token');
    },
    setToken(token) {
        localStorage.setItem('nutribmi_token', token);
    },
    clearToken() {
        localStorage.removeItem('nutribmi_token');
    },
    isLoggedIn() {
        return !!this.getToken();
    },
    async fetch(path, options = {}) {
        const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
        const token = this.getToken();
        if (token) headers.Authorization = `Bearer ${token}`;
        const url = typeof path === 'string' && path.startsWith('http')
            ? path
            : (window.NUTRIBMI_API_URL ? window.NUTRIBMI_API_URL(path) : path);
        const res = await fetch(url, { ...options, headers });
        if (res.status === 401 && !path.includes('/auth/login') && !path.includes('/auth/register')) {
            this.clearToken();
            if (!window.location.pathname.endsWith('login.html') && !window.location.pathname.endsWith('signup.html')) {
                window.location.href = 'login.html';
            }
        }
        return res;
    },
    async fetchJson(path, options = {}) {
        const res = await this.fetch(path, options);
        const data = await parseJsonResponse(res);
        if (!res.ok) {
            throw new Error(data.error || `Request failed (${res.status})`);
        }
        return data;
    },
    async requireAuth() {
        if (!this.isLoggedIn()) {
            window.location.href = 'login.html';
            return false;
        }
        try {
            const res = await this.fetch('/api/auth/me');
            if (!res.ok) {
                this.clearToken();
                window.location.href = 'login.html';
                return false;
            }
            const data = await parseJsonResponse(res);
            window.nutriState.authUser = data.user;
            return true;
        } catch (err) {
            console.error('Backend connection failed:', err);
            alert('Backend REST API Server is unreachable.\n\nPlease start the backend server:\ncd backend\nnode server.js');
            this.clearToken();
            window.location.href = 'login.html';
            return false;
        }
    },
    async loadUserData() {
        const data = await this.fetchJson('/api/profile');
        window.nutriState.profile = {
            name: data.name,
            gender: data.profile.gender,
            age: data.profile.age,
            height: data.profile.height,
            weight: data.profile.weight,
            activityLevel: data.profile.activityLevel || 'light'
        };
        window.nutriState.units = data.units || 'metric';
        window.nutriState.dailyWaterGoal = data.dailyWaterGoal;
        window.nutriState.dailyCalorieGoal = data.dailyCalorieGoal;
        window.nutriState.dailyWater = data.dailyWater;
        window.nutriState.dailyCalories = data.dailyCalories;
        window.nutriState.metrics = data.metrics || null;

        window.nutriState.theme = data.theme || localStorage.getItem('nutribmi_theme') || 'dark';
        window.nutriState.lang = data.lang || localStorage.getItem('nutribmi_lang') || 'en';
        localStorage.setItem('nutribmi_theme', window.nutriState.theme);
        localStorage.setItem('nutribmi_lang', window.nutriState.lang);

        if (data.reminders) {
            window.nutriState.reminders = {
                ...(window.nutriState.reminders || {}),
                ...data.reminders
            };
        }

        if (window.applyVisualTheme) {
            window.applyVisualTheme(window.nutriState.theme);
        }
        return data;
    },
    async saveProfile() {
        const p = window.nutriState.profile;
        const data = await this.fetchJson('/api/profile', {
            method: 'PUT',
            body: JSON.stringify({
                name: p.name,
                gender: p.gender,
                age: p.age,
                height: p.height,
                weight: p.weight,
                activityLevel: p.activityLevel || 'light',
                units: window.nutriState.units,
                theme: window.nutriState.theme || 'dark',
                lang: window.nutriState.lang || 'en',
                reminders: window.nutriState.reminders || undefined
            })
        });
        window.nutriState.dailyWaterGoal = data.dailyWaterGoal;
        window.nutriState.dailyCalorieGoal = data.dailyCalorieGoal;
        window.nutriState.metrics = data.metrics || null;
        return data;
    },
    async saveDailyState() {
        await this.fetchJson('/api/daily', {
            method: 'PUT',
            body: JSON.stringify({
                water: window.nutriState.dailyWater,
                calories: window.nutriState.dailyCalories
            })
        });
    },
    async saveAppState() {
        await Promise.all([this.saveProfile(), this.saveDailyState()]);
    },
    async loadLogs() {
        const data = await this.fetchJson('/api/logs');
        return data.logs || [];
    },
    async saveLog(log) {
        return this.fetchJson('/api/logs', {
            method: 'POST',
            body: JSON.stringify(log)
        });
    },
    async deleteLog(date) {
        return this.fetchJson(`/api/logs/${encodeURIComponent(date)}`, { method: 'DELETE' });
    },
    async clearAllLogs() {
        return this.fetchJson('/api/logs', { method: 'DELETE' });
    },
    async getWorkouts(category = 'all') {
        const query = category && category !== 'all' ? `?category=${encodeURIComponent(category)}` : '';
        return this.fetchJson(`/api/workouts${query}`);
    },
    async completeWorkout(workoutId, caloriesBurned) {
        return this.fetchJson('/api/workouts/complete', {
            method: 'POST',
            body: JSON.stringify({ workoutId, caloriesBurned })
        });
    },
    async getRecipes(category = 'all') {
        const query = category && category !== 'all' ? `?category=${encodeURIComponent(category)}` : '';
        return this.fetchJson(`/api/recipes${query}`);
    },
    async getTips() {
        return this.fetchJson('/api/tips');
    },
    async getDailyQuote(random = false) {
        const query = random ? '?random=true' : '';
        return this.fetchJson(`/api/quotes/daily${query}`);
    },
    async getFoods() {
        return this.fetchJson('/api/foods');
    },
    logout() {
        this.clearToken();
        window.location.href = 'login.html';
    }
};

window.NutriAPI = NutriAPI;
window.parseJsonResponse = parseJsonResponse;
