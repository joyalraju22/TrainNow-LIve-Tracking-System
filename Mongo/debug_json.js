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
        const now = new Date();
        const yesterday = new Date(now);
        yesterday.setDate(yesterday.getDate() - 1);

        const day = String(yesterday.getDate()).padStart(2, '0');
        const month = String(yesterday.getMonth() + 1).padStart(2, '0');
        const year = yesterday.getFullYear();
        const yesterdayStr = `${day}-${month}-${year}`;

        const yesterdayData = await fetchStatus(yesterdayStr);
        fs.writeFileSync('yesterday_data.json', JSON.stringify(yesterdayData, null, 2));
        console.log("Written yesterday_data.json");
    } catch (err) {
        console.error("Test error:", err.message);
    }
}

test();
