const trains = require('./train/src/data/trains.js');
const fs = require('fs');

const stationCounts = {};

Object.values(trains).forEach(train => {
    train.route.forEach(stop => {
        stationCounts[stop.code] = (stationCounts[stop.code] || 0) + 1;
    });
});

const sortedStations = Object.entries(stationCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 20);

console.log(JSON.stringify(sortedStations, null, 2));
