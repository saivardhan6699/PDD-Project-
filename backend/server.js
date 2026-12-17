require('dotenv').config({ path: require('path').join(__dirname, '.env') });
const express = require('express');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 8082;
const JWT_SECRET = process.env.JWT_SECRET || 'nutribmi-dev-secret-change-in-production';
const SALT_ROUNDS = 10;
const REST_GAP_SECONDS = 10;

const ACTIVITY_MULTIPLIERS = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    active: 1.725,
    extra: 1.9
};

const WORKOUT_MET_VALUES = {
    cardio: 8.0,
    strength: 6.0,
    core: 5.5,
    flex: 3.5,
    mobility: 3.0
};

function computeWorkoutCalories(workout, weightKg) {
    const steps = Array.isArray(workout.steps) ? workout.steps : [];
    const totalStepSecs = steps.reduce((acc, s) => acc + (Number(s.duration) || 0), 0);
    const totalRestSecs = Math.max(0, steps.length - 1) * REST_GAP_SECONDS;
    const totalSecs = totalStepSecs + totalRestSecs;
    const duration = Math.round(totalSecs / 60);
    const met = WORKOUT_MET_VALUES[workout.category] || 5.0;
    const calories = Math.round((met * 3.5 * weightKg / 200) * (totalSecs / 60));
    return { duration, calories };
}

app.use(express.json({ limit: '10mb' }));

// Enable CORS for frontend dev server & mobile clients
app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization, Bypass-Tunnel-Reminder');
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
});

function authMiddleware(req, res, next) {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Authentication required' });
    }
    try {
        const token = header.slice(7);
        req.user = jwt.verify(token, JWT_SECRET);
        req.user.id = Number(req.user.id);
        next();
    } catch {
        return res.status(401).json({ error: 'Invalid or expired token' });
    }
}

function adminMiddleware(req, res, next) {
    authMiddleware(req, res, () => {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Admin privileges required' });
        }
        next();
    });
}

function computeProfileMetrics(profile) {
    const weight = Number(profile.weight) || 0;
    const height = Number(profile.height) || 0;
    const age = Number(profile.age) || 25;
    const gender = profile.gender || 'male';
    const activityLevel = profile.activity_level || profile.activityLevel || 'light';
    const multiplier = ACTIVITY_MULTIPLIERS[activityLevel] || 1.375;

    if (weight <= 0 || height <= 0) {
        return {
            bmi: null,
            bmiCategory: 'Unset',
            bmr: 0,
            tdee: 0,
            dailyCalorieGoal: 0,
            dailyWaterGoal: 0,
            idealWeightMin: 0,
            idealWeightMax: 0
        };
    }

    const heightM = height / 100;
    const bmi = parseFloat((weight / (heightM * heightM)).toFixed(1));
    let bmiCategory = 'Normal';
    if (bmi < 18.5) bmiCategory = 'Underweight';
    else if (bmi >= 25 && bmi < 30) bmiCategory = 'Overweight';
    else if (bmi >= 30) bmiCategory = 'Obese';

    const bmrRaw = gender === 'male'
        ? 88.362 + (13.397 * weight) + (4.799 * height) - (5.677 * age)
        : 447.593 + (9.247 * weight) + (3.098 * height) - (4.330 * age);

    const bmr = Math.round(bmrRaw);
    const tdee = Math.round(bmrRaw * multiplier);
    const dailyWaterGoal = Math.round(weight * 35);

    return {
        bmi,
        bmiCategory,
        bmr,
        tdee,
        dailyCalorieGoal: tdee,
        dailyWaterGoal,
        idealWeightMin: parseFloat((18.5 * heightM * heightM).toFixed(1)),
        idealWeightMax: parseFloat((24.9 * heightM * heightM).toFixed(1))
    };
}

function recalculateGoals(profile) {
    const metrics = computeProfileMetrics(profile);
    profile.daily_calorie_goal = metrics.dailyCalorieGoal;
    profile.daily_water_goal = metrics.dailyWaterGoal;
    return profile;
}

