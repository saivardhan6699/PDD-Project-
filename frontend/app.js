/* ==========================================================================
   NutriBMI - Core Application State Engine
   Coordinates global state, routing, modals, and module sync
   ========================================================================== */

// --- Global Application State ---
window.nutriState = {
    units: 'metric', // 'metric' (kg, cm) or 'imperial' (lbs, in)
    profile: {
        name: '',
        gender: 'male',
        age: 0,
        height: 0, // 0 = un-set
        weight: 0  // 0 = un-set
    },
    dailyWater: 0,
    dailyWaterGoal: 0, // in ml
    dailyCalories: 0,
    dailyCalorieGoal: 0, // in kcal
    activeTab: 'dashboard'
};

// --- DOM Load & App Bootstrapping ---
document.addEventListener('DOMContentLoaded', async () => {
    const authed = await NutriAPI.requireAuth();
    if (!authed) return;

    lucide.createIcons();
    await loadStateFromStorage();
    if (window.applyVisualTheme) window.applyVisualTheme(window.nutriState.theme || 'dark');
    if (window.applyLanguagePack) window.applyLanguagePack(window.nutriState.lang || 'en');
    initNavigation();
    initModals();

    if (window.initTracker) await window.initTracker();
    if (window.initBmiCalc) window.initBmiCalc();
    if (window.initExercises) await window.initExercises();
    if (window.initTips) await window.initTips();
    if (window.initReminders) window.initReminders();

    await window.loadDailyQuote(false);
    window.updateDashboard();
    registerServiceWorker();
});

// --- Helper: Switch Tabs Programmatically ---
window.navigateToTab = function(targetTab) {
    const btn = document.querySelector(`.nav-btn[data-tab="${targetTab}"]`);
    if (btn) btn.click();
};

// --- Tab Routing Engine ---
function initNavigation() {
    const navButtons = document.querySelectorAll('.nav-btn');
    const tabViews = document.querySelectorAll('.tab-view');
    const pageTitle = document.getElementById('top-bar-title');
    const pageSubtitle = document.getElementById('top-bar-subtitle');

    const viewTitles = {
        'dashboard': { title: 'Dashboard Overview', subtitle: 'Welcome back, track your progress today!' },
        'bmi-calc': { title: 'BMI Calculator', subtitle: 'Measure your Body Mass Index and body statistics' },
        'tracker': { title: 'Daily Health Logs', subtitle: 'Maintain weight history, water intake and calories' },
        'fitness': { title: 'Fitness Hub', subtitle: 'Personalized exercise routines and interactive countdown timers' },
        'nutrition': { title: 'Nutrition & Lifestyle', subtitle: 'Custom meal charts and evidence-based tips' },
        'scanner': { title: 'AI Food Scanner', subtitle: 'Point your camera or upload a meal image to estimate nutrition macros' }
    };

    navButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetTab = btn.getAttribute('data-tab');
            
            // Toggle Nav buttons
            navButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            // Toggle Views with fade entrance
            tabViews.forEach(view => {
                view.classList.remove('active');
                if (view.id === targetTab) {
                    view.classList.add('active');
                }
            });

            // Update Header labels
            if (viewTitles[targetTab]) {
                pageTitle.innerText = viewTitles[targetTab].title;
                pageSubtitle.innerText = viewTitles[targetTab].subtitle;
            }
            
            window.nutriState.activeTab = targetTab;
            
            // Custom re-renders when swapping tabs
            if (targetTab === 'dashboard') {
                window.updateDashboard();
                window.loadDailyQuote(false);
                if (window.stopCameraStream) window.stopCameraStream();
            } else if (targetTab === 'fitness' && window.renderExercises) {
                window.renderExercises();
                if (window.stopCameraStream) window.stopCameraStream();
            } else if (targetTab === 'nutrition' && window.renderTips) {
                window.renderTips();
                if (window.stopCameraStream) window.stopCameraStream();
            } else if (targetTab === 'scanner' && window.startCameraStream) {
                window.startCameraStream();
            } else {
                if (window.stopCameraStream) window.stopCameraStream();
            }
        });
    });
}

