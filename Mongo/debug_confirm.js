const axios = require('axios');
const fs = require('fs');

async function debugScrape() {
    const trainNumber = '12951';
    const url = `https://www.confirmtkt.com/train-running-status/${trainNumber}`;
    try {
        const response = await axios.get(url, {
            headers: { 'User-Agent': 'Mozilla/5.0' }
        });
        const match = response.data.match(/var data = (\{.*?\});/);
        if (match) {
            const raw = JSON.parse(match[1]);
            fs.writeFileSync('debug_12951.json', JSON.stringify(raw, null, 2));
            console.log("Saved debug_12951.json. Keys:", Object.keys(raw));
            console.log("CurrentStation object:", raw.CurrentStation);
        }
    } catch (e) {
        console.error(e);
    }
}
debugScrape();