function formatProfileResponse(user, profile, daily) {
    const metrics = computeProfileMetrics(profile);
    return {
        profile: {
            gender: profile.gender,
            age: profile.age,
            height: profile.height,
            weight: profile.weight,
            activityLevel: profile.activity_level || 'light'
        },
        units: profile.units || 'metric',
        theme: profile.theme || 'dark',
        lang: profile.lang || 'en',
        reminders: profile.reminders || db.DEFAULT_REMINDERS,
        dailyWaterGoal: metrics.dailyWaterGoal || profile.daily_water_goal,
        dailyCalorieGoal: metrics.dailyCalorieGoal || profile.daily_calorie_goal,
        dailyWater: daily?.water ?? 0,
        dailyCalories: daily?.calories ?? 0,
        metrics,
        name: user.name
    };
}

// --- Health Check Endpoint ---
app.get('/api/health', async (req, res) => {
    try {
        const records = await db.getAllDatabaseRecords();
        res.json({ ok: true, db: records.activeDbType || 'connected' });
    } catch (err) {
        res.status(500).json({ ok: false, error: err.message });
    }
});

// --- Auth routes ---
app.post('/api/auth/register', async (req, res) => {
    try {
        const { email, password, name, phone } = req.body;
        if (!email || !password || !name) {
            return res.status(400).json({ error: 'Full name, email, and password are required' });
        }

        const normalizedEmail = email.trim().toLowerCase();
        if (!normalizedEmail.endsWith('@gmail.com')) {
            return res.status(400).json({ error: 'Email address must end strictly with @gmail.com (e.g. name@gmail.com)' });
        }

        const userPhone = (phone || '').trim();
        if (!/^[0-9]{10}$/.test(userPhone)) {
            return res.status(400).json({ error: 'Mobile phone number must consist of exactly 10 digits' });
        }

        if (password.length < 6) {
            return res.status(400).json({ error: 'Password must consist of at least 6 digits/characters' });
        }

        const existing = await db.findUserByEmail(normalizedEmail);
        if (existing) {
            return res.status(409).json({ error: 'An account with this email address already exists' });
        }

        const passwordHash = bcrypt.hashSync(password, SALT_ROUNDS);
        const user = await db.createUser(normalizedEmail, passwordHash, name.trim(), userPhone, 'user');
        await db.ensureProfile(user.id);

        const token = jwt.sign({ id: user.id, email: normalizedEmail, role: 'user' }, JWT_SECRET, { expiresIn: '7d' });
        res.status(201).json({
            token,
            user: { id: user.id, email: user.email, name: user.name, phone: user.phone, role: 'user' }
        });
    } catch (err) {
        console.error('Register error:', err);
        res.status(500).json({ error: 'Server error during registration' });
    }
});

app.post('/api/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password are required' });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const user = await db.findUserByEmail(normalizedEmail);
        if (!user || !bcrypt.compareSync(password, user.password_hash)) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }
        if (user.role === 'admin') {
            return res.status(403).json({ error: 'Admin accounts must sign in through the dedicated Admin Portal' });
        }

        await db.ensureProfile(user.id);
        const token = jwt.sign({ id: user.id, email: user.email, role: 'user' }, JWT_SECRET, { expiresIn: '7d' });
        res.json({
            token,
            user: { id: user.id, email: user.email, name: user.name, role: 'user' }
        });
    } catch (err) {
        console.error('Login error:', err);
        res.status(500).json({ error: 'Server error during login' });
    }
});

app.get('/api/auth/me', authMiddleware, async (req, res) => {
    const user = await db.findUserById(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ user: { id: user.id, email: user.email, name: user.name } });
});

// --- Profile & app state ---
app.get('/api/profile', authMiddleware, async (req, res) => {
    try {
        const user = await db.findUserById(req.user.id);
        if (!user) return res.status(404).json({ error: 'User not found' });

        const profile = await db.ensureProfile(req.user.id);
        const today = new Date().toISOString().split('T')[0];
        const daily = await db.getDailyState(req.user.id, today);

        res.json(formatProfileResponse(user, profile, daily));
    } catch (err) {
        console.error('Profile load error:', err);
        res.status(500).json({ error: 'Failed to load profile' });
    }
});

