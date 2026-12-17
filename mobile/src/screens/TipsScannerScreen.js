// NutriBMI Mobile - Dynamic Tips, Recipes & AI Food Scanner Screen
import React, { useState, useContext, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, TextInput, ActivityIndicator, Alert } from 'react-native';
import { AuthContext } from '../context/AuthContext';
import { NutriMobileAPI } from '../api/client';

export const TipsScannerScreen = () => {
    const { foods, tips, tipsSummary, recipes, addCalorieIntake } = useContext(AuthContext);

    const [foodType, setFoodType] = useState('');
    const [portionWeight, setPortionWeight] = useState('150');
    const [scanning, setScanning] = useState(false);
    const [scanResult, setScanResult] = useState(null);

    useEffect(() => {
        if (!foodType && foods.length > 0) {
            setFoodType(foods[0].key);
        }
    }, [foods, foodType]);

    const handleAnalyze = async () => {
        const weightNum = parseFloat(portionWeight);
        if (isNaN(weightNum) || weightNum <= 0) {
            Alert.alert('Invalid Weight', 'Enter a valid weight in grams.');
            return;
        }
        setScanning(true);
        setScanResult(null);
        try {
            const res = await NutriMobileAPI.analyzeFood(foodType || undefined, weightNum);
            setScanResult(res);
        } catch (e) {
            Alert.alert('Analysis Failed', e.message);
        } finally {
            setScanning(false);
        }
    };

    const handleLogMeal = async () => {
        if (scanResult && scanResult.calories) {
            try {
                await addCalorieIntake(scanResult.calories);
                Alert.alert('Logged', `Added ${scanResult.calories} kcal to your daily intake!`);
            } catch (e) {
                Alert.alert('Sync Failed', e.message);
            }
        }
    };

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.content}>
            <Text style={styles.pageTitle}>🥗 Nutrition, Recipes & Scanner</Text>
            <Text style={styles.pageSubtitle}>Live personalized targets, recipes, and meal analysis from server</Text>

            {/* Live Weight-Based Nutrition Summary */}
            {tipsSummary && (
                <View style={styles.card}>
                    <Text style={styles.cardHeaderTitle}>📊 Personalized Daily Targets ({tipsSummary.weight} kg)</Text>
                    <View style={styles.macrosRow}>
                        <View style={styles.macroCol}>
                            <Text style={styles.macroVal}>{tipsSummary.targetCalories}</Text>
                            <Text style={styles.macroLabel}>kcal / day</Text>
                        </View>
                        <View style={styles.macroCol}>
                            <Text style={styles.macroVal}>{tipsSummary.proteinTarget}g</Text>
                            <Text style={styles.macroLabel}>Protein</Text>
                        </View>
                        <View style={styles.macroCol}>
                            <Text style={styles.macroVal}>{tipsSummary.hydrationLiters}L</Text>
                            <Text style={styles.macroLabel}>Hydration</Text>
                        </View>
                        <View style={styles.macroCol}>
                            <Text style={styles.macroVal}>{tipsSummary.fiberTarget}g</Text>
                            <Text style={styles.macroLabel}>Fiber</Text>
                        </View>
                    </View>
                </View>
            )}

            {/* AI Scanner Card */}
            <View style={styles.card}>
                <Text style={styles.cardHeaderTitle}>🔍 AI Food Calorie Scanner</Text>

                <Text style={styles.label}>Select Food Item</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.foodPickerScroll}>
                    {foods.map((f) => (
                        <TouchableOpacity
                            key={f.key}
                            style={[styles.foodChip, foodType === f.key && styles.foodChipActive]}
                            onPress={() => setFoodType(f.key)}
                        >
                            <Text style={[styles.foodChipText, foodType === f.key && styles.foodChipTextActive]}>
                                {f.icon} {f.label}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>

                <Text style={styles.label}>Portion Weight (Grams)</Text>
                <TextInput
                    style={styles.input}
                    keyboardType="numeric"
                    value={portionWeight}
                    onChangeText={setPortionWeight}
                    placeholder="e.g. 150"
                    placeholderTextColor="#64748b"
                />

                <TouchableOpacity
                    style={[styles.analyzeBtn, scanning && styles.disabledBtn]}
                    onPress={handleAnalyze}
                    disabled={scanning}
                    activeOpacity={0.8}
                >
                    {scanning ? (
                        <ActivityIndicator color="#090d16" />
                    ) : (
                        <Text style={styles.analyzeBtnText}>⚡ Analyze Meal Nutrition</Text>
                    )}
                </TouchableOpacity>

                {scanResult && (
                    <View style={styles.resultBox}>
                        <View style={styles.resultHeader}>
                            <Text style={styles.resultFoodName}>{scanResult.name}</Text>
                            <Text style={styles.gradeBadge}>{scanResult.grade}</Text>
                        </View>

                        <Text style={styles.calResultVal}>{scanResult.calories} <Text style={{ fontSize: 16 }}>kcal</Text></Text>

                        <View style={styles.macrosRow}>
                            <View style={styles.macroCol}>
                                <Text style={styles.macroVal}>{scanResult.protein}g</Text>
                                <Text style={styles.macroLabel}>Protein</Text>
                            </View>
                            <View style={styles.macroCol}>
                                <Text style={styles.macroVal}>{scanResult.carbs}g</Text>
                                <Text style={styles.macroLabel}>Carbs</Text>
                            </View>
                            <View style={styles.macroCol}>
                                <Text style={styles.macroVal}>{scanResult.fats}g</Text>
                                <Text style={styles.macroLabel}>Fats</Text>
                            </View>
                        </View>

                        <Text style={styles.tipText}>💡 {scanResult.tip}</Text>

                        <TouchableOpacity style={styles.logMealBtn} onPress={handleLogMeal} activeOpacity={0.8}>
                            <Text style={styles.logMealBtnText}>+ Log Meal ({scanResult.calories} kcal)</Text>
                        </TouchableOpacity>
                    </View>
                )}
            </View>

            {/* Dynamic Recommended Recipes */}
            <Text style={styles.sectionTitle}>🍽️ Personalized Meal Ideas</Text>
            {recipes.map((recipe) => (
                <View key={recipe.id} style={styles.tipCard}>
                    <View style={styles.resultHeader}>
                        <Text style={styles.tipTitle}>{recipe.emoji} {recipe.name}</Text>
                        {recipe.recommended && <Text style={styles.gradeBadge}>Ideal for BMI</Text>}
                    </View>
                    <Text style={styles.tipBody}>{recipe.desc}</Text>
                    <Text style={styles.recipeMeta}>
                        🔥 {recipe.calories} kcal • P: {recipe.macros?.protein}g • C: {recipe.macros?.carbs}g • F: {recipe.macros?.fats}g • ⏱️ {recipe.prepTime}
                    </Text>
                </View>
            ))}

            {/* Dynamic Scientific Nutrition Tips */}
            <Text style={styles.sectionTitle}>📚 Personalized Nutrition Rules</Text>
            {tips.map((tip) => (
                <View key={tip.id} style={styles.tipCard}>
                    <Text style={styles.tipTitle}>{tip.title}</Text>
                    <Text style={styles.tipBody}>{tip.desc}</Text>
                </View>
            ))}
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#090d16' },
    content: { padding: 16, paddingBottom: 30 },
    pageTitle: { color: '#f8fafc', fontSize: 22, fontWeight: '800', marginBottom: 4 },
    pageSubtitle: { color: '#94a3b8', fontSize: 13, marginBottom: 16 },
    card: {
        backgroundColor: '#0f172a', borderRadius: 18, padding: 18,
        borderWidth: 1, borderColor: '#1e293b', marginBottom: 16
    },
    cardHeaderTitle: { color: '#f8fafc', fontSize: 16, fontWeight: '700', marginBottom: 14 },
    label: { color: '#cbd5e1', fontSize: 12, fontWeight: '600', marginBottom: 8 },
    foodPickerScroll: { marginBottom: 14 },
    foodChip: {
        backgroundColor: '#1e293b', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 8,
        marginRight: 8, borderWidth: 1, borderColor: '#334155'
    },
    foodChipActive: { backgroundColor: 'rgba(16, 185, 129, 0.2)', borderColor: '#10b981' },
    foodChipText: { color: '#94a3b8', fontSize: 13, fontWeight: '600' },
    foodChipTextActive: { color: '#10b981', fontWeight: '700' },
    input: {
        backgroundColor: '#1e293b', borderRadius: 12, borderWidth: 1, borderColor: '#334155',
        color: '#f8fafc', paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, marginBottom: 14
    },
    analyzeBtn: { backgroundColor: '#10b981', borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
    disabledBtn: { opacity: 0.7 },
    analyzeBtnText: { color: '#090d16', fontSize: 15, fontWeight: '800' },
    resultBox: { marginTop: 16, paddingTop: 16, borderTopWidth: 1, borderTopColor: '#1e293b' },
    resultHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, gap: 8 },
    resultFoodName: { color: '#f8fafc', fontSize: 16, fontWeight: '700', flex: 1 },
    gradeBadge: {
        color: '#10b981', backgroundColor: 'rgba(16, 185, 129, 0.15)',
        paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10, fontSize: 11, fontWeight: '700'
    },
    calResultVal: { color: '#f59e0b', fontSize: 32, fontWeight: '900', marginBottom: 12 },
    macrosRow: {
        flexDirection: 'row', backgroundColor: '#1e293b', borderRadius: 12,
        padding: 10, justifyContent: 'space-around', marginBottom: 12
    },
    macroCol: { alignItems: 'center' },
    macroVal: { color: '#f8fafc', fontSize: 14, fontWeight: '700' },
    macroLabel: { color: '#64748b', fontSize: 11 },
    tipText: { color: '#cbd5e1', fontSize: 12, lineHeight: 17, marginBottom: 14 },
    logMealBtn: {
        backgroundColor: 'rgba(245, 158, 11, 0.15)', borderWidth: 1,
        borderColor: 'rgba(245, 158, 11, 0.4)', borderRadius: 12, paddingVertical: 10, alignItems: 'center'
    },
    logMealBtnText: { color: '#f59e0b', fontSize: 14, fontWeight: '700' },
    sectionTitle: { color: '#f8fafc', fontSize: 16, fontWeight: '700', marginBottom: 12, marginTop: 4 },
    tipCard: {
        backgroundColor: '#0f172a', borderRadius: 14, padding: 16,
        borderWidth: 1, borderColor: '#1e293b', marginBottom: 10
    },
    tipTitle: { color: '#10b981', fontSize: 14, fontWeight: '700', marginBottom: 6, flex: 1 },
    tipBody: { color: '#cbd5e1', fontSize: 13, lineHeight: 18 },
    recipeMeta: { color: '#94a3b8', fontSize: 11, marginTop: 8, fontWeight: '600' }
});
