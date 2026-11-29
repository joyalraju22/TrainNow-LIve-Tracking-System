import axios from "axios";
import stations from "../data/stations.json";
import routeData from "../data/trains.js";

// Mathematical Helpers
const deg2rad = (deg) => deg * (Math.PI / 180);
const rad2deg = (rad) => rad * (180 / Math.PI);

const getDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371;
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

const getBearing = (lat1, lon1, lat2, lon2) => {
  const y = Math.sin(deg2rad(lon2 - lon1)) * Math.cos(deg2rad(lat2));
  const x = Math.cos(deg2rad(lat1)) * Math.sin(deg2rad(lat2)) -
    Math.sin(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) * Math.cos(deg2rad(lon2 - lon1));
  return (rad2deg(Math.atan2(y, x)) + 360) % 360;
};

const timeToSeconds = (time) => {
  if (!time || time === "None" || time === "--") return null;
  const parts = time.split(":").map(Number);
  if (parts.length === 2) return (parts[0] * 3600) + (parts[1] * 60);
  if (parts.length === 3) return (parts[0] * 3600) + (parts[1] * 60) + parts[2];
  return null;
};

// Basic in-memory cache for API calls to save budget
const apiCache = new Map();
const CACHE_TTL = 2 * 1000; // 2 seconds for Pro responsiveness