app.put('/api/profile', authMiddleware, async (req, res) => {
    try {
        const { name, gender, age, height, weight, units, activityLevel, theme, lang, reminders } = req.body;
        if (name) await db.updateUserName(req.user.id, name.trim());

        const current = await db.ensureProfile(req.user.id);
        const nextFields = {
            gender: gender ?? current.gender,
            age: age !== undefined ? Number(age) : current.age,
            height: height !== undefined ? Number(height) : current.height,
            weight: weight !== undefined ? Number(weight) : current.weight,
            units: units ?? current.units,
            activity_level: activityLevel ?? current.activity_level ?? 'light',
            theme: theme ?? current.theme ?? 'dark',
            lang: lang ?? current.lang ?? 'en',
            reminders: reminders ?? current.reminders ?? db.DEFAULT_REMINDERS
        };

        recalculateGoals(nextFields);
        const updated = await db.updateProfile(req.user.id, nextFields);
        const user = await db.findUserById(req.user.id);
        const today = new Date().toISOString().split('T')[0];
        const daily = await db.getDailyState(req.user.id, today);

        res.json(formatProfileResponse(user, updated, daily));
    } catch (err) {
        console.error('Profile save error:', err);
        res.status(500).json({ error: 'Failed to save profile' });
    }
});

app.put('/api/daily', authMiddleware, async (req, res) => {
    try {
        const { water, calories } = req.body;
        const today = new Date().toISOString().split('T')[0];
        const existing = await db.getDailyState(req.user.id, today);
        const nextWater = water !== undefined ? Number(water) : (existing?.water ?? 0);
        const nextCalories = calories !== undefined ? Number(calories) : (existing?.calories ?? 0);
        await db.setDailyState(req.user.id, today, nextWater, nextCalories);
        res.json({ ok: true, daily: { water: nextWater, calories: nextCalories } });
    } catch (err) {
        console.error('Daily state error:', err);
        res.status(500).json({ error: 'Failed to save daily state' });
    }
});

// --- Health logs ---
app.get('/api/logs', authMiddleware, async (req, res) => {
    try {
        const logs = await db.getLogs(req.user.id);
        res.json({ logs });
    } catch (err) {
        console.error('Fetch logs error:', err);
        res.status(500).json({ error: 'Failed to fetch logs' });
    }
});

app.post('/api/logs', authMiddleware, async (req, res) => {
    try {
        const { date, weight, water, calories, notes } = req.body;
        if (!date || weight == null) {
            return res.status(400).json({ error: 'Date and weight are required' });
        }
        const saved = await db.upsertLog(req.user.id, { date, weight, water, calories, notes });
        res.json({ ok: true, log: saved });
    } catch (err) {
        console.error('Log save error:', err);
        res.status(500).json({ error: 'Failed to save log' });
    }
});

app.delete('/api/logs/:date', authMiddleware, async (req, res) => {
    try {
        await db.deleteLog(req.user.id, req.params.date);
        res.json({ ok: true });
    } catch (err) {
        console.error('Log delete error:', err);
        res.status(500).json({ error: 'Failed to delete log' });
    }
});

app.delete('/api/logs', authMiddleware, async (req, res) => {
    try {
        await db.clearLogs(req.user.id);
        res.json({ ok: true });
    } catch (err) {
        console.error('Logs clear error:', err);
        res.status(500).json({ error: 'Failed to clear logs' });
    }
});

// --- Dynamic Workouts API ---
app.get('/api/workouts', authMiddleware, async (req, res) => {
    try {
        const profile = await db.ensureProfile(req.user.id);
        const metrics = computeProfileMetrics(profile);
        const weightKg = (profile.weight && profile.weight > 0) ? profile.weight : 70;
        const bmiVal = metrics.bmi || 22.5;

        let suggestedCategory = 'all';
        if (bmiVal < 18.5) suggestedCategory = 'strength';
        else if (bmiVal >= 25) suggestedCategory = 'cardio';

        const categoryFilter = req.query.category;
        const workoutsRaw = await db.getWorkouts();

        const enriched = workoutsRaw
            .filter(w => !categoryFilter || categoryFilter === 'all' || w.category === categoryFilter)
            .map(w => {
                const { duration, calories } = computeWorkoutCalories(w, weightKg);
                return {
                    ...w,
                    duration,
                    calories,
                    restGapSeconds: REST_GAP_SECONDS,
                    recommended: w.category === suggestedCategory
                };
            });

        res.json({ workouts: enriched, suggestedCategory });
    } catch (err) {
        console.error('Workouts load error:', err);
        res.status(500).json({ error: 'Failed to load workouts' });
    }
});

