const axios = require('axios');

const options = {
    method: 'GET',
    url: 'https://indian-railway-irctc.p.rapidapi.com/api/v1/train/status',
    params: {
        trainno: '12625'
    },
    headers: {
        'x-rapidapi-key': '61662ba4fdmsh34b0f5f827e10bbp1827ddjsn15b81cc9fe28',
        'x-rapidapi-host': 'indian-railway-irctc.p.rapidapi.com'
    }
};

async function testRapidApi() {
    try {
        const response = await axios.request(options);
        console.log('Success:', JSON.stringify(response.data, null, 2));
    } catch (error) {
        if (error.response) {
            console.error('API Error:', error.response.status, error.response.data);
        } else {
            console.error('Error:', error.message);
        }
    }
}

testRapidApi();
