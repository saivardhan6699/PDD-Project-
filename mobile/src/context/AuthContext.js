// NutriBMI Mobile - Global Dynamic State & Auth Context
import React, { createContext, useState } from 'react';
import { NutriMobileAPI } from '../api/client';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [token, setToken] = useState(null);
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(false);

    // Dynamic Profile & Preferences State (populated from backend)
    const [profile, setProfile] = useState(null);
    const [units, setUnits] = useState('metric');
    const [theme, setTheme] = useState('dark');
    const [reminders, setReminders] = useState({
        enabled: false,
        waterInterval: 120,
        breakfastTime: '08:00',
        lunchTime: '13:00',
        dinnerTime: '20:00'
    });

    // Dynamic Daily Health Tracking State
    const [dailyWater, setDailyWater] = useState(0);
    const [dailyCalories, setDailyCalories] = useState(0);
    const [dailyWaterGoal, setDailyWaterGoal] = useState(0);
    const [dailyCalorieGoal, setDailyCalorieGoal] = useState(0);
    const [metrics, setMetrics] = useState(null);

    // Dynamic Catalog & Log States
    const [logs, setLogs] = useState([]);
    const [workouts, setWorkouts] = useState([]);
    const [recipes, setRecipes] = useState([]);
    const [tips, setTips] = useState([]);
    const [tipsSummary, setTipsSummary] = useState(null);
    const [foods, setFoods] = useState([]);
    const [dailyQuote, setDailyQuote] = useState(null);

    const loadCatalogs = async () => {
        try {
            const [workoutsRes, recipesRes, tipsRes, quotesRes, foodsRes] = await Promise.all([
                NutriMobileAPI.getWorkouts(),
                NutriMobileAPI.getRecipes(),
                NutriMobileAPI.getTips(),
                NutriMobileAPI.getDailyQuote(false),
                NutriMobileAPI.getFoods()
            ]);

            setWorkouts(workoutsRes.workouts || []);
            setRecipes(recipesRes.recipes || []);
            setTips(tipsRes.tips || []);
            setTipsSummary(tipsRes.summary || null);
            setDailyQuote(quotesRes.quote || null);
            setFoods(foodsRes.foods || []);
        } catch (e) {
            console.warn('Failed loading dynamic catalogs:', e.message);
        }
    };

    const loadUserData = async () => {
        const data = await NutriMobileAPI.getProfile();
        if (data.profile) {
            setProfile({
                name: data.name || '',
                gender: data.profile.gender || 'male',
                age: data.profile.age ?? 0,
                height: data.profile.height ?? 0,
                weight: data.profile.weight ?? 0,
                activityLevel: data.profile.activityLevel || 'light'
            });
            setUnits(data.units || 'metric');
            setTheme(data.theme || 'dark');
            if (data.reminders) setReminders(data.reminders);
            setDailyWater(data.dailyWater ?? 0);
            setDailyCalories(data.dailyCalories ?? 0);
            setDailyWaterGoal(data.dailyWaterGoal ?? 0);
            setDailyCalorieGoal(data.dailyCalorieGoal ?? 0);
            setMetrics(data.metrics || null);
        }

        const logsData = await NutriMobileAPI.getLogs();
        setLogs((logsData.logs || []).slice().reverse());

        await loadCatalogs();
    };

    const loginUser = async (email, password) => {
        setLoading(true);
        try {
            const res = await NutriMobileAPI.login(email, password);
            NutriMobileAPI.setToken(res.token);
            setToken(res.token);
            setUser(res.user);
            await loadUserData();
            setLoading(false);
            return { success: true };
        } catch (err) {
            setLoading(false);
            return { success: false, error: err.message };
        }
    };

    const registerUser = async (name, email, phone, password) => {
        setLoading(true);
        try {
            const res = await NutriMobileAPI.register(name, email, phone, password);
            NutriMobileAPI.setToken(res.token);
            setToken(res.token);
            setUser(res.user);
            await loadUserData();
            setLoading(false);
            return { success: true };
        } catch (err) {
            setLoading(false);
            return { success: false, error: err.message };
        }
    };

    const logoutUser = () => {
        NutriMobileAPI.clearToken();
        setToken(null);
        setUser(null);
        setProfile(null);
        setLogs([]);
        setWorkouts([]);
        setRecipes([]);
        setTips([]);
        setFoods([]);
        setDailyQuote(null);
    };

    const saveProfileData = async (updatedProfile, updatedUnits, updatedReminders = null) => {
        const mergedProfile = { ...(profile || {}), ...updatedProfile };
        const nextUnits = updatedUnits || units;
        const nextReminders = updatedReminders || reminders;

        const data = await NutriMobileAPI.updateProfile({
            name: mergedProfile.name,
            gender: mergedProfile.gender,
            age: mergedProfile.age,
            height: mergedProfile.height,
            weight: mergedProfile.weight,
            activityLevel: mergedProfile.activityLevel || 'light',
            units: nextUnits,
            reminders: nextReminders
        });

        setProfile({
            name: data.name || mergedProfile.name,
            gender: data.profile.gender,
            age: data.profile.age,
            height: data.profile.height,
            weight: data.profile.weight,
            activityLevel: data.profile.activityLevel || 'light'
        });
        setUnits(data.units || nextUnits);
        if (data.reminders) setReminders(data.reminders);
        setDailyWaterGoal(data.dailyWaterGoal ?? 0);
        setDailyCalorieGoal(data.dailyCalorieGoal ?? 0);
        setMetrics(data.metrics || null);

        await loadCatalogs();
    };

    const addWaterIntake = async (amount = 250) => {
        const nextWater = dailyWater + amount;
        setDailyWater(nextWater);
        await NutriMobileAPI.updateDailyMetrics(nextWater, dailyCalories);
    };

    const addCalorieIntake = async (amount) => {
        const nextCal = dailyCalories + amount;
        setDailyCalories(nextCal);
        await NutriMobileAPI.updateDailyMetrics(dailyWater, nextCal);
    };

    const completeWorkoutSession = async (workoutId, caloriesBurned) => {
        const res = await NutriMobileAPI.completeWorkout(workoutId, caloriesBurned);
        if (res.dailyCalories !== undefined) {
            setDailyCalories(res.dailyCalories);
        }
        return res;
    };

    const saveBmiLog = async (weightKg, notes = '') => {
        const today = new Date().toISOString().split('T')[0];
        await NutriMobileAPI.saveLog({
            date: today,
            weight: weightKg,
            water: dailyWater,
            calories: dailyCalories,
            notes
        });
        const logsData = await NutriMobileAPI.getLogs();
        setLogs((logsData.logs || []).slice().reverse());
    };

    const deleteBmiLog = async (date) => {
        await NutriMobileAPI.deleteLog(date);
        setLogs(prev => prev.filter(l => l.date !== date));
    };

    const refreshDailyQuote = async (random = true) => {
        const res = await NutriMobileAPI.getDailyQuote(random);
        if (res.quote) setDailyQuote(res.quote);
    };

    return (
        <AuthContext.Provider value={{
            token,
            user,
            loading,
            profile,
            units,
            theme,
            reminders,
            dailyWater,
            dailyCalories,
            dailyWaterGoal,
            dailyCalorieGoal,
            metrics,
            logs,
            workouts,
            recipes,
            tips,
            tipsSummary,
            foods,
            dailyQuote,
            loginUser,
            registerUser,
            logoutUser,
            saveProfileData,
            addWaterIntake,
            addCalorieIntake,
            completeWorkoutSession,
            saveBmiLog,
            deleteBmiLog,
            refreshDailyQuote,
            reloadUserData: loadUserData
        }}>
            {children}
        </AuthContext.Provider>
    );
};
