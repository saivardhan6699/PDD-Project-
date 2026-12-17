// NutriBMI Mobile - Enhanced Dynamic Dashboard Screen
import React, { useContext, useState } from 'react';
import {
    View, Text, StyleSheet, ScrollView, TouchableOpacity,
    RefreshControl, Modal, TextInput, Alert
} from 'react-native';
import { AuthContext } from '../context/AuthContext';

export const DashboardScreen = ({ onNavigateBmi }) => {
    const {
        profile,
        units,
        dailyWater,
        dailyCalories,
        dailyWaterGoal,
        dailyCalorieGoal,
        metrics,
        tipsSummary,
        addWaterIntake,
        addCalorieIntake,
        logs,
        deleteBmiLog,
        dailyQuote,
        refreshDailyQuote,
        reloadUserData
    } = useContext(AuthContext);

    const [refreshing, setRefreshing] = useState(false);
    const [calModalVisible, setCalModalVisible] = useState(false);
    const [calInput, setCalInput] = useState('');

    const onRefresh = async () => {
        setRefreshing(true);
        try {
            await reloadUserData();
        } catch (e) {
            Alert.alert('Refresh Failed', e.message);
        } finally {
            setRefreshing(false);
        }
    };

    const handleAddCalories = async () => {
        const amt = parseInt(calInput, 10);
        if (isNaN(amt) || amt <= 0) {
            Alert.alert('Invalid Calories', 'Please enter a valid positive number.');
            return;
        }
        try {
            await addCalorieIntake(amt);
            setCalInput('');
            setCalModalVisible(false);
        } catch (e) {
            Alert.alert('Sync Error', e.message);
        }
    };

    const handleAddWater = async (amount) => {
        try {
            await addWaterIntake(amount);
        } catch (e) {
            Alert.alert('Sync Error', e.message);
        }
    };

    const handleDeleteLog = (date) => {
        Alert.alert('Delete Log', `Remove entry for ${date}?`, [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Delete',
                style: 'destructive',
                onPress: async () => {
                    try {
                        await deleteBmiLog(date);
                    } catch (e) {
                        Alert.alert('Delete Failed', e.message);
                    }
                }
            }
        ]);
    };

    const bmiValNum = metrics?.bmi != null ? Number(metrics.bmi) : null;
    const bmiVal = bmiValNum != null ? String(bmiValNum) : '--';
    const bmiCategory = metrics?.bmiCategory || 'Unset';
    const bmr = metrics?.bmr || 0;
    const tdee = metrics?.tdee || dailyCalorieGoal || 0;

    let categoryColor = '#10b981';
    if (bmiCategory === 'Underweight') categoryColor = '#06b6d4';
    else if (bmiCategory === 'Overweight') categoryColor = '#f59e0b';
    else if (bmiCategory === 'Obese') categoryColor = '#ef4444';
    else if (bmiCategory === 'Unset') categoryColor = '#64748b';

    const caloriePercent = dailyCalorieGoal > 0 ? Math.min(100, Math.round((dailyCalories / dailyCalorieGoal) * 100)) : 0;
    const waterPercent = dailyWaterGoal > 0 ? Math.min(100, Math.round((dailyWater / dailyWaterGoal) * 100)) : 0;
    const overallScore = Math.round((caloriePercent + waterPercent) / 2);

    const bmiMarkerPct = bmiValNum != null
        ? Math.min(Math.max(((bmiValNum - 15) / 25) * 100, 5), 95)
        : 50;

    const hour = new Date().getHours();
    const greeting = hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';
    const displayName = profile?.name || 'User';

    return (
        <ScrollView
            style={styles.container}
            contentContainerStyle={styles.content}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#10b981" />}
        >
            {/* Hero Greeting Banner */}
            <View style={styles.heroCard}>
                <View style={styles.heroTopRow}>
                    <View style={styles.heroAvatar}>
                        <Text style={styles.heroAvatarText}>{displayName.charAt(0).toUpperCase()}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.heroBadge}>● LIVE MONGODB SYNC</Text>
                        <Text style={styles.welcomeGreeting}>
                            {greeting}, <Text style={styles.highlightName}>{displayName}</Text>
                        </Text>
                    </View>
                    <View style={styles.goalRingBadge}>
                        <Text style={styles.goalRingVal}>{overallScore}%</Text>
                        <Text style={styles.goalRingLbl}>Goal</Text>
                    </View>
                </View>

                <View style={styles.heroStatsStrip}>
                    <View style={styles.heroMiniChip}>
                        <Text style={styles.heroMiniLbl}>BMR</Text>
                        <Text style={styles.heroMiniVal}>{bmr > 0 ? `${bmr} kcal` : '--'}</Text>
                    </View>
                    <View style={styles.heroMiniChip}>
                        <Text style={styles.heroMiniLbl}>TDEE</Text>
                        <Text style={styles.heroMiniVal}>{tdee > 0 ? `${tdee} kcal` : '--'}</Text>
                    </View>
                    <View style={styles.heroMiniChip}>
                        <Text style={styles.heroMiniLbl}>Ideal</Text>
                        <Text style={styles.heroMiniVal}>
                            {metrics?.idealWeightMin > 0
                                ? `${metrics.idealWeightMin}-${metrics.idealWeightMax}kg`
                                : '--'}
                        </Text>
                    </View>
                </View>
            </View>

            {/* Quick Metrics Grid */}
            <View style={styles.metricsGrid}>
                <TouchableOpacity style={[styles.metricCard, styles.accentTopIndigo]} onPress={onNavigateBmi} activeOpacity={0.8}>
                    <View style={styles.cardHeader}>
                        <Text style={styles.cardIcon}>⚖️</Text>
                        <Text style={styles.cardTitle}>Current BMI</Text>
                    </View>
                    <Text style={[styles.bmiScoreText, { color: categoryColor }]}>{bmiVal}</Text>
                    <View style={styles.spectrumBar}>
                        <View style={[styles.spectrumSeg, { width: '20%', backgroundColor: '#06b6d4' }]} />
                        <View style={[styles.spectrumSeg, { width: '35%', backgroundColor: '#10b981' }]} />
                        <View style={[styles.spectrumSeg, { width: '25%', backgroundColor: '#f59e0b' }]} />
                        <View style={[styles.spectrumSeg, { width: '20%', backgroundColor: '#ef4444' }]} />
                        {bmiValNum != null && (
                            <View style={[styles.spectrumDot, { left: `${bmiMarkerPct}%` }]} />
                        )}
                    </View>
                    <View style={[styles.badgePill, { backgroundColor: `${categoryColor}20`, borderColor: `${categoryColor}50` }]}>
                        <Text style={[styles.badgeText, { color: categoryColor }]}>{bmiCategory}</Text>
                    </View>
                </TouchableOpacity>

                <View style={[styles.metricCard, styles.accentTopEmerald]}>
                    <View style={styles.cardHeader}>
                        <Text style={styles.cardIcon}>⚡</Text>
                        <Text style={styles.cardTitle}>Daily Macros</Text>
                    </View>
                    {tipsSummary ? (
                        <View style={styles.macroList}>
                            <Text style={styles.macroLine}>🥩 Protein: <Text style={styles.macroNum}>{tipsSummary.proteinTarget}g</Text></Text>
                            <Text style={styles.macroLine}>🌾 Carbs: <Text style={styles.macroNum}>{tipsSummary.carbsGrams}g</Text></Text>
                            <Text style={styles.macroLine}>🥑 Fats: <Text style={styles.macroNum}>{tipsSummary.fatsGrams}g</Text></Text>
                        </View>
                    ) : (
                        <Text style={styles.bmrSub}>Update profile metrics to view targets</Text>
                    )}
                </View>
            </View>

            {/* Daily Calorie Intake Progress */}
            <View style={styles.progressCard}>
                <View style={styles.progressHeader}>
                    <Text style={styles.progressTitle}>🍎 Daily Calorie Target</Text>
                    <Text style={styles.progressValText}>
                        {dailyCalories} / {dailyCalorieGoal > 0 ? dailyCalorieGoal : '--'} kcal
                    </Text>
                </View>
                <View style={styles.progressBarTrack}>
                    <View style={[styles.progressBarFill, { width: `${caloriePercent}%`, backgroundColor: '#f59e0b' }]} />
                </View>
                <View style={styles.waterActionRow}>
                    <Text style={styles.percentText}>{caloriePercent}% of daily metabolic target</Text>
                    <TouchableOpacity style={styles.addCalBtn} onPress={() => setCalModalVisible(true)} activeOpacity={0.8}>
                        <Text style={styles.addCalBtnText}>+ Add Cal</Text>
                    </TouchableOpacity>
                </View>
            </View>

            {/* Hydration Tracker */}
            <View style={styles.progressCard}>
                <View style={styles.progressHeader}>
                    <Text style={styles.progressTitle}>💧 Daily Water Intake</Text>
                    <Text style={styles.progressValText}>
                        {dailyWater} / {dailyWaterGoal > 0 ? dailyWaterGoal : '--'} ml
                    </Text>
                </View>
                <View style={styles.progressBarTrack}>
                    <View style={[styles.progressBarFill, { width: `${waterPercent}%`, backgroundColor: '#06b6d4' }]} />
                </View>
                <View style={styles.waterActionRow}>
                    <Text style={styles.percentText}>{waterPercent}% hydrated</Text>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                        <TouchableOpacity style={styles.addWaterBtn} onPress={() => handleAddWater(250)} activeOpacity={0.8}>
                            <Text style={styles.addWaterBtnText}>+250ml</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.addWaterBtn} onPress={() => handleAddWater(500)} activeOpacity={0.8}>
                            <Text style={styles.addWaterBtnText}>+500ml</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>

            {/* Dynamic Daily Motivation Quote */}
            {dailyQuote && (
                <View style={styles.quoteCard}>
                    <Text style={styles.quoteText}>"{dailyQuote.text}"</Text>
                    <View style={styles.quoteFooter}>
                        <Text style={styles.quoteAuthor}>— {dailyQuote.author}</Text>
                        <TouchableOpacity onPress={() => refreshDailyQuote(true)}>
                            <Text style={styles.refreshQuoteText}>↻ New Quote</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            )}

            {/* Recent History Logs */}
            <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>📋 Assessment History</Text>
            </View>

            {logs && logs.length > 0 ? (
                logs.slice(0, 8).map((item, idx) => {
                    const hM = (profile?.height || 0) / 100;
                    const computedBmi = hM > 0 ? (item.weight / (hM * hM)).toFixed(1) : '--';
                    const displayWeight = units === 'imperial'
                        ? `${(item.weight * 2.20462).toFixed(1)} lbs`
                        : `${item.weight} kg`;

                    return (
                        <TouchableOpacity
                            key={item.date || idx}
                            style={styles.logCard}
                            onLongPress={() => handleDeleteLog(item.date)}
                            activeOpacity={0.8}
                        >
                            <View style={styles.logLeft}>
                                <Text style={styles.logDate}>{item.date}</Text>
                                <Text style={styles.logSub}>
                                    {displayWeight} | Water: {item.water}ml | Cal: {item.calories}kcal
                                </Text>
                                {!!item.notes && <Text style={styles.logNotes} numberOfLines={1}>{item.notes}</Text>}
                            </View>
                            <View style={styles.logRight}>
                                <Text style={styles.logBmiVal}>BMI {computedBmi}</Text>
                                <TouchableOpacity onPress={() => handleDeleteLog(item.date)}>
                                    <Text style={styles.deleteLink}>Delete</Text>
                                </TouchableOpacity>
                            </View>
                        </TouchableOpacity>
                    );
                })
            ) : (
                <View style={styles.emptyCard}>
                    <Text style={styles.emptyText}>No assessment logs saved yet. Use the BMI Calculator tab to record your first entry!</Text>
                </View>
            )}

            {/* Quick Calorie Modal */}
            <Modal visible={calModalVisible} transparent animationType="fade" onRequestClose={() => setCalModalVisible(false)}>
                <View style={styles.modalOverlay}>
                    <View style={styles.modalCard}>
                        <Text style={styles.modalTitle}>Add Calories</Text>
                        <TextInput
                            style={styles.modalInput}
                            keyboardType="numeric"
                            placeholder="Calories (kcal)"
                            placeholderTextColor="#64748b"
                            value={calInput}
                            onChangeText={setCalInput}
                        />
                        <View style={styles.modalActions}>
                            <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setCalModalVisible(false)}>
                                <Text style={styles.modalCancelText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.modalSaveBtn} onPress={handleAddCalories}>
                                <Text style={styles.modalSaveText}>Log Calories</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#090d16' },
    content: { padding: 16, paddingBottom: 30 },
    heroCard: {
        backgroundColor: '#0f172a', padding: 16, borderRadius: 20,
        borderWidth: 1, borderColor: 'rgba(16, 185, 129, 0.3)', marginBottom: 16
    },
    heroTopRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
    heroAvatar: {
        width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(16, 185, 129, 0.2)',
        borderWidth: 1, borderColor: '#10b981', alignItems: 'center', justifyContent: 'center'
    },
    heroAvatarText: { color: '#10b981', fontSize: 18, fontWeight: '800' },
    heroBadge: { color: '#10b981', fontSize: 10, fontWeight: '800', letterSpacing: 0.7, marginBottom: 2 },
    welcomeGreeting: { color: '#f8fafc', fontSize: 17, fontWeight: '700' },
    highlightName: { color: '#10b981' },
    goalRingBadge: {
        width: 54, height: 54, borderRadius: 27, backgroundColor: 'rgba(16, 185, 129, 0.14)',
        borderWidth: 2, borderColor: '#10b981', alignItems: 'center', justifyContent: 'center'
    },
    goalRingVal: { color: '#f8fafc', fontSize: 14, fontWeight: '800' },
    goalRingLbl: { color: '#94a3b8', fontSize: 9, fontWeight: '600' },
    heroStatsStrip: { flexDirection: 'row', gap: 8 },
    heroMiniChip: {
        flex: 1, backgroundColor: '#1e293b', borderRadius: 12, paddingVertical: 8, paddingHorizontal: 10,
        borderWidth: 1, borderColor: '#334155'
    },
    heroMiniLbl: { color: '#94a3b8', fontSize: 10, fontWeight: '600', marginBottom: 2 },
    heroMiniVal: { color: '#f8fafc', fontSize: 12, fontWeight: '700' },
    metricsGrid: { flexDirection: 'row', gap: 12, marginBottom: 16 },
    metricCard: {
        flex: 1, backgroundColor: '#0f172a', borderRadius: 18, padding: 14,
        borderWidth: 1, borderColor: '#1e293b'
    },
    accentTopIndigo: { borderTopWidth: 2, borderTopColor: '#22d3ee' },
    accentTopEmerald: { borderTopWidth: 2, borderTopColor: '#10b981' },
    cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
    cardIcon: { fontSize: 16 },
    cardTitle: { color: '#cbd5e1', fontSize: 12, fontWeight: '600' },
    bmiScoreText: { fontSize: 28, fontWeight: '800', marginBottom: 8 },
    spectrumBar: {
        height: 7, borderRadius: 4, flexDirection: 'row', overflow: 'visible',
        backgroundColor: '#1e293b', marginBottom: 10, position: 'relative'
    },
    spectrumSeg: { height: '100%' },
    spectrumDot: {
        position: 'absolute', top: -3, width: 12, height: 12, borderRadius: 6,
        backgroundColor: '#ffffff', borderWidth: 2, borderColor: '#090d16', marginLeft: -6
    },
    macroList: { gap: 6, marginTop: 2 },
    macroLine: { color: '#cbd5e1', fontSize: 12, fontWeight: '600' },
    macroNum: { color: '#10b981', fontWeight: '800' },
    bmrSub: { color: '#64748b', fontSize: 11 },
    badgePill: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, borderWidth: 1 },
    badgeText: { fontSize: 11, fontWeight: '700' },
    progressCard: {
        backgroundColor: '#0f172a', borderRadius: 18, padding: 16,
        borderWidth: 1, borderColor: '#1e293b', marginBottom: 14
    },
    progressHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
    progressTitle: { color: '#f8fafc', fontSize: 14, fontWeight: '700' },
    progressValText: { color: '#94a3b8', fontSize: 12, fontWeight: '600' },
    progressBarTrack: { height: 10, backgroundColor: '#1e293b', borderRadius: 5, overflow: 'hidden', marginBottom: 8 },
    progressBarFill: { height: '100%', borderRadius: 5 },
    waterActionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 },
    percentText: { color: '#64748b', fontSize: 11, flex: 1 },
    addWaterBtn: {
        backgroundColor: 'rgba(6, 182, 212, 0.15)', borderWidth: 1,
        borderColor: 'rgba(6, 182, 212, 0.4)', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 14
    },
    addWaterBtnText: { color: '#06b6d4', fontSize: 11, fontWeight: '700' },
    addCalBtn: {
        backgroundColor: 'rgba(245, 158, 11, 0.15)', borderWidth: 1,
        borderColor: 'rgba(245, 158, 11, 0.4)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14
    },
    addCalBtnText: { color: '#f59e0b', fontSize: 12, fontWeight: '700' },
    quoteCard: {
        backgroundColor: '#0f172a', borderRadius: 18, padding: 16,
        borderWidth: 1, borderColor: '#1e293b', marginBottom: 14
    },
    quoteText: { color: '#e2e8f0', fontSize: 13, fontStyle: 'italic', lineHeight: 19, marginBottom: 8 },
    quoteFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    quoteAuthor: { color: '#64748b', fontSize: 12, fontWeight: '600' },
    refreshQuoteText: { color: '#10b981', fontSize: 12, fontWeight: '700' },
    sectionHeader: { marginTop: 8, marginBottom: 12 },
    sectionTitle: { color: '#f8fafc', fontSize: 16, fontWeight: '700' },
    logCard: {
        backgroundColor: '#0f172a', borderRadius: 14, padding: 14, borderWidth: 1, borderColor: '#1e293b',
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10
    },
    logLeft: { gap: 2, flex: 1, paddingRight: 8 },
    logDate: { color: '#f8fafc', fontSize: 14, fontWeight: '600' },
    logSub: { color: '#64748b', fontSize: 12 },
    logNotes: { color: '#94a3b8', fontSize: 11, marginTop: 2 },
    logRight: { alignItems: 'flex-end', gap: 4 },
    logBmiVal: { color: '#f8fafc', fontSize: 15, fontWeight: '800' },
    deleteLink: { color: '#ef4444', fontSize: 11, fontWeight: '700' },
    emptyCard: {
        backgroundColor: '#0f172a', borderRadius: 14, padding: 20,
        borderWidth: 1, borderColor: '#1e293b', alignItems: 'center'
    },
    emptyText: { color: '#64748b', fontSize: 13, textAlign: 'center' },
    modalOverlay: { flex: 1, backgroundColor: 'rgba(3,5,10,0.85)', justifyContent: 'center', padding: 20 },
    modalCard: { backgroundColor: '#0f172a', borderRadius: 18, padding: 20, borderWidth: 1, borderColor: '#1e293b' },
    modalTitle: { color: '#f8fafc', fontSize: 17, fontWeight: '800', marginBottom: 12 },
    modalInput: {
        backgroundColor: '#1e293b', borderRadius: 12, borderWidth: 1, borderColor: '#334155',
        color: '#f8fafc', paddingHorizontal: 14, paddingVertical: 10, fontSize: 15, marginBottom: 16
    },
    modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
    modalCancelBtn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10, borderWidth: 1, borderColor: '#334155' },
    modalCancelText: { color: '#94a3b8', fontWeight: '600' },
    modalSaveBtn: { backgroundColor: '#10b981', paddingHorizontal: 18, paddingVertical: 10, borderRadius: 10 },
    modalSaveText: { color: '#090d16', fontWeight: '800' }
});
