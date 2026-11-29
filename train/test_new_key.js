const axios = require('axios');

async function testApi() {
    const apiKey = 'rr_1nvmwnxt55q3dz8ai2768aq9afwtf4wp'; // New key provided by user
    const trainNumber = '16301'; // Venad express, an active train
    const now = new Date();
    const dateStr = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
    const url = `http://indianrailapi.com/api/v2/livetrainstatus/apikey/${apiKey}/trainnumber/${trainNumber}/date/${dateStr}/`;

    console.log(`Testing API URL: ${url}`);

    try {
        const response = await axios.get(url);
        console.log('API Response Status:', response.status);
        console.log('API Response Data:', JSON.stringify(response.data, null, 2));
    } catch (error) {
        console.error('API Error:', error.message);
        if (error.response) {
            console.error('Response data:', error.response.data);
            console.error('Response status:', error.response.status);
        }
    }
}

testApi();