app.post('/api/workouts', authMiddleware, async (req, res) => {
    try {
        const { name, category, difficulty, description, steps, icon, image } = req.body;
        if (!name || !category || !Array.isArray(steps) || steps.length === 0) {
            return res.status(400).json({ error: 'Name, category, and at least one step are required' });
        }
        const workout = await db.createWorkout({
            id: `custom-${Date.now()}`,
            name: name.trim(),
            category: category.trim().toLowerCase(),
            difficulty: difficulty || 'Medium',
            icon: icon || '💪',
            image: image || 'images/power_sculpt.png',
            description: description || '',
            steps
        });
        res.status(201).json({ workout });
    } catch (err) {
        console.error('Workout create error:', err);
        res.status(500).json({ error: 'Failed to create workout' });
    }
});

app.delete('/api/workouts/:id', authMiddleware, async (req, res) => {
    try {
        await db.deleteWorkout(req.params.id);
        res.json({ ok: true });
    } catch (err) {
        console.error('Workout delete error:', err);
        res.status(500).json({ error: 'Failed to delete workout' });
    }
});

app.post('/api/workouts/complete', authMiddleware, async (req, res) => {
    try {
        const { workoutId, caloriesBurned } = req.body;
        const profile = await db.ensureProfile(req.user.id);
        const today = new Date().toISOString().split('T')[0];
        const daily = await db.getDailyState(req.user.id, today);

        let burned = Number(caloriesBurned) || 0;
        if (!burned && workoutId) {
            const workouts = await db.getWorkouts();
            const found = workouts.find(w => w.id === workoutId);
            if (found) {
                const weightKg = (profile.weight && profile.weight > 0) ? profile.weight : 70;
                burned = computeWorkoutCalories(found, weightKg).calories;
            }
        }

        const nextCalories = (daily?.calories ?? 0) + burned;
        const nextWater = daily?.water ?? 0;
        await db.setDailyState(req.user.id, today, nextWater, nextCalories);

        res.json({ ok: true, caloriesBurned: burned, dailyCalories: nextCalories });
    } catch (err) {
        console.error('Workout complete error:', err);
        res.status(500).json({ error: 'Failed to record workout completion' });
    }
});

// --- Dynamic Recipes API ---
app.get('/api/recipes', authMiddleware, async (req, res) => {
    try {
        const profile = await db.ensureProfile(req.user.id);
        const metrics = computeProfileMetrics(profile);
        const bmiVal = metrics.bmi || 22.5;
        let userCategory = 'Normal';
        if (bmiVal < 18.5) userCategory = 'Underweight';
        else if (bmiVal >= 25) userCategory = 'Overweight';

        const filterCat = req.query.category;
        const recipes = await db.getRecipes();
        const enriched = recipes
            .filter(r => !filterCat || filterCat === 'all' || r.category === filterCat)
            .map(r => ({
                ...r,
                recommended: r.category === userCategory
            }));

        res.json({ recipes: enriched, userCategory });
    } catch (err) {
        console.error('Recipes load error:', err);
        res.status(500).json({ error: 'Failed to load recipes' });
    }
});

app.post('/api/recipes', authMiddleware, async (req, res) => {
    try {
        const { name, category, calories, prepTime, desc, macros, ingredients, instructions, emoji, image } = req.body;
        if (!name || !category || !calories) {
            return res.status(400).json({ error: 'Name, category, and calories are required' });
        }
        const recipe = await db.createRecipe({
            id: `rec-${Date.now()}`,
            name: name.trim(),
            category,
            emoji: emoji || '🥗',
            image: image || '',
            desc: desc || '',
            calories: Number(calories),
            prepTime: prepTime || '15 mins',
            macros: macros || { carbs: 0, protein: 0, fats: 0 },
            ingredients: Array.isArray(ingredients) ? ingredients : [],
            instructions: Array.isArray(instructions) ? instructions : []
        });
        res.status(201).json({ recipe });
    } catch (err) {
        console.error('Recipe create error:', err);
        res.status(500).json({ error: 'Failed to create recipe' });
    }
});