// --- Dynamic Dashboard Sync ---
window.updateDashboard = function() {
    // Current Weight Indicator
    const weightValSpan = document.getElementById('dash-weight');
    const weightDiffSpan = document.getElementById('dash-weight-diff');
    const weightUnitSpan = document.getElementById('dash-weight-unit');
    
    // Fetch logs from tracker module
    const history = window.getHealthLogs ? window.getHealthLogs() : [];
    
    if (history.length > 0) {
        // Sort history by date descending
        const sortedHistory = [...history].sort((a, b) => new Date(b.date) - new Date(a.date));
        const latestEntry = sortedHistory[0];
        
        let displayWeight = latestEntry.weight;
        let displayUnit = 'kg';
        
        if (window.nutriState.units === 'imperial') {
            displayWeight = (latestEntry.weight * 2.20462).toFixed(1);
            displayUnit = 'lbs';
        }
        
        weightValSpan.innerText = displayWeight;
        if (weightUnitSpan) weightUnitSpan.innerText = displayUnit;
        
        // Calculate difference if there are multiple entries
        if (sortedHistory.length > 1) {
            const oldestEntry = sortedHistory[sortedHistory.length - 1];
            const diff = latestEntry.weight - oldestEntry.weight;
            const diffSign = diff > 0 ? '+' : '';
            
            let displayDiff = diff.toFixed(1);
            if (window.nutriState.units === 'imperial') {
                displayDiff = (diff * 2.20462).toFixed(1);
            }
            
            weightDiffSpan.innerText = `${diffSign}${displayDiff} ${displayUnit} since starting`;
            weightDiffSpan.style.color = diff < 0 ? '#14b8a6' : '#ec4899'; // Green weight loss, pink weight gain
        } else {
            weightDiffSpan.innerText = 'Log more entries to view trends';
            weightDiffSpan.style.color = '#64748b';
        }
    } else {
        let profileWeight = Number(window.nutriState.profile.weight || 0);
        if (profileWeight > 0) {
            let displayWeight = profileWeight;
            let displayUnit = 'kg';
            
            if (window.nutriState.units === 'imperial') {
                displayWeight = (profileWeight * 2.20462).toFixed(1);
                displayUnit = 'lbs';
            }
            weightValSpan.innerText = displayWeight;
            if (weightUnitSpan) weightUnitSpan.innerText = displayUnit;
            weightDiffSpan.innerText = 'No logged entries yet';
            weightDiffSpan.style.color = '#64748b';
        } else {
            weightValSpan.innerText = '--';
            if (weightUnitSpan) weightUnitSpan.innerText = 'kg';
            weightDiffSpan.innerText = 'Set metrics in Profile Settings';
            weightDiffSpan.style.color = '#eab308';
        }
    }

    // BMI Indicator on Dashboard
    const bmiValSpan = document.getElementById('dash-bmi');
    const bmiStatusSpan = document.getElementById('dash-bmi-status');
    const quickStatusBadge = document.getElementById('quick-status-badge');
    
    // Calculate BMI
    let hInM = window.nutriState.profile.height / 100;
    let bmiVal = (window.nutriState.profile.weight / (hInM * hInM)).toFixed(1);
    
    if (isNaN(bmiVal) || bmiVal <= 0) {
        bmiValSpan.innerText = '--';
        bmiStatusSpan.innerText = 'Calculate to view rank';
    } else {
        bmiValSpan.innerText = bmiVal;
        
        let classification = 'Normal';
        let badgeClass = 'badge-normal';
        let textColor = '#14b8a6';
        
        if (bmiVal < 18.5) {
            classification = 'Underweight';
            badgeClass = 'badge-under';
            textColor = '#6366f1';
        } else if (bmiVal >= 25 && bmiVal < 29.9) {
            classification = 'Overweight';
            badgeClass = 'badge-warning';
            textColor = '#ec4899';
        } else if (bmiVal >= 30) {
            classification = 'Obese';
            badgeClass = 'badge-warning';
            textColor = '#ec4899';
        }
        
        bmiStatusSpan.innerText = `Category: ${classification}`;
        bmiStatusSpan.style.color = textColor;
        
        quickStatusBadge.innerText = classification;
        quickStatusBadge.className = `badge ${badgeClass}`;
    }

    // Daily Water indicator
    const waterGoal = window.nutriState.dailyWaterGoal || 0;
    const calGoal = window.nutriState.dailyCalorieGoal || 0;
    document.getElementById('dash-water').innerText = window.nutriState.dailyWater;
    document.getElementById('dash-water-goal').innerText = waterGoal || '--';

    const waterProgress = waterGoal > 0 ? Math.min((window.nutriState.dailyWater / waterGoal) * 100, 100) : 0;
    document.getElementById('water-progress-bar').style.width = `${waterProgress}%`;
    const waterPctEl = document.getElementById('dash-water-pct');
    if (waterPctEl) waterPctEl.innerText = `${Math.round(waterProgress)}% hydrated`;

    // Daily Calories indicator
    document.getElementById('dash-calories').innerText = window.nutriState.dailyCalories;
    document.getElementById('dash-calorie-goal').innerText = calGoal || '--';

    const calorieProgress = calGoal > 0 ? Math.min((window.nutriState.dailyCalories / calGoal) * 100, 100) : 0;
    document.getElementById('calories-progress-bar').style.width = `${calorieProgress}%`;
    const calPctEl = document.getElementById('dash-cal-pct');
    if (calPctEl) calPctEl.innerText = `${Math.round(calorieProgress)}% of target`;

    // Update Hero Banner & BMI Spectrum Marker & Macro Snapshot
    const p = window.nutriState.profile || {};
    const heroTitle = document.getElementById('hero-welcome-title');
    const heroDate = document.getElementById('hero-today-date');
    const heroBmr = document.getElementById('hero-bmr');
    const heroTdee = document.getElementById('hero-tdee');
    const heroIdeal = document.getElementById('hero-ideal-weight');
    const heroRing = document.getElementById('hero-wellness-ring');
    const heroPct = document.getElementById('hero-wellness-pct');
    const bmiMarker = document.getElementById('dash-bmi-marker');

    const hour = new Date().getHours();
    const greetWord = hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';
    if (heroTitle) heroTitle.innerText = `${greetWord}, ${p.name || 'User'}!`;
    if (heroDate) {
        heroDate.innerText = new Date().toLocaleDateString('en-US', {
            weekday: 'short', month: 'short', day: 'numeric'
        });
    }

    const m = window.nutriState.metrics;
    const bmrVal = m?.bmr || 0;
    const tdeeVal = m?.tdee || calGoal || 0;
    if (heroBmr) heroBmr.innerText = bmrVal > 0 ? `${bmrVal} kcal` : '--';
    if (heroTdee) heroTdee.innerText = tdeeVal > 0 ? `${tdeeVal} kcal` : '--';
    if (heroIdeal) {
        if (m && m.idealWeightMin > 0) {
            if (window.nutriState.units === 'imperial') {
                heroIdeal.innerText = `${(m.idealWeightMin * 2.20462).toFixed(0)}-${(m.idealWeightMax * 2.20462).toFixed(0)} lbs`;
            } else {
                heroIdeal.innerText = `${m.idealWeightMin}-${m.idealWeightMax} kg`;
            }
        } else {
            heroIdeal.innerText = '--';
        }
    }

    // Wellness Ring (average of water & calorie goal progress)
    const overallPct = Math.round((waterProgress + calorieProgress) / 2);
    if (heroPct) heroPct.innerText = `${overallPct}%`;
    if (heroRing) {
        const circumference = 301.6;
        heroRing.style.transition = 'stroke-dashoffset 0.7s ease';
        heroRing.style.strokeDashoffset = Math.round(circumference * (1 - overallPct / 100));
    }

    // Position BMI Spectrum marker (15 -> 40 mapped to 0% -> 100%)
    const parsedBmi = parseFloat(bmiVal);
    if (bmiMarker && !isNaN(parsedBmi) && parsedBmi > 0) {
        const pctPos = Math.min(Math.max(((parsedBmi - 15) / 25) * 100, 4), 96);
        bmiMarker.style.left = `${pctPos}%`;
    }

    // Macro Snapshot
    const weightNum = Number(p.weight) || 0;
    const proteinEl = document.getElementById('dash-macro-protein');
    const carbsEl = document.getElementById('dash-macro-carbs');
    const fatsEl = document.getElementById('dash-macro-fats');
    if (weightNum > 0 && tdeeVal > 0) {
        const proteinFactor = !isNaN(parsedBmi) && parsedBmi < 18.5 ? 2.0 : (!isNaN(parsedBmi) && parsedBmi >= 25 ? 1.8 : 1.6);
        const protG = Math.round(weightNum * proteinFactor);
        const carbsG = Math.round((tdeeVal * 0.45) / 4);
        const fatsG = Math.round((tdeeVal * 0.25) / 9);
        if (proteinEl) proteinEl.innerText = `${protG}g`;
        if (carbsEl) carbsEl.innerText = `${carbsG}g`;
        if (fatsEl) fatsEl.innerText = `${fatsG}g`;
    } else {
        if (proteinEl) proteinEl.innerText = '--';
        if (carbsEl) carbsEl.innerText = '--';
        if (fatsEl) fatsEl.innerText = '--';
    }

    // Dynamic Chart rendering
    if (window.renderWeightChart) {
        window.renderWeightChart();
    }
};

