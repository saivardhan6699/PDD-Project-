const fs = require('fs');
const path = require('path');
const dns = require('dns');
const mongoose = require('mongoose');
const mysql = require('mysql2/promise');
const {
    INITIAL_WORKOUTS,
    INITIAL_RECIPES,
    INITIAL_TIPS,
    INITIAL_QUOTES,
    INITIAL_FOODS
} = require('./seedData');

let activeDbType = null; // 'mongo_atlas' | 'mongo_local' | 'mysql'
let pool = null;

// --- Dedicated Folders & Storage Paths ---
const baseDataDir = path.join(__dirname, 'data');
const folders = {
    users: path.join(baseDataDir, 'users'),
    profiles: path.join(baseDataDir, 'profiles'),
    healthLogs: path.join(baseDataDir, 'health_logs'),
    dailyState: path.join(baseDataDir, 'daily_state'),
    workouts: path.join(baseDataDir, 'workouts'),
    recipes: path.join(baseDataDir, 'recipes'),
    tips: path.join(baseDataDir, 'tips'),
    quotes: path.join(baseDataDir, 'quotes'),
    foods: path.join(baseDataDir, 'foods')
};

const files = {
    users: path.join(folders.users, 'users.json'),
    profiles: path.join(folders.profiles, 'profiles.json'),
    healthLogs: path.join(folders.healthLogs, 'health_logs.json'),
    dailyState: path.join(folders.dailyState, 'daily_state.json'),
    workouts: path.join(folders.workouts, 'workouts.json'),
    recipes: path.join(folders.recipes, 'recipes.json'),
    tips: path.join(folders.tips, 'tips.json'),
    quotes: path.join(folders.quotes, 'quotes.json'),
    foods: path.join(folders.foods, 'foods.json'),
    sequences: path.join(baseDataDir, 'sequences.json')
};

const DEFAULT_REMINDERS = {
    enabled: false,
    waterInterval: 120,
    breakfastTime: '08:00',
    lunchTime: '13:00',
    dinnerTime: '20:00'
};

let localMongoDb = {
    users: [],
    profiles: [],
    healthLogs: [],
    dailyState: [],
    workouts: [],
    recipes: [],
    tips: [],
    quotes: [],
    foods: [],
    sequences: { userId: 0 }
};

function ensureDataDirectories() {
    if (!fs.existsSync(baseDataDir)) fs.mkdirSync(baseDataDir, { recursive: true });
    Object.values(folders).forEach(folder => {
        if (!fs.existsSync(folder)) fs.mkdirSync(folder, { recursive: true });
    });
}

function readJsonOrDefault(filePath, fallback) {
    if (!fs.existsSync(filePath)) return fallback;
    try {
        return JSON.parse(fs.readFileSync(filePath, 'utf8'));
    } catch {
        return fallback;
    }
}

function mergeMissingByKey(targetList, defaults, keyField) {
    const existing = new Set(targetList.map(item => item[keyField]));
    for (const def of defaults) {
        if (!existing.has(def[keyField])) {
            targetList.push(def);
        }
    }
}

function loadLocalMongo() {
    ensureDataDirectories();

    localMongoDb.users = readJsonOrDefault(files.users, []);
    localMongoDb.profiles = readJsonOrDefault(files.profiles, []);
    localMongoDb.healthLogs = readJsonOrDefault(files.healthLogs, []);
    localMongoDb.dailyState = readJsonOrDefault(files.dailyState, []);
    localMongoDb.workouts = readJsonOrDefault(files.workouts, []);
    localMongoDb.recipes = readJsonOrDefault(files.recipes, []);
    localMongoDb.tips = readJsonOrDefault(files.tips, []);
    localMongoDb.quotes = readJsonOrDefault(files.quotes, []);
    localMongoDb.foods = readJsonOrDefault(files.foods, []);
    localMongoDb.sequences = readJsonOrDefault(files.sequences, { userId: 0 });

    mergeMissingByKey(localMongoDb.workouts, INITIAL_WORKOUTS, 'id');
    mergeMissingByKey(localMongoDb.recipes, INITIAL_RECIPES, 'id');
    mergeMissingByKey(localMongoDb.tips, INITIAL_TIPS, 'id');
    mergeMissingByKey(localMongoDb.quotes, INITIAL_QUOTES, 'id');
    mergeMissingByKey(localMongoDb.foods, INITIAL_FOODS, 'key');

    saveLocalMongo();
}

