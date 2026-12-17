// NutriBMI Mobile - Dynamic Interactive Exercises & Workout Timer Screen
import React, { useState, useContext, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert, Vibration, Image } from 'react-native';
import { AuthContext } from '../context/AuthContext';
import { buildApiUrl } from '../api/config';

export const ExercisesScreen = () => {
    const { workouts, completeWorkoutSession } = useContext(AuthContext);

    const [activeCategory, setActiveCategory] = useState('all');
    const filteredWorkouts = activeCategory === 'all'
        ? workouts
        : workouts.filter(w => w.category === activeCategory);

    const [selectedWorkout, setSelectedWorkout] = useState(null);
    const [currentStepIdx, setCurrentStepIdx] = useState(0);
    const [isRestMode, setIsRestMode] = useState(false);
    const [timerActive, setTimerActive] = useState(false);
    const [secondsLeft, setSecondsLeft] = useState(0);

    useEffect(() => {
        if (filteredWorkouts.length > 0) {
            const stillPresent = selectedWorkout && filteredWorkouts.find(w => w.id === selectedWorkout.id);
            if (!stillPresent) {
                setSelectedWorkout(filteredWorkouts[0]);
            }
        } else {
            setSelectedWorkout(null);
        }
    }, [workouts, activeCategory]);

    useEffect(() => {
        if (!selectedWorkout || !selectedWorkout.steps || selectedWorkout.steps.length === 0) return;
        setIsRestMode(false);
        setCurrentStepIdx(0);
        setSecondsLeft(selectedWorkout.steps[0].duration || 0);
        setTimerActive(false);
    }, [selectedWorkout]);

    useEffect(() => {
        let interval = null;
        if (!selectedWorkout) return;
        const restGap = selectedWorkout.restGapSeconds || 10;

        if (timerActive && secondsLeft > 0) {
            interval = setInterval(() => {
                setSecondsLeft((prev) => prev - 1);
            }, 1000);
        } else if (secondsLeft === 0 && timerActive) {
            clearInterval(interval);
            Vibration.vibrate(300);

            if (isRestMode) {
                setIsRestMode(false);
                const nextIdx = currentStepIdx + 1;
                setCurrentStepIdx(nextIdx);
                setSecondsLeft(selectedWorkout.steps[nextIdx].duration);
            } else if (currentStepIdx < selectedWorkout.steps.length - 1) {
                setIsRestMode(true);
                setSecondsLeft(restGap);
            } else {
                setTimerActive(false);
                completeWorkoutSession(selectedWorkout.id, selectedWorkout.calories)
                    .then(() => {
                        Alert.alert(
                            '🎉 Workout Complete!',
                            `Congratulations! You finished "${selectedWorkout.name}" and burned an estimated ${selectedWorkout.calories} kcal!`
                        );
                    })
                    .catch(err => Alert.alert('Sync Error', err.message));
            }
        }
        return () => clearInterval(interval);
    }, [timerActive, secondsLeft, isRestMode, currentStepIdx, selectedWorkout]);

    const formatTimer = (totalSecs) => {
        const mins = Math.floor(totalSecs / 60);
        const secs = totalSecs % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    const currentStepObj = selectedWorkout?.steps?.[currentStepIdx];
    const nextStepObj = selectedWorkout?.steps?.[currentStepIdx + 1];
    const restGap = selectedWorkout?.restGapSeconds || 10;

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.content}>
            <Text style={styles.pageTitle}>🏋️ Interactive Fitness Hub</Text>
            <Text style={styles.pageSubtitle}>Live server-synced workouts, step timers & calorie tracking</Text>

            {/* Category Filter Chips */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
                {[
                    { id: 'all', label: 'All' },
                    { id: 'cardio', label: 'Cardio' },
                    { id: 'strength', label: 'Strength' },
                    { id: 'core', label: 'Core' },
                    { id: 'flex', label: 'Flexibility' },
                    { id: 'mobility', label: 'Mobility' }
                ].map(cat => (
                    <TouchableOpacity
                        key={cat.id}
                        style={[styles.filterChip, activeCategory === cat.id && styles.filterChipActive]}
                        onPress={() => setActiveCategory(cat.id)}
                    >
                        <Text style={[styles.filterText, activeCategory === cat.id && styles.filterTextActive]}>
                            {cat.label}
                        </Text>
                    </TouchableOpacity>
                ))}
            </ScrollView>

            {/* Active Workout Timer Card */}
            {selectedWorkout && currentStepObj ? (
                <View style={[styles.card, isRestMode && styles.cardRestBorder]}>
                    <View style={styles.timerHeader}>
                        <View style={[styles.tagBadge, isRestMode && styles.tagBadgeRest]}>
                            <Text style={styles.tagBadgeText}>
                                {isRestMode ? `🧘 REST ${restGap}s GAP` : selectedWorkout.category.toUpperCase()}
                            </Text>
                        </View>
                        <Text style={styles.burnBadge}>
                            {selectedWorkout.calories} kcal • {selectedWorkout.duration} mins total
                        </Text>
                    </View>

                    <Text style={styles.workoutName}>{selectedWorkout.name}</Text>

                    {isRestMode ? (
                        <View style={styles.stepBox}>
                            <Text style={styles.stepTitleRest}>🧘 Rest & Recover ({restGap} Seconds)</Text>
                            <Text style={styles.stepDescRest}>
                                Get Ready for Next Exercise: {nextStepObj ? nextStepObj.title : 'Finish Routine'}
                            </Text>
                        </View>
                    ) : (
                        <View style={styles.stepBox}>
                            {!!(currentStepObj.image || selectedWorkout.image) && (
                                <Image
                                    source={{ uri: buildApiUrl(currentStepObj.image || selectedWorkout.image) }}
                                    style={styles.stepImage}
                                    resizeMode="cover"
                                />
                            )}
                            <Text style={styles.stepTitle}>
                                Step {currentStepIdx + 1} of {selectedWorkout.steps.length}: {currentStepObj.title}
                            </Text>
                            <Text style={styles.stepDesc}>{currentStepObj.desc}</Text>
                        </View>
                    )}

                    <Text style={[styles.timerDisplay, isRestMode && { color: '#f59e0b' }]}>
                        {formatTimer(secondsLeft)}
                    </Text>

                    <View style={styles.timerControls}>
                        <TouchableOpacity
                            style={[styles.timerBtn, timerActive ? styles.pauseBtn : styles.playBtn]}
                            onPress={() => setTimerActive(!timerActive)}
                            activeOpacity={0.8}
                        >
                            <Text style={styles.timerBtnText}>
                                {timerActive ? '⏸️ Pause' : isRestMode ? '▶️ Resume Rest' : '▶️ Start Exercise'}
                            </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.resetBtn}
                            onPress={() => {
                                setTimerActive(false);
                                setIsRestMode(false);
                                setCurrentStepIdx(0);
                                setSecondsLeft(selectedWorkout.steps[0].duration);
                            }}
                        >
                            <Text style={styles.resetBtnText}>🔄 Reset</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            ) : (
                <View style={styles.card}>
                    <Text style={styles.catalogSub}>Loading workouts from NutriBMI server...</Text>
                </View>
            )}

            {/* Catalog Selector */}
            <Text style={styles.sectionTitle}>💪 Select Workout Routine</Text>
            {filteredWorkouts.map((item) => {
                const isSelected = selectedWorkout?.id === item.id;
                return (
                    <TouchableOpacity
                        key={item.id}
                        style={[styles.catalogCard, isSelected && styles.catalogCardSelected]}
                        onPress={() => setSelectedWorkout(item)}
                        activeOpacity={0.8}
                    >
                        {item.image ? (
                            <Image
                                source={{ uri: buildApiUrl(item.image) }}
                                style={styles.catalogThumb}
                                resizeMode="cover"
                            />
                        ) : (
                            <Text style={styles.catalogIcon}>{item.icon || '💪'}</Text>
                        )}
                        <View style={{ flex: 1 }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                <Text style={styles.catalogTitle}>{item.name}</Text>
                                {item.recommended && (
                                    <Text style={styles.recommendedBadge}>Recommended</Text>
                                )}
                            </View>
                            <Text style={styles.catalogSub}>{item.description}</Text>
                            <View style={styles.metaRow}>
                                <Text style={styles.metaText}>⏱️ {item.duration} mins</Text>
                                <Text style={styles.metaText}>🔥 {item.calories} kcal</Text>
                                <Text style={styles.metaText}>🛡️ {item.difficulty}</Text>
                            </View>
                        </View>
                    </TouchableOpacity>
                );
            })}
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#090d16' },
    content: { padding: 16, paddingBottom: 30 },
    pageTitle: { color: '#f8fafc', fontSize: 22, fontWeight: '800', marginBottom: 4 },
    pageSubtitle: { color: '#94a3b8', fontSize: 13, marginBottom: 12 },
    filterScroll: { marginBottom: 14 },
    filterChip: {
        backgroundColor: '#1e293b', borderRadius: 16, paddingHorizontal: 14, paddingVertical: 6,
        marginRight: 8, borderWidth: 1, borderColor: '#334155'
    },
    filterChipActive: { backgroundColor: 'rgba(16, 185, 129, 0.2)', borderColor: '#10b981' },
    filterText: { color: '#94a3b8', fontSize: 12, fontWeight: '600' },
    filterTextActive: { color: '#10b981', fontWeight: '700' },
    card: {
        backgroundColor: '#0f172a', borderRadius: 18, padding: 18,
        borderWidth: 1, borderColor: '#1e293b', marginBottom: 16
    },
    cardRestBorder: { borderColor: '#f59e0b' },
    timerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
    tagBadge: {
        backgroundColor: 'rgba(16, 185, 129, 0.15)', paddingHorizontal: 10, paddingVertical: 4,
        borderRadius: 10, borderWidth: 1, borderColor: 'rgba(16, 185, 129, 0.4)'
    },
    tagBadgeRest: { backgroundColor: 'rgba(245, 158, 11, 0.15)', borderColor: 'rgba(245, 158, 11, 0.4)' },
    tagBadgeText: { color: '#10b981', fontSize: 11, fontWeight: '800' },
    burnBadge: { color: '#94a3b8', fontSize: 12, fontWeight: '600' },
    workoutName: { color: '#f8fafc', fontSize: 18, fontWeight: '800', marginBottom: 12 },
    stepBox: { backgroundColor: '#1e293b', borderRadius: 12, padding: 12, marginBottom: 12 },
    stepImage: { width: '100%', height: 180, borderRadius: 10, marginBottom: 10, backgroundColor: '#0f172a' },
    catalogThumb: { width: 64, height: 64, borderRadius: 12, backgroundColor: '#1e293b' },
    stepTitle: { color: '#10b981', fontSize: 14, fontWeight: '700', marginBottom: 4 },
    stepDesc: { color: '#cbd5e1', fontSize: 12 },
    stepTitleRest: { color: '#f59e0b', fontSize: 14, fontWeight: '700', marginBottom: 4 },
    stepDescRest: { color: '#fef08a', fontSize: 12 },
    timerDisplay: { color: '#f8fafc', fontSize: 48, fontWeight: '900', textAlign: 'center', marginVertical: 10, letterSpacing: 2 },
    timerControls: { flexDirection: 'row', gap: 10, marginTop: 8 },
    timerBtn: { flex: 2, paddingVertical: 12, borderRadius: 12, alignItems: 'center' },
    playBtn: { backgroundColor: '#10b981' },
    pauseBtn: { backgroundColor: '#f59e0b' },
    timerBtnText: { color: '#090d16', fontSize: 15, fontWeight: '800' },
    resetBtn: {
        flex: 1, backgroundColor: '#1e293b', borderRadius: 12, borderWidth: 1,
        borderColor: '#334155', alignItems: 'center', justifyContent: 'center'
    },
    resetBtnText: { color: '#cbd5e1', fontSize: 13, fontWeight: '600' },
    sectionTitle: { color: '#f8fafc', fontSize: 16, fontWeight: '700', marginBottom: 12 },
    catalogCard: {
        backgroundColor: '#0f172a', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: '#1e293b',
        flexDirection: 'row', gap: 12, alignItems: 'center', marginBottom: 10
    },
    catalogCardSelected: { borderColor: '#10b981', backgroundColor: 'rgba(16, 185, 129, 0.08)' },
    catalogIcon: { fontSize: 28 },
    catalogTitle: { color: '#f8fafc', fontSize: 15, fontWeight: '700', marginBottom: 2 },
    recommendedBadge: {
        color: '#10b981', fontSize: 10, fontWeight: '700',
        backgroundColor: 'rgba(16, 185, 129, 0.15)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8
    },
    catalogSub: { color: '#94a3b8', fontSize: 12, marginBottom: 6 },
    metaRow: { flexDirection: 'row', gap: 10 },
    metaText: { color: '#64748b', fontSize: 11 }
});
