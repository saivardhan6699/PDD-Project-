// NutriBMI Mobile - Header Bar Component
import React, { useContext } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { AuthContext } from '../context/AuthContext';

export const Header = ({ onOpenProfile }) => {
    const { user, profile, logoutUser } = useContext(AuthContext);
    const displayName = profile?.name || user?.name || 'User';

    return (
        <View style={styles.headerContainer}>
            <View style={styles.brandRow}>
                <View style={styles.logoBadge}>
                    <Text style={styles.logoIcon}>⚡</Text>
                </View>
                <View>
                    <Text style={styles.brandTitle}>NutriBMI</Text>
                    <Text style={styles.brandSub}>Pro Health Tracker</Text>
                </View>
            </View>

            <View style={styles.userActions}>
                <TouchableOpacity style={styles.profileBtn} onPress={onOpenProfile} activeOpacity={0.8}>
                    <Text style={styles.profileAvatarText}>{displayName.charAt(0).toUpperCase()}</Text>
                    <Text style={styles.profileNameText} numberOfLines={1}>{displayName}</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.logoutBtn} onPress={logoutUser} activeOpacity={0.7}>
                    <Text style={styles.logoutIcon}>🚪</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    headerContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 14,
        backgroundColor: '#0f172a',
        borderBottomWidth: 1,
        borderBottomColor: '#1e293b'
    },
    brandRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10
    },
    logoBadge: {
        width: 38,
        height: 38,
        borderRadius: 12,
        backgroundColor: 'rgba(16, 185, 129, 0.15)',
        borderWidth: 1,
        borderColor: 'rgba(16, 185, 129, 0.4)',
        alignItems: 'center',
        justifyContent: 'center'
    },
    logoIcon: {
        fontSize: 20
    },
    brandTitle: {
        color: '#f8fafc',
        fontSize: 18,
        fontWeight: '700',
        letterSpacing: 0.3
    },
    brandSub: {
        color: '#10b981',
        fontSize: 11,
        fontWeight: '600',
        textTransform: 'uppercase',
        letterSpacing: 0.5
    },
    userActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8
    },
    profileBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: 'rgba(255, 255, 255, 0.06)',
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.12)'
    },
    profileAvatarText: {
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: '#10b981',
        color: '#090d16',
        fontWeight: '800',
        textAlign: 'center',
        lineHeight: 24,
        fontSize: 12
    },
    profileNameText: {
        color: '#e2e8f0',
        fontSize: 13,
        fontWeight: '600',
        maxWidth: 90
    },
    logoutBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: 'rgba(239, 68, 68, 0.12)',
        borderWidth: 1,
        borderColor: 'rgba(239, 68, 68, 0.3)',
        alignItems: 'center',
        justifyContent: 'center'
    },
    logoutIcon: {
        fontSize: 14
    }
});
