// NutriBMI Mobile - Register Screen
import React, { useState, useContext } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, ScrollView } from 'react-native';
import { AuthContext } from '../context/AuthContext';

export const RegisterScreen = ({ onNavigateLogin }) => {
    const { registerUser, loading } = useContext(AuthContext);
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [password, setPassword] = useState('');
    const [confirm, setConfirm] = useState('');
    const [errorMsg, setErrorMsg] = useState('');

    const handleRegister = async () => {
        setErrorMsg('');
        const trimmedName = name.trim();
        const trimmedEmail = email.trim();
        const trimmedPhone = phone.trim();

        if (!trimmedName) {
            setErrorMsg('Please enter your full name');
            return;
        }

        const gmailRegex = /^[a-zA-Z0-9._%+-]+@gmail\.com$/i;
        if (!gmailRegex.test(trimmedEmail)) {
            setErrorMsg('Email must end strictly with @gmail.com (e.g. yourname@gmail.com)');
            return;
        }

        const phoneRegex = /^[0-9]{10}$/;
        if (!phoneRegex.test(trimmedPhone)) {
            setErrorMsg('Mobile phone number must consist of exactly 10 digits (e.g. 9876543210)');
            return;
        }

        if (password.length < 6) {
            setErrorMsg('Password must consist of at least 6 digits/characters');
            return;
        }

        if (password !== confirm) {
            setErrorMsg('Passwords do not match');
            return;
        }

        const res = await registerUser(trimmedName, trimmedEmail, trimmedPhone, password);
        if (!res.success) {
            setErrorMsg(res.error || 'Registration failed. Try again.');
        }
    };

    return (
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
            <View style={styles.card}>
                <View style={styles.logoRow}>
                    <View style={styles.badgeIcon}><Text style={{ fontSize: 24 }}>⚡</Text></View>
                    <Text style={styles.logoText}>NutriBMI</Text>
                </View>

                <Text style={styles.title}>Create Account</Text>
                <Text style={styles.subtitle}>Start tracking your nutrition & BMI metrics today</Text>

                {!!errorMsg && (
                    <View style={styles.errorBanner}>
                        <Text style={styles.errorText}>{errorMsg}</Text>
                    </View>
                )}

                <View style={styles.inputGroup}>
                    <Text style={styles.label}>Full Name</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="John Doe"
                        placeholderTextColor="#64748b"
                        value={name}
                        onChangeText={setName}
                    />
                </View>

                <View style={styles.inputGroup}>
                    <Text style={styles.label}>Gmail Address</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="yourname@gmail.com"
                        placeholderTextColor="#64748b"
                        value={email}
                        onChangeText={setEmail}
                        keyboardType="email-address"
                        autoCapitalize="none"
                    />
                </View>

                <View style={styles.inputGroup}>
                    <Text style={styles.label}>Mobile Phone Number (10 Digits)</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="9876543210"
                        placeholderTextColor="#64748b"
                        value={phone}
                        onChangeText={setPhone}
                        keyboardType="number-pad"
                        maxLength={10}
                    />
                </View>

                <View style={styles.inputGroup}>
                    <Text style={styles.label}>Password (Min 6 chars)</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="••••••••"
                        placeholderTextColor="#64748b"
                        secureTextEntry
                        value={password}
                        onChangeText={setPassword}
                    />
                </View>

                <View style={styles.inputGroup}>
                    <Text style={styles.label}>Confirm Password</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="••••••••"
                        placeholderTextColor="#64748b"
                        secureTextEntry
                        value={confirm}
                        onChangeText={setConfirm}
                    />
                </View>

                <TouchableOpacity
                    style={[styles.submitBtn, loading && styles.disabledBtn]}
                    onPress={handleRegister}
                    disabled={loading}
                    activeOpacity={0.8}
                >
                    {loading ? (
                        <ActivityIndicator color="#090d16" />
                    ) : (
                        <Text style={styles.submitBtnText}>Create Account</Text>
                    )}
                </TouchableOpacity>

                <View style={styles.footerRow}>
                    <Text style={styles.footerText}>Already have an account? </Text>
                    <TouchableOpacity onPress={onNavigateLogin}>
                        <Text style={styles.linkText}>Sign In</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    container: {
        flexGrow: 1,
        backgroundColor: '#090d16',
        justifyContent: 'center',
        padding: 20
    },
    card: {
        backgroundColor: '#0f172a',
        borderRadius: 24,
        padding: 24,
        borderWidth: 1,
        borderColor: '#1e293b'
    },
    logoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginBottom: 16
    },
    badgeIcon: {
        width: 40,
        height: 40,
        borderRadius: 12,
        backgroundColor: 'rgba(16, 185, 129, 0.15)',
        borderWidth: 1,
        borderColor: 'rgba(16, 185, 129, 0.4)',
        alignItems: 'center',
        justifyContent: 'center'
    },
    logoText: {
        color: '#f8fafc',
        fontSize: 20,
        fontWeight: '800'
    },
    title: {
        color: '#f8fafc',
        fontSize: 22,
        fontWeight: '700',
        marginBottom: 4
    },
    subtitle: {
        color: '#94a3b8',
        fontSize: 13,
        marginBottom: 20
    },
    errorBanner: {
        backgroundColor: 'rgba(239, 68, 68, 0.15)',
        borderWidth: 1,
        borderColor: 'rgba(239, 68, 68, 0.4)',
        padding: 12,
        borderRadius: 12,
        marginBottom: 16
    },
    errorText: {
        color: '#f87171',
        fontSize: 13,
        fontWeight: '500'
    },
    inputGroup: {
        marginBottom: 14
    },
    label: {
        color: '#cbd5e1',
        fontSize: 12,
        fontWeight: '600',
        marginBottom: 4
    },
    input: {
        backgroundColor: '#1e293b',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#334155',
        color: '#f8fafc',
        paddingHorizontal: 14,
        paddingVertical: 10,
        fontSize: 14
    },
    submitBtn: {
        backgroundColor: '#10b981',
        borderRadius: 12,
        paddingVertical: 14,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 10,
        marginBottom: 16
    },
    disabledBtn: {
        opacity: 0.7
    },
    submitBtnText: {
        color: '#090d16',
        fontSize: 16,
        fontWeight: '800'
    },
    footerRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center'
    },
    footerText: {
        color: '#94a3b8',
        fontSize: 14
    },
    linkText: {
        color: '#10b981',
        fontSize: 14,
        fontWeight: '700'
    }
});