function saveLocalMongo() {
    try {
        ensureDataDirectories();
        const keys = ['users', 'profiles', 'healthLogs', 'dailyState', 'workouts', 'recipes', 'tips', 'quotes', 'foods', 'sequences'];
        keys.forEach(key => {
            fs.writeFileSync(files[key], JSON.stringify(localMongoDb[key], null, 2), 'utf8');
        });
    } catch (err) {
        console.error('Error saving data into dedicated database folders:', err.message);
    }
}

// --- Mongoose Schemas & Models (Cloud Atlas Collections) ---
const CounterSchema = new mongoose.Schema({
    _id: { type: String, required: true },
    seq: { type: Number, default: 0 }
});
const Counter = mongoose.models.Counter || mongoose.model('Counter', CounterSchema, 'counters');

async function getNextSequenceValue(sequenceName) {
    if (activeDbType === 'mongo_local') {
        localMongoDb.sequences[sequenceName] = (localMongoDb.sequences[sequenceName] || 0) + 1;
        saveLocalMongo();
        return localMongoDb.sequences[sequenceName];
    }
    const sequenceDocument = await Counter.findByIdAndUpdate(
        sequenceName,
        { $inc: { seq: 1 } },
        { new: true, upsert: true }
    );
    return sequenceDocument.seq;
}

