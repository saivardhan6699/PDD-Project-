/* ==========================================================================
   NutriBMI - AI Food Scanner Script
   Manages camera streaming, snapshots, file uploads, and scanning logs
   ========================================================================== */

let localStream = null;
let capturedImageBase64 = null;
let scannerActiveMeal = null; // Stores results returned from API

// --- Bootstrapping when Tab loads ---
window.startCameraStream = startCameraStream;
window.stopCameraStream = stopCameraStream;

// --- Camera Viewfinder Streams ---
async function startCameraStream() {
    const video = document.getElementById('camera-stream');
    const uploader = document.getElementById('fallback-uploader-box');
    
    if (!video) return;
    
    // Stop any existing stream
    stopCameraStream();
    
    // Reset view buttons & canvas
    resetCamera();
    
    try {
        const stream = await navigator.mediaDevices.getUserMedia({
            video: {
                facingMode: 'environment',
                width: { ideal: 640 },
                height: { ideal: 480 }
            },
            audio: false
        });
        
        localStream = stream;
        video.srcObject = stream;
        video.style.display = 'block';
        uploader.style.display = 'none';
        
        console.log('Camera streaming started successfully.');
    } catch (err) {
        console.warn('Camera access denied or unavailable. Fallback to uploader box.', err);
        video.style.display = 'none';
        uploader.style.display = 'flex';
        
        // Listen for file changes on fallback uploader
        initFallbackFileInput();
    }
}

function stopCameraStream() {
    if (localStream) {
        localStream.getTracks().forEach(track => track.stop());
        localStream = null;
    }
}

// --- Snapshot Capture & File Hooks ---
window.takeSnapshot = function() {
    const video = document.getElementById('camera-stream');
    const canvas = document.getElementById('photo-canvas');
    
    if (!video || !canvas || !localStream) return;
    
    const context = canvas.getContext('2d');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    
    // Draw current video frame onto canvas
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    
    // Extract base64 image representation
    capturedImageBase64 = canvas.toDataURL('image/jpeg');
    
    // UI Swaps
    video.style.display = 'none';
    canvas.style.display = 'block';
    
    document.getElementById('btn-camera-capture').style.display = 'none';
    document.getElementById('btn-camera-scan').disabled = false;
    document.getElementById('btn-camera-reset').style.display = 'inline-flex';
};

window.resetCamera = function() {
    const video = document.getElementById('camera-stream');
    const canvas = document.getElementById('photo-canvas');
    
    if (video) video.style.display = localStream ? 'block' : 'none';
    if (canvas) canvas.style.display = 'none';
    
    capturedImageBase64 = null;
    scannerActiveMeal = null;
    
    // Buttons reset
    document.getElementById('btn-camera-capture').style.display = 'inline-flex';
    document.getElementById('btn-camera-scan').disabled = true;
    document.getElementById('btn-camera-reset').style.display = 'none';
    
    // Results reset
    document.getElementById('results-empty-state').style.display = 'flex';
    document.getElementById('results-active-data').style.display = 'none';
    
    // Stop scanning laser
    document.getElementById('scanner-laser-bar').classList.remove('active');
    
    const inputWeight = document.getElementById('food-scan-weight');
    if (inputWeight) inputWeight.value = '';
};

// --- Fallback File Uploader Helpers ---
function initFallbackFileInput() {
    const fileInput = document.getElementById('fallback-file-input');
    if (!fileInput) return;
    
    fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = function(event) {
            const canvas = document.getElementById('photo-canvas');
            const img = new Image();
            
            img.onload = function() {
                const context = canvas.getContext('2d');
                canvas.width = 640;
                canvas.height = 480;
                
                // Draw local uploaded image fitted to canvas
                context.drawImage(img, 0, 0, 640, 480);
                capturedImageBase64 = event.target.result;
                
                // Show canvas, enable buttons
                canvas.style.display = 'block';
                document.getElementById('btn-camera-capture').style.display = 'none';
                document.getElementById('btn-camera-scan').disabled = false;
                document.getElementById('btn-camera-reset').style.display = 'inline-flex';
            };
            img.src = event.target.result;
        };
        reader.readAsDataURL(file);
    });
}

window.triggerFileInput = function() {
    const fileInput = document.getElementById('fallback-file-input');
    if (fileInput) fileInput.click();
};

