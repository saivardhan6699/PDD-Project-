/* ==========================================================================
   NutriBMI - BMI Calculator & Stat Module
   Form bindings, Metric/Imperial converters, BMR & TDEE formulas, Gauge renderer
   ========================================================================== */

// --- Module Initialization ---
window.initBmiCalc = function() {
    window.syncBmiSlidersWithState();
    window.calculateBMI();
};

// --- Sync state with form inputs ---
window.syncBmiSlidersWithState = function() {
    const p = window.nutriState.profile;
    
    // Toggle correct active button
    if (window.nutriState.units === 'metric') {
        document.getElementById('unit-metric').classList.add('active');
        document.getElementById('unit-imperial').classList.remove('active');
        
        // Setup slider bounds for Metric
        setupSliderBounds('height-range', 100, 220, p.height);
        setupSliderBounds('weight-range', 30, 150, p.weight);
    } else {
        document.getElementById('unit-metric').classList.remove('active');
        document.getElementById('unit-imperial').classList.add('active');
        
        // Convert internal metric values to imperial for sliders
        const heightInches = Math.round(p.height / 2.54);
        const weightLbs = Math.round(p.weight * 2.20462);
        
        setupSliderBounds('height-range', 40, 90, heightInches);
        setupSliderBounds('weight-range', 65, 330, weightLbs);
    }
    
    // Set age slider
    document.getElementById('age-range').value = p.age;
    
    // Select gender radio
    const genderRadios = document.querySelectorAll('input[name="gender"]');
    genderRadios.forEach(radio => {
        if (radio.value === p.gender) {
            radio.checked = true;
        }
    });

    const activityEl = document.getElementById('activity-level');
    if (activityEl && p.activityLevel) {
        activityEl.value = p.activityLevel;
    }

    updateSliderDisplays();
};

function setupSliderBounds(id, min, max, val) {
    const slider = document.getElementById(id);
    slider.min = min;
    slider.max = max;
    slider.value = val;
}

// --- Toggle Unit System ---
window.setUnits = function(unitSystem) {
    if (window.nutriState.units === unitSystem) return;
    
    window.nutriState.units = unitSystem;
    
    // Visual indicators and sliders sync
    window.syncBmiSlidersWithState();
    
    // Recalculate BMI and BMR
    window.calculateBMI();
    
    // Sync dashboard displays (weight unit swaps)
    window.updateDashboard();
};

// --- Dynamic Slider Values Displays ---
function updateSliderDisplays() {
    const unit = window.nutriState.units;
    const heightVal = document.getElementById('height-range').value;
    const weightVal = document.getElementById('weight-range').value;
    const ageVal = document.getElementById('age-range').value;
    
    if (unit === 'metric') {
        document.getElementById('height-val').innerText = `${heightVal} cm`;
        document.getElementById('weight-val').innerText = `${weightVal} kg`;
        
        // Update labels/marks beneath
        document.querySelector('#height-range + .slider-marks').innerHTML = '<span>100 cm</span><span>160 cm</span><span>220 cm</span>';
        document.querySelector('#weight-range + .slider-marks').innerHTML = '<span>30 kg</span><span>90 kg</span><span>150 kg</span>';
    } else {
        const ft = Math.floor(heightVal / 12);
        const inch = heightVal % 12;
        document.getElementById('height-val').innerText = `${ft}'${inch}"`;
        document.getElementById('weight-val').innerText = `${weightVal} lbs`;
        
        document.querySelector('#height-range + .slider-marks').innerHTML = '<span>3\'4" (40")</span><span>5\'5" (65")</span><span>7\'6" (90")</span>';
        document.querySelector('#weight-range + .slider-marks').innerHTML = '<span>65 lbs</span><span>190 lbs</span><span>330 lbs</span>';
    }
    
    document.getElementById('age-val').innerText = `${ageVal} yrs`;
}

// --- Slider Input Changes ---
window.updateBmiInputs = function() {
    updateSliderDisplays();
    
    // Push updates into the global state internally
    const heightVal = parseFloat(document.getElementById('height-range').value);
    const weightVal = parseFloat(document.getElementById('weight-range').value);
    const ageVal = parseInt(document.getElementById('age-range').value);
    const genderVal = document.querySelector('input[name="gender"]:checked').value;
    
    if (window.nutriState.units === 'metric') {
        window.nutriState.profile.height = heightVal;
        window.nutriState.profile.weight = weightVal;
    } else {
        // Convert slider imperial to standard internal metric
        window.nutriState.profile.height = parseFloat((heightVal * 2.54).toFixed(1));
        window.nutriState.profile.weight = parseFloat((weightVal / 2.20462).toFixed(1));
    }
    
    window.nutriState.profile.age = ageVal;
    window.nutriState.profile.gender = genderVal;
    
    // Auto re-calculate BMI values real-time
    window.calculateBMI();
};

