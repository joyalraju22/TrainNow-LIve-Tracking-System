const railRadarUtils = require('./utils/railRadarUtils');

async function inspectNewTrains() {
    const trains = ["16345", "16308"];
    for (const tn of trains) {
        console.log(`\n--- FETCHING ${tn} ---`);
        const data = await railRadarUtils.getStatus(tn);
        if (data && data.raw && data.raw.route) {
            console.log(`Route length for ${tn}: ${data.raw.route.length}`);
            data.raw.route.slice(0, 5).forEach(st => {
                console.log(`Station: ${st.stationCode}, Arr: ${st.scheduledArrival}, Dep: ${st.scheduledDeparture}`);
            });
            console.log("...");
            data.raw.route.slice(-5).forEach(st => {
                console.log(`Station: ${st.stationCode}, Arr: ${st.scheduledArrival}, Dep: ${st.scheduledDeparture}`);
            });
        }
    }
}

inspectNewTrains();