// --- Dynamic Daily Quote Loader ---
window.loadDailyQuote = async function(random = false) {
    const quoteTextEl = document.getElementById('daily-quote');
    const quoteAuthorEl = document.getElementById('daily-quote-author');
    if (!quoteTextEl || !quoteAuthorEl) return;

    try {
        const data = await NutriAPI.getDailyQuote(random);
        if (data && data.quote) {
            quoteTextEl.innerText = `"${data.quote.text}"`;
            quoteAuthorEl.innerText = data.quote.author || 'NutriBMI';
        }
    } catch (err) {
        console.warn('Could not load quote:', err.message);
    }
};

// --- Water Tracker Controllers ---
window.addWater = function(amount) {
    window.nutriState.dailyWater += amount;
    saveStateToStorage();
    
    // Visual update
    window.updateDashboard();
    
    // Push update to tracker logs if there's a log entry for today
    if (window.updateTodayWaterLog) {
        window.updateTodayWaterLog(window.nutriState.dailyWater);
    }
};

// --- Calorie Tracking Modal Controllers ---
const calorieModal = document.getElementById('calorie-modal');

window.showQuickCalorieModal = function() {
    calorieModal.classList.add('active');
    document.getElementById('quick-cal-amount').value = '';
    document.getElementById('quick-cal-desc').value = '';
};

