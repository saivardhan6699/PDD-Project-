// NutriBMI Mobile - Dynamic Profile & Settings Modal Component
import React, { useState, useContext, useEffect } from 'react';
import { Modal, View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Switch, Alert } from 'react-native';
import { AuthContext } from '../context/AuthContext';

export const ProfileModal = ({ visible, onClose }) => {
    const { profile, units, reminders, saveProfileData } = useContext(AuthContext);

    const [name, setName] = useState('');
    const [gender, setGender] = useState('male');
    const [age, setAge] = useState('');
    const [height, setHeight] = useState('');
    const [weight, setWeight] = useState('');
    const [unitSystem, setUnitSystem] = useState('metric');
    const [activityLevel, setActivityLevel] = useState('light');

    const [remindersEnabled, setRemindersEnabled] = useState(false);
    const [waterInterval, setWaterInterval] = useState('120');
    const [breakfastTime, setBreakfastTime] = useState('08:00');
    const [lunchTime, setLunchTime] = useState('13:00');
    const [dinnerTime, setDinnerTime] = useState('20:00');

    useEffect(() => {
        if (visible && profile) {
            setName(profile.name || '');
            setGender(profile.gender || 'male');
            setAge(profile.age ? String(profile.age) : '');
            setHeight(profile.height ? String(profile.height) : '');
            setWeight(profile.weight ? String(profile.weight) : '');
            setUnitSystem(units || 'metric');
            setActivityLevel(profile.activityLevel || 'light');
        }
        if (visible && reminders) {
            setRemindersEnabled(!!reminders.enabled);
            setWaterInterval(String(reminders.waterInterval ?? 120));
            setBreakfastTime(reminders.breakfastTime || '08:00');
            setLunchTime(reminders.lunchTime || '13:00');
            setDinnerTime(reminders.dinnerTime || '20:00');
        }
    }, [visible, profile, units, reminders]);

    const handleSave = async () => {
        const numAge = parseInt(age, 10);
        const numHeight = parseFloat(height);
        const numWeight = parseFloat(weight);

        if (!name.trim() || isNaN(numAge) || isNaN(numHeight) || isNaN(numWeight)) {
            Alert.alert('Invalid Inputs', 'Please fill out all profile fields with valid numbers.');
            return;
        }

        try {
            await saveProfileData(
                {
                    name: name.trim(),
                    gender,
                    age: numAge,
                    height: numHeight,
                    weight: numWeight,
                    activityLevel
                },
                unitSystem,
                {
                    enabled: remindersEnabled,
                    waterInterval: parseInt(waterInterval, 10) || 120,
                    breakfastTime: breakfastTime.trim() || '08:00',
                    lunchTime: lunchTime.trim() || '13:00',
                    dinnerTime: dinnerTime.trim() || '20:00'
                }
            );
            Alert.alert('Settings Saved', 'Profile & reminders synced to server!');
            onClose();
        } catch (e) {
            Alert.alert('Save Failed', e.message);
        }
    };

    return (
        <Modal
            animationType="fade"
            transparent={true}
            visible={visible}
            onRequestClose={onClose}
        >
            <View style={styles.modalOverlay}>
                <View style={styles.modalContent}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>NutriBMI Profile Settings</Text>
                        <TouchableOpacity
                            style={styles.closeBtn}
                            onPress={onClose}
                            activeOpacity={0.7}
                            accessibilityLabel="Close profile settings"
                        >
                            <Text style={styles.closeBtnText}>✕</Text>
                        </TouchableOpacity>
                    </View>

                    <ScrollView style={styles.modalBody} contentContainerStyle={styles.scrollBodyContent} keyboardShouldPersistTaps="handled">
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Your Full Name</Text>
                            <TextInput
                                style={styles.input}
                                value={name}
                                onChangeText={setName}
                                placeholder="Full Name"
                                placeholderTextColor="#64748b"
                            />
                        </View>

                        <View style={styles.inputRow}>
                            <View style={styles.inputCol}>
                                <Text style={styles.label}>Gender</Text>
                                <View style={styles.radioRow}>
                                    <TouchableOpacity
                                        style={[styles.radioBtn, gender === 'male' && styles.radioBtnActive]}
                                        onPress={() => setGender('male')}
                                    >
                                        <Text style={[styles.radioText, gender === 'male' && styles.radioTextActive]}>Male</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={[styles.radioBtn, gender === 'female' && styles.radioBtnActive]}
                                        onPress={() => setGender('female')}
                                    >
                                        <Text style={[styles.radioText, gender === 'female' && styles.radioTextActive]}>Female</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                            <View style={styles.inputCol}>
                                <Text style={styles.label}>Age (Years)</Text>
                                <TextInput
                                    style={styles.input}
                                    keyboardType="number-pad"
                                    value={age}
                                    onChangeText={setAge}
                                    placeholder="Age"
                                    placeholderTextColor="#64748b"
                                />
                            </View>
                        </View>

                        <View style={styles.inputRow}>
                            <View style={styles.inputCol}>
                                <Text style={styles.label}>Height (cm)</Text>
                                <TextInput
                                    style={styles.input}
                                    keyboardType="numeric"
                                    value={height}
                                    onChangeText={setHeight}
                                    placeholder="cm"
                                    placeholderTextColor="#64748b"
                                />
                            </View>
                            <View style={styles.inputCol}>
                                <Text style={styles.label}>Weight (kg)</Text>
                                <TextInput
                                    style={styles.input}
                                    keyboardType="numeric"
                                    value={weight}
                                    onChangeText={setWeight}
                                    placeholder="kg"
                                    placeholderTextColor="#64748b"
                                />
                            </View>
                        </View>

                        <View style={styles.divider} />

                        <Text style={styles.sectionHeaderTitle}>App Preference Settings</Text>

                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Unit System</Text>
                            <View style={styles.radioRow}>
                                <TouchableOpacity
                                    style={[styles.radioBtn, unitSystem === 'metric' && styles.radioBtnActive]}
                                    onPress={() => setUnitSystem('metric')}
                                >
                                    <Text style={[styles.radioText, unitSystem === 'metric' && styles.radioTextActive]}>Metric (kg / cm)</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.radioBtn, unitSystem === 'imperial' && styles.radioBtnActive]}
                                    onPress={() => setUnitSystem('imperial')}
                                >
                                    <Text style={[styles.radioText, unitSystem === 'imperial' && styles.radioTextActive]}>Imperial (lbs / in)</Text>
                                </TouchableOpacity>
                            </View>
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Activity Level</Text>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                                {['sedentary', 'light', 'moderate', 'active', 'extra'].map(lvl => (
                                    <TouchableOpacity
                                        key={lvl}
                                        style={[styles.chipBtn, activityLevel === lvl && styles.radioBtnActive]}
                                        onPress={() => setActivityLevel(lvl)}
                                    >
                                        <Text style={[styles.radioText, activityLevel === lvl && styles.radioTextActive]}>
                                            {lvl.charAt(0).toUpperCase() + lvl.slice(1)}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </ScrollView>
                        </View>

                        <View style={styles.divider} />

                        <Text style={styles.sectionHeaderTitle}>Daily Health Reminders</Text>

                        <View style={styles.switchRow}>
                            <Text style={styles.switchLabel}>Enable Health Reminders</Text>
                            <Switch
                                value={remindersEnabled}
                                onValueChange={setRemindersEnabled}
                                trackColor={{ false: '#334155', true: '#10b981' }}
                                thumbColor="#f8fafc"
                            />
                        </View>

                        {remindersEnabled && (
                            <View style={styles.reminderTimesBox}>
                                <View style={styles.inputGroup}>
                                    <Text style={styles.label}>Water Interval (Minutes)</Text>
                                    <TextInput
                                        style={styles.input}
                                        keyboardType="number-pad"
                                        value={waterInterval}
                                        onChangeText={setWaterInterval}
                                        placeholder="120"
                                        placeholderTextColor="#64748b"
                                    />
                                </View>
                                <View style={styles.inputRow}>
                                    <View style={styles.inputCol}>
                                        <Text style={styles.label}>🍳 Breakfast</Text>
                                        <TextInput
                                            style={styles.input}
                                            value={breakfastTime}
                                            onChangeText={setBreakfastTime}
                                            placeholder="08:00"
                                            placeholderTextColor="#64748b"
                                        />
                                    </View>
                                    <View style={styles.inputCol}>
                                        <Text style={styles.label}>🍱 Lunch</Text>
                                        <TextInput
                                            style={styles.input}
                                            value={lunchTime}
                                            onChangeText={setLunchTime}
                                            placeholder="13:00"
                                            placeholderTextColor="#64748b"
                                        />
                                    </View>
                                    <View style={styles.inputCol}>
                                        <Text style={styles.label}>🥗 Dinner</Text>
                                        <TextInput
                                            style={styles.input}
                                            value={dinnerTime}
                                            onChangeText={setDinnerTime}
                                            placeholder="20:00"
                                            placeholderTextColor="#64748b"
                                        />
                                    </View>
                                </View>
                            </View>
                        )}
                    </ScrollView>

                    <View style={styles.modalFooter}>
                        <TouchableOpacity style={styles.cancelBtn} onPress={onClose} activeOpacity={0.8}>
                            <Text style={styles.cancelBtnText}>Cancel</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.saveBtn} onPress={handleSave} activeOpacity={0.8}>
                            <Text style={styles.saveBtnText}>Save Settings</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    modalOverlay: { flex: 1, backgroundColor: 'rgba(3, 5, 10, 0.85)', justifyContent: 'center', alignItems: 'center', padding: 16 },
    modalContent: {
        width: '100%', maxHeight: '85%', backgroundColor: '#0f172a',
        borderRadius: 20, borderWidth: 1, borderColor: '#1e293b', overflow: 'hidden'
    },
    modalHeader: {
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
        paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1,
        borderBottomColor: '#1e293b', backgroundColor: '#0f172a'
    },
    modalTitle: { color: '#f8fafc', fontSize: 17, fontWeight: '800' },
    closeBtn: {
        width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(255, 255, 255, 0.08)',
        borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.15)', alignItems: 'center', justifyContent: 'center'
    },
    closeBtnText: { color: '#ef4444', fontSize: 16, fontWeight: '900' },
    modalBody: { flex: 1 },
    scrollBodyContent: { padding: 20 },
    inputGroup: { marginBottom: 14 },
    inputRow: { flexDirection: 'row', gap: 12, marginBottom: 14 },
    inputCol: { flex: 1 },
    label: { color: '#cbd5e1', fontSize: 12, fontWeight: '600', marginBottom: 6 },
    input: {
        backgroundColor: '#1e293b', borderRadius: 12, borderWidth: 1, borderColor: '#334155',
        color: '#f8fafc', paddingHorizontal: 12, paddingVertical: 10, fontSize: 14
    },
    radioRow: { flexDirection: 'row', gap: 6 },
    radioBtn: {
        flex: 1, backgroundColor: '#1e293b', borderRadius: 10, paddingVertical: 10,
        alignItems: 'center', borderWidth: 1, borderColor: '#334155'
    },
    chipBtn: {
        backgroundColor: '#1e293b', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8,
        marginRight: 8, borderWidth: 1, borderColor: '#334155'
    },
    radioBtnActive: { backgroundColor: 'rgba(16, 185, 129, 0.2)', borderColor: '#10b981' },
    radioText: { color: '#94a3b8', fontSize: 12, fontWeight: '600' },
    radioTextActive: { color: '#10b981', fontWeight: '700' },
    divider: { height: 1, backgroundColor: '#1e293b', marginVertical: 14 },
    sectionHeaderTitle: { color: '#f8fafc', fontSize: 14, fontWeight: '700', marginBottom: 12 },
    switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
    switchLabel: { color: '#cbd5e1', fontSize: 13, fontWeight: '600' },
    reminderTimesBox: { backgroundColor: '#0b1220', borderRadius: 12, padding: 12, marginTop: 6 },
    modalFooter: {
        flexDirection: 'row', justifyContent: 'flex-end', gap: 10,
        paddingHorizontal: 20, paddingVertical: 14, borderTopWidth: 1,
        borderTopColor: '#1e293b', backgroundColor: '#0f172a'
    },
    cancelBtn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10, borderWidth: 1, borderColor: '#334155' },
    cancelBtnText: { color: '#94a3b8', fontSize: 14, fontWeight: '600' },
    saveBtn: { backgroundColor: '#10b981', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10 },
    saveBtnText: { color: '#090d16', fontSize: 14, fontWeight: '800' }
});