const UserSchema = new mongoose.Schema({
    userId: { type: Number, unique: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password_hash: { type: String, required: true },
    name: { type: String, required: true },
    phone: { type: String, default: '' },
    role: { type: String, default: 'user' },
    created_at: { type: Date, default: Date.now }
});
const User = mongoose.models.User || mongoose.model('User', UserSchema, 'users');

const ProfileSchema = new mongoose.Schema({
    user_id: { type: Number, required: true, unique: true },
    gender: { type: String, default: 'male' },
    age: { type: Number, default: 25 },
    height: { type: Number, default: 170.0 },
    weight: { type: Number, default: 70.0 },
    units: { type: String, default: 'metric' },
    activity_level: { type: String, default: 'light' },
    theme: { type: String, default: 'dark' },
    lang: { type: String, default: 'en' },
    reminders: {
        type: Object,
        default: () => ({ ...DEFAULT_REMINDERS })
    },
    daily_water_goal: { type: Number, default: 2450 },
    daily_calorie_goal: { type: Number, default: 2200 }
});
const Profile = mongoose.models.Profile || mongoose.model('Profile', ProfileSchema, 'profiles');

const HealthLogSchema = new mongoose.Schema({
    user_id: { type: Number, required: true },
    date: { type: String, required: true },
    weight: { type: Number, required: true },
    water: { type: Number, default: 0 },
    calories: { type: Number, default: 0 },
    notes: { type: String, default: '' }
});
HealthLogSchema.index({ user_id: 1, date: 1 }, { unique: true });
const HealthLog = mongoose.models.HealthLog || mongoose.model('HealthLog', HealthLogSchema, 'health_logs');

const DailyStateSchema = new mongoose.Schema({
    user_id: { type: Number, required: true },
    date: { type: String, required: true },
    water: { type: Number, default: 0 },
    calories: { type: Number, default: 0 }
});
DailyStateSchema.index({ user_id: 1, date: 1 }, { unique: true });
const DailyState = mongoose.models.DailyState || mongoose.model('DailyState', DailyStateSchema, 'daily_state');

const WorkoutSchema = new mongoose.Schema({
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    category: { type: String, required: true },
    difficulty: { type: String, default: 'Medium' },
    icon: { type: String, default: '💪' },
    image: { type: String, default: 'images/fat_burn_hiit.png' },
    description: { type: String, default: '' },
    steps: { type: Array, default: [] }
});
const Workout = mongoose.models.Workout || mongoose.model('Workout', WorkoutSchema, 'workouts');

const RecipeSchema = new mongoose.Schema({
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    category: { type: String, required: true },
    emoji: { type: String, default: '🥗' },
    image: { type: String, default: '' },
    desc: { type: String, default: '' },
    calories: { type: Number, required: true },
    prepTime: { type: String, default: '15 mins' },
    macros: { type: Object, default: { carbs: 0, protein: 0, fats: 0 } },
    ingredients: { type: [String], default: [] },
    instructions: { type: [String], default: [] }
});
const Recipe = mongoose.models.Recipe || mongoose.model('Recipe', RecipeSchema, 'recipes');

const TipSchema = new mongoose.Schema({
    id: { type: String, required: true, unique: true },
    icon: { type: String, default: 'sparkles' },
    title: { type: String, required: true },
    category: { type: String, default: 'All' },
    formulaType: { type: String, default: 'static' },
    baseDesc: { type: String, required: true }
});
const Tip = mongoose.models.Tip || mongoose.model('Tip', TipSchema, 'tips');

const QuoteSchema = new mongoose.Schema({
    id: { type: String, required: true, unique: true },
    text: { type: String, required: true },
    author: { type: String, default: 'NutriBMI Coach' },
    category: { type: String, default: 'All' }
});
const Quote = mongoose.models.Quote || mongoose.model('Quote', QuoteSchema, 'quotes');

const FoodSchema = new mongoose.Schema({
    key: { type: String, required: true, unique: true },
    label: { type: String, required: true },
    icon: { type: String, default: '🍽️' },
    name: { type: String, required: true },
    grade: { type: String, default: 'Grade B' },
    calPerGram: { type: Number, required: true },
    proteinPerGram: { type: Number, default: 0 },
    carbsPerGram: { type: Number, default: 0 },
    fatsPerGram: { type: Number, default: 0 },
    tip: { type: String, default: '' }
});
const Food = mongoose.models.Food || mongoose.model('Food', FoodSchema, 'foods');

async function seedAtlasCollections() {
    // Keep built-in workouts synced with latest curated descriptions & realistic images
    await Workout.bulkWrite(
        INITIAL_WORKOUTS.map(doc => ({
            updateOne: {
                filter: { id: doc.id },
                update: {
                    $set: {
                        name: doc.name,
                        category: doc.category,
                        difficulty: doc.difficulty,
                        icon: doc.icon,
                        image: doc.image,
                        description: doc.description,
                        steps: doc.steps
                    }
                },
                upsert: true
            }
        }))
    );

    const seeds = [
        [Recipe, INITIAL_RECIPES, 'id'],
        [Tip, INITIAL_TIPS, 'id'],
        [Quote, INITIAL_QUOTES, 'id'],
        [Food, INITIAL_FOODS, 'key']
    ];
    for (const [Model, docs, keyField] of seeds) {
        if (docs.length === 0) continue;
        await Model.bulkWrite(
            docs.map(doc => ({
                updateOne: {
                    filter: { [keyField]: doc[keyField] },
                    update: { $setOnInsert: doc },
                    upsert: true
                }
            }))
        );
    }
}

// --- Bootstrap logic ---
async function bootstrap() {
    const mongoUri = process.env.MONGODB_URI;

    // 1. Connect to Cloud MongoDB Atlas if MONGODB_URI is provided
    if (mongoUri && mongoUri.startsWith('mongodb')) {
        try {
            // Ensure SRV records resolve reliably even if local ISP DNS blocks SRV queries
            try {
                dns.setServers(['8.8.8.8', '1.1.1.1']);
            } catch {
                // Ignore if DNS override is restricted
            }
            console.log('Connecting to MongoDB Atlas cloud database...');
            await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 8000 });
            activeDbType = 'mongo_atlas';
            await seedAtlasCollections();
            console.log('🟢 Connected successfully to MongoDB Atlas Cloud Database!');
            return;
        } catch (mongoErr) {
            console.error('⚠️ Could not connect to MongoDB Atlas Cloud:', mongoErr.message);
            console.warn('ℹ️ Falling back to Local Persistent MongoDB Engine...');
        }
    }

    // 2. Connect to Local Persistent MongoDB Engine
    try {
        loadLocalMongo();
        activeDbType = 'mongo_local';
        console.log('🟢 Connected successfully to Local Persistent Database!');
        return;
    } catch (err) {
        console.error('Failed to initialize Local Mongo Engine:', err.message);
    }

    // 3. Fallback to MySQL if available
    try {
        pool = mysql.createPool({
            host: process.env.DB_HOST || '127.0.0.1',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || '',
            database: process.env.DB_NAME || 'nutribmi',
            port: process.env.DB_PORT || 3306
        });
        activeDbType = 'mysql';
        console.log('🟢 Connected to MySQL Database!');
    } catch {
        console.warn('⚠️ Server initialized without persistent database.');
    }
}

