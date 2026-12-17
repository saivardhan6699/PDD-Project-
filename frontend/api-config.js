/* Resolves API base URL dynamically — requests hit the Express backend server on port 8082 */
(function () {
    function getApiBase() {
        const { protocol, hostname, port } = window.location;
        if (port === '8082') {
            return '';
        }
        const host = hostname || '127.0.0.1';
        const proto = (protocol === 'https:') ? 'https:' : 'http:';
        return `${proto}//${host}:8082`;
    }

    window.NUTRIBMI_API_BASE = getApiBase();
    window.NUTRIBMI_API_URL = (path) => `${window.NUTRIBMI_API_BASE}${path}`;
})();