// --- Dynamic Nutrition Summary & Tips API ---
app.get('/api/tips', authMiddleware, async (req, res) => {
    try {
        const profile = await db.ensureProfile(req.user.id);
        const weight = (profile.weight && profile.weight > 0) ? profile.weight : 70;
        const height = (profile.height && profile.height > 0) ? profile.height : 170;
        const age = (profile.age && profile.age > 0) ? profile.age : 25;
        const gender = profile.gender || 'male';

        const heightM = height / 100;
        const bmiVal = parseFloat((weight / (heightM * heightM)).toFixed(1));

        let bmiCategory = 'Normal Weight';
        let userCategory = 'Normal';
        let proteinFactor = 1.6;
        let calorieAdjustment = 0;

        if (bmiVal < 18.5) {
            bmiCategory = 'Underweight (Gain Target)';
            userCategory = 'Underweight';
            proteinFactor = 2.0;
            calorieAdjustment = 400;
        } else if (bmiVal >= 25 && bmiVal < 30) {
            bmiCategory = 'Overweight (Fat Loss Target)';
            userCategory = 'Overweight';
            proteinFactor = 1.8;
            calorieAdjustment = -400;
        } else if (bmiVal >= 30) {
            bmiCategory = 'Obese (Fat Loss Target)';
            userCategory = 'Overweight';
            proteinFactor = 1.8;
            calorieAdjustment = -500;
        }

        const bmr = (10 * weight) + (6.25 * height) - (5 * age) + (gender === 'male' ? 5 : -161);
        const activityMultiplier = ACTIVITY_MULTIPLIERS[profile.activity_level || 'light'] || 1.375;
        const tdee = Math.round(bmr * activityMultiplier);
        const targetCalories = Math.max(1200, tdee + calorieAdjustment);

        const proteinTarget = Math.round(weight * proteinFactor);
        const proteinTargetMin = Math.round(weight * 1.6);
        const proteinTargetMax = Math.round(weight * 2.2);
        const hydrationLiters = (weight * 0.035).toFixed(1);
        const hydrationMl = Math.round(weight * 35);
        const carbsGrams = Math.round((targetCalories * 0.45) / 4);
        const fatsGrams = Math.round((targetCalories * 0.25) / 9);
        const fiberTarget = Math.round((weight / 70) * 30);

        const rawTips = await db.getTips();
        const personalizedTips = rawTips.map(tip => {
            let desc = tip.baseDesc;
            if (tip.formulaType === 'hydration') {
                desc = `Based on your exact body weight of ${weight} kg, your required baseline fluid intake is ${hydrationLiters} Liters (${hydrationMl} ml) per day. Drink 500ml upon waking to activate kidney filtration and metabolic rate.`;
            } else if (tip.formulaType === 'protein') {
                desc = `For your body weight of ${weight} kg, aim for ${proteinTargetMin}g – ${proteinTargetMax}g of high-quality complete protein daily (1.6g - 2.2g per kg) distributed evenly across 3-4 meals to maximize muscle protein synthesis.`;
            } else if (tip.formulaType === 'surplus') {
                desc = `At ${weight} kg, gaining lean tissue requires consuming an extra 350-500 nutrient-rich calories daily. Focus on calorically dense foods like avocados, almond butter, and whole oats.`;
            } else if (tip.formulaType === 'satiety') {
                desc = `To manage caloric deficit effectively at ${weight} kg, consume a high-fiber green salad or vegetable soup 10 minutes before primary meals to naturally trigger stomach volume stretch receptors.`;
            } else if (tip.formulaType === 'fiber') {
                desc = `Target approximately ${fiberTarget}g – 35g of dietary fiber daily from chia seeds, legumes, berries, and green vegetables to optimize insulin sensitivity and digestive transit.`;
            }
            return {
                ...tip,
                desc,
                recommended: tip.category === 'All' || tip.category === userCategory
            };
        });

        res.json({
            summary: {
                weight,
                height,
                age,
                bmi: bmiVal,
                bmiCategory,
                userCategory,
                targetCalories,
                calorieAdjustment,
                proteinTarget,
                proteinFactor,
                hydrationLiters,
                hydrationMl,
                carbsGrams,
                fatsGrams,
                fiberTarget
            },
            tips: personalizedTips
        });
    } catch (err) {
        console.error('Tips load error:', err);
        res.status(500).json({ error: 'Failed to load nutrition tips' });
    }
});

