/* ==========================================================================
   NutriBMI - Daily Health Reminders & Notification Engine
   ========================================================================== */

window.nutriState.reminders = {
    enabled: false,
    waterInterval: 150, // Default to 2 hours 30 minutes (150 mins)
    breakfastTime: '08:00',
    lunchTime: '13:00',
    dinnerTime: '20:00',
    lastWaterReminder: null,
    lastBreakfastDate: null,
    lastLunchDate: null,
    lastDinnerDate: null
};

// Start background check loop
let reminderDaemon = null;

// Initialize reminders on load
window.initReminders = function() {
    loadRemindersFromStorage();
    syncRemindersUI();
    
    if (window.nutriState.reminders.enabled) {
        startReminderDaemon();
    }
};

// Sync options state from loaded backend profile + local notification timestamps
function loadRemindersFromStorage() {
    const userId = window.nutriState.authUser ? window.nutriState.authUser.id : 'guest';
    const saved = localStorage.getItem(`nutribmi_reminders_user_${userId}`);
    if (saved) {
        try {
            const parsed = JSON.parse(saved);
            window.nutriState.reminders = {
                ...window.nutriState.reminders,
                lastWaterReminder: parsed.lastWaterReminder || null,
                lastBreakfastDate: parsed.lastBreakfastDate || null,
                lastLunchDate: parsed.lastLunchDate || null,
                lastDinnerDate: parsed.lastDinnerDate || null,
                ...(window.nutriState.reminders || {})
            };
        } catch (e) {
            console.error('Failed to parse saved reminders', e);
        }
    }
}

// Persist options state to Local Storage & Backend Profile
window.saveRemindersToStorage = function() {
    const userId = window.nutriState.authUser ? window.nutriState.authUser.id : 'guest';
    localStorage.setItem(`nutribmi_reminders_user_${userId}`, JSON.stringify(window.nutriState.reminders));
    if (window.NutriAPI && window.NutriAPI.isLoggedIn()) {
        window.NutriAPI.saveProfile().catch(err => console.warn('Reminder sync failed:', err.message));
    }
};

// Apply option state to modal elements
window.syncRemindersUI = function() {
    const r = window.nutriState.reminders;
    
    const enabledInput = document.getElementById('settings-reminders-enabled');
    const optionsContainer = document.getElementById('reminder-options-container');
    const waterSelect = document.getElementById('settings-water-interval');
    const breakfastInput = document.getElementById('settings-breakfast-time');
    const lunchInput = document.getElementById('settings-lunch-time');
    const dinnerInput = document.getElementById('settings-dinner-time');
    
    if (enabledInput) enabledInput.checked = r.enabled;
    if (optionsContainer) optionsContainer.style.display = r.enabled ? 'block' : 'none';
    if (waterSelect) waterSelect.value = r.waterInterval;
    if (breakfastInput) breakfastInput.value = r.breakfastTime;
    if (lunchInput) lunchInput.value = r.lunchTime;
    if (dinnerInput) dinnerInput.value = r.dinnerTime;
};

// Save UI states back to global config
window.saveRemindersFromUI = function() {
    const enabledInput = document.getElementById('settings-reminders-enabled');
    const waterSelect = document.getElementById('settings-water-interval');
    const breakfastInput = document.getElementById('settings-breakfast-time');
    const lunchInput = document.getElementById('settings-lunch-time');
    const dinnerInput = document.getElementById('settings-dinner-time');
    
    const r = window.nutriState.reminders;
    r.enabled = enabledInput ? enabledInput.checked : false;
    r.waterInterval = waterSelect ? parseInt(waterSelect.value) : 150;
    r.breakfastTime = breakfastInput ? breakfastInput.value : '08:00';
    r.lunchTime = lunchInput ? lunchInput.value : '13:00';
    r.dinnerTime = dinnerInput ? dinnerInput.value : '20:00';
    
    window.saveRemindersToStorage();
    
    if (r.enabled) {
        startReminderDaemon();
    } else {
        stopReminderDaemon();
    }
};

