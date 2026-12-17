/* ==========================================================================
   NutriBMI - History Logs & SVG Charting Module
   Local Storage logging sync, dynamic data tables, high-end responsive SVG charts
   ========================================================================== */

let healthLogs = [];

// --- Module Initialization ---
window.initTracker = async function() {
    const dateInput = document.getElementById('log-date');
    if (dateInput) {
        dateInput.value = new Date().toISOString().split('T')[0];
    }
    await loadLogsFromStorage();
    renderHistoryTable();
    window.renderWeightChart();
};

// --- Database storage ---
async function loadLogsFromStorage() {
    try {
        healthLogs = await NutriAPI.loadLogs();
        healthLogs.sort((a, b) => new Date(a.date) - new Date(b.date));
    } catch (e) {
        console.error('Failed to load logs:', e);
        healthLogs = [];
    }
}

async function saveLogsToStorage() {
    renderHistoryTable();
    window.renderWeightChart();
}

window.getHealthLogs = function() {
    return healthLogs;
};

// --- Form & Log submission handlers ---
window.handleLogSubmission = async function(event) {
    event.preventDefault();
    
    const dateVal = document.getElementById('log-date').value;
    const weightVal = parseFloat(document.getElementById('log-weight').value);
    const waterVal = parseInt(document.getElementById('log-water').value) || 0;
    const calorieVal = parseInt(document.getElementById('log-calories').value) || 0;
    const notesVal = document.getElementById('log-notes').value;
    
    if (!dateVal || isNaN(weightVal)) {
        alert('Weight and Date are required metrics.');
        return;
    }
    
    let targetWeight = weightVal;
    
    // If logged weight is in imperial, convert back to internal standard metric
    if (window.nutriState.units === 'imperial') {
        targetWeight = parseFloat((weightVal / 2.20462).toFixed(1));
    }
    
    // Verify if there's already an entry for this date
    const existingIndex = healthLogs.findIndex(log => log.date === dateVal);
    
    const logObj = {
        date: dateVal,
        weight: targetWeight,
        water: waterVal,
        calories: calorieVal,
        notes: notesVal
    };
    
    if (existingIndex !== -1) {
        healthLogs[existingIndex] = logObj;
    } else {
        healthLogs.push(logObj);
    }
    
    // Sort logs chronologically
    healthLogs.sort((a, b) => new Date(a.date) - new Date(b.date));
    
    // Sync current values if logging for today
    const today = new Date().toISOString().split('T')[0];
    if (dateVal === today) {
        window.nutriState.dailyWater = waterVal;
        window.nutriState.dailyCalories = calorieVal;
        window.nutriState.profile.weight = targetWeight;
        await NutriAPI.saveAppState();
    }

    try {
        await NutriAPI.saveLog(logObj);
    } catch (e) {
        alert('Failed to save log to database.');
        return;
    }
    await saveLogsToStorage();
    
    // Sync dashboard
    window.updateDashboard();
    
    // Clear log form input
    document.getElementById('log-weight').value = '';
    document.getElementById('log-water').value = '';
    document.getElementById('log-calories').value = '';
    document.getElementById('log-notes').value = '';
    
    alert('Daily health entry saved successfully!');
};

// --- Sync Quick Tracker actions from dashboard ---
window.updateTodayWaterLog = async function(waterAmount) {
    const today = new Date().toISOString().split('T')[0];
    const existingIndex = healthLogs.findIndex(log => log.date === today);
    
    if (existingIndex !== -1) {
        healthLogs[existingIndex].water = waterAmount;
    } else {
        // Create new log entry
        healthLogs.push({
            date: today,
            weight: window.nutriState.profile.weight,
            water: waterAmount,
            calories: window.nutriState.dailyCalories,
            notes: 'Created via quick water dashboard logger.'
        });
    }
    
    healthLogs.sort((a, b) => new Date(a.date) - new Date(b.date));
    try {
        await NutriAPI.saveLog(healthLogs[existingIndex !== -1 ? existingIndex : healthLogs.length - 1]);
        await NutriAPI.saveDailyState();
    } catch (e) {
        console.error('Failed to sync water log:', e);
    }
    await saveLogsToStorage();
};

