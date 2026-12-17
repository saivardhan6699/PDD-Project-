// NutriBMI Mobile - Main Entry Application Component
import React, { useState, useContext } from 'react';
import { StyleSheet, View, SafeAreaView, StatusBar, Text, TouchableOpacity } from 'react-native';
import { AuthProvider, AuthContext } from './src/context/AuthContext';
import { Header } from './src/components/Header';
import { BottomNavigation } from './src/components/BottomNavigation';
import { LoginScreen } from './src/screens/LoginScreen';
import { RegisterScreen } from './src/screens/RegisterScreen';
import { DashboardScreen } from './src/screens/DashboardScreen';
import { BmiCalculatorScreen } from './src/screens/BmiCalculatorScreen';
import { ExercisesScreen } from './src/screens/ExercisesScreen';
import { TipsScannerScreen } from './src/screens/TipsScannerScreen';
import { ProfileModal } from './src/screens/ProfileModal';

class AppErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, errorMessage: '' };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, errorMessage: error?.message || 'Unexpected rendering error' };
    }

    render() {
        if (this.state.hasError) {
            return (
                <SafeAreaView style={styles.errorContainer}>
                    <Text style={styles.errorTitle}>NutriBMI Recovery</Text>
                    <Text style={styles.errorBody}>{this.state.errorMessage}</Text>
                    <TouchableOpacity
                        style={styles.retryBtn}
                        onPress={() => this.setState({ hasError: false, errorMessage: '' })}
                    >
                        <Text style={styles.retryBtnText}>Retry</Text>
                    </TouchableOpacity>
                </SafeAreaView>
            );
        }
        return this.props.children;
    }
}

function MainNavigator() {
    const { token } = useContext(AuthContext);
    const [authScreen, setAuthScreen] = useState('login');
    const [activeTab, setActiveTab] = useState('dashboard');
    const [profileModalVisible, setProfileModalVisible] = useState(false);

    if (!token) {
        if (authScreen === 'register') {
            return <RegisterScreen onNavigateLogin={() => setAuthScreen('login')} />;
        }
        return <LoginScreen onNavigateRegister={() => setAuthScreen('register')} />;
    }

    return (
        <SafeAreaView style={styles.safeArea}>
            <StatusBar barStyle="light-content" backgroundColor="#0f172a" />

            <Header onOpenProfile={() => setProfileModalVisible(true)} />

            <View style={styles.screenContainer}>
                {activeTab === 'dashboard' && <DashboardScreen onNavigateBmi={() => setActiveTab('bmi')} />}
                {activeTab === 'bmi' && <BmiCalculatorScreen />}
                {activeTab === 'exercises' && <ExercisesScreen />}
                {activeTab === 'tips' && <TipsScannerScreen />}
            </View>

            <BottomNavigation activeTab={activeTab} onSelectTab={setActiveTab} />

            <ProfileModal
                visible={profileModalVisible}
                onClose={() => setProfileModalVisible(false)}
            />
        </SafeAreaView>
    );
}

export default function App() {
    return (
        <AppErrorBoundary>
            <AuthProvider>
                <MainNavigator />
            </AuthProvider>
        </AppErrorBoundary>
    );
}

const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: '#090d16' },
    screenContainer: { flex: 1, backgroundColor: '#090d16' },
    errorContainer: {
        flex: 1, backgroundColor: '#090d16', justifyContent: 'center',
        alignItems: 'center', padding: 24
    },
    errorTitle: { color: '#f8fafc', fontSize: 20, fontWeight: '800', marginBottom: 8 },
    errorBody: { color: '#f87171', fontSize: 14, textAlign: 'center', marginBottom: 18 },
    retryBtn: { backgroundColor: '#10b981', paddingHorizontal: 22, paddingVertical: 12, borderRadius: 12 },
    retryBtnText: { color: '#090d16', fontWeight: '800', fontSize: 15 }
});
