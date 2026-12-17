// NutriBMI Mobile - Dynamic BMI Calculator Screen
import React, { useState, useContext, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Alert } from 'react-native';
import { AuthContext } from '../context/AuthContext';

export const BmiCalculatorScreen = () => {
    const { profile, units, saveProfileData, saveBmiLog } = useContext(AuthContext);

    const [gender, setGender] = useState(profile?.gender || 'male');
    const [age, setAge] = useState(profile?.age ? String(profile.age) : '');
    const [height, setHeight] = useState(profile?.height ? String(profile.height) : '');
    const [weight, setWeight] = useState(profile?.weight ? String(profile.weight) : '');
    const [activeUnits, setActiveUnits] = useState(units || 'metric');
    const [activityLevel, setActivityLevel] = useState(profile?.activityLevel || 'light');

    useEffect(() => {
        if (profile) {
            setGender(profile.gender || 'male');
            setAge(profile.age ? String(profile.age) : '');
            setHeight(
                activeUnits === 'imperial' && profile.height
                    ? String(Math.round(profile.height / 2.54))
                    : (profile.height ? String(profile.height) : '')
            );
            setWeight(
                activeUnits === 'imperial' && profile.weight
                    ? String(Math.round(profile.weight * 2.20462))
                    : (profile.weight ? String(profile.weight) : '')
            );
            setActivityLevel(profile.activityLevel || 'light');
        }
    }, [profile]);

    const handleUnitChange = (nextUnit) => {
        if (nextUnit === activeUnits) return;
        const h = parseFloat(height);
        const w = parseFloat(weight);
        if (!isNaN(h) && h > 0) {
            setHeight(nextUnit === 'imperial' ? String(Math.round(h / 2.54)) : String(Math.round(h * 2.54)));
        }
        if (!isNaN(w) && w > 0) {
            setWeight(nextUnit === 'imperial' ? String(Math.round(w * 2.20462)) : String((w / 2.20462).toFixed(1)));
        }
        setActiveUnits(nextUnit);
    };

    const numHeight = parseFloat(height) || 0;
    const numWeight = parseFloat(weight) || 0;
    const numAge = parseInt(age, 10) || 25;

    let bmiScore = 0;
    if (numHeight > 0 && numWeight > 0) {
        if (activeUnits === 'imperial') {
            bmiScore = (numWeight / (numHeight * numHeight)) * 703;
        } else {
            const heightM = numHeight / 100;
            bmiScore = numWeight / (heightM * heightM);
        }
    }

    const bmiFormatted = bmiScore > 0 ? bmiScore.toFixed(1) : '--';

    let category = 'Unset';
    let categoryColor = '#64748b';
    let advice = 'Enter your height and weight above to calculate your BMI.';

    if (bmiScore > 0) {
        if (bmiScore < 18.5) {
            category = 'Underweight';
            categoryColor = '#06b6d4';
            advice = 'Consider increasing caloric intake with nutrient-dense foods and strength training.';
        } else if (bmiScore < 25) {
            category = 'Normal Weight';
            categoryColor = '#10b981';
            advice = 'Great job! Maintain a balanced diet and regular physical activity.';
        } else if (bmiScore < 30) {
            category = 'Overweight';
            categoryColor = '#f59e0b';
            advice = 'Aim for daily aerobic exercises and moderate calorie intake control.';
        } else {
            category = 'Obesity';
            categoryColor = '#ef4444';
            advice = 'Consult a nutritionist or healthcare professional for personalized guidance.';
        }
    }

    let minIdealWeight = 0;
    let maxIdealWeight = 0;
    if (numHeight > 0) {
        if (activeUnits === 'imperial') {
            minIdealWeight = Math.round((18.5 * (numHeight * numHeight)) / 703);
            maxIdealWeight = Math.round((24.9 * (numHeight * numHeight)) / 703);
        } else {
            const hM = numHeight / 100;
            minIdealWeight = Math.round(18.5 * hM * hM);
            maxIdealWeight = Math.round(24.9 * hM * hM);
        }
    }

    const handleSaveLog = async () => {
        if (numHeight <= 0 || numWeight <= 0) {
            Alert.alert('Invalid Metrics', 'Please enter valid height and weight values.');
            return;
        }
        const metricHeight = activeUnits === 'imperial' ? parseFloat((numHeight * 2.54).toFixed(1)) : numHeight;
        const metricWeight = activeUnits === 'imperial' ? parseFloat((numWeight / 2.20462).toFixed(1)) : numWeight;

        try {
            await saveProfileData(
                { gender, age: numAge, height: metricHeight, weight: metricWeight, activityLevel },
                activeUnits
            );
            await saveBmiLog(metricWeight, `BMI calculated: ${bmiFormatted} (${category}). Age: ${numAge}.`);
            Alert.alert('Assessment Saved', `Your BMI of ${bmiFormatted} (${category}) has been saved to the server!`);
        } catch (e) {
            Alert.alert('Save Failed', e.message);
        }
    };

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <Text style={styles.pageTitle}>⚖️ Scientific BMI Calculator</Text>
            <Text style={styles.pageSubtitle}>Calculate your Body Mass Index based on WHO standards</Text>

            <View style={styles.card}>
                <Text style={styles.cardLabel}>Select Gender</Text>
                <View style={styles.genderRow}>
                    <TouchableOpacity
                        style={[styles.genderBtn, gender === 'male' && styles.genderBtnActive]}
                        onPress={() => setGender('male')}
                    >
                        <Text style={styles.genderIcon}>♂️</Text>
                        <Text style={[styles.genderText, gender === 'male' && styles.genderTextActive]}>Male</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.genderBtn, gender === 'female' && styles.genderBtnActive]}
                        onPress={() => setGender('female')}
                    >
                        <Text style={styles.genderIcon}>♀️</Text>
                        <Text style={[styles.genderText, gender === 'female' && styles.genderTextActive]}>Female</Text>
                    </TouchableOpacity>
                </View>
            </View>

            <View style={styles.card}>
                <View style={styles.inputRow}>
                    <View style={styles.inputCol}>
                        <Text style={styles.cardLabel}>Age (Years)</Text>
                        <TextInput
                            style={styles.input}
                            keyboardType="number-pad"
                            value={age}
                            onChangeText={setAge}
                            placeholder="Age"
                            placeholderTextColor="#64748b"
                        />
                    </View>
                    <View style={styles.inputCol}>
                        <Text style={styles.cardLabel}>Unit System</Text>
                        <View style={styles.unitToggleRow}>
                            <TouchableOpacity
                                style={[styles.unitBtn, activeUnits === 'metric' && styles.unitBtnActive]}
                                onPress={() => handleUnitChange('metric')}
                            >
                                <Text style={[styles.unitBtnText, activeUnits === 'metric' && styles.unitBtnTextActive]}>Metric</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.unitBtn, activeUnits === 'imperial' && styles.unitBtnActive]}
                                onPress={() => handleUnitChange('imperial')}
                            >
                                <Text style={[styles.unitBtnText, activeUnits === 'imperial' && styles.unitBtnTextActive]}>Imperial</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>

                <View style={styles.inputRow}>
                    <View style={styles.inputCol}>
                        <Text style={styles.cardLabel}>Height ({activeUnits === 'metric' ? 'cm' : 'inches'})</Text>
                        <TextInput
                            style={styles.input}
                            keyboardType="numeric"
                            value={height}
                            onChangeText={setHeight}
                            placeholder="Height"
                            placeholderTextColor="#64748b"
                        />
                    </View>
                    <View style={styles.inputCol}>
                        <Text style={styles.cardLabel}>Weight ({activeUnits === 'metric' ? 'kg' : 'lbs'})</Text>
                        <TextInput
                            style={styles.input}
                            keyboardType="numeric"
                            value={weight}
                            onChangeText={setWeight}
                            placeholder="Weight"
                            placeholderTextColor="#64748b"
                        />
                    </View>
                </View>

                <Text style={styles.cardLabel}>Activity Level</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    {['sedentary', 'light', 'moderate', 'active', 'extra'].map(lvl => (
                        <TouchableOpacity
                            key={lvl}
                            style={[styles.activityChip, activityLevel === lvl && styles.activityChipActive]}
                            onPress={() => setActivityLevel(lvl)}
                        >
                            <Text style={[styles.activityText, activityLevel === lvl && styles.activityTextActive]}>
                                {lvl.charAt(0).toUpperCase() + lvl.slice(1)}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            </View>

            <View style={[styles.card, styles.resultCard, { borderColor: `${categoryColor}60` }]}>
                <Text style={styles.resultLabel}>Calculated Body Mass Index</Text>
                <Text style={[styles.resultVal, { color: categoryColor }]}>{bmiFormatted}</Text>

                <View style={[styles.categoryBadge, { backgroundColor: `${categoryColor}25`, borderColor: categoryColor }]}>
                    <Text style={[styles.categoryBadgeText, { color: categoryColor }]}>{category}</Text>
                </View>

                <Text style={styles.adviceText}>{advice}</Text>

                <View style={styles.divider} />

                <View style={styles.idealRow}>
                    <Text style={styles.idealLabel}>Target Weight Range:</Text>
                    <Text style={styles.idealValue}>
                        {minIdealWeight > 0 ? `${minIdealWeight} - ${maxIdealWeight} ${activeUnits === 'metric' ? 'kg' : 'lbs'}` : '--'}
                    </Text>
                </View>

                <TouchableOpacity style={styles.saveLogBtn} onPress={handleSaveLog} activeOpacity={0.8}>
                    <Text style={styles.saveLogBtnText}>💾 Save Assessment to Server</Text>
                </TouchableOpacity>
            </View>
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
        borderWidth: 1, borderColor: '#1e293b', marginBottom: 14
    },
    cardLabel: { color: '#cbd5e1', fontSize: 13, fontWeight: '600', marginBottom: 8 },
    genderRow: { flexDirection: 'row', gap: 12 },
    genderBtn: {
        flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
        backgroundColor: '#1e293b', borderRadius: 12, paddingVertical: 12, borderWidth: 1, borderColor: '#334155'
    },
    genderBtnActive: { backgroundColor: 'rgba(16, 185, 129, 0.15)', borderColor: '#10b981' },
    genderIcon: { fontSize: 18 },
    genderText: { color: '#94a3b8', fontSize: 14, fontWeight: '600' },
    genderTextActive: { color: '#10b981', fontWeight: '700' },
    inputRow: { flexDirection: 'row', gap: 12, marginBottom: 12 },
    inputCol: { flex: 1 },
    input: {
        backgroundColor: '#1e293b', borderRadius: 12, borderWidth: 1, borderColor: '#334155',
        color: '#f8fafc', paddingHorizontal: 14, paddingVertical: 10, fontSize: 15, fontWeight: '600'
    },
    unitToggleRow: {
        flexDirection: 'row', backgroundColor: '#1e293b', borderRadius: 12,
        padding: 2, borderWidth: 1, borderColor: '#334155'
    },
    unitBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 10 },
    unitBtnActive: { backgroundColor: '#10b981' },
    unitBtnText: { color: '#94a3b8', fontSize: 12, fontWeight: '600' },
    unitBtnTextActive: { color: '#090d16', fontWeight: '800' },
    activityChip: {
        backgroundColor: '#1e293b', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 7,
        marginRight: 8, borderWidth: 1, borderColor: '#334155'
    },
    activityChipActive: { backgroundColor: 'rgba(16, 185, 129, 0.2)', borderColor: '#10b981' },
    activityText: { color: '#94a3b8', fontSize: 12, fontWeight: '600' },
    activityTextActive: { color: '#10b981', fontWeight: '700' },
    resultCard: { alignItems: 'center', paddingVertical: 24 },
    resultLabel: { color: '#94a3b8', fontSize: 13, fontWeight: '600', marginBottom: 6 },
    resultVal: { fontSize: 48, fontWeight: '900', marginBottom: 8 },
    categoryBadge: { paddingHorizontal: 16, paddingVertical: 6, borderRadius: 20, borderWidth: 1, marginBottom: 12 },
    categoryBadgeText: { fontSize: 14, fontWeight: '800' },
    adviceText: { color: '#cbd5e1', fontSize: 13, textAlign: 'center', paddingHorizontal: 12, lineHeight: 18 },
    divider: { height: 1, backgroundColor: '#1e293b', width: '100%', marginVertical: 16 },
    idealRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 18 },
    idealLabel: { color: '#94a3b8', fontSize: 13 },
    idealValue: { color: '#10b981', fontSize: 14, fontWeight: '700' },
    saveLogBtn: {
        backgroundColor: '#10b981', borderRadius: 12, paddingVertical: 12,
        paddingHorizontal: 24, width: '100%', alignItems: 'center'
    },
    saveLogBtnText: { color: '#090d16', fontSize: 15, fontWeight: '800' }
});
