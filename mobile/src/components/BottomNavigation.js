// NutriBMI Mobile - Bottom Navigation Component
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

export const BottomNavigation = ({ activeTab, onSelectTab }) => {
    const tabs = [
        { id: 'dashboard', label: 'Dashboard', icon: '📊' },
        { id: 'bmi', label: 'BMI Calc', icon: '⚖️' },
        { id: 'exercises', label: 'Exercises', icon: '🏋️' },
        { id: 'tips', label: 'Tips & Scan', icon: '🥗' }
    ];

    return (
        <View style={styles.navBar}>
            {tabs.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                    <TouchableOpacity
                        key={tab.id}
                        style={[styles.tabItem, isActive && styles.tabItemActive]}
                        onPress={() => onSelectTab(tab.id)}
                        activeOpacity={0.7}
                    >
                        <Text style={[styles.tabIcon, isActive && styles.tabIconActive]}>{tab.icon}</Text>
                        <Text style={[styles.tabLabel, isActive && styles.tabLabelActive]}>{tab.label}</Text>
                    </TouchableOpacity>
                );
            })}
        </View>
    );
};

const styles = StyleSheet.create({
    navBar: {
        flexDirection: 'row',
        backgroundColor: '#0f172a',
        borderTopWidth: 1,
        borderTopColor: '#1e293b',
        paddingVertical: 8,
        paddingHorizontal: 8,
        justifyContent: 'space-around',
        alignItems: 'center'
    },
    tabItem: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 12
    },
    tabItemActive: {
        backgroundColor: 'rgba(16, 185, 129, 0.12)',
        borderWidth: 1,
        borderColor: 'rgba(16, 185, 129, 0.3)'
    },
    tabIcon: {
        fontSize: 18,
        marginBottom: 2,
        opacity: 0.6
    },
    tabIconActive: {
        opacity: 1
    },
    tabLabel: {
        fontSize: 11,
        fontWeight: '600',
        color: '#94a3b8'
    },
    tabLabelActive: {
        color: '#10b981',
        fontWeight: '700'
    }
});
