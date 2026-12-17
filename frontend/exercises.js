/* ==========================================================================
   NutriBMI - Dynamic Personalized Fitness Catalog & Interactive Workout Timer
   Fetches workouts dynamically from backend DB & syncs completed calories
   ========================================================================== */

let workoutsDb = [];
const REST_GAP_SECONDS = 10;

// --- Module State ---
let currentActiveWorkout = null;
let currentStepIndex = 0;
let isRestInterval = false;
let timerSecondsRemaining = 0;
let timerIntervalId = null;
let isTimerRunning = false;
let activeFilter = 'all';

// --- Initialize Module ---
window.initExercises = async function () {
    setupFilters();
    await window.renderExercises();
};

// --- Setup Filter Controls ---
function setupFilters() {
    const filterBtns = document.querySelectorAll('.filter-btn[data-filter]');
    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            activeFilter = btn.getAttribute('data-filter');
            window.renderExercises();
        });
    });
}

// --- Render Workouts List Dynamically from Backend ---
window.renderExercises = async function () {
    const listContainer = document.getElementById('workout-list');
    if (!listContainer) return;

    listContainer.innerHTML = `<div style="padding: 20px; text-align: center; color: var(--text-muted);">Loading personalized workouts...</div>`;

    try {
        const data = await window.NutriAPI.getWorkouts(activeFilter);
        workoutsDb = data.workouts || [];
    } catch (err) {
        console.error('Failed to fetch workouts:', err);
        listContainer.innerHTML = `<div style="padding: 20px; text-align: center; color: #ef4444;">Unable to load workouts from server.</div>`;
        return;
    }

    if (workoutsDb.length === 0) {
        listContainer.innerHTML = `<div style="padding: 20px; text-align: center; color: var(--text-muted);">No workouts available for this filter.</div>`;
        return;
    }

    let html = '';
    const categoryBadgeClass = {
        cardio: 'badge-warning',
        strength: 'badge-under',
        core: 'badge-core',
        flex: 'badge-normal',
        mobility: 'badge-mobility'
    };

    workoutsDb.forEach(w => {
        const isSuggested = !!w.recommended;
        const suggestionBadge = isSuggested ? `<span class="badge badge-normal" style="font-size: 9px; padding: 3px 8px;">Recommended</span>` : '';
        const coverImg = w.image ? `<img src="${w.image}" alt="${w.name}" class="workout-card-image" loading="lazy" onerror="this.style.display='none'">` : '';
        const badgeCls = categoryBadgeClass[w.category] || 'badge-normal';
        const stepCount = Array.isArray(w.steps) ? w.steps.length : 0;
        html += `
            <div class="workout-card glass-card" onclick="activateWorkout('${w.id}')" style="cursor: pointer; ${isSuggested ? 'border-color: rgba(20, 184, 166, 0.45);' : ''}">
                ${coverImg}
                <div class="workout-card-body">
                    <div class="workout-card-header">
                        <span class="badge ${badgeCls}">${w.category}</span>
                        ${suggestionBadge}
                    </div>
                    <h4>${w.icon ? `${w.icon} ` : ''}${w.name}</h4>
                    <p class="workout-desc">${w.description}</p>
                    <div class="workout-meta">
                        <span><i data-lucide="clock"></i> ${w.duration} mins</span>
                        <span><i data-lucide="flame"></i> ${w.calories} kcal</span>
                        <span><i data-lucide="list-checks"></i> ${stepCount} steps</span>
                        <span><i data-lucide="shield"></i> ${w.difficulty}</span>
                    </div>
                </div>
            </div>
        `;
    });

    listContainer.innerHTML = html;
    if (window.lucide) lucide.createIcons();

    if (workoutsDb.length > 0 && !currentActiveWorkout) {
        window.activateWorkout(workoutsDb[0].id);
    }
};

// --- Activate Workout Routine ---
window.activateWorkout = function (workoutId) {
    const workout = workoutsDb.find(w => w.id === workoutId);
    if (!workout) return;

    resetWorkoutTimer();

    currentActiveWorkout = workout;
    currentStepIndex = 0;
    isRestInterval = false;

    const emptyEl = document.getElementById('workout-timer-empty');
    const activeEl = document.getElementById('workout-timer-active');
    if (emptyEl) emptyEl.style.display = 'none';
    if (activeEl) activeEl.style.display = 'block';

    if (window.innerWidth <= 1024) {
        const cardEl = document.getElementById('workout-timer-card');
        if (cardEl) cardEl.scrollIntoView({ behavior: 'smooth' });
    }

    syncWorkoutStep();
};