// --- Dynamic Quotes API ---
app.get('/api/quotes/daily', authMiddleware, async (req, res) => {
    try {
        const profile = await db.ensureProfile(req.user.id);
        const metrics = computeProfileMetrics(profile);
        const category = metrics.bmiCategory === 'Obese' ? 'Overweight' : metrics.bmiCategory;

        const quotes = await db.getQuotes();
        const matching = quotes.filter(q => q.category === category || q.category === 'All');
        const pool = matching.length > 0 ? matching : quotes;

        let chosen;
        if (req.query.random === 'true') {
            chosen = pool[Math.floor(Math.random() * pool.length)];
        } else {
            const dayIndex = Math.floor(Date.now() / (1000 * 60 * 60 * 24));
            chosen = pool[dayIndex % pool.length];
        }

        res.json({ quote: chosen || null });
    } catch (err) {
        console.error('Quotes load error:', err);
        res.status(500).json({ error: 'Failed to load daily quote' });
    }
});

// --- Dynamic Foods Catalog & AI Food Scanner ---
app.get('/api/foods', authMiddleware, async (req, res) => {
    try {
        const foods = await db.getFoods();
        res.json({ foods });
    } catch (err) {
        console.error('Foods load error:', err);
        res.status(500).json({ error: 'Failed to load food catalog' });
    }
});

app.post('/api/foods', authMiddleware, async (req, res) => {
    try {
        const { key, label, icon, name, grade, calPerGram, proteinPerGram, carbsPerGram, fatsPerGram, tip } = req.body;
        if (!name || calPerGram == null) {
            return res.status(400).json({ error: 'Food name and calPerGram are required' });
        }
        const safeKey = (key || name.toLowerCase().replace(/[^a-z0-9]+/g, '-')).trim();
        const food = await db.createFood({
            key: safeKey,
            label: label || name,
            icon: icon || '🍽️',
            name: name.trim(),
            grade: grade || 'Grade B',
            calPerGram: Number(calPerGram),
            proteinPerGram: Number(proteinPerGram) || 0,
            carbsPerGram: Number(carbsPerGram) || 0,
            fatsPerGram: Number(fatsPerGram) || 0,
            tip: tip || 'Balanced meal option.'
        });
        res.status(201).json({ food });
    } catch (err) {
        console.error('Food create error:', err);
        res.status(500).json({ error: 'Failed to save custom food' });
    }
});

