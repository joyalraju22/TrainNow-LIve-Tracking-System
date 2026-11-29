const axios = require('axios');

async function testFetch() {
    const trainNumber = '12625';
    const date = new Date();
    const formattedDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

    // Testing RailYatri API
    const urls = [
        `https://www.railyatri.in/api/trains/running-status/${trainNumber}?start_date=${formattedDate}`,
        `https://etrain.info/running-status/${trainNumber}`,
        `https://erail.in/train-running-status/${trainNumber}`
    ];

    for (const url of urls) {
        console.log(`\nTesting URL: ${url}`);
        try {
            const response = await axios.get(url, {
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/114.0.0.0 Safari/537.36',
                    'Accept': 'application/json, text/html, */*'
                },
                timeout: 5000
            });
            console.log('Status:', response.status);
            console.log('Got response length:', JSON.stringify(response.data).length);
            // Print a snippet
            console.log(JSON.stringify(response.data).substring(0, 150));
        } catch (e) {
            console.error('Error fetching:', e.message);
        }
    }
}

testFetch();
