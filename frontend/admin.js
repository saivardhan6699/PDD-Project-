/* NutriBMI - Dedicated Admin Portal Controller */

function getAdminToken() {
    return localStorage.getItem('nutribmi_admin_token');
}

function adminLogout() {
    localStorage.removeItem('nutribmi_admin_token');
    window.location.href = 'admin-login.html';
}

async function adminFetch(path, options = {}) {
    const token = getAdminToken();
    if (!token) {
        window.location.href = 'admin-login.html';
        throw new Error('Admin authentication required');
    }
    const headers = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...(options.headers || {})
    };
    const url = window.NUTRIBMI_API_URL ? window.NUTRIBMI_API_URL(path) : path;
    const res = await fetch(url, { ...options, headers });
    if (res.status === 401 || res.status === 403) {
        adminLogout();
        throw new Error('Admin session expired');
    }
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Admin request failed');
    return data;
}

document.addEventListener('DOMContentLoaded', async () => {
    lucide.createIcons();
    initAdminTabs();
    try {
        const me = await adminFetch('/api/admin/me');
        document.getElementById('admin-email-badge').textContent = me.admin.email;
        await loadAdminData();
    } catch (err) {
        console.error('Admin init error:', err.message);
    }
});

function initAdminTabs() {
    const btns = document.querySelectorAll('.nav-btn[data-admin-tab]');
    const sections = document.querySelectorAll('.tab-view');
    btns.forEach(btn => {
        btn.addEventListener('click', () => {
            const target = btn.getAttribute('data-admin-tab');
            btns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            sections.forEach(sec => {
                sec.classList.toggle('active', sec.id === target);
            });
        });
    });
}

async function loadAdminData() {
    const data = await adminFetch('/api/admin/database');

    document.getElementById('admin-db-badge').textContent = `DB: ${data.activeDbType || 'connected'}`;
    document.getElementById('kpi-users').textContent = (data.users || []).length;
    document.getElementById('kpi-logs').textContent = (data.healthLogs || []).length;
    document.getElementById('kpi-workouts').textContent = (data.workouts || []).length;
    document.getElementById('kpi-catalog').textContent = (data.recipes || []).length + (data.foods || []).length;

    renderUsersTable(data.users || [], data.profiles || []);
    renderLogsTable(data.healthLogs || []);
    renderWorkoutsTable(data.workouts || []);
    renderCatalogTable(data.recipes || [], data.foods || []);
    lucide.createIcons();
}

function renderUsersTable(users, profiles) {
    const tbody = document.getElementById('admin-users-tbody');
    if (users.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center">No users found.</td></tr>';
        return;
    }
    tbody.innerHTML = users.map(u => {
        const prof = profiles.find(p => p.user_id === u.id) || {};
        const roleBadge = u.role === 'admin'
            ? '<span class="badge badge-under">ADMIN</span>'
            : '<span class="badge badge-normal">USER</span>';
        const metrics = (prof.weight || prof.height) ? `${prof.weight || 0} kg / ${prof.height || 0} cm` : '--';
        const goals = (prof.daily_calorie_goal || prof.daily_water_goal)
            ? `${prof.daily_calorie_goal || 0} kcal • ${prof.daily_water_goal || 0} ml`
            : '--';

        return `
            <tr>
                <td>#${u.id}</td>
                <td>${u.name}</td>
                <td>${u.email}</td>
                <td>${roleBadge}</td>
                <td>${metrics}</td>
                <td>${goals}</td>
                <td>
                    ${u.role !== 'admin'
                        ? `<button class="btn btn-outline btn-xs" onclick="deleteAdminUser(${u.id})">Delete</button>`
                        : '<span style="color: var(--text-muted); font-size: 12px;">Protected</span>'}
                </td>
            </tr>
        `;
    }).join('');
}

