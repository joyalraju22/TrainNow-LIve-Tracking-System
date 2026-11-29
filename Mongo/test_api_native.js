const axios = require('axios');

async function checkApis() {
    const d = new Date();
    const dateStr = `${d.getDate().toString().padStart(2, '0')}-${d.toLocaleString('default', { month: 'short' })}-${d.getFullYear()}`;

    // Test 1: ConfirmTkt Secured API
    try {
        const u1 = `https://securedapi.confirmtkt.com/api/platform/trainrunningstatus?trainno=12951&date=${dateStr}`;
        const r1 = await axios.get(u1, { headers: { 'User-Agent': 'Mozilla/5.0' } });
        console.log("ConfirmTkt API success, keys:", Object.keys(r1.data));
        console.log("CurrentStation:", r1.data.CurrentStation);
    } catch (e) { console.log("API 1 failed"); }

    // Test 2: Railyatri API
    try {
        const u2 = `https://www.railyatri.in/api/trains/live-status?train_number=12951`;
        const r2 = await axios.get(u2, { headers: { 'User-Agent': 'Mozilla/5.0' } });
        console.log("Railyatri API success", Object.keys(r2.data));
    } catch (e) { console.log("API 2 failed"); }
}
checkApis();