window.updateTodayCalorieLog = async function(calorieAmount) {
    const today = new Date().toISOString().split('T')[0];
    const existingIndex = healthLogs.findIndex(log => log.date === today);
    
    if (existingIndex !== -1) {
        healthLogs[existingIndex].calories = calorieAmount;
    } else {
        healthLogs.push({
            date: today,
            weight: window.nutriState.profile.weight,
            water: window.nutriState.dailyWater,
            calories: calorieAmount,
            notes: 'Created via quick calorie dashboard logger.'
        });
    }
    
    healthLogs.sort((a, b) => new Date(a.date) - new Date(b.date));
    try {
        await NutriAPI.saveLog(healthLogs[existingIndex !== -1 ? existingIndex : healthLogs.length - 1]);
        await NutriAPI.saveDailyState();
    } catch (e) {
        console.error('Failed to sync calorie log:', e);
    }
    await saveLogsToStorage();
};

// --- Add Assessment from BMI Module ---
window.addLogToTracker = async function(logObj) {
    const existingIndex = healthLogs.findIndex(log => log.date === logObj.date);
    
    if (existingIndex !== -1) {
        healthLogs[existingIndex].weight = logObj.weight;
        healthLogs[existingIndex].notes = logObj.notes;
    } else {
        healthLogs.push(logObj);
    }
    
    healthLogs.sort((a, b) => new Date(a.date) - new Date(b.date));
    try {
        await NutriAPI.saveLog(logObj);
    } catch (e) {
        console.error('Failed to save log:', e);
    }
    await saveLogsToStorage();
};

// --- Delete Single Logs ---
window.deleteLogEntry = async function(dateStr) {
    if (!confirm(`Are you sure you want to delete the log entry for ${formatDateLabel(dateStr)}?`)) return;
    
    healthLogs = healthLogs.filter(log => log.date !== dateStr);
    try {
        await NutriAPI.deleteLog(dateStr);
    } catch (e) {
        console.error('Failed to delete log:', e);
    }
    await saveLogsToStorage();

    const today = new Date().toISOString().split('T')[0];
    if (dateStr === today) {
        window.nutriState.dailyWater = 0;
        window.nutriState.dailyCalories = 0;
        await NutriAPI.saveDailyState();
    }

    window.updateDashboard();
};

window.clearAllLogs = async function() {
    if (!confirm('Warning: This will delete ALL logged progress history. This action is irreversible. Proceed?')) return;
    healthLogs = [];
    try {
        await NutriAPI.clearAllLogs();
    } catch (e) {
        console.error('Failed to clear logs:', e);
    }
    await saveLogsToStorage();

    window.nutriState.dailyWater = 0;
    window.nutriState.dailyCalories = 0;
    await NutriAPI.saveDailyState();

    window.updateDashboard();
};

// --- Render Logs Table ---
function renderHistoryTable() {
    const tbody = document.getElementById('history-logs-tbody');
    if (!tbody) return;
    
    if (healthLogs.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center">No log data recorded. Submit a daily log.</td></tr>';
        return;
    }
    
    // Render sorted by date descending for chronological view
    const sorted = [...healthLogs].sort((a, b) => new Date(b.date) - new Date(a.date));
    
    let html = '';
    
    sorted.forEach(log => {
        let displayWeight = log.weight;
        let displayUnit = 'kg';
        
        if (window.nutriState.units === 'imperial') {
            displayWeight = (log.weight * 2.20462).toFixed(1);
            displayUnit = 'lbs';
        }
        
        // Calculate BMI
        const hInM = window.nutriState.profile.height / 100;
        const bmiScore = (log.weight / (hInM * hInM)).toFixed(1);
        
        html += `
            <tr>
                <td><strong>${formatDateLabel(log.date)}</strong></td>
                <td>${displayWeight} ${displayUnit}</td>
                <td>${log.water} ml</td>
                <td>${log.calories} kcal</td>
                <td><span class="badge ${getBmiBadgeClass(bmiScore)}">${bmiScore}</span></td>
                <td>
                    <button class="action-icon-btn" onclick="deleteLogEntry('${log.date}')" title="Delete Log">
                        <i data-lucide="trash"></i>
                    </button>
                </td>
            </tr>
        `;
    });
    
    tbody.innerHTML = html;
    lucide.createIcons(); // refresh icons inside table rows
}

