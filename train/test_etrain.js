const axios = require('axios');
const fs = require('fs');

async function testFetch() {
    const trainNumber = '12625';
    const url = `https://etrain.info/running-status/${trainNumber}`;

    try {
        const response = await axios.get(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/114.0.0.0 Safari/537.36'
            }
        });
        fs.writeFileSync('train.html', response.data);
        console.log('Saved to train.html. Length:', response.data.length);
    } catch (e) {
        console.error('Error fetching:', e.message);
    }
}

testFetch();
