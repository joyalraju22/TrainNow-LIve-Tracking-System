const fs = require('fs');

const raw = JSON.parse(fs.readFileSync('today_data.json', 'utf8'));

// Determine current station from Schedule if not provided/accurate
if (raw.Schedule && Array.isArray(raw.Schedule)) {
    let lastStationObj = null;

    // Function to check if delay string has actual numbers (e.g. "5 Min", "10 Min")
    const hasRealDelay = (delay) => {
        if (!delay || typeof delay !== 'string') return false;
        if (delay === "On Time" || delay === "0 Min" || delay === "-") return false;
        return /\d+/.test(delay);
    };

    // Find the LATEST station that the train has reached/passed (Work backwards)
    for (let i = raw.Schedule.length - 1; i >= 0; i--) {
        const st = raw.Schedule[i];
        const hasData = hasRealDelay(st.arrivalDelay) || hasRealDelay(st.departureDelay);

        if (hasData || st.DataChanged === true) {
            lastStationObj = st;
            break;
        }
    }

    if (lastStationObj) {
        console.log("DETECTED Station:", lastStationObj.StationName);
        console.log("DETECTED Delay:", lastStationObj.arrivalDelay);
    } else {
        console.log("NO STATION DETECTED");
    }
}