function syncWorkoutStep() {
    if (!currentActiveWorkout) return;

    const imgContainer = document.getElementById('workout-img-container');
    const restSecs = currentActiveWorkout.restGapSeconds || REST_GAP_SECONDS;

    if (isRestInterval) {
        const nextStep = currentActiveWorkout.steps[currentStepIndex + 1];
        document.getElementById('timer-tag').innerText = `🧘 REST ${restSecs}s`;
        document.getElementById('timer-tag').className = 'badge badge-warning';
        document.getElementById('timer-workout-name').innerText = currentActiveWorkout.name;

        imgContainer.innerHTML = `<div class="exercise-illustration" id="exercise-icon-graphic">🧘‍♂️</div>`;
        document.getElementById('timer-step-title').innerText = `Rest & Recover (${restSecs} Seconds)`;
        document.getElementById('timer-step-desc').innerText = `Next Exercise: ${nextStep ? nextStep.title : 'Finish Routine'}`;

        timerSecondsRemaining = restSecs;
        updateClockDisplay();
        updateProgressIndicator(100);

        speakNotification(`Rest ${restSecs} seconds. Get ready for ${nextStep ? nextStep.title : 'final set'}`);
        return;
    }

    const step = currentActiveWorkout.steps[currentStepIndex];

    document.getElementById('timer-tag').innerText = currentActiveWorkout.category.toUpperCase();
    document.getElementById('timer-tag').className = 'badge badge-normal';
    document.getElementById('timer-workout-name').innerText = currentActiveWorkout.name;

    const stepImage = step.image || currentActiveWorkout.image;
    if (stepImage) {
        imgContainer.innerHTML = `<img src="${stepImage}" alt="${step.title}" class="exercise-step-image" onerror="this.parentElement.innerHTML='<div class=\\'exercise-illustration\\'>${step.graphic || '💪'}</div>'">`;
    } else {
        imgContainer.innerHTML = `<div class="exercise-illustration" id="exercise-icon-graphic">${step.graphic || '💪'}</div>`;
    }

    document.getElementById('timer-step-title').innerText = `Step ${currentStepIndex + 1} of ${currentActiveWorkout.steps.length}: ${step.title}`;
    document.getElementById('timer-step-desc').innerText = step.desc;

    timerSecondsRemaining = step.duration;
    updateClockDisplay();
    updateProgressIndicator(100);

    speakNotification(`Starting ${step.title}`);
}

function updateClockDisplay() {
    const m = Math.floor(timerSecondsRemaining / 60).toString().padStart(2, '0');
    const s = (timerSecondsRemaining % 60).toString().padStart(2, '0');
    const clockEl = document.getElementById('countdown-time');
    if (clockEl) {
        clockEl.innerText = `${m}:${s}`;
    }
}

function updateProgressIndicator(percentage) {
    const barEl = document.getElementById('timer-indicator-bar');
    if (barEl) {
        barEl.style.width = `${Math.max(0, Math.min(100, percentage))}%`;
    }
}

// --- Timer Loop Logic ---
window.toggleWorkoutTimer = function () {
    if (!currentActiveWorkout) return;

    const playBtn = document.getElementById('btn-timer-play');
    const restSecs = currentActiveWorkout.restGapSeconds || REST_GAP_SECONDS;

    if (isTimerRunning) {
        clearInterval(timerIntervalId);
        isTimerRunning = false;
        if (playBtn) playBtn.innerHTML = '<i data-lucide="play"></i>';
        if (window.lucide) lucide.createIcons();
    } else {
        isTimerRunning = true;
        if (playBtn) playBtn.innerHTML = '<i data-lucide="pause"></i>';
        if (window.lucide) lucide.createIcons();

        const totalDuration = isRestInterval
            ? restSecs
            : currentActiveWorkout.steps[currentStepIndex].duration;

        timerIntervalId = setInterval(() => {
            timerSecondsRemaining--;
            updateClockDisplay();

            const progressPct = (timerSecondsRemaining / totalDuration) * 100;
            updateProgressIndicator(progressPct);

            if (timerSecondsRemaining <= 0) {
                clearInterval(timerIntervalId);
                isTimerRunning = false;

                playStepCompletionAlert();

                if (isRestInterval) {
                    isRestInterval = false;
                    currentStepIndex++;
                    syncWorkoutStep();
                    window.toggleWorkoutTimer();
                } else if (currentStepIndex < currentActiveWorkout.steps.length - 1) {
                    isRestInterval = true;
                    syncWorkoutStep();
                    window.toggleWorkoutTimer();
                } else {
                    completeWorkoutRoutine();
                }
            }
        }, 1000);
    }
};

