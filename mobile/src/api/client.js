// NutriBMI Mobile - Live REST API Client (No static offline fallbacks)
import { buildApiUrl } from './config';

let userToken = null;

export const NutriMobileAPI = {
    setToken(token) {
        userToken = token;
    },
    getToken() {
        return userToken;
    },
    clearToken() {
        userToken = null;
    },

    async request(path, options = {}) {
        const headers = {
            'Content-Type': 'application/json',
            'Bypass-Tunnel-Reminder': 'true',
            ...(options.headers || {})
        };
        if (userToken) {
            headers.Authorization = `Bearer ${userToken}`;
        }

        const url = buildApiUrl(path);
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000);

        try {
            const res = await fetch(url, { ...options, headers, signal: controller.signal });
            clearTimeout(timeoutId);
            const text = await res.text();
            let data = {};
            try {
                data = text ? JSON.parse(text) : {};
            } catch (e) {
                const snippet = text.replace(/\s+/g, ' ').slice(0, 80);
                throw new Error(`Invalid JSON from ${url} (HTTP ${res.status}): ${snippet}`);
            }

            if (!res.ok) {
                throw new Error(data.error || `HTTP ${res.status}: Operation failed`);
            }
            return data;
        } catch (err) {
            clearTimeout(timeoutId);
            if (err.name === 'AbortError') {
                throw new Error('Request timed out. Ensure NutriBMI backend server is running.');
            }
            throw err;
        }
    },

    // Auth methods
    login(email, password) {
        return this.request('/api/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password })
        });
    },

    register(name, email, phone, password) {
        return this.request('/api/auth/register', {
            method: 'POST',
            body: JSON.stringify({ name, email, phone, password })
        });
    },

    getMe() {
        return this.request('/api/auth/me');
    },

    // Profile & State methods
    getProfile() {
        return this.request('/api/profile');
    },

    updateProfile(profileData) {
        return this.request('/api/profile', {
            method: 'PUT',
            body: JSON.stringify(profileData)
        });
    },

    updateDailyMetrics(water, calories) {
        return this.request('/api/daily', {
            method: 'PUT',
            body: JSON.stringify({ water, calories })
        });
    },

    // Logs methods
    getLogs() {
        return this.request('/api/logs');
    },

    saveLog(logEntry) {
        return this.request('/api/logs', {
            method: 'POST',
            body: JSON.stringify(logEntry)
        });
    },

    deleteLog(date) {
        return this.request(`/api/logs/${encodeURIComponent(date)}`, {
            method: 'DELETE'
        });
    },

    clearLogs() {
        return this.request('/api/logs', {
            method: 'DELETE'
        });
    },

    // Dynamic Workouts, Recipes, Tips, Quotes & Foods
    getWorkouts(category = 'all') {
        const query = category && category !== 'all' ? `?category=${encodeURIComponent(category)}` : '';
        return this.request(`/api/workouts${query}`);
    },

    completeWorkout(workoutId, caloriesBurned) {
        return this.request('/api/workouts/complete', {
            method: 'POST',
            body: JSON.stringify({ workoutId, caloriesBurned })
        });
    },

    getRecipes(category = 'all') {
        const query = category && category !== 'all' ? `?category=${encodeURIComponent(category)}` : '';
        return this.request(`/api/recipes${query}`);
    },

    getTips() {
        return this.request('/api/tips');
    },

    getDailyQuote(random = false) {
        const query = random ? '?random=true' : '';
        return this.request(`/api/quotes/daily${query}`);
    },

    getFoods() {
        return this.request('/api/foods');
    },

    // AI Food Scanner
    analyzeFood(foodType, weight, image = null) {
        return this.request('/api/food/analyze', {
            method: 'POST',
            body: JSON.stringify({ foodType, weight, image })
        });
    }
};
