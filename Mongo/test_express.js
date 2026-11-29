const axios = require('axios');
const app = require('./server.js'); // Assumes server.js exports something or just binds port. 
// Wait server.js calls app.listen directly. To avoid port conflicts let's just use a direct function call.

const trainJs = require('./routes/train.js');
const express = require('express');
const testApp = express();
testApp.use('/api/train', trainJs);

testApp.listen(5005, async () => {
    console.log("Test server running on port 5005");
    try {
        const res = await axios.get('http://localhost:5005/api/train/status/12625');
        console.log("Success:", JSON.stringify(res.data, null, 2));
    } catch (err) {
        console.error("Failed:", err.response ? err.response.data : err.message);
    }
    process.exit(0);
});