app.post('/api/food/analyze', authMiddleware, async (req, res) => {
    try {
        const { weight, foodType, image } = req.body;
        const parsedWeight = Number(weight);
        if (!parsedWeight || parsedWeight <= 0) {
            return res.status(400).json({ error: 'Weight in grams is required' });
        }

        // 1. Try Google Gemini API if key is present and an image is supplied
        if (process.env.GEMINI_API_KEY && image && image !== 'mock_meal_image_placeholder') {
            try {
                let base64Data = image;
                let mimeType = 'image/jpeg';

                if (image.startsWith('data:')) {
                    const parts = image.split(';base64,');
                    mimeType = parts[0].split(':')[1];
                    base64Data = parts[1];
                }

                const prompt = `Analyze this image of a meal. Identify the food item and estimate its nutrition details scaled for a weight of ${parsedWeight} grams.
Return a JSON object matching this structure:
{
  "name": "Specific Food Name",
  "grade": "Grade A-F classification with brief description (e.g. Grade A - High Protein)",
  "calories": 250,
  "protein": 15.5,
  "carbs": 30.2,
  "fats": 8.1,
  "tip": "Short nutritional advice."
}`;

                const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`;

                const response = await fetch(geminiUrl, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        contents: [
                            {
                                parts: [
                                    { text: prompt },
                                    {
                                        inlineData: {
                                            mimeType: mimeType,
                                            data: base64Data
                                        }
                                    }
                                ]
                            }
                        ],
                        generationConfig: {
                            responseMimeType: 'application/json'
                        }
                    })
                });

                if (response.ok) {
                    const result = await response.json();
                    const jsonText = result.candidates?.[0]?.content?.parts?.[0]?.text || result.contents?.[0]?.parts?.[0]?.text;
                    const parsedData = JSON.parse(jsonText);
                    return res.json({
                        name: parsedData.name || 'AI Analyzed Food',
                        grade: parsedData.grade || 'Grade A',
                        calories: Math.round(Number(parsedData.calories)) || 0,
                        protein: parseFloat(Number(parsedData.protein).toFixed(1)) || 0,
                        carbs: parseFloat(Number(parsedData.carbs).toFixed(1)) || 0,
                        fats: parseFloat(Number(parsedData.fats).toFixed(1)) || 0,
                        tip: parsedData.tip || 'No specific advice.'
                    });
                } else {
                    console.error('Gemini API returned error status:', response.status);
                }
            } catch (geminiErr) {
                console.error('Failed calling Gemini API, falling back to DB food lookup:', geminiErr.message);
            }
        }

        // 2. Dynamic DB Food Lookup & Scaling
        const foods = await db.getFoods();
        if (!foods || foods.length === 0) {
            return res.status(404).json({ error: 'No food profiles configured in database' });
        }

        const queryKey = (foodType || '').toString().trim().toLowerCase();
        const selected = foods.find(f => f.key.toLowerCase() === queryKey || f.name.toLowerCase().includes(queryKey))
            || foods[Math.floor(Math.random() * foods.length)];

        res.json({
            name: selected.name,
            grade: selected.grade,
            calories: Math.round(selected.calPerGram * parsedWeight),
            protein: parseFloat((selected.proteinPerGram * parsedWeight).toFixed(1)),
            carbs: parseFloat((selected.carbsPerGram * parsedWeight).toFixed(1)),
            fats: parseFloat((selected.fatsPerGram * parsedWeight).toFixed(1)),
            tip: selected.tip
        });
    } catch (err) {
        console.error('Food analyze error:', err);
        res.status(500).json({ error: 'Failed to analyze food scan' });
    }
});

// --- Separate Admin Authentication & Portal API ---
app.post('/api/admin/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ error: 'Admin email and password are required' });
        }
        const normalizedEmail = email.trim().toLowerCase();
        const user = await db.findUserByEmail(normalizedEmail);
        if (!user || !bcrypt.compareSync(password, user.password_hash)) {
            return res.status(401).json({ error: 'Invalid admin credentials' });
        }
        if (user.role !== 'admin') {
            return res.status(403).json({ error: 'Access denied: This account does not have Admin privileges' });
        }
        const token = jwt.sign({ id: user.id, email: user.email, role: 'admin' }, JWT_SECRET, { expiresIn: '7d' });
        res.json({
            token,
            admin: { id: user.id, email: user.email, name: user.name, role: 'admin' }
        });
    } catch (err) {
        console.error('Admin login error:', err);
        res.status(500).json({ error: 'Server error during admin login' });
    }
});

app.get('/api/admin/me', adminMiddleware, async (req, res) => {
    const user = await db.findUserById(req.user.id);
    if (!user || user.role !== 'admin') return res.status(403).json({ error: 'Admin not found' });
    res.json({ admin: { id: user.id, email: user.email, name: user.name, role: 'admin' } });
});

app.get('/api/admin/database', adminMiddleware, async (req, res) => {
    try {
        const records = await db.getAllDatabaseRecords();
        res.json(records);
    } catch (err) {
        console.error('Admin database view error:', err);
        res.status(500).json({ error: 'Failed to load database records' });
    }
});

app.delete('/api/admin/users/:userId', adminMiddleware, async (req, res) => {
    try {
        const targetId = Number(req.params.userId);
        if (targetId === req.user.id) {
            return res.status(400).json({ error: 'Cannot delete currently active admin account' });
        }
        await db.deleteUserAndData(targetId);
        res.json({ ok: true });
    } catch (err) {
        console.error('Admin delete user error:', err);
        res.status(500).json({ error: 'Failed to delete user' });
    }
});

app.post('/api/admin/workouts', adminMiddleware, async (req, res) => {
    try {
        const { name, category, difficulty, description, steps, icon, image } = req.body;
        if (!name || !category) {
            return res.status(400).json({ error: 'Name and category are required' });
        }
        const workout = await db.createWorkout({
            id: `workout-${Date.now()}`,
            name: name.trim(),
            category: category.trim().toLowerCase(),
            difficulty: difficulty || 'Medium',
            icon: icon || '💪',
            image: image || 'images/power_sculpt.png',
            description: description || '',
            steps: Array.isArray(steps) && steps.length > 0 ? steps : [
                { title: name.trim(), desc: description || 'Perform controlled repetitions.', duration: 180, graphic: '💪', image: image || 'images/power_sculpt.png' }
            ]
        });
        res.status(201).json({ workout });
    } catch (err) {
        console.error('Admin create workout error:', err);
        res.status(500).json({ error: 'Failed to create workout' });
    }
});

app.delete('/api/admin/workouts/:id', adminMiddleware, async (req, res) => {
    try {
        await db.deleteWorkout(req.params.id);
        res.json({ ok: true });
    } catch (err) {
        res.status(500).json({ error: 'Failed to delete workout' });
    }
});

app.post('/api/admin/recipes', adminMiddleware, async (req, res) => {
    try {
        const { name, category, calories, prepTime, desc, emoji, macros } = req.body;
        if (!name || !category || !calories) {
            return res.status(400).json({ error: 'Name, category, and calories are required' });
        }
        const recipe = await db.createRecipe({
            id: `rec-${Date.now()}`,
            name: name.trim(),
            category,
            emoji: emoji || '🥗',
            image: 'images/salmon_quinoa.png',
            desc: desc || '',
            calories: Number(calories),
            prepTime: prepTime || '15 mins',
            macros: macros || { carbs: 30, protein: 25, fats: 10 },
            ingredients: [],
            instructions: []
        });
        res.status(201).json({ recipe });
    } catch (err) {
        res.status(500).json({ error: 'Failed to create recipe' });
    }
});

app.delete('/api/admin/recipes/:id', adminMiddleware, async (req, res) => {
    try {
        await db.deleteRecipe(req.params.id);
        res.json({ ok: true });
    } catch (err) {
        res.status(500).json({ error: 'Failed to delete recipe' });
    }
});

app.post('/api/admin/foods', adminMiddleware, async (req, res) => {
    try {
        const { label, icon, name, grade, calPerGram, proteinPerGram, carbsPerGram, fatsPerGram, tip } = req.body;
        if (!name || calPerGram == null) {
            return res.status(400).json({ error: 'Food name and calPerGram are required' });
        }
        const key = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        const food = await db.createFood({
            key,
            label: label || name,
            icon: icon || '🍽️',
            name: name.trim(),
            grade: grade || 'Grade B',
            calPerGram: Number(calPerGram),
            proteinPerGram: Number(proteinPerGram) || 0,
            carbsPerGram: Number(carbsPerGram) || 0,
            fatsPerGram: Number(fatsPerGram) || 0,
            tip: tip || ''
        });
        res.status(201).json({ food });
    } catch (err) {
        res.status(500).json({ error: 'Failed to create food' });
    }
});

app.delete('/api/admin/foods/:key', adminMiddleware, async (req, res) => {
    try {
        await db.deleteFood(req.params.key);
        res.json({ ok: true });
    } catch (err) {
        res.status(500).json({ error: 'Failed to delete food' });
    }
});

// Ensure unknown /api/* routes always return JSON instead of static HTML
app.use('/api', (req, res) => {
    res.status(404).json({ error: `API endpoint not found: ${req.method} ${req.originalUrl}` });
});

// Serve frontend app assets
app.use(express.static(path.join(__dirname, '../frontend')));

app.use((err, req, res, next) => {
    console.error('Unhandled error:', err);
    res.status(500).json({ error: 'Internal server error' });
});

async function startServer() {
    try {
        await db.bootstrap();
        const adminEmail = process.env.ADMIN_EMAIL || 'admin@nutribmi.com';
        const adminPass = process.env.ADMIN_PASSWORD || 'admin123';
        const adminHash = bcrypt.hashSync(adminPass, SALT_ROUNDS);
        await db.ensureAdminUser(adminEmail, adminHash, 'NutriBMI Admin');
    } catch (err) {
        console.warn('⚠️ Warning: Failed to connect to database:', err.message);
    }

    try {
        app.listen(PORT, () => {
            console.log(`🟢 NutriBMI Backend REST API server running on port ${PORT}`);
            console.log(`Backend Server: http://127.0.0.1:${PORT}`);
        });
    } catch (err) {
        console.error('Failed to start NutriBMI server listener:', err);
        process.exit(1);
    }
}

startServer();
