const axios = require('axios');

async function testHosts() {
    const hosts = [
        'irctc-indian-railway-pnr-status-v2.p.rapidapi.com',
        'indian-railway-irctc-api.p.rapidapi.com',
        'indian-railways-api.p.rapidapi.com',
        'indian-railways-api-v2.p.rapidapi.com',
        'irctc-pnr-status-and-train-status.p.rapidapi.com'
    ];

    const key = '61662ba4fdmsh34b0f5f827e10bbp1827ddjsn15b81cc9fe28';

    for (const host of hosts) {
        console.log(`Testing host: ${host}`);
        try {
            const response = await axios.request({
                method: 'GET',
                url: `https://${host}/`,
                headers: {
                    'x-rapidapi-key': key,
                    'x-rapidapi-host': host
                }
            });
            console.log(`${host} Result: ${response.status}`);
        } catch (error) {
            if (error.response) {
                console.log(`${host} Error: ${error.response.status} - ${error.response.data.message || error.response.data}`);
            } else {
                console.log(`${host} Error: ${error.message}`);
            }
        }
        console.log('---');
    }
}

testHosts();
