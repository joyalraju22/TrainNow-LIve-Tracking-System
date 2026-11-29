const railRadarUtils = require('./utils/railRadarUtils');

async function getNetravatiRoute() {
    console.log(`\nSTART_ROUTE_16345`);
    const data = await railRadarUtils.getStatus("16345");
    if (data && data.raw && data.raw.route) {
        data.raw.route.forEach(st => {
            const arr = st.scheduledArrival ? new Date(st.scheduledArrival * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }) : "None";
            const dep = st.scheduledDeparture ? new Date(st.scheduledDeparture * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }) : "None";
            console.log(`${st.stationCode}|${railRadarUtils.getStationName(st.stationCode)}|${arr}|${dep}`);
        });
    }
    console.log(`END_ROUTE_16345`);
}

getNetravatiRoute();
