const railRadarUtils = require('./utils/railRadarUtils');

async function getFullRoutes() {
    const trains = ["16345", "16308"];
    const results = {};
    for (const tn of trains) {
        console.log(`\nSTART_ROUTE_${tn}`);
        const data = await railRadarUtils.getStatus(tn);
        if (data && data.raw && data.raw.route) {
            data.raw.route.forEach(st => {
                const arr = st.scheduledArrival ? new Date(st.scheduledArrival * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }) : "None";
                const dep = st.scheduledDeparture ? new Date(st.scheduledDeparture * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }) : "None";
                console.log(`${st.stationCode}|${railRadarUtils.getStationName(st.stationCode)}|${arr}|${dep}|${st.distanceFromOriginKm}`);
            });
        }
        console.log(`END_ROUTE_${tn}`);
    }
}

getFullRoutes();