window.hideQuickCalorieModal = function() {
    calorieModal.classList.remove('active');
};

window.submitQuickCalorie = function() {
    const amountInput = document.getElementById('quick-cal-amount');
    const descInput = document.getElementById('quick-cal-desc');
    
    const calories = parseInt(amountInput.value);
    
    if (isNaN(calories) || calories <= 0) {
        alert('Please enter a valid calorie amount.');
        return;
    }
    
    window.nutriState.dailyCalories += calories;
    
    // Save to storage
    saveStateToStorage();
    
    // Sync dashboard
    window.updateDashboard();
    
    // Push update to tracker logs
    if (window.updateTodayCalorieLog) {
        window.updateTodayCalorieLog(window.nutriState.dailyCalories);
    }
    
    hideQuickCalorieModal();
};

// --- Profile & Settings Modal Controllers ---
const settingsModal = document.getElementById('settings-modal');

function initModals() {
    const profileBtn = document.getElementById('profile-settings-btn');
    
    if (profileBtn) {
        profileBtn.addEventListener('click', () => {
            const prof = window.nutriState.profile || {};
            const authUser = window.nutriState.authUser || {};
            
            document.getElementById('settings-name').value = prof.name || authUser.name || '';
            document.getElementById('settings-gender').value = prof.gender || 'male';
            document.getElementById('settings-age').value = prof.age || '';
            document.getElementById('settings-height').value = prof.height || '';
            document.getElementById('settings-weight').value = prof.weight || '';
            
            // Sync preferences
            document.getElementById('settings-units').value = window.nutriState.units || 'metric';
            document.getElementById('settings-theme').value = window.nutriState.theme || 'dark';
            document.getElementById('settings-lang').value = window.nutriState.lang || 'en';
            
            if (window.syncRemindersUI) window.syncRemindersUI();
            
            settingsModal.classList.add('active');
            if (window.lucide) lucide.createIcons();
        });
    }

    // Backdrop click listener to close modals when clicking outside
    document.querySelectorAll('.modal-overlay').forEach(overlay => {
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) {
                overlay.classList.remove('active');
            }
        });
    });

    // Escape key handler to close open modals
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            document.querySelectorAll('.modal-overlay.active').forEach(modal => {
                modal.classList.remove('active');
            });
        }
    });
}