window.nextWorkoutStep = function () {
    if (!currentActiveWorkout) return;

    clearInterval(timerIntervalId);
    isTimerRunning = false;
    const playBtn = document.getElementById('btn-timer-play');
    if (playBtn) playBtn.innerHTML = '<i data-lucide="play"></i>';
    if (window.lucide) lucide.createIcons();

    if (isRestInterval) {
        isRestInterval = false;
        currentStepIndex++;
    } else if (currentStepIndex < currentActiveWorkout.steps.length - 1) {
        currentStepIndex++;
    } else {
        completeWorkoutRoutine();
        return;
    }
    syncWorkoutStep();
};

window.prevWorkoutStep = function () {
    if (!currentActiveWorkout) return;

    clearInterval(timerIntervalId);
    isTimerRunning = false;
    const playBtn = document.getElementById('btn-timer-play');
    if (playBtn) playBtn.innerHTML = '<i data-lucide="play"></i>';
    if (window.lucide) lucide.createIcons();

    isRestInterval = false;
    if (currentStepIndex > 0) {
        currentStepIndex--;
    }
    syncWorkoutStep();
};

function resetWorkoutTimer() {
    clearInterval(timerIntervalId);
    isTimerRunning = false;
    currentActiveWorkout = null;
    currentStepIndex = 0;
    isRestInterval = false;

    const playBtn = document.getElementById('btn-timer-play');
    if (playBtn) {
        playBtn.innerHTML = '<i data-lucide="play"></i>';
        if (window.lucide) lucide.createIcons();
    }
}

async function completeWorkoutRoutine() {
    const workoutId = currentActiveWorkout ? currentActiveWorkout.id : null;
    const workoutName = currentActiveWorkout ? currentActiveWorkout.name : 'Workout';
    const calBurned = currentActiveWorkout ? currentActiveWorkout.calories : 0;

    speakNotification(`Workout complete! Great job! You burned ${calBurned} calories.`);

    try {
        const res = await window.NutriAPI.completeWorkout(workoutId, calBurned);
        if (window.nutriState && res.dailyCalories !== undefined) {
            window.nutriState.dailyCalories = res.dailyCalories;
            if (window.updateDashboard) window.updateDashboard();
            if (window.updateTodayCalorieLog) await window.updateTodayCalorieLog(window.nutriState.dailyCalories);
        }
    } catch (err) {
        console.error('Failed syncing completed workout:', err);
    }

    alert(`🎉 Workout Complete!\n\nCongratulations! You finished the "${workoutName}" routine and burned an estimated ${calBurned} kcal!`);

    resetWorkoutTimer();

    const emptyEl = document.getElementById('workout-timer-empty');
    const activeEl = document.getElementById('workout-timer-active');
    if (emptyEl) emptyEl.style.display = 'block';
    if (activeEl) activeEl.style.display = 'none';
}

function playStepCompletionAlert() {
    try {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();

        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(880, audioCtx.currentTime);
        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);

        gainNode.gain.setValueAtTime(0.2, audioCtx.currentTime);
        oscillator.start();
        oscillator.stop(audioCtx.currentTime + 0.25);
    } catch (e) {
        console.log('Audio Context unavailable');
    }
}

function speakNotification(text) {
    if ('speechSynthesis' in window) {
        try {
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.rate = 1.0;
            utterance.pitch = 1.0;
            window.speechSynthesis.speak(utterance);
        } catch (e) {
            console.log('Speech synthesis error:', e);
        }
    }
}