// Utility formatting tools
function formatDateLabel(dateStr) {
    const date = new Date(dateStr);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear().toString().substring(2)}`;
}

function getBmiBadgeClass(bmi) {
    if (bmi < 18.5) return 'badge-under';
    if (bmi >= 18.5 && bmi < 24.9) return 'badge-normal';
    return 'badge-warning';
}

// --- Custom Dual-Axis SVG Charting Engine ---
window.renderWeightChart = function() {
    const container = document.getElementById('svg-chart-container');
    const svg = document.getElementById('weight-history-chart');
    if (!svg || !container) return;
    
    // Clear previous SVG content
    svg.innerHTML = '';
    
    if (healthLogs.length === 0) {
        // Render Empty Chart State
        const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        text.setAttribute('x', '50%');
        text.setAttribute('y', '50%');
        text.setAttribute('text-anchor', 'middle');
        text.setAttribute('fill', 'var(--text-muted)');
        text.setAttribute('font-size', '14px');
        text.textContent = 'Log weight entries to observe analytics charts';
        svg.appendChild(text);
        return;
    }
    
    // Setup dimensions dynamically
    const width = container.clientWidth;
    const height = container.clientHeight;
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    
    // Margin boundaries inside chart canvas
    const padding = { top: 30, right: 50, bottom: 40, left: 50 };
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;
    
    // Render sorted by date ascending for charts
    const logs = [...healthLogs].sort((a, b) => new Date(a.date) - new Date(b.date));
    
    // Min Max boundaries mapping
    const minWeight = Math.min(...logs.map(l => l.weight)) * 0.98;
    const maxWeight = Math.max(...logs.map(l => l.weight)) * 1.02;
    const weightRange = maxWeight - minWeight || 10;
    
    const hInM = window.nutriState.profile.height / 100;
    const bmis = logs.map(l => l.weight / (hInM * hInM));
    const minBmi = Math.min(...bmis) * 0.98;
    const maxBmi = Math.max(...bmis) * 1.02;
    const bmiRange = maxBmi - minBmi || 5;

    // Draw horizontal grid lines (e.g. 4 partitions)
    const gridRows = 4;
    for (let i = 0; i <= gridRows; i++) {
        const y = padding.top + (chartHeight / gridRows) * i;
        
        // Grid Line
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('x1', padding.left);
        line.setAttribute('y1', y);
        line.setAttribute('x2', width - padding.right);
        line.setAttribute('y2', y);
        line.setAttribute('class', 'chart-grid-line');
        svg.appendChild(line);
        
        // Left Weight Axis labels
        const leftVal = maxWeight - (weightRange / gridRows) * i;
        let displayVal = leftVal.toFixed(1);
        if (window.nutriState.units === 'imperial') {
            displayVal = (leftVal * 2.20462).toFixed(0);
        }
        const textLeft = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        textLeft.setAttribute('x', padding.left - 10);
        textLeft.setAttribute('y', y + 4);
        textLeft.setAttribute('text-anchor', 'end');
        textLeft.setAttribute('class', 'chart-label');
        textLeft.textContent = displayVal;
        svg.appendChild(textLeft);
        
        // Right BMI Axis labels
        const rightVal = maxBmi - (bmiRange / gridRows) * i;
        const textRight = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        textRight.setAttribute('x', width - padding.right + 10);
        textRight.setAttribute('y', y + 4);
        textRight.setAttribute('text-anchor', 'start');
        textRight.setAttribute('class', 'chart-label');
        textRight.textContent = rightVal.toFixed(1);
        svg.appendChild(textRight);
    }
    
    // Draw Axis lines
    const leftAxis = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    leftAxis.setAttribute('x1', padding.left);
    leftAxis.setAttribute('y1', padding.top);
    leftAxis.setAttribute('x2', padding.left);
    leftAxis.setAttribute('y2', height - padding.bottom);
    leftAxis.setAttribute('class', 'chart-axis-line');
    svg.appendChild(leftAxis);
    
    const rightAxis = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    rightAxis.setAttribute('x1', width - padding.right);
    rightAxis.setAttribute('y1', padding.top);
    rightAxis.setAttribute('x2', width - padding.right);
    rightAxis.setAttribute('y2', height - padding.bottom);
    rightAxis.setAttribute('class', 'chart-axis-line');
    svg.appendChild(rightAxis);
    
    const baseAxis = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    baseAxis.setAttribute('x1', padding.left);
    baseAxis.setAttribute('y1', height - padding.bottom);
    baseAxis.setAttribute('x2', width - padding.right);
    baseAxis.setAttribute('y2', height - padding.bottom);
    baseAxis.setAttribute('class', 'chart-axis-line');
    svg.appendChild(baseAxis);

    // Coordinate mapping rules
    const pointsCount = logs.length;
    const xSpacing = pointsCount > 1 ? chartWidth / (pointsCount - 1) : chartWidth;
    
    let weightPathPoints = '';
    let bmiPathPoints = '';
    
    const weightCoords = [];
    const bmiCoords = [];
    
    logs.forEach((log, index) => {
        const x = padding.left + xSpacing * index;
        
        // Weight Y mapping
        const weightY = padding.top + chartHeight - ((log.weight - minWeight) / weightRange) * chartHeight;
        weightPathPoints += `${index === 0 ? 'M' : 'L'} ${x} ${weightY} `;
        weightCoords.push({ x, y: weightY, val: log.weight, date: log.date });
        
        // BMI Y mapping
        const bmiVal = log.weight / (hInM * hInM);
        const bmiY = padding.top + chartHeight - ((bmiVal - minBmi) / bmiRange) * chartHeight;
        bmiPathPoints += `${index === 0 ? 'M' : 'L'} ${x} ${bmiY} `;
        bmiCoords.push({ x, y: bmiY, val: bmiVal });
        
        // Bottom Date Label (e.g. 5 dots cap)
        if (pointsCount <= 6 || index % Math.ceil(pointsCount / 5) === 0 || index === pointsCount - 1) {
            const dateText = document.createElementNS('http://www.w3.org/2000/svg', 'text');
            dateText.setAttribute('x', x);
            dateText.setAttribute('y', height - padding.bottom + 20);
            dateText.setAttribute('text-anchor', 'middle');
            dateText.setAttribute('class', 'chart-label');
            dateText.textContent = formatDateLabel(log.date).substring(0, 6);
            svg.appendChild(dateText);
        }
    });
    
    // Draw Weight Glow Path
    const wPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    wPath.setAttribute('d', weightPathPoints);
    wPath.setAttribute('class', 'chart-path-weight');
    svg.appendChild(wPath);
    
    // Draw BMI Glow Path
    const bPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    bPath.setAttribute('d', bmiPathPoints);
    bPath.setAttribute('class', 'chart-path-bmi');
    svg.appendChild(bPath);
    
    // Plot Weight dots
    weightCoords.forEach(c => {
        const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        dot.setAttribute('cx', c.x);
        dot.setAttribute('cy', c.y);
        dot.setAttribute('r', 5);
        dot.setAttribute('class', 'chart-point-weight');
        
        // Setup simple hover labels using HTML title tags
        let displayVal = c.val.toFixed(1);
        let displayUnit = 'kg';
        if (window.nutriState.units === 'imperial') {
            displayVal = (c.val * 2.20462).toFixed(1);
            displayUnit = 'lbs';
        }
        
        dot.innerHTML = `<title>Date: ${formatDateLabel(c.date)}\nWeight: ${displayVal} ${displayUnit}</title>`;
        svg.appendChild(dot);
    });
    
    // Plot BMI dots
    bmiCoords.forEach(c => {
        const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        dot.setAttribute('cx', c.x);
        dot.setAttribute('cy', c.y);
        dot.setAttribute('r', 5);
        dot.setAttribute('class', 'chart-point-bmi');
        dot.innerHTML = `<title>BMI Score: ${c.val.toFixed(1)}</title>`;
        svg.appendChild(dot);
    });
};

// Handle window resizing to keep charts responsive
window.addEventListener('resize', () => {
    if (window.nutriState.activeTab === 'dashboard') {
        window.renderWeightChart();
    }
});