// --- Generic catalog collection helpers ---
const catalogModels = {
    workouts: { model: Workout, localKey: 'workouts', fallback: INITIAL_WORKOUTS },
    recipes: { model: Recipe, localKey: 'recipes', fallback: INITIAL_RECIPES },
    tips: { model: Tip, localKey: 'tips', fallback: INITIAL_TIPS },
    quotes: { model: Quote, localKey: 'quotes', fallback: INITIAL_QUOTES },
    foods: { model: Food, localKey: 'foods', fallback: INITIAL_FOODS }
};

async function getCatalog(name) {
    const entry = catalogModels[name];
    if (!entry) return [];
    if (activeDbType === 'mongo_atlas') {
        const docs = await entry.model.find({}).lean();
        return docs.map(({ _id, __v, ...rest }) => rest);
    }
    if (activeDbType === 'mongo_local') {
        return [...(localMongoDb[entry.localKey] || [])];
    }
    return [...entry.fallback];
}

async function createCatalogItem(name, item) {
    const entry = catalogModels[name];
    if (!entry) return item;
    if (activeDbType === 'mongo_atlas') {
        const created = await entry.model.create(item);
        const obj = created.toObject();
        delete obj._id;
        delete obj.__v;
        return obj;
    }
    if (activeDbType === 'mongo_local') {
        localMongoDb[entry.localKey].push(item);
        saveLocalMongo();
        return item;
    }
    return item;
}

async function deleteCatalogItem(name, idField, idVal) {
    const entry = catalogModels[name];
    if (!entry) return;
    if (activeDbType === 'mongo_atlas') {
        await entry.model.deleteOne({ [idField]: idVal });
        return;
    }
    if (activeDbType === 'mongo_local') {
        localMongoDb[entry.localKey] = localMongoDb[entry.localKey].filter(item => item[idField] !== idVal);
        saveLocalMongo();
    }
}

