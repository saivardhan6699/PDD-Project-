// NutriBMI Mobile - Login Screen
import React, { useState, useContext, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, ScrollView } from 'react-native';
import { AuthContext } from '../context/AuthContext';
import { buildApiUrl, getApiBaseUrl } from '../api/config';

export const LoginScreen = ({ onNavigateRegister }) => {
    const { loginUser, loading } = useContext(AuthContext);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [serverStatus, setServerStatus] = useState({ state: 'checking', text: `Checking ${getApiBaseUrl()}...` });

    const checkServerHealth = async () => {
        const base = getApiBaseUrl();
        setServerStatus({ state: 'checking', text: `Connecting to ${base}...` });
        try {
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), 5000);
            const res = await fetch(buildApiUrl('/api/health'), {
                headers: { 'Bypass-Tunnel-Reminder': 'true' },
                signal: controller.signal
            });
            clearTimeout(timer);
            const data = await res.json();
            if (res.ok && data.ok) {
                setServerStatus({ state: 'ok', text: `Connected (${data.db}) • ${base}` });
            } else {
                setServerStatus({ state: 'err', text: `Server error (${res.status}) • ${base}` });
            }
        } catch {
            setServerStatus({ state: 'err', text: `Offline at ${base} (Tap to retry)` });
        }
    };

    useEffect(() => {
        checkServerHealth();
    }, []);

    const handleLogin = async () => {
        setErrorMsg('');
        const trimmedEmail = email.trim();
        
        const gmailRegex = /^[a-zA-Z0-9._%+-]+@gmail\.com$/i;
        if (!gmailRegex.test(trimmedEmail)) {
            setErrorMsg('Please enter a valid Gmail address ending with @gmail.com');
            return;
        }

        if (password.length < 6) {
            setErrorMsg('Password must be at least 6 digits/characters');
            return;
        }

        const res = await loginUser(trimmedEmail, password);
        if (!res.success) {
            setErrorMsg(res.error || 'Login failed. Check your credentials or network connection.');
        }
    };

    return (
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
            <View style={styles.card}>
                <View style={styles.logoRow}>
                    <View style={styles.badgeIcon}><Text style={{ fontSize: 24 }}>⚡</Text></View>
                    <Text style={styles.logoText}>NutriBMI</Text>
                </View>
                
                <Text style={styles.title}>Welcome Back</Text>
                <Text style={styles.subtitle}>Sign in to your health dashboard & sync stats</Text>

                {!!errorMsg && (
                    <View style={styles.errorBanner}>
                        <Text style={styles.errorText}>{errorMsg}</Text>
                    </View>
                )}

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
                    <Text style={styles.label}>Password</Text>
                    <View style={styles.passwordWrapper}>
                        <TextInput
                            style={[styles.input, { flex: 1, borderRightWidth: 0, borderTopRightRadius: 0, borderBottomRightRadius: 0 }]}
                            placeholder="Min 6 characters"
                            placeholderTextColor="#64748b"
                            secureTextEntry={!showPassword}
                            value={password}
                            onChangeText={setPassword}
                        />
                        <TouchableOpacity
                            style={styles.eyeBtn}
                            onPress={() => setShowPassword(!showPassword)}
                        >
                            <Text style={{ color: '#94a3b8', fontSize: 13 }}>{showPassword ? 'Hide' : 'Show'}</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                <TouchableOpacity
                    style={[styles.submitBtn, loading && styles.disabledBtn]}
                    onPress={handleLogin}
                    disabled={loading}
                    activeOpacity={0.8}
                >
                    {loading ? (
                        <ActivityIndicator color="#090d16" />
                    ) : (
                        <Text style={styles.submitBtnText}>Sign In</Text>
                    )}
                </TouchableOpacity>

                <View style={styles.footerRow}>
                    <Text style={styles.footerText}>Don't have an account? </Text>
                    <TouchableOpacity onPress={onNavigateRegister}>
                        <Text style={styles.linkText}>Create Account</Text>
                    </TouchableOpacity>
                </View>

                <TouchableOpacity
                    style={[
                        styles.statusPill,
                        serverStatus.state === 'ok' && styles.statusPillOk,
                        serverStatus.state === 'err' && styles.statusPillErr
                    ]}
                    onPress={checkServerHealth}
                    activeOpacity={0.8}
                >
                    <Text style={styles.statusPillText}>
                        {serverStatus.state === 'ok' ? '🟢 ' : serverStatus.state === 'err' ? '🔴 ' : '🟡 '}
                        {serverStatus.text}
                    </Text>
                </TouchableOpacity>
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
        marginBottom: 20
    },
    badgeIcon: {
        width: 44,
        height: 44,
        borderRadius: 14,
        backgroundColor: 'rgba(16, 185, 129, 0.15)',
        borderWidth: 1,
        borderColor: 'rgba(16, 185, 129, 0.4)',
        alignItems: 'center',
        justifyContent: 'center'
    },
    logoText: {
        color: '#f8fafc',
        fontSize: 22,
        fontWeight: '800'
    },
    title: {
        color: '#f8fafc',
        fontSize: 24,
        fontWeight: '700',
        marginBottom: 4
    },
    subtitle: {
        color: '#94a3b8',
        fontSize: 14,
        marginBottom: 24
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
        marginBottom: 16
    },
    label: {
        color: '#cbd5e1',
        fontSize: 13,
        fontWeight: '600',
        marginBottom: 6
    },
    input: {
        backgroundColor: '#1e293b',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#334155',
        color: '#f8fafc',
        paddingHorizontal: 14,
        paddingVertical: 12,
        fontSize: 14
    },
    passwordWrapper: {
        flexDirection: 'row',
        alignItems: 'center'
    },
    eyeBtn: {
        backgroundColor: '#1e293b',
        borderWidth: 1,
        borderLeftWidth: 0,
        borderColor: '#334155',
        borderTopRightRadius: 12,
        borderBottomRightRadius: 12,
        paddingHorizontal: 14,
        paddingVertical: 12
    },
    submitBtn: {
        backgroundColor: '#10b981',
        borderRadius: 12,
        paddingVertical: 14,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 10,
        marginBottom: 20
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
    },
    statusPill: {
        marginTop: 18,
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: 12,
        backgroundColor: '#1e293b',
        borderWidth: 1,
        borderColor: '#334155',
        alignItems: 'center'
    },
    statusPillOk: {
        backgroundColor: 'rgba(16, 185, 129, 0.12)',
        borderColor: 'rgba(16, 185, 129, 0.35)'
    },
    statusPillErr: {
        backgroundColor: 'rgba(239, 68, 68, 0.12)',
        borderColor: 'rgba(239, 68, 68, 0.35)'
    },
    statusPillText: {
        color: '#cbd5e1',
        fontSize: 11,
        fontWeight: '600',
        textAlign: 'center'
    }
});