const trainService = {
  // Helper to get unified data
  getManagedStations: () => {
    const saved = localStorage.getItem("adminStations");
    return saved ? JSON.parse(saved) : stations;
  },

  // Cache for dynamic train list
  _dynamicTrainCache: null,
  _dynamicTrainCacheTime: 0,

  getManagedTrains: async () => {
    const API_URL = process.env.REACT_APP_API_URL || "http://localhost:5000";

    // Use cache if fresh (5 minutes TTL for train list)
    const now = Date.now();
    if (trainService._dynamicTrainCache && (now - trainService._dynamicTrainCacheTime < 300000)) {
      return trainService._dynamicTrainCache;
    }

    try {
      const response = await axios.get(`${API_URL}/api/train/list`);
      let data = response.data;

      // Handle potential double nesting or different shapes
      if (data && data.default) data = data.default;

      if (data && typeof data === 'object' && Object.keys(data).length > 0) {
        trainService._dynamicTrainCache = data;
        trainService._dynamicTrainCacheTime = now;
        return data;
      }
    } catch (err) {
      console.warn("Failed to fetch dynamic trains, falling back to local data.");
    }

    // Fallback to localStorage if API fails (populated by admin mirror)
    const saved = localStorage.getItem("adminTrains");
    if (saved) {
      const parsed = JSON.parse(saved);
      // Convert array to dict if it's an array (admin mirror saves array)
      if (Array.isArray(parsed)) {
        const dict = {};
        parsed.forEach(t => { dict[t.number] = t; });
        return dict;
      }
      return parsed;
    }

    // Ultimate fallback to static data
    let rawData = typeof routeData === 'object' && routeData.default ? routeData.default : routeData;
    if (rawData && rawData.default) rawData = rawData.default;

    return rawData || {};
  },

  invalidateCache: () => {
    trainService._dynamicTrainCache = null;
    trainService._dynamicTrainCacheTime = 0;
  },

  planJourney: async (fromStation, toStation) => {
    try {
      const API_URL = process.env.REACT_APP_API_URL || "http://localhost:5000";
      const response = await axios.get(`${API_URL}/api/train/search/${fromStation}/${toStation}`);

      if (response.data && response.data.Trains) {
        return response.data.Trains.map(t => ({
          number: t.TrainNo,
          name: t.TrainName,
          departureTime: t.DepartureTime,
          arrivalTime: t.ArrivalTime,
          from: t.Source,
          to: t.Destination,
          travelTime: t.TravelTime,
          runningDays: t.RunningDays,
          classes: t.Classes
        }));
      }
    } catch (err) {
      console.warn("Real-time journey plan failed, falling back to local simulation.");
    }

    // Local Simulation Fallback
    return new Promise((resolve) => {
      setTimeout(async () => {
        const matches = [];
        const queryFrom = fromStation?.toLowerCase().trim() || "";
        const queryTo = toStation?.toLowerCase().trim() || "";

        if (!queryFrom || !queryTo) return resolve([]);

        const routes = await trainService.getManagedTrains();
        Object.entries(routes).forEach(([number, train]) => {
          const fromIndex = train.route.findIndex((s) =>
            s.code?.toLowerCase() === queryFrom || s.station.toLowerCase().includes(queryFrom)
          );

          const toIndex = train.route.findIndex((s) =>
            s.code?.toLowerCase() === queryTo || s.station.toLowerCase().includes(queryTo)
          );

          if (fromIndex !== -1 && toIndex !== -1 && fromIndex < toIndex) {
            matches.push({
              number,
              name: train.name,
              departureTime: train.route[fromIndex].dep === "None" ? train.route[fromIndex].arr : train.route[fromIndex].dep,
              arrivalTime: train.route[toIndex].arr === "None" ? train.route[toIndex].dep : train.route[toIndex].arr,
              from: train.route[fromIndex].station,
              to: train.route[toIndex].station
            });
          }
        });

        resolve(matches);
      }, 300);
    });
  },

  getTrainRoute: async (trainNumber) => {
    try {
      const API_URL = process.env.REACT_APP_API_URL || "http://localhost:5000";
      const response = await axios.get(`${API_URL}/api/train/route/${trainNumber}`);

      if (response.data && response.data.ResponseCode === "200") {
        const managedStations = trainService.getManagedStations();
        return {
          name: response.data.TrainName,
          route: response.data.Route.map(r => {
            const localInfo = managedStations.find(s => s.code === r.StationCode);
            return {
              code: r.StationCode,
              station: r.StationName,
              arr: r.ArrivalTime,
              dep: r.DepartureTime,
              actualArr: r.ActualArrivalTime,
              actualDep: r.ActualDepartureTime,
              dist: r.Distance,
              lat: r.Latitude || localInfo?.lat,
              lng: r.Longitude || localInfo?.lng
            };
          })
        };
      }
    } catch (err) {
      console.warn("Detailed Pro Route failed, falling back to managed data.");
    }

    // Fallback to local database
    const routes = await trainService.getManagedTrains();
    const train = routes[trainNumber];
    if (train) {
      const managedStations = trainService.getManagedStations();
      return {
        ...train,
        route: train.route.map(r => {
          const local = managedStations.find(s => s.code === r.code);
          return { ...r, lat: local?.lat, lng: local?.lng };
        })
      };
    }
    return null;
  },

  getTrainLiveStatus: async (trainNumber) => {
    try {
      const cached = apiCache.get(trainNumber);
      if (cached && (Date.now() - cached.timestamp < CACHE_TTL)) {
        return cached.data;
      }

      const API_URL = process.env.REACT_APP_API_URL || "http://localhost:5000";
      const API_KEY = process.env.REACT_APP_TRAIN_API_KEY || "rr_nuxq90wpat2rhfkj07lhhfu6jhdsu44k";

      let response;
      try {
        response = await axios.get(`${API_URL}/api/train/status/${trainNumber}?key=${API_KEY}`, { timeout: 3000 });

        if (response.data && response.data.ResponseCode === "200") {
          const apiData = response.data;
          const current = apiData.CurrentStatus || apiData.CurrentStation || {};

          // Override train name with managed data if available
          const routes = await trainService.getManagedTrains();
          const localRoute = routes[trainNumber];
          let actualTrainName = apiData.TrainName || "Real-Time Asset";
          if (localRoute && (actualTrainName === "Live Train" || !apiData.TrainName)) {
            actualTrainName = localRoute.name;
          }

          // Calculate Dynamic Distance Remaining to Final Destination
          let distRemaining = apiData.DistanceToDestination || 0;
          if ((!distRemaining || distRemaining === 0) && current.Latitude && current.Longitude && localRoute && localRoute.route.length > 0) {
            const managedStations = trainService.getManagedStations();
            const lastStationCode = localRoute.route[localRoute.route.length - 1].code;
            const endStation = managedStations.find(s => s.code === lastStationCode);
            if (endStation && endStation.lat && endStation.lng) {
              distRemaining = Math.max(0, Math.round(getDistance(current.Latitude, current.Longitude, endStation.lat, endStation.lng)));
            }
          }

          // Find Platform of Upcoming Terminal Destination
          let upcomingPlatform = current.Platform || apiData.ExpectedPlatform || "TBD";
          const nextStnName = apiData.NextStation?.StationName;
          const stationsList = apiData.Stations || apiData.Route || [];
          if (nextStnName && stationsList.length > 0) {
            const matchedStation = stationsList.find(s => s.StationName && s.StationName.toLowerCase() === nextStnName.toLowerCase());
            if (matchedStation) {
              upcomingPlatform = matchedStation.ExpectedPlatform || matchedStation.platform || matchedStation.PlatformNo || upcomingPlatform;
            }
          }

          const result = {
            trainNumber: apiData.TrainNumber || trainNumber,
            trainName: actualTrainName,
            currentStation: current.StationName || "In Transit",
            currentStationCode: current.StationCode || current.stationCode || "",
            nextStation: nextStnName || "N/A",
            status: current.Status || apiData.Status || "Running",
            delay: current.DelayInArrival || "No Delay",
            lastUpdated: new Date().toLocaleTimeString(),
            latitude: current.Latitude || 0,
            longitude: current.Longitude || 0,
            speedKmh: apiData.CurrentSpeed || 0,
            progressPercentage: apiData.Progress || 0,
            distanceRemaining: distRemaining || 0,
            isLive: true,
            source: "API (Live Monitoring)",
            platform: upcomingPlatform,
            stopsRemaining: apiData.StopsRemaining || 0,
            stations: apiData.Stations || apiData.Route || []
          };

          apiCache.set(trainNumber, { timestamp: Date.now(), data: result });
          return result;
        }
      } catch (apiErr) {
        console.warn(`API call for ${trainNumber} failed, opting for dynamic simulation.`);
      }

      // Simulation/Managed Fallback
      return new Promise((resolve, reject) => {
        setTimeout(async () => {
          const routes = await trainService.getManagedTrains();
          const route = routes[trainNumber];
          if (!route) return reject(new Error("Train not found"));

          const managedStations = trainService.getManagedStations();
          const now = new Date();
          const currentSeconds = (now.getHours() * 3600) + (now.getMinutes() * 60) + now.getSeconds();

          for (let i = 0; i < route.route.length - 1; i++) {
            const start = route.route[i];
            const end = route.route[i + 1];

            const startDepTime = start.dep === "None" ? start.arr : start.dep;
            const endArrTime = end.arr === "None" ? end.dep : end.arr;

            let startSec = timeToSeconds(startDepTime);
            let endSec = timeToSeconds(endArrTime);

            if (startSec === null || endSec === null) continue;

            // Handle midnight cross in segment (e.g. 23:30 to 01:15)
            let isMidnightCross = endSec < startSec;
            let effectiveEndSec = isMidnightCross ? endSec + 86400 : endSec;
            let adjustedCurrent = (isMidnightCross && currentSeconds < endSec) ? currentSeconds + 86400 : currentSeconds;

            if (adjustedCurrent >= startSec && adjustedCurrent < effectiveEndSec) {
              const startStation = managedStations.find((s) => s.code === start.code);
              const endStation = managedStations.find((s) => s.code === end.code);

              const sLat = startStation?.lat || 20.5937;
              const sLng = startStation?.lng || 78.9629;
              const eLat = endStation?.lat || 20.5937;
              const eLng = endStation?.lng || 78.9629;

              const progress = (adjustedCurrent - startSec) / (effectiveEndSec - startSec);
              const lat = Number(sLat) + (Number(eLat) - Number(sLat)) * progress;
              const lng = Number(sLng) + (Number(eLng) - Number(sLng)) * progress;

              const totalKm = getDistance(Number(sLat), Number(sLng), Number(eLat), Number(eLng));
              const totalHours = (endSec - startSec) / 3600;
              const avgSpeed = totalHours > 0 ? (totalKm / totalHours) : 0;

              const distanceCovered = progress * totalKm;
              const distanceRemaining = (1 - progress) * totalKm;
              const bearing = getBearing(Number(sLat), Number(sLng), Number(eLat), Number(eLng));

              return resolve({
                trainNumber,
                trainName: route.name,
                currentStation: start.station,
                nextStation: end.station,
                latitude: lat,
                longitude: lng,
                speedKmh: Math.round(avgSpeed),
                bearing: Math.round(bearing),
                distanceCovered: distanceCovered.toFixed(2),
                distanceRemaining: distanceRemaining.toFixed(2),
                progressPercentage: (progress * 100).toFixed(1),
                lastUpdated: new Date().toLocaleTimeString(),
                status: "Running (Dynamic Simulation)",
                isLive: false,
                source: "SIMULATION ENGINE",
                stations: route.route.map(r => ({
                  StationCode: r.code,
                  StationName: r.station,
                  ArrivalTime: r.arr,
                  DepartureTime: r.dep
                }))
              });
            }
          }

          const lastStop = route.route[route.route.length - 1];
          const firstStop = route.route[0];
          const lastArrSec = timeToSeconds(lastStop.arr === "None" ? lastStop.dep : lastStop.arr);
          const firstDepSec = timeToSeconds(firstStop.dep === "None" ? firstStop.arr : firstStop.dep);
          let isOvernightTrain = lastArrSec < firstDepSec;

          if (firstDepSec !== null && lastArrSec !== null) {
            // Overnight Logic:
            if (isOvernightTrain) {
              if (currentSeconds >= firstDepSec || currentSeconds < lastArrSec) {
                return resolve({
                  trainNumber,
                  trainName: route.name,
                  status: "Running (Simulation)",
                  currentStation: firstStop.station,
                  lastUpdated: new Date().toLocaleTimeString(),
                });
              }
              return resolve({
                trainNumber,
                trainName: route.name,
                status: "Scheduled for Departure",
                departureTime: firstStop.dep === "None" ? firstStop.arr : firstStop.dep,
                currentStation: firstStop.station,
                nextStation: route.route[1]?.station || "-",
                lastUpdated: new Date().toLocaleTimeString(),
              });
            }

            // Normal Same-Day Logic:
            if (currentSeconds >= lastArrSec) {
              return resolve({
                trainNumber,
                trainName: route.name,
                status: "Arrived at final station",
                currentStation: lastStop.station,
                lastUpdated: new Date().toLocaleTimeString(),
              });
            }

            if (currentSeconds < firstDepSec) {
              return resolve({
                trainNumber,
                trainName: route.name,
                status: "Scheduled to depart",
                departureTime: firstStop.dep === "None" ? firstStop.arr : firstStop.dep,
                currentStation: firstStop.station,
                nextStation: route.route[1]?.station || "-",
                lastUpdated: new Date().toLocaleTimeString(),
              });
            }
          }

          resolve({
            trainNumber,
            trainName: route.name,
            status: "Running",
            lastUpdated: new Date().toLocaleTimeString(),
          });
        }, 0);
      });
    } catch (err) {
      console.warn("Live status failed:", err.message);
      throw err;
    }
  },

  searchTrains: async (query) => {
    const lowerQuery = query.toLowerCase().trim();
    const matches = [];
    const routes = await trainService.getManagedTrains();

    // 1. Search Local Database
    const allowed = ['12081', '12623', '12625', '16127', '16301', '16307', '16308', '16343', '16345', '16346', '16348', '16381', '16603', '16629', '16649', '20631'];

    Object.entries(routes).forEach(([number, train]) => {
      if (!allowed.includes(number)) return; // Restrict search to 13 trains

      const matchNumber = number.includes(lowerQuery);
      const matchName = train.name.toLowerCase().includes(lowerQuery);
      const matchStation = train.route.some(s =>
        s.station.toLowerCase().includes(lowerQuery) ||
        s.code?.toLowerCase().includes(lowerQuery)
      );

      if (matchNumber || matchName || matchStation) {
        matches.push({
          number,
          name: train.name,
          departureTime: train.route[0]?.dep === "None" ? train.route[0]?.arr : train.route[0]?.dep,
          arrivalTime: train.route[train.route.length - 1]?.arr === "None" ? train.route[train.route.length - 1]?.dep : train.route[train.route.length - 1]?.arr,
          from: train.route[0]?.station,
          to: train.route[train.route.length - 1]?.station
        });
      }
    });

    // 2. Dynamic Pro API Fallback (DISABLED to lock to 13 trains)
    /*
    const isFiveDigit = /^\d{5}$/.test(lowerQuery);
    const alreadyMatched = matches.some(m => m.number === lowerQuery);
 
    if (isFiveDigit && !alreadyMatched) {
      ...
    }
    */

    return matches;
  },

  getStationBoard: async (stationCode) => {
    try {
      const API_URL = process.env.REACT_APP_API_URL || "http://localhost:5000";
      const response = await axios.get(`${API_URL}/api/train/station-board/${stationCode}`);

      if (response.data && response.data.status) {
        // Map RapidAPI irctc1 format to frontend format
        return (response.data.data || []).map(t => ({
          number: t.train_number,
          name: t.train_name,
          arr: t.sta,
          dep: t.std,
          delay: t.delay || "On Time",
          platform: t.platform || "TBD"
        }));
      }
      return [];
    } catch (err) {
      if (err.response && err.response.data && err.response.data.message) {
        throw new Error(err.response.data.message);
      }
      console.warn("Station Board API failed.");
      return [];
    }
  },

  getPnrStatus: async (pnrNumber) => {
    try {
      const API_URL = process.env.REACT_APP_API_URL || "http://localhost:5000";
      const response = await axios.get(`${API_URL}/api/train/pnr/${pnrNumber}`);

      if (response.data && response.data.status) {
        return response.data.data;
      }
      return null;
    } catch (err) {
      if (err.response && err.response.data && err.response.data.message) {
        throw new Error(err.response.data.message);
      }
      console.warn("PNR Status API failed.");
      return null;
    }
  },
  getCoachPosition: async (trainNumber) => {
    try {
      const API_URL = process.env.REACT_APP_API_URL || "http://localhost:5000";
      const response = await axios.get(`${API_URL}/api/train/coach/${trainNumber}`);

      if (response.data && response.data.ResponseCode === "200") {
        return response.data.Coaches;
      }
    } catch (err) {
      console.warn("Coach Position API failed.");
    }
    return [];
  },
};

export default trainService;