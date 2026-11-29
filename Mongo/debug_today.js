const axios = require('axios');
const fs = require('fs');

const trainNumber = "16343";

const fetchStatus = async (dateStr = "") => {
    const dateSuffix = dateStr ? `?Date=${dateStr}` : "";
    const url = `https://www.confirmtkt.com/train-running-status/${trainNumber}${dateSuffix}`;
    const response = await axios.get(url, {
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/114.0.0.0 Safari/537.36' }
    });
    const match = response.data.match(/var data = (\{.*?\});/);
    if (!match) return null;
    return JSON.parse(match[1]);
};

async function test() {
    try {
        const todayData = await fetchStatus();
        fs.writeFileSync('today_data.json', JSON.stringify(todayData, null, 2));
        console.log("Written today_data.json");
    } catch (err) {
        console.error("Test error:", err.message);
    }
}

test();
