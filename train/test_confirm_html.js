const axios = require('axios');
const fs = require('fs');

async function testFetch() {
    const trainNumber = '12625';
    const url = `https://www.confirmtkt.com/train-running-status/${trainNumber}`;

    try {
        const response = await axios.get(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/114.0.0.0 Safari/537.36'
            }
        });

        // The data is usually inside <script> var data = { ... }; </script>
        const match = response.data.match(/var data = (\{.*?\});/);
        if (match) {
            const jsonData = JSON.parse(match[1]);
            console.log("SUCCESS! Parsed JSON successfully.");
            console.log("Train Name:", jsonData.TrainName);
            console.log("Current Station:", jsonData.CurrentStation?.StationName || "Unknown");
            console.log("Delay:", jsonData.DelayInArrival || jsonData.CurrentStation?.DelayInArrival || "Unknown");

            // Print a sample of the object keys
            console.log("Top level keys:", Object.keys(jsonData));
            if (jsonData.CurrentStation) console.log("CurrentStation keys:", Object.keys(jsonData.CurrentStation));

            fs.writeFileSync('parsed_confirmtkt.json', JSON.stringify(jsonData, null, 2));
            console.log("Saved full JSON to parsed_confirmtkt.json");
        } else {
            console.log("Could not find 'var data = { ... };' pattern.");
        }
    } catch (e) {
        console.error('Error fetching:', e.message);
    }
}

testFetch();
