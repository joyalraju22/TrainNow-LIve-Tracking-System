const express = require('express');
const router = express.Router();
const axios = require('axios');
const quotaManager = require('../utils/quotaManager');
const scraperUtils = require('../utils/scraperUtils');

const addMinutesToTime = (timeStr, mins) => {
    if (!timeStr || timeStr === "None" || isNaN(mins)) return timeStr;
    const [h, m] = timeStr.split(':').map(Number);
    const date = new Date(2000, 0, 1, h, m + mins);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
};

/**
 * Route: GET /api/train/status/:trainNumber (ConfirmTkt Scraper PRO)
 */
const trainNamesMapping = require('../utils/trainNames.json');

router.get('/status/:trainNumber', async (req, res) => {
    try {
        const { trainNumber } = req.params;
        const { raw, currentStationObj, nextStationObj, isLive, source, latitude, longitude } = await scraperUtils.getProData(trainNumber);

        if (raw) {
            const registryName = trainNamesMapping[trainNumber] || "Live Train";
            const finalTrainName = raw.TrainName && raw.TrainName !== "Live Train" ? raw.TrainName : registryName;

            const currentStation = currentStationObj ? currentStationObj.StationName : (raw.Schedule?.[0]?.StationName || "In Transit");
            const nextStation = nextStationObj ? nextStationObj.StationName : "Final Destination reached";
            let delayStr = currentStationObj ? (currentStationObj.arrivalDelay || "0 Mins") : "0 Mins";
            if (delayStr === "-" || delayStr === "On Time") delayStr = "0 Mins";

            const delayMins = parseInt(delayStr) || 0;

            let currentStatus = raw.Position;
            if (!currentStatus) {
                if (!currentStationObj) {
                    currentStatus = "Yet to start from " + currentStation;
                } else if (currentStationObj.hasDeparted) {
                    currentStatus = `Departed from ${currentStation} (${delayStr} Delay). Next: ${nextStation}`;
                } else {
                    currentStatus = `Just arrived at ${currentStation} (${delayStr} Delay)`;
                }
            }

            let stations = [];
            if (raw.route && Array.isArray(raw.route)) {
                stations = raw.route.map(st => {
                    const schedArr = new Date(st.scheduledArrival * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
                    const schedDep = new Date(st.scheduledDeparture * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
                    return {
                        StationCode: st.stationCode,
                        StationName: require('../utils/railRadarUtils').getStationName(st.stationCode),
                        ArrivalTime: schedArr,
                        DepartureTime: schedDep,
                        ActualArrivalTime: addMinutesToTime(schedArr, st.delayArrivalMinutes),
                        ActualDepartureTime: addMinutesToTime(schedDep, st.delayDepartureMinutes),
                        ExpectedPlatform: st.platform || "TBD",
                        delay: st.delayArrivalMinutes + " Min"
                    };
                });
            } else if (raw.Schedule && Array.isArray(raw.Schedule)) {
                stations = raw.Schedule.map(st => {
                    const dMins = parseInt(st.arrivalDelay) || 0;
                    return {
                        StationCode: st.StationCode,
                        StationName: st.StationName,
                        ArrivalTime: st.ArrivalTime,
                        DepartureTime: st.DepartureTime,
                        ActualArrivalTime: addMinutesToTime(st.ArrivalTime, dMins),
                        ActualDepartureTime: addMinutesToTime(st.DepartureTime, dMins),
                        ExpectedPlatform: st.PlatformNo || "TBD",
                        delay: st.arrivalDelay
                    };
                });
            }

            return res.json({
                ResponseCode: "200",
                TrainNumber: raw.TrainNo || trainNumber,
                TrainName: finalTrainName,
                CurrentStatus: {
                    StationName: currentStation,
                    Status: currentStatus,
                    DelayInArrival: delayStr,
                    Latitude: latitude || 0,
                    Longitude: longitude || 0,
                    ArrivalTime: currentStationObj?.ArrivalTime || "--",
                    DepartureTime: currentStationObj?.DepartureTime || "--",
                    ActualArrivalTime: addMinutesToTime(currentStationObj?.ArrivalTime, delayMins),
                    ActualDepartureTime: addMinutesToTime(currentStationObj?.DepartureTime, delayMins)
                },
                NextStation: {
                    StationName: nextStation
                },
                ExpectedPlatform: currentStationObj?.PlatformNo || raw.platform || "TBD",
                DistanceToDestination: raw.distanceRemaining || 0,
                StopsRemaining: raw.stopsRemaining || 0,
                Stations: stations,
                isLive: isLive,
                source: source
            });
        }
        throw new Error("Data missing");
    } catch (err) {
        console.error("Scraper Error:", err.message);
        res.status(500).json({ ResponseCode: "500", error: 'Live API Down', message: err.message });
    }
});

/**
 * Route: GET /api/train/route/:trainNumber (ConfirmTkt Scraper PRO)
 */
router.get('/route/:trainNumber', async (req, res) => {
    try {
        const { trainNumber } = req.params;
        const Train = require('../models/Train');
        const dbTrain = await Train.findOne({ number: trainNumber }).lean();

        const { raw, currentStationObj, nextStationObj } = await scraperUtils.getProData(trainNumber);

        if (raw) {
            const registryName = dbTrain?.name || trainNamesMapping[trainNumber] || "Live Train";
            const finalTrainName = raw.TrainName && raw.TrainName !== "Live Train" ? raw.TrainName : registryName;

            const routeResponse = {
                ResponseCode: "200",
                TrainName: finalTrainName,
                CurrentStation: currentStationObj ? currentStationObj.StationName : "Unknown",
                NextStation: nextStationObj ? nextStationObj.StationName : "None",
                Route: []
            };

            // 1. If we have database data, use that as the base route
            if (dbTrain && dbTrain.route && dbTrain.route.length > 0) {
                routeResponse.Route = dbTrain.route.map(st => {
                    // Try to finding matching station in scraper data for live delays
                    const scraperMatch = (raw.route || raw.Schedule || []).find(s =>
                        (s.stationCode || s.StationCode) === st.code
                    );

                    return {
                        StationCode: st.code,
                        StationName: st.station, // <--- This is the updated name from admin
                        ArrivalTime: st.arr,
                        DepartureTime: st.dep,
                        ActualArrivalTime: scraperMatch ?
                            addMinutesToTime(st.arr, (parseInt(scraperMatch.delayArrivalMinutes || scraperMatch.arrivalDelay) || 0)) :
                            st.arr,
                        ActualDepartureTime: scraperMatch ?
                            addMinutesToTime(st.dep, (parseInt(scraperMatch.delayDepartureMinutes || scraperMatch.arrivalDelay) || 0)) :
                            st.dep,
                        Distance: scraperMatch?.distanceFromOriginKm || scraperMatch?.Distance || 0,
                        Latitude: st.lat || scraperMatch?.latitude || scraperMatch?.Latitude,
                        Longitude: st.lng || scraperMatch?.longitude || scraperMatch?.Longitude,
                        IsCurrent: currentStationObj && st.code === (currentStationObj.stationCode || currentStationObj.StationCode),
                        platform: scraperMatch?.platform || scraperMatch?.PlatformNo,
                        delay: scraperMatch ? (scraperMatch.delayArrivalMinutes || scraperMatch.arrivalDelay || "0 Min") : "0 Min"
                    };
                });
            }
            // 2. Fallback to scraper route if no DB data
            else if (raw.route && Array.isArray(raw.route)) {
                // RailRadar Format
                routeResponse.Route = raw.route.map(st => {
                    const schedArr = new Date(st.scheduledArrival * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
                    const schedDep = new Date(st.scheduledDeparture * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
                    return {
                        StationCode: st.stationCode,
                        StationName: scraperUtils.formatDate ? (require('../utils/railRadarUtils').getStationName(st.stationCode)) : st.stationCode,
                        ArrivalTime: schedArr,
                        DepartureTime: schedDep,
                        ActualArrivalTime: addMinutesToTime(schedArr, st.delayArrivalMinutes),
                        ActualDepartureTime: addMinutesToTime(schedDep, st.delayDepartureMinutes),
                        Distance: st.distanceFromOriginKm || 0,
                        Latitude: st.latitude,
                        Longitude: st.longitude,
                        IsCurrent: currentStationObj && st.stationCode === currentStationObj.StationCode,
                        platform: st.platform,
                        delay: st.delayArrivalMinutes + " Min"
                    };
                });
            } else if (raw.Schedule && Array.isArray(raw.Schedule)) {
                // ConfirmTkt Format
                routeResponse.Route = raw.Schedule.map(st => {
                    const delayMins = parseInt(st.arrivalDelay) || 0;
                    return {
                        StationCode: st.StationCode,
                        StationName: st.StationName,
                        ArrivalTime: st.ArrivalTime,
                        DepartureTime: st.DepartureTime,
                        ActualArrivalTime: addMinutesToTime(st.ArrivalTime, delayMins),
                        ActualDepartureTime: addMinutesToTime(st.DepartureTime, delayMins),
                        Distance: st.Distance,
                        Latitude: st.Latitude,
                        Longitude: st.Longitude,
                        IsCurrent: currentStationObj && st.StationCode === (currentStationObj.StationCode || currentStationObj.StationCode),
                        platform: st.PlatformNo,
                        delay: st.arrivalDelay
                    };
                });
            }

            return res.json(routeResponse);
        }
        throw new Error("Data missing");
    } catch (err) {
        console.error("Route Scraper Error:", err.message);
        res.status(500).json({ error: 'Internal Server Error', message: err.message });
    }
});

/**
 * Route: GET /api/train/coach/:trainNumber (ConfirmTkt Scraper PRO)
 */
router.get('/coach/:trainNumber', async (req, res) => {
    try {
        const { trainNumber } = req.params;
        const { raw } = await scraperUtils.getProData(trainNumber);

        if (raw) {
            const coaches = [];
            if (raw.CoachPosition) {
                const parts = raw.CoachPosition.split(' ').map(s => s.trim()).filter(Boolean);
                parts.forEach(p => coaches.push({ CoachName: p }));
            } else if (raw.Classes) {
                raw.Classes.forEach(c => coaches.push({ CoachName: c }));
            }
            return res.json({
                ResponseCode: "200",
                Coaches: coaches
            });
        }
        throw new Error("Data missing");
    } catch (err) {
        res.status(500).json({ error: 'Internal Server Error', message: err.message });
    }
});

// Route: GET /api/train/search/:from/:to (NEW: Trains Between Stations)
router.get('/search/:from/:to', async (req, res) => {
    try {
        const { from, to } = req.params;
        const apiKey = process.env.TRAIN_API_KEY;
        const baseUrl = process.env.TRAIN_API_BASE_URL;
        const url = `${baseUrl}/TrainBetweenStation/apikey/${apiKey}/From/${from}/To/${to}/`;
        const response = await axios.get(url);
        res.json(response.data);
    } catch (err) {
        res.status(500).json({ error: 'Internal Server Error', message: err.message });
    }
});

/**
 * Route: GET /api/train/station-board/:stationCode (NEW: Live Station Board via RapidAPI)
 */
router.get('/station-board/:stationCode', async (req, res) => {
    try {
        const quota = quotaManager.checkQuota();
        if (!quota.allowed) {
            return res.status(429).json({ error: 'Quota Exceeded', message: quota.reason });
        }

        const { stationCode } = req.params;
        const hours = req.query.hours || 2;
        const options = {
            method: 'GET',
            url: `https://${process.env.RAPIDAPI_HOST}/api/v3/getLiveStation`,
            params: { stationCode, hours },
            headers: {
                'x-rapidapi-key': process.env.RAPIDAPI_KEY,
                'x-rapidapi-host': process.env.RAPIDAPI_HOST
            }
        };

        const response = await axios.request(options);
        quotaManager.recordUsage();
        res.json(response.data);
    } catch (err) {
        console.error("RapidAPI Station Board Error:", err.message);
        res.status(500).json({ error: 'Station Board API Error', message: err.message });
    }
});

/**
 * Route: GET /api/train/pnr/:pnrNumber (NEW: PNR Status via RapidAPI)
 */
router.get('/pnr/:pnrNumber', async (req, res) => {
    try {
        const quota = quotaManager.checkQuota();
        if (!quota.allowed) {
            return res.status(429).json({ error: 'Quota Exceeded', message: quota.reason });
        }

        const { pnrNumber } = req.params;
        const options = {
            method: 'GET',
            url: `https://${process.env.RAPIDAPI_HOST}/api/v3/getPNRStatus`,
            params: { pnrNumber },
            headers: {
                'x-rapidapi-key': process.env.RAPIDAPI_KEY,
                'x-rapidapi-host': process.env.RAPIDAPI_HOST
            }
        };

        const response = await axios.request(options);
        quotaManager.recordUsage();
        res.json(response.data);
    } catch (err) {
        console.error("RapidAPI PNR Error:", err.message);
        res.status(500).json({ error: 'PNR API Error', message: err.message });
    }
});

/**
 * Route: GET /api/train/station/:stationCode
 */
router.get('/station/:stationCode', async (req, res) => {
    try {
        const { stationCode } = req.params;
        res.json({ message: "Use /api/train/station-board for live data", stationCode });
    } catch (err) {
        res.status(500).json({ error: 'Internal Server Error', message: err.message });
    }
});

/**
 * Route: GET /api/train/list
 * Fetches all trains from MongoDB for dynamic listing/suggestions.
 */
router.get('/list', async (req, res) => {
    try {
        const Train = require('../models/Train');
        const trains = await Train.find().sort({ number: 1 }).lean();

        // Convert to the dictionary format expected by frontend for easy migration
        const trainMap = {};
        trains.forEach(t => {
            trainMap[t.number] = {
                name: t.name,
                route: t.route.map(st => ({
                    code: st.code,
                    station: st.station,
                    arr: st.arr,
                    dep: st.dep,
                    lat: st.lat,
                    lng: st.lng
                }))
            };
        });

        res.json(trainMap);
    } catch (err) {
        res.status(500).json({ error: 'Internal Server Error', message: err.message });
    }
});

module.exports = router;
