const axios = require('axios');
const railRadarUtils = require('./railRadarUtils');

/**
 * Helper to format date as DD-MM-YYYY for ConfirmTkt
 */
const formatDate = (date) => {
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
};

/**
 * Fetches the raw JSON data from ConfirmTkt for a specific train and date.
 */
const fetchRawData = async (trainNumber, dateStr = "") => {
    try {
        const dateSuffix = dateStr ? `?Date=${dateStr}` : "";
        const url = `https://www.confirmtkt.com/train-running-status/${trainNumber}${dateSuffix}`;
        const response = await axios.get(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/114.0.0.0 Safari/537.36'
            },
            timeout: 10000
        });
        const match = response.data.match(/var data = (\{.*?\});/);
        return match ? JSON.parse(match[1]) : null;
    } catch (err) {
        console.error(`Error fetching raw data for ${trainNumber}:`, err.message);
        return null;
    }
};

/**
 * Helper to parse delay string into minutes
 */
const parseDelay = (delayStr) => {
    if (!delayStr || delayStr === "-" || delayStr === "On Time" || delayStr === "0 Min") return 0;
    const match = delayStr.match(/(\d+)/);
    return match ? parseInt(match[1]) : 0;
};

/**
 * Processes a run to find the current and next station based on actual time-windowed validation.
 */
const processRun = (data, searchDate) => {
    if (!data || !data.Schedule) return null;

    const runStart = new Date(searchDate);
    runStart.setHours(0, 0, 0, 0);
    const now = new Date();

    let currentStationObj = null;
    let nextStationObj = null;
    let runningDelayMins = 0;

    for (let i = 0; i < data.Schedule.length; i++) {
        const st = data.Schedule[i];

        // Clean up strings (handle carriage returns \r)
        if (st.StationName) st.StationName = st.StationName.replace(/\r/g, '').trim();
        if (st.arrivalDelay) st.arrivalDelay = st.arrivalDelay.replace(/\r/g, '').trim();
        if (st.departureDelay) st.departureDelay = st.departureDelay.replace(/\r/g, '').trim();

        const stArrivalDelay = parseDelay(st.arrivalDelay);
        const stDepartureDelay = parseDelay(st.departureDelay);
        if (stArrivalDelay > 0) runningDelayMins = stArrivalDelay;
        else if (stDepartureDelay > 0) runningDelayMins = stDepartureDelay;

        const [hrs, mins] = (st.ArrivalTime || st.DepartureTime || "00:00").split(':').map(Number);
        const scheduledTime = new Date(runStart);
        scheduledTime.setDate(scheduledTime.getDate() + (st.Day - 1));
        scheduledTime.setHours(hrs, mins, 0, 0);

        const effectiveArrTime = new Date(scheduledTime.getTime() + (runningDelayMins * 60000));

        const depTimeStr = st.DepartureTime || st.ArrivalTime || "00:00";
        const [dHrs, dMins] = depTimeStr.split(':').map(Number);
        const scheduledDepTime = new Date(runStart);
        scheduledDepTime.setDate(scheduledDepTime.getDate() + (st.Day - 1));
        scheduledDepTime.setHours(dHrs, dMins, 0, 0);
        const effectiveDepTime = new Date(scheduledDepTime.getTime() + (runningDelayMins * 60000));

        const hasArrived = now.getTime() >= effectiveArrTime.getTime();
        const hasDeparted = now.getTime() >= effectiveDepTime.getTime();

        const hasAnyData = (st.arrivalDelay && st.arrivalDelay !== "-" && st.arrivalDelay !== "On Time") ||
            (st.departureDelay && st.departureDelay !== "-" && st.departureDelay !== "On Time");

        if (hasArrived && (hasAnyData || st.DataChanged)) {
            currentStationObj = { ...st, hasDeparted };
        } else if (!hasArrived && !nextStationObj) {
            nextStationObj = st;
        }
    }

    return { currentStationObj, nextStationObj };
};

/**
 * Main function to get the most accurate 'Pro' data for a train.
 */
const getProData = async (trainNumber) => {
    // 1. Try RailRadar First (Highly Accurate GPS + Official Data)
    try {
        const rrData = await railRadarUtils.getStatus(trainNumber);
        if (rrData && rrData.currentStationObj) {
            return {
                raw: rrData.raw,
                currentStationObj: rrData.currentStationObj,
                nextStationObj: rrData.nextStationObj,
                isLive: true,
                source: "RailRadar (Official)",
                latitude: rrData.latitude,
                longitude: rrData.longitude,
                platform: rrData.platform,
                distanceRemaining: rrData.distanceRemaining
            };
        }
    } catch (err) {
        console.warn("RailRadar failed, falling back to ConfirmTkt:", err.message);
    }

    // 2. Fallback to ConfirmTkt Scraper
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    let raw = await fetchRawData(trainNumber);
    if (raw && raw.Position) raw.Position = raw.Position.replace(/\r/g, '').trim();

    let { currentStationObj, nextStationObj } = processRun(raw, today) || { currentStationObj: null, nextStationObj: null };

    if (today.getHours() < 7 && !currentStationObj && raw) {
        const prevDayData = await fetchRawData(trainNumber, formatDate(yesterday));
        if (prevDayData && prevDayData.Position) prevDayData.Position = prevDayData.Position.replace(/\r/g, '').trim();
        const res = processRun(prevDayData, yesterday);
        if (res && res.currentStationObj) {
            raw = prevDayData;
            currentStationObj = res.currentStationObj;
            nextStationObj = res.nextStationObj;
        }
    }

    return {
        raw,
        currentStationObj,
        nextStationObj,
        isLive: !!currentStationObj,
        source: currentStationObj ? "ConfirmTkt (Scraped)" : "Simulation Fallback"
    };
};

module.exports = {
    getProData,
    formatDate
};
