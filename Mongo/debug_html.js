const axios = require('axios');
const fs = require('fs');

async function debugHtml() {
    const trainNumber = '12951';
    const url = `https://www.confirmtkt.com/train-running-status/${trainNumber}`;
    try {
        const response = await axios.get(url, {
            headers: { 'User-Agent': 'Mozilla/5.0' }
        });
        fs.writeFileSync('train_12951.html', response.data);
        console.log("Saved train_12951.html");
    } catch (e) {
        console.error(e);
    }
}
debugHtml();
