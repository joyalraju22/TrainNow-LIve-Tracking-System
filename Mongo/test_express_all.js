const axios = require('axios');
const app = require('./server.js');

const trainJs = require('./routes/train.js');
const express = require('express');
const testApp = express();
testApp.use('/api/train', trainJs);

testApp.listen(5006, async () => {
    console.log("Test server running on port 5006");
    try {
        console.log("--- Testing Route Endpoint ---");
        const routeRes = await axios.get('http://localhost:5006/api/train/route/12625');
        console.log("Success Route:");
        console.log("Train Name:", routeRes.data.TrainName);
        console.log("Route Stops Count:", routeRes.data.Route.length);
        console.log("First Stop:", routeRes.data.Route[0]);

        console.log("\n--- Testing Coach Endpoint ---");
        const coachRes = await axios.get('http://localhost:5006/api/train/coach/12625');
        console.log("Success Coach:");
        console.log("Coaches Count:", coachRes.data.Coaches.length);
        console.log("Coaches:", coachRes.data.Coaches.map(c => c.CoachName).join(', '));
    } catch (err) {
        console.error("Failed:", err.response ? err.response.data : err.message);
    }
    process.exit(0);
});
