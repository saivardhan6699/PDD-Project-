import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
    vus: 100,
    duration: '1m',
    thresholds: {
        http_req_failed: ['rate<0.05'],
        http_req_duration: ['p(95)<1500']
    }
};

export default function () {
    const baseUrl = (__ENV.BACKEND_URL || 'http://127.0.0.1:8082').replace(/\/+$/, '');
    const res = http.get(`${baseUrl}/api/health`);
    check(res, {
        'status is 200': (r) => r.status === 200
    });
    sleep(0.5);
}
