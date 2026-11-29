const axios = require('axios');
const stationsLookup = require('./stations.json');
const allStationsLookup = require('./allStationsLookup.json');

const RAIL_RADAR_API_KEY = "rr_prod_3cf4ebe1abdf49338c02f37a11f135d6";
const BASE_URL = "https://api.railradar.in/api/v1/trains";

/**
 * Helper to get station name from code
 */
const getStationName = (code) => {
    // 1. Try our curated strategic registry first
    const station = stationsLookup.find(s => s.code === code);
    if (station && station.name) return station.name;

    // 2. Fallback to comprehensive Indian Railways dictionary (~9000 stations)
    const fallbackName = allStationsLookup[code];
    if (fallbackName) {
        // Convert "SOME STATION NAME" to "Some Station Name" for UI consistency
        return fallbackName.toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
    }

    // 3. Absolute fallback is original code
    return code;
};

/**
 * Maps RailRadar status codes to human readable strings
 */
const mapStatus = (status, stationName) => {
    const name = getStationName(stationName);
    switch (status) {
        case "AT_STATION":
            return `Just arrived at ${name}`;
        case "RUNNING":
            return `In transit after ${name}`;
        case "YET_TO_START":
            return `Yet to start from ${name}`;
        default:
            return status;
    }
};

/**
 * Fetches status from RailRadar and maps it to our internal format
 */
const getStatus = async (trainNumber) => {
    try {
        const date = new Date().toISOString().split('T')[0];
        const url = `${BASE_URL}/${trainNumber}?journeyDate=${date}&dataType=live&apiKey=${RAIL_RADAR_API_KEY}`;

        const response = await axios.get(url, {
            headers: { 'User-Agent': 'Mozilla/5.0' },
            timeout: 10000
        });

        if (!response.data || !response.data.success) return null;

        const d = response.data.data;
        const loc = d.currentLocation || {};

        // Map to our internal format
        const mappedData = {
            raw: d,
            isLive: true,
            source: "RailRadar (Official)",
            trainNumber: d.trainNumber,
            trainName: d.trainName || trainNumber,
            status: mapStatus(loc.status, loc.stationCode),
            latitude: loc.latitude,
            longitude: loc.longitude,
            speedKmh: 0,
            currentStation: getStationName(loc.stationCode),
            nextStation: "N/A",
            delay: "0 Min",
            stations: d.route.map(s => ({
                StationCode: s.stationCode,
                StationName: getStationName(s.stationCode),
                ArrivalTime: new Date(s.scheduledArrival * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }),
                DepartureTime: new Date(s.scheduledDeparture * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }),
                arrivalDelay: s.delayArrivalMinutes + " Min",
                departureDelay: s.delayDepartureMinutes + " Min",
                hasDeparted: s.actualDeparture && (Date.now() / 1000 > s.actualDeparture)
            }))
        };

        const currentIdx = d.route.findIndex(s => s.stationCode === loc.stationCode);
        if (currentIdx !== -1) {
            const st = d.route[currentIdx];
            mappedData.currentStationObj = {
                ...mappedData.stations[currentIdx],
                hasDeparted: loc.status !== "AT_STATION"
            };
            if (currentIdx < d.route.length - 1) {
                mappedData.nextStationObj = mappedData.stations[currentIdx + 1];
                mappedData.nextStation = getStationName(d.route[currentIdx + 1].stationCode);
            }
            mappedData.delay = st.delayArrivalMinutes + " Min";
            mappedData.platform = st.platform || "TBD";

            // Calculate distance remaining to destination
            // Calculate stops remaining to destination based on sequence
            const totalStops = d.route.length;
            const currentSequence = d.route.findIndex(s => s.stationCode === loc.stationCode) + 1;
            mappedData.stopsRemaining = Math.max(0, totalStops - currentSequence);

            // Assume 15km per stop as a generic estimate if km is missing, or just show stop count
            // For now, let's keep it as stop count for maximum reliability
            mappedData.distanceRemaining = mappedData.stopsRemaining * 12; // Average dist per stop
        }

        return mappedData;
    } catch (err) {
        console.error("RailRadar Fetch Error:", err.message);
        return null;
    }
};

module.exports = {
    getStatus,
    getStationName
};