window.hideSettingsModal = function() {
    settingsModal.classList.remove('active');
};

window.saveSettings = async function() {
    const nameVal = document.getElementById('settings-name').value;
    const genderVal = document.getElementById('settings-gender').value;
    const ageVal = parseInt(document.getElementById('settings-age').value);
    const heightVal = parseFloat(document.getElementById('settings-height').value);
    const weightVal = parseFloat(document.getElementById('settings-weight').value);
    
    const unitsVal = document.getElementById('settings-units').value;
    const themeVal = document.getElementById('settings-theme').value;
    const langVal = document.getElementById('settings-lang').value;
    
    if (!nameVal || isNaN(ageVal) || isNaN(heightVal) || isNaN(weightVal)) {
        alert('Please fill out all fields with valid numbers.');
        return;
    }
    
    window.nutriState.profile = {
        ...window.nutriState.profile,
        name: nameVal,
        gender: genderVal,
        age: ageVal,
        height: heightVal,
        weight: weightVal
    };
    
    window.nutriState.units = unitsVal;
    window.nutriState.theme = themeVal;
    window.nutriState.lang = langVal;
    
    localStorage.setItem('nutribmi_theme', themeVal);
    localStorage.setItem('nutribmi_lang', langVal);
    
    window.applyVisualTheme(themeVal);
    window.applyLanguagePack(langVal);
    
    if (window.saveRemindersFromUI) {
        window.saveRemindersFromUI();
    }

    if (window.recalculateGoals) {
        window.recalculateGoals();
    }
    
    await saveStateToStorage();
    
    if (window.syncBmiSlidersWithState) {
        window.syncBmiSlidersWithState();
    }
    if (window.renderExercises) window.renderExercises();
    if (window.renderTips) window.renderTips();
    
    window.updateDashboard();
    hideSettingsModal();
};

// --- Database sync (SQLite via API) ---
async function saveStateToStorage() {
    try {
        await NutriAPI.saveAppState();
    } catch (e) {
        console.error('Failed to save state:', e);
    }
}

async function loadStateFromStorage() {
    try {
        await NutriAPI.loadUserData();
    } catch (e) {
        console.error('Failed to load state:', e);
    }
}

// Recalculates water & calorie goals scientifically
window.recalculateGoals = function() {
    const p = window.nutriState.profile;
    
    // Calorie Goal (BMR using Harris-Benedict Formula * Light activity level)
    let bmr = 0;
    if (p.gender === 'male') {
        bmr = 88.362 + (13.397 * p.weight) + (4.799 * p.height) - (5.677 * p.age);
    } else {
        bmr = 447.593 + (9.247 * p.weight) + (3.098 * p.height) - (4.330 * p.age);
    }
    
    // TDEE estimation (Lightly active BMR * 1.375)
    window.nutriState.dailyCalorieGoal = Math.round(bmr * 1.375);
    
    // Water Goal: Weight in kg * 35 ml (e.g. 70kg * 35 = 2450 ml)
    window.nutriState.dailyWaterGoal = Math.round(p.weight * 35);
};

