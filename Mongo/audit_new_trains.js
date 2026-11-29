const railRadarUtils = require('./utils/railRadarUtils');
const stations = require('./utils/stations.json');

async function auditNewTrains() {
    const trains = ["16345", "16308"];
    const missing = new Set();
    for (const tn of trains) {
        const data = await railRadarUtils.getStatus(tn);
        if (data && data.raw && data.raw.route) {
            data.raw.route.forEach(st => {
                const exists = stations.some(s => s.code === st.stationCode);
                if (!exists) {
                    missing.add(st.stationCode);
                }
            });
        }
    }
    console.log("TOTAL_MISSING_START");
    Array.from(missing).sort().forEach(c => console.log(c));
    console.log("TOTAL_MISSING_END");
}

auditNewTrains();