// Handle visual switch toggle & permissions
window.toggleReminderPermission = async function(toggleElement) {
    const optionsContainer = document.getElementById('reminder-options-container');
    
    if (toggleElement.checked) {
        if (!("Notification" in window)) {
            alert("This browser does not support desktop notifications.");
            toggleElement.checked = false;
            return;
        }
        
        const permission = await Notification.requestPermission();
        if (permission === 'granted') {
            optionsContainer.style.display = 'block';
            window.nutriState.reminders.enabled = true;
            // Prime water reminder timestamp on initial enable
            window.nutriState.reminders.lastWaterReminder = Date.now();
            window.saveRemindersToStorage();
            startReminderDaemon();
            
            // Immediate welcome reminder
            sendNotification("🔔 Reminders Enabled!", "NutriBMI will now send you timely updates to keep you hydrated and nourished.");
        } else {
            alert("Notification permission denied. Reminders cannot be enabled.");
            toggleElement.checked = false;
            optionsContainer.style.display = 'none';
            window.nutriState.reminders.enabled = false;
            window.saveRemindersToStorage();
            stopReminderDaemon();
        }
    } else {
        optionsContainer.style.display = 'none';
        window.nutriState.reminders.enabled = false;
        window.saveRemindersToStorage();
        stopReminderDaemon();
    }
};

// Web Notification Trigger Wrapper
window.sendNotification = function(title, body) {
    if (!("Notification" in window) || Notification.permission !== "granted") {
        console.warn("Notifications are not supported or permitted.");
        return;
    }
    
    const options = {
        body: body,
        icon: 'icons/icon-192.png',
        badge: 'icons/icon-192.png',
        vibrate: [200, 100, 200],
        tag: 'nutribmi-health-reminder',
        renotify: true,
        data: {
            url: window.location.origin + '/index.html'
        }
    };
    
    // Try service worker registration first for premium drawer notification style
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
        navigator.serviceWorker.ready.then(reg => {
            reg.showNotification(title, options);
        });
    } else {
        new Notification(title, options);
    }
};

// Immediate test utility
window.testNotificationTrigger = function() {
    sendNotification("💧 Hydration Check! (Test)", "It's time to drink 300ml of water! 🥤 Keep your hydration goal active.");
};

// Background scheduler
function startReminderDaemon() {
    stopReminderDaemon();
    
    // Run checks immediately, then every 30 seconds
    checkReminders();
    reminderDaemon = setInterval(checkReminders, 30000);
    console.log("NutriBMI Reminders background daemon activated.");
}

function stopReminderDaemon() {
    if (reminderDaemon) {
        clearInterval(reminderDaemon);
        reminderDaemon = null;
        console.log("NutriBMI Reminders background daemon deactivated.");
    }
}

// Scheduled check comparisons
function checkReminders() {
    const r = window.nutriState.reminders;
    if (!r.enabled) return;
    
    const now = Date.now();
    const todayStr = new Date().toISOString().split('T')[0];
    
    // 1. Water Intake Interval Check
    if (r.waterInterval > 0) {
        const intervalMs = r.waterInterval * 60 * 1000;
        
        if (!r.lastWaterReminder) {
            r.lastWaterReminder = now;
            window.saveRemindersToStorage();
        } else if (now - r.lastWaterReminder >= intervalMs) {
            sendNotification("💧 Hydration Time!", "It's time to drink 300ml of water! Keep your body refreshed and energetic.");
            r.lastWaterReminder = now;
            window.saveRemindersToStorage();
        }
    }
    
    // 2. Meal Time Scheduled Checks
    const dateObj = new Date();
    const hrs = String(dateObj.getHours()).padStart(2, '0');
    const mins = String(dateObj.getMinutes()).padStart(2, '0');
    const timeStr = `${hrs}:${mins}`; // e.g. "13:00"
    
    // Breakfast
    if (timeStr === r.breakfastTime && r.lastBreakfastDate !== todayStr) {
        sendNotification("🍳 Breakfast Reminder", "Time for a healthy morning breakfast to boost your energy levels!");
        r.lastBreakfastDate = todayStr;
        window.saveRemindersToStorage();
    }
    
    // Lunch
    if (timeStr === r.lunchTime && r.lastLunchDate !== todayStr) {
        sendNotification("🍱 Lunch Reminder", "Lunch time! Refuel with proper proteins and carbohydrates to power your afternoon.");
        r.lastLunchDate = todayStr;
        window.saveRemindersToStorage();
    }
    
    // Dinner
    if (timeStr === r.dinnerTime && r.lastDinnerDate !== todayStr) {
        sendNotification("🥗 Dinner Reminder", "Dinner time! Opt for a light, balanced meal to support overnight rest and muscle recovery.");
        r.lastDinnerDate = todayStr;
        window.saveRemindersToStorage();
    }
}