// --- PWA Service Worker Registration ---
function registerServiceWorker() {
    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('sw.js')
                .then(reg => console.log('NutriBMI Service Worker registered successfully', reg.scope))
                .catch(err => console.log('NutriBMI Service Worker registration failed', err));
        });
    }
    
    // Capture PWA installation prompt
    let deferredPrompt;
    const pwaBanner = document.getElementById('pwa-install-banner');
    const btnInstall = document.getElementById('btn-install-pwa');
    
    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredPrompt = e;
        // Show PWA banner in sidebar
        if (pwaBanner) pwaBanner.style.display = 'block';
        
        btnInstall.addEventListener('click', () => {
            if (deferredPrompt) {
                deferredPrompt.prompt();
                deferredPrompt.userChoice.then((choiceResult) => {
                    if (choiceResult.outcome === 'accepted') {
                        console.log('User accepted the PWA install prompt');
                    } else {
                        console.log('User dismissed the PWA install prompt');
                    }
                    deferredPrompt = null;
                    if (pwaBanner) pwaBanner.style.display = 'none';
                });
            }
        });
    });
}

window.applyVisualTheme = function(theme) {
    if (theme === 'light') {
        document.body.classList.add('light-theme');
    } else {
        document.body.classList.remove('light-theme');
    }
};

window.applyLanguagePack = function(lang) {
    const translations = {
        en: {
            dashboardTitle: "Dashboard Overview",
            dashboardSubtitle: "Welcome back, track your progress today!",
            logout: "Log Out",
            currentWeight: "Current Weight",
            bmiScore: "BMI Score",
            idealWeight: "Ideal Weight",
            dailyCalorieGoal: "Daily Calories",
            dailyWaterGoal: "Daily Water Goal"
        },
        es: {
            dashboardTitle: "Resumen del Panel",
            dashboardSubtitle: "¡Bienvenido de nuevo, sigue tu progreso hoy!",
            logout: "Cerrar Sesión",
            currentWeight: "Peso Actual",
            bmiScore: "Puntaje de IMC",
            idealWeight: "Peso Ideal",
            dailyCalorieGoal: "Calorías Diarias",
            dailyWaterGoal: "Meta de Agua Diaria"
        },
        fr: {
            dashboardTitle: "Aperçu du Tableau",
            dashboardSubtitle: "Bon retour, suivez vos progrès aujourd'hui!",
            logout: "Se Déconnecter",
            currentWeight: "Poids Actuel",
            bmiScore: "Score IMC",
            idealWeight: "Poids Idéal",
            dailyCalorieGoal: "Calories Quotidiennes",
            dailyWaterGoal: "Objectif d'Eau Quotidien"
        },
        de: {
            dashboardTitle: "Dashboard Übersicht",
            dashboardSubtitle: "Willkommen zurück, verfolge heute deinen Fortschritt!",
            logout: "Abmelden",
            currentWeight: "Aktuelles Gewicht",
            bmiScore: "BMI Wert",
            idealWeight: "Idealgewicht",
            dailyCalorieGoal: "Tägliche Kalorien",
            dailyWaterGoal: "Tägliches Wasserziel"
        }
    };
    
    const pack = translations[lang] || translations.en;
    
    // Update elements
    const pageTitle = document.getElementById('top-bar-title');
    const pageSubtitle = document.getElementById('top-bar-subtitle');
    if (pageTitle && window.nutriState.activeTab === 'dashboard') {
        pageTitle.innerText = pack.dashboardTitle;
        pageSubtitle.innerText = pack.dashboardSubtitle;
    }
    
    const logoutBtn = document.getElementById('btn-logout');
    if (logoutBtn) logoutBtn.innerHTML = `<i data-lucide="log-out"></i> ${pack.logout}`;
    
    // Update stats headers
    const weightHeader = document.querySelector('.stat-card:nth-child(1) h3');
    if (weightHeader) weightHeader.innerText = pack.currentWeight;
    
    const bmiHeader = document.querySelector('.stat-card:nth-child(2) h3');
    if (bmiHeader) bmiHeader.innerText = pack.bmiScore;
    
    const waterHeader = document.querySelector('.stat-card:nth-child(3) h3');
    if (waterHeader) waterHeader.innerText = pack.dailyWaterGoal;
    
    const calHeader = document.querySelector('.stat-card:nth-child(4) h3');
    if (calHeader) calHeader.innerText = pack.dailyCalorieGoal;
    
    lucide.createIcons();
};