// --- AI Scanning Loop ---
window.scanCapturedMeal = async function() {
    const weightInput = document.getElementById('food-scan-weight');
    const weight = parseInt(weightInput.value);
    
    if (isNaN(weight) || weight <= 0) {
        alert('Please enter a valid estimated weight in grams first.');
        weightInput.focus();
        return;
    }
    
    const scannedFoodTypeInput = document.querySelector('input[name="scanned-food-type"]:checked');
    const foodType = scannedFoodTypeInput ? scannedFoodTypeInput.value : 'chicken';
    
    // 1. Start laser scanning line animation
    const laser = document.getElementById('scanner-laser-bar');
    laser.classList.add('active');
    
    // Disable controls during scanning
    document.getElementById('btn-camera-scan').disabled = true;
    document.getElementById('btn-camera-reset').disabled = true;
    weightInput.disabled = true;
    
    try {
        // 2. Query XAMPP Server endpoint `/api/food/analyze`
        const res = await window.NutriAPI.fetch('/api/food/analyze', {
            method: 'POST',
            body: JSON.stringify({
                weight: weight,
                foodType: foodType,
                image: capturedImageBase64 || 'mock_meal_image_placeholder'
            })
        });
        
        if (!res.ok) {
            throw new Error('Server analysis error.');
        }
        
        const data = await res.json();
        
        // Introduce artificial timeout for cooler premium scanner scanning delay!
        setTimeout(() => {
            // 3. Display Results Card
            renderScanResults(data);
            
            // Re-enable controls
            document.getElementById('btn-camera-reset').disabled = false;
            weightInput.disabled = false;
            laser.classList.remove('active');
        }, 1800);
        
    } catch (err) {
        console.error('Scan error:', err);
        alert('Failed to analyze food. Make sure your server is running on XAMPP and connected.');
        
        // Re-enable controls
        document.getElementById('btn-camera-scan').disabled = false;
        document.getElementById('btn-camera-reset').disabled = false;
        weightInput.disabled = false;
        laser.classList.remove('active');
    }
};

function renderScanResults(mealData) {
    scannerActiveMeal = mealData;
    
    // UI toggles
    document.getElementById('results-empty-state').style.display = 'none';
    document.getElementById('results-active-data').style.display = 'block';
    
    // Set parameters
    document.getElementById('scan-food-name').innerText = mealData.name;
    document.getElementById('scan-health-grade').innerText = mealData.grade;
    document.getElementById('scan-total-calories').innerText = mealData.calories;
    document.getElementById('scan-nutrition-tip').innerText = mealData.tip;
    
    // Set macro text labels
    document.getElementById('scan-macro-protein').innerText = `${mealData.protein} g`;
    document.getElementById('scan-macro-carbs').innerText = `${mealData.carbs} g`;
    document.getElementById('scan-macro-fats').innerText = `${mealData.fats} g`;
    
    // Animate progress bars
    const maxProtein = 50; // Mock scaling thresholds
    const maxCarbs = 100;
    const maxFats = 40;
    
    const pctProtein = Math.min((mealData.protein / maxProtein) * 100, 100);
    const pctCarbs = Math.min((mealData.carbs / maxCarbs) * 100, 100);
    const pctFats = Math.min((mealData.fats / maxFats) * 100, 100);
    
    document.getElementById('scan-bar-protein').style.width = `${pctProtein}%`;
    document.getElementById('scan-bar-carbs').style.width = `${pctCarbs}%`;
    document.getElementById('scan-bar-fats').style.width = `${pctFats}%`;
}

// --- Sync to dashboard daily trackers ---
window.logScannedCaloriesToDaily = async function() {
    if (!scannerActiveMeal) return;
    
    try {
        // Add to global state
        window.nutriState.dailyCalories += scannerActiveMeal.calories;
        
        // Sync API
        if (window.NutriAPI && window.NutriAPI.saveDailyState) {
            await window.NutriAPI.saveDailyState();
            
            // Sync database tracking log rows automatically
            if (window.updateTodayCalorieLog) {
                window.updateTodayCalorieLog(window.nutriState.dailyCalories);
            }
            
            // Refresh main dashboard
            window.updateDashboard();
            
            alert(`Logged ${scannerActiveMeal.calories} kcal of "${scannerActiveMeal.name}" into your Daily Calories total!`);
            
            // Reset view back to viewfinder stream
            resetCamera();
        } else {
            alert('Core API module offline. Failed to log.');
        }
    } catch (err) {
        console.error('Error logging scanned calories:', err);
        alert('Failed to sync logged calories to database.');
    }
};
