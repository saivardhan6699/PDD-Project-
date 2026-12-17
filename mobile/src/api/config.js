// NutriBMI Mobile - Dynamic API Configuration (Expo Go + Emulator + Web)
import { Platform, NativeModules } from 'react-native';
import Constants from 'expo-constants';

function extractHost(rawUrl) {
    if (!rawUrl || typeof rawUrl !== 'string') return null;
    // Handles "192.168.1.13:8081" or "http://192.168.1.13:8081/..." or "exp://192.168.1.13:8081"
    const cleaned = rawUrl.replace(/^[a-zA-Z]+:\/\//, '');
    const hostPart = cleaned.split('/')[0].split(':')[0].trim();
    if (!hostPart || hostPart.endsWith('.exp.direct')) return null;
    return hostPart;
}

export function getApiBaseUrl() {
    const envUrl = process.env.EXPO_PUBLIC_API_URL;
    if (envUrl && !envUrl.includes('<') && envUrl.startsWith('http')) {
        return envUrl.replace(/\/+$/, '');
    }

    const candidates = [
        Constants?.expoConfig?.hostUri,
        Constants?.manifest2?.extra?.expoGo?.debuggerHost,
        Constants?.manifest?.debuggerHost,
        NativeModules?.SourceCode?.scriptURL
    ];

    for (const candidate of candidates) {
        const host = extractHost(candidate);
        if (host && host !== 'localhost' && host !== '127.0.0.1') {
            return `http://${host}:8082`;
        }
    }

    return Platform.OS === 'android' ? 'http://10.0.2.2:8082' : 'http://localhost:8082';
}

export const API_BASE_URL = getApiBaseUrl();

export const buildApiUrl = (path) => {
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    return `${getApiBaseUrl()}${cleanPath}`;
};