function renderLogsTable(logs) {
    const tbody = document.getElementById('admin-logs-tbody');
    if (logs.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center">No health logs recorded yet.</td></tr>';
        return;
    }
    tbody.innerHTML = logs.slice().reverse().map(l => `
        <tr>
            <td>#${l.user_id}</td>
            <td>${l.date}</td>
            <td>${l.weight} kg</td>
            <td>${l.water || 0} ml</td>
            <td>${l.calories || 0} kcal</td>
            <td>${l.notes || '--'}</td>
        </tr>
    `).join('');
}

function renderWorkoutsTable(workouts) {
    const tbody = document.getElementById('admin-workouts-tbody');
    if (workouts.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center">No workouts found.</td></tr>';
        return;
    }
    tbody.innerHTML = workouts.map(w => `
        <tr>
            <td>${w.icon || ''} ${w.name}</td>
            <td><span class="badge badge-normal">${w.category}</span></td>
            <td>${w.difficulty}</td>
            <td>${(w.steps || []).length} steps</td>
            <td>
                <button class="btn btn-outline btn-xs" onclick="deleteAdminWorkout('${w.id}')">Delete</button>
            </td>
        </tr>
    `).join('');
}

function renderCatalogTable(recipes, foods) {
    const tbody = document.getElementById('admin-catalog-tbody');
    const rows = [
        ...foods.map(f => `
            <tr>
                <td><span class="badge badge-under">Food</span></td>
                <td>${f.icon || ''} ${f.name}</td>
                <td>${f.calPerGram} kcal/g • ${f.grade}</td>
                <td><button class="btn btn-outline btn-xs" onclick="deleteAdminFood('${f.key}')">Delete</button></td>
            </tr>
        `),
        ...recipes.map(r => `
            <tr>
                <td><span class="badge badge-normal">Recipe</span></td>
                <td>${r.emoji || ''} ${r.name}</td>
                <td>${r.calories} kcal • ${r.category}</td>
                <td><button class="btn btn-outline btn-xs" onclick="deleteAdminRecipe('${r.id}')">Delete</button></td>
            </tr>
        `)
    ];
    tbody.innerHTML = rows.length ? rows.join('') : '<tr><td colspan="4" class="text-center">No items found.</td></tr>';
}

async function deleteAdminUser(userId) {
    if (!confirm(`Delete user #${userId} and all their health records?`)) return;
    await adminFetch(`/api/admin/users/${userId}`, { method: 'DELETE' });
    await loadAdminData();
}

async function handleAddWorkout(e) {
    e.preventDefault();
    const name = document.getElementById('wk-name').value.trim();
    const category = document.getElementById('wk-category').value;
    const difficulty = document.getElementById('wk-difficulty').value;
    const description = document.getElementById('wk-desc').value.trim();
    await adminFetch('/api/admin/workouts', {
        method: 'POST',
        body: JSON.stringify({ name, category, difficulty, description })
    });
    e.target.reset();
    await loadAdminData();
}

async function deleteAdminWorkout(id) {
    if (!confirm('Remove this workout from MongoDB?')) return;
    await adminFetch(`/api/admin/workouts/${encodeURIComponent(id)}`, { method: 'DELETE' });
    await loadAdminData();
}

async function handleAddFood(e) {
    e.preventDefault();
    const name = document.getElementById('fd-name').value.trim();
    const calPerGram = parseFloat(document.getElementById('fd-cal').value);
    const proteinPerGram = parseFloat(document.getElementById('fd-prot').value) || 0;
    const grade = document.getElementById('fd-grade').value.trim() || 'Grade B';
    await adminFetch('/api/admin/foods', {
        method: 'POST',
        body: JSON.stringify({ name, calPerGram, proteinPerGram, grade })
    });
    e.target.reset();
    await loadAdminData();
}

async function deleteAdminFood(key) {
    if (!confirm('Remove this food preset?')) return;
    await adminFetch(`/api/admin/foods/${encodeURIComponent(key)}`, { method: 'DELETE' });
    await loadAdminData();
}

async function deleteAdminRecipe(id) {
    if (!confirm('Remove this recipe?')) return;
    await adminFetch(`/api/admin/recipes/${encodeURIComponent(id)}`, { method: 'DELETE' });
    await loadAdminData();
}