// --- BMI Formula & Output Processing ---
window.calculateBMI = function() {
    const p = window.nutriState.profile;
    const activityLevel = document.getElementById('activity-level').value;
    p.activityLevel = activityLevel;
    
    // 1. BMI Calculation
    const heightM = p.height / 100;
    const bmi = parseFloat((p.weight / (heightM * heightM)).toFixed(1));
    
    if (isNaN(bmi) || bmi <= 0) return;
    
    // 2. Classify Category and details
    let category = 'Normal';
    let minWeight = 18.5 * (heightM * heightM);
    let maxWeight = 24.9 * (heightM * heightM);
    let analysisMsg = '';
    
    if (bmi < 18.5) {
        category = 'Underweight';
        analysisMsg = 'Your Body Mass Index score lies below the recommended healthy boundary. Increasing calorie intake with high-density proteins and integrating low-impact strength training can help build skeletal muscles safely.';
    } else if (bmi >= 18.5 && bmi < 24.9) {
        category = 'Normal';
        analysisMsg = 'Excellent! Your Body Mass Index is sitting in a perfectly balanced healthy range. Continue your active lifestyle, stay well hydrated, and focus on clean nutrition to maintain this status.';
    } else if (bmi >= 25 && bmi < 29.9) {
        category = 'Overweight';
        analysisMsg = 'Your Body Mass Index indicates you are slightly above standard weights. Focus on reducing simple carbohydrates, scaling physical cardiovascular activity to 150 minutes/week, and tracking water.';
    } else {
        category = 'Obese';
        analysisMsg = 'Your Body Mass Index falls in the obese zone, elevating potential cardiovascular stress factors. We highly recommend consulting a physician, developing a low-calorie high-fiber meal chart, and carrying out light daily walking.';
    }
    
    // 3. Render Circular SVG Speedometer Gauge
    animateBmiGauge(bmi);
    
    // 4. BMR / Calorie Metabolism Calculation (Harris-Benedict Formula)
    let bmr = 0;
    if (p.gender === 'male') {
        bmr = 88.362 + (13.397 * p.weight) + (4.799 * p.height) - (5.677 * p.age);
    } else {
        bmr = 447.593 + (9.247 * p.weight) + (3.098 * p.height) - (4.330 * p.age);
    }
    bmr = Math.round(bmr);
    
    // 5. Total Daily Energy Expenditure (TDEE) multipliers
    const multipliers = {
        sedentary: 1.2,
        light: 1.375,
        moderate: 1.55,
        active: 1.725,
        extra: 1.9
    };
    const tdee = Math.round(bmr * (multipliers[activityLevel] || 1.375));
    
    // 6. Update HTML displays
    document.getElementById('gauge-bmi-text').innerText = bmi;
    document.getElementById('gauge-status-text').innerText = category;
    
    // Format Weight Ranges according to active system
    if (window.nutriState.units === 'metric') {
        document.getElementById('ideal-weight-range').innerText = `${minWeight.toFixed(1)} kg - ${maxWeight.toFixed(1)} kg`;
    } else {
        const minLbs = (minWeight * 2.20462).toFixed(1);
        const maxLbs = (maxWeight * 2.20462).toFixed(1);
        document.getElementById('ideal-weight-range').innerText = `${minLbs} lbs - ${maxLbs} lbs`;
    }
    
    document.getElementById('bmr-text').innerText = `${bmr.toLocaleString()} kcal`;
    document.getElementById('tdee-text').innerText = `${tdee.toLocaleString()} kcal`;
    
    const analysisElement = document.getElementById('bmi-analysis-msg');
    analysisElement.innerText = analysisMsg;
    
    // Color-code the analysis border matching state
    if (category === 'Underweight') analysisElement.style.borderLeftColor = '#6366f1';
    else if (category === 'Normal') analysisElement.style.borderLeftColor = '#14b8a6';
    else analysisElement.style.borderLeftColor = '#ec4899';
    
    // Sync newly calculated goals into state tallies
    window.nutriState.dailyCalorieGoal = tdee;
    window.nutriState.dailyWaterGoal = Math.round(p.weight * 35);
    
    // Live update nutrition dashboard and tips when weight changes
    if (window.renderTips) {
        window.renderTips();
    }
};

// --- SVG Gauge Animation ---
function animateBmiGauge(bmi) {
    const gaugeProgress = document.getElementById('gauge-progress');
    if (!gaugeProgress) return;
    
    // Map BMI from 15 to 40 on a gauge. Standard full circle circumference (C) is 2 * PI * 90 = 565.48.
    // However, our gauge has stroke-dasharray="424". Let's map BMI values.
    // 15 = 0% progress (full dashoffset = 424)
    // 40 = 100% progress (dashoffset = 0)
    const minBmi = 15;
    const maxBmi = 38;
    const percentage = Math.min(Math.max((bmi - minBmi) / (maxBmi - minBmi), 0), 1);
    
    // Map percentage to target dashoffset: a stylish progress bar moving backwards
    const strokeDash = 424; // matches HTML
    const targetOffset = Math.round(strokeDash * (1 - percentage));
    
    // Add smooth animation delay
    gaugeProgress.style.transition = 'stroke-dashoffset 0.8s cubic-bezier(0.4, 0, 0.2, 1)';
    gaugeProgress.style.strokeDashoffset = targetOffset;
}

// --- Save Assessment log ---
window.saveBmiResult = function() {
    const p = window.nutriState.profile;
    const today = new Date().toISOString().split('T')[0];
    
    // Calculate BMI score
    const heightM = p.height / 100;
    const bmi = parseFloat((p.weight / (heightM * heightM)).toFixed(1));
    
    // Package log details
    const newLog = {
        date: today,
        weight: p.weight,
        water: window.nutriState.dailyWater,
        calories: window.nutriState.dailyCalories,
        notes: `BMI calculated: ${bmi}. Age: ${p.age}. System settings assessment saved.`
    };
    
    if (window.addLogToTracker) {
        window.addLogToTracker(newLog);
        alert('Assessment metrics successfully saved to health logs!');
        
        // Sync Dashboard
        window.updateDashboard();
    } else {
        alert('Tracker module not initialized. Failed to save.');
    }
};