// --- Dynamic Query Router ---
const db = {
    bootstrap,
    DEFAULT_REMINDERS,

    async findUserByEmail(email) {
        const lowerEmail = email.toLowerCase().trim();
        if (activeDbType === 'mongo_atlas') {
            const doc = await User.findOne({ email: lowerEmail }).lean();
            return doc ? { id: doc.userId, email: doc.email, password_hash: doc.password_hash, name: doc.name, phone: doc.phone || '', role: doc.role || 'user' } : null;
        }
        if (activeDbType === 'mongo_local') {
            const user = localMongoDb.users.find(u => u.email === lowerEmail);
            return user ? { id: user.userId, email: user.email, password_hash: user.password_hash, name: user.name, phone: user.phone || '', role: user.role || 'user' } : null;
        }
        const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [lowerEmail]);
        return rows[0] || null;
    },

    async findUserById(id) {
        const numId = Number(id);
        if (activeDbType === 'mongo_atlas') {
            const doc = await User.findOne({ userId: numId }).lean();
            return doc ? { id: doc.userId, email: doc.email, password_hash: doc.password_hash, name: doc.name, phone: doc.phone || '', role: doc.role || 'user' } : null;
        }
        if (activeDbType === 'mongo_local') {
            const user = localMongoDb.users.find(u => u.userId === numId);
            return user ? { id: user.userId, email: user.email, password_hash: user.password_hash, name: user.name, phone: user.phone || '', role: user.role || 'user' } : null;
        }
        const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [numId]);
        return rows[0] || null;
    },

    async findProfile(userId) {
        const numId = Number(userId);
        if (activeDbType === 'mongo_atlas') {
            const doc = await Profile.findOne({ user_id: numId }).lean();
            return doc ? { ...doc } : null;
        }
        if (activeDbType === 'mongo_local') {
            const p = localMongoDb.profiles.find(pr => pr.user_id === numId);
            return p ? { ...p } : null;
        }
        const [rows] = await pool.query('SELECT * FROM profiles WHERE user_id = ?', [numId]);
        return rows[0] || null;
    },

    async createUser(email, passwordHash, name, phone = '', role = 'user') {
        const newId = await getNextSequenceValue('userId');
        const lowerEmail = email.toLowerCase().trim();
        const userPhone = (phone || '').trim();

        if (activeDbType === 'mongo_atlas') {
            const doc = await User.create({ userId: newId, email: lowerEmail, password_hash: passwordHash, name: name, phone: userPhone, role });
            return { id: doc.userId, email: doc.email, name: doc.name, phone: doc.phone, role: doc.role };
        }
        if (activeDbType === 'mongo_local') {
            const newUser = { userId: newId, email: lowerEmail, password_hash: passwordHash, name: name, phone: userPhone, role, created_at: new Date() };
            localMongoDb.users.push(newUser);
            saveLocalMongo();
            return { id: newUser.userId, email: newUser.email, name: newUser.name, phone: newUser.phone, role: newUser.role };
        }

        const [result] = await pool.query('INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)', [lowerEmail, passwordHash, name]);
        return { id: result.insertId, email: lowerEmail, name, phone: userPhone, role };
    },

    async ensureAdminUser(email, passwordHash, name = 'NutriBMI Admin') {
        const lowerEmail = email.toLowerCase().trim();
        const existing = await this.findUserByEmail(lowerEmail);
        if (existing) {
            if (existing.role !== 'admin') {
                if (activeDbType === 'mongo_atlas') {
                    await User.updateOne({ userId: existing.id }, { $set: { role: 'admin' } });
                } else if (activeDbType === 'mongo_local') {
                    const u = localMongoDb.users.find(usr => usr.userId === existing.id);
                    if (u) { u.role = 'admin'; saveLocalMongo(); }
                }
            }
            return { ...existing, role: 'admin' };
        }
        return this.createUser(lowerEmail, passwordHash, name, '', 'admin');
    },

    async deleteUserAndData(userId) {
        const numId = Number(userId);
        if (activeDbType === 'mongo_atlas') {
            await Promise.all([
                User.deleteOne({ userId: numId }),
                Profile.deleteOne({ user_id: numId }),
                HealthLog.deleteMany({ user_id: numId }),
                DailyState.deleteMany({ user_id: numId })
            ]);
            return;
        }
        if (activeDbType === 'mongo_local') {
            localMongoDb.users = localMongoDb.users.filter(u => u.userId !== numId);
            localMongoDb.profiles = localMongoDb.profiles.filter(p => p.user_id !== numId);
            localMongoDb.healthLogs = localMongoDb.healthLogs.filter(l => l.user_id !== numId);
            localMongoDb.dailyState = localMongoDb.dailyState.filter(d => d.user_id !== numId);
            saveLocalMongo();
        }
    },

    async updateUserName(userId, name) {
        const numId = Number(userId);
        if (activeDbType === 'mongo_atlas') {
            await User.updateOne({ userId: numId }, { $set: { name: name } });
            return;
        }
        if (activeDbType === 'mongo_local') {
            const u = localMongoDb.users.find(usr => usr.userId === numId);
            if (u) { u.name = name; saveLocalMongo(); }
            return;
        }
        await pool.query('UPDATE users SET name = ? WHERE id = ?', [name, numId]);
    },

    async ensureProfile(userId, defaults = {}) {
        let profile = await this.findProfile(userId);
        if (!profile) {
            profile = {
                user_id: Number(userId),
                gender: defaults.gender || 'male',
                age: defaults.age ?? 25,
                height: defaults.height ?? 170.0,
                weight: defaults.weight ?? 70.0,
                units: defaults.units || 'metric',
                activity_level: defaults.activity_level || 'light',
                theme: defaults.theme || 'dark',
                lang: defaults.lang || 'en',
                reminders: defaults.reminders || { ...DEFAULT_REMINDERS },
                daily_water_goal: defaults.daily_water_goal ?? 2450,
                daily_calorie_goal: defaults.daily_calorie_goal ?? 2200
            };

            if (activeDbType === 'mongo_atlas') {
                await Profile.create(profile);
            } else if (activeDbType === 'mongo_local') {
                localMongoDb.profiles.push(profile);
                saveLocalMongo();
            } else {
                await pool.query(
                    `INSERT INTO profiles (user_id, gender, age, height, weight, units, daily_water_goal, daily_calorie_goal) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                    [profile.user_id, profile.gender, profile.age, profile.height, profile.weight, profile.units, profile.daily_water_goal, profile.daily_calorie_goal]
                );
            }
        }
        return profile;
    },

    async updateProfile(userId, fields) {
        const numId = Number(userId);
        const p = await this.findProfile(numId);
        if (!p) return null;
        const merged = {
            ...p,
            ...fields,
            reminders: fields.reminders ? { ...(p.reminders || DEFAULT_REMINDERS), ...fields.reminders } : (p.reminders || { ...DEFAULT_REMINDERS })
        };

        if (activeDbType === 'mongo_atlas') {
            await Profile.updateOne({ user_id: numId }, { $set: merged });
            return merged;
        }
        if (activeDbType === 'mongo_local') {
            const idx = localMongoDb.profiles.findIndex(pr => pr.user_id === numId);
            if (idx !== -1) {
                localMongoDb.profiles[idx] = merged;
                saveLocalMongo();
            }
            return merged;
        }

        await pool.query(
            `UPDATE profiles SET gender = ?, age = ?, height = ?, weight = ?, units = ?, daily_water_goal = ?, daily_calorie_goal = ? WHERE user_id = ?`,
            [merged.gender, merged.age, merged.height, merged.weight, merged.units, merged.daily_water_goal, merged.daily_calorie_goal, numId]
        );
        return merged;
    },

    async getDailyState(userId, date) {
        const numId = Number(userId);
        if (activeDbType === 'mongo_atlas') {
            const doc = await DailyState.findOne({ user_id: numId, date: date }).lean();
            return doc ? { water: doc.water, calories: doc.calories } : null;
        }
        if (activeDbType === 'mongo_local') {
            const st = localMongoDb.dailyState.find(s => s.user_id === numId && s.date === date);
            return st ? { water: st.water, calories: st.calories } : null;
        }
        const [rows] = await pool.query('SELECT * FROM daily_state WHERE user_id = ? AND date = ?', [numId, date]);
        return rows[0] || null;
    },

    async setDailyState(userId, date, water, calories) {
        const numId = Number(userId);
        if (activeDbType === 'mongo_atlas') {
            await DailyState.findOneAndUpdate({ user_id: numId, date: date }, { water: water, calories: calories }, { upsert: true });
            return;
        }
        if (activeDbType === 'mongo_local') {
            const idx = localMongoDb.dailyState.findIndex(s => s.user_id === numId && s.date === date);
            if (idx !== -1) {
                localMongoDb.dailyState[idx].water = water;
                localMongoDb.dailyState[idx].calories = calories;
            } else {
                localMongoDb.dailyState.push({ user_id: numId, date: date, water: water, calories: calories });
            }
            saveLocalMongo();
            return;
        }
        await pool.query(
            `INSERT INTO daily_state (user_id, date, water, calories) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE water = ?, calories = ?`,
            [numId, date, water, calories, water, calories]
        );
    },

    async getLogs(userId) {
        const numId = Number(userId);
        if (activeDbType === 'mongo_atlas') {
            const docs = await HealthLog.find({ user_id: numId }).sort({ date: 1 }).lean();
            return docs.map(d => ({ date: d.date, weight: d.weight, water: d.water, calories: d.calories, notes: d.notes }));
        }
        if (activeDbType === 'mongo_local') {
            const logs = localMongoDb.healthLogs.filter(l => l.user_id === numId).sort((a, b) => a.date.localeCompare(b.date));
            return logs.map(l => ({ date: l.date, weight: l.weight, water: l.water, calories: l.calories, notes: l.notes }));
        }
        const [rows] = await pool.query('SELECT date, weight, water, calories, notes FROM health_logs WHERE user_id = ? ORDER BY date ASC', [numId]);
        return rows.map(r => ({ date: r.date instanceof Date ? r.date.toISOString().split('T')[0] : r.date, weight: r.weight, water: r.water, calories: r.calories, notes: r.notes }));
    },

    async upsertLog(userId, log) {
        const numId = Number(userId);
        const normalizedLog = {
            date: log.date,
            weight: Number(log.weight),
            water: Number(log.water) || 0,
            calories: Number(log.calories) || 0,
            notes: log.notes || ''
        };
        if (activeDbType === 'mongo_atlas') {
            await HealthLog.findOneAndUpdate(
                { user_id: numId, date: normalizedLog.date },
                normalizedLog,
                { upsert: true }
            );
            return normalizedLog;
        }
        if (activeDbType === 'mongo_local') {
            const idx = localMongoDb.healthLogs.findIndex(l => l.user_id === numId && l.date === normalizedLog.date);
            const entry = { user_id: numId, ...normalizedLog };
            if (idx !== -1) {
                localMongoDb.healthLogs[idx] = entry;
            } else {
                localMongoDb.healthLogs.push(entry);
            }
            saveLocalMongo();
            return normalizedLog;
        }
        await pool.query(
            `INSERT INTO health_logs (user_id, date, weight, water, calories, notes) VALUES (?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE weight = ?, water = ?, calories = ?, notes = ?`,
            [numId, normalizedLog.date, normalizedLog.weight, normalizedLog.water, normalizedLog.calories, normalizedLog.notes, normalizedLog.weight, normalizedLog.water, normalizedLog.calories, normalizedLog.notes]
        );
        return normalizedLog;
    },

    async deleteLog(userId, date) {
        const numId = Number(userId);
        if (activeDbType === 'mongo_atlas') {
            await HealthLog.deleteOne({ user_id: numId, date: date });
            return;
        }
        if (activeDbType === 'mongo_local') {
            localMongoDb.healthLogs = localMongoDb.healthLogs.filter(l => !(l.user_id === numId && l.date === date));
            saveLocalMongo();
            return;
        }
        await pool.query('DELETE FROM health_logs WHERE user_id = ? AND date = ?', [numId, date]);
    },

    async clearLogs(userId) {
        const numId = Number(userId);
        if (activeDbType === 'mongo_atlas') {
            await HealthLog.deleteMany({ user_id: numId });
            return;
        }
        if (activeDbType === 'mongo_local') {
            localMongoDb.healthLogs = localMongoDb.healthLogs.filter(l => l.user_id !== numId);
            saveLocalMongo();
            return;
        }
        await pool.query('DELETE FROM health_logs WHERE user_id = ?', [numId]);
    },

    // --- Dynamic Catalog Operations ---
    getWorkouts: () => getCatalog('workouts'),
    createWorkout: (workout) => createCatalogItem('workouts', workout),
    deleteWorkout: (id) => deleteCatalogItem('workouts', 'id', id),

    getRecipes: () => getCatalog('recipes'),
    createRecipe: (recipe) => createCatalogItem('recipes', recipe),
    deleteRecipe: (id) => deleteCatalogItem('recipes', 'id', id),

    getTips: () => getCatalog('tips'),
    createTip: (tip) => createCatalogItem('tips', tip),

    getQuotes: () => getCatalog('quotes'),
    createQuote: (quote) => createCatalogItem('quotes', quote),

    getFoods: () => getCatalog('foods'),
    createFood: (food) => createCatalogItem('foods', food),
    deleteFood: (key) => deleteCatalogItem('foods', 'key', key),

    getHealthStatus() {
        return { ok: true, db: activeDbType || 'initializing' };
    },

    async getAllDatabaseRecords() {
        const [workouts, recipes, tips, quotes, foods] = await Promise.all([
            this.getWorkouts(),
            this.getRecipes(),
            this.getTips(),
            this.getQuotes(),
            this.getFoods()
        ]);

        if (activeDbType === 'mongo_atlas') {
            const users = await User.find({}).lean();
            const profiles = await Profile.find({}).lean();
            const healthLogs = await HealthLog.find({}).lean();
            const dailyState = await DailyState.find({}).lean();
            return {
                users: users.map(u => ({ id: u.userId, email: u.email, name: u.name, phone: u.phone || '', role: u.role || 'user', created_at: u.created_at })),
                profiles,
                healthLogs,
                dailyState,
                workouts,
                recipes,
                tips,
                quotes,
                foods,
                activeDbType
            };
        }
        if (activeDbType === 'mongo_local') {
            return {
                users: localMongoDb.users.map(u => ({ id: u.userId, email: u.email, name: u.name, phone: u.phone || '', role: u.role || 'user', created_at: u.created_at })),
                profiles: localMongoDb.profiles,
                healthLogs: localMongoDb.healthLogs,
                dailyState: localMongoDb.dailyState,
                workouts,
                recipes,
                tips,
                quotes,
                foods,
                activeDbType
            };
        }
        const [users] = await pool.query('SELECT id, email, name, created_at FROM users');
        const [profiles] = await pool.query('SELECT * FROM profiles');
        const [healthLogs] = await pool.query('SELECT * FROM health_logs');
        const [dailyState] = await pool.query('SELECT * FROM daily_state');
        return { users, profiles, healthLogs, dailyState, workouts, recipes, tips, quotes, foods, activeDbType };
    }
};

module.exports = db;
