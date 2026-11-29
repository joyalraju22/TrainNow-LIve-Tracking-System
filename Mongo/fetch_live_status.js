const railRadarUtils = require('./utils/railRadarUtils');

// The fleet of trains we are actively tracking
const targetTrains = [
    '12081', '12623', '12625', '16127', '16301', '16307', '16308',
    '16343', '16345', '16346', '16348', '16381', '16603', '16629',
    '16649', '20631'
];

async function fetchLiveStatusForTrain(trainNo) {
    try {
        const data = await railRadarUtils.getStatus(trainNo);
        if (!data || !data.isLive) {
            console.log(`[${trainNo}] ❌ No live telemetry found or train not running today.`);
            return;
        }

        const nextStopStr = data.nextStation && data.nextStation !== "N/A" ? ` ➔ Next: ${data.nextStation}` : "";

        console.log(`[${trainNo}] ${data.trainName}`);
        console.log(`   Status:   ${data.status}`);
        console.log(`   Location: ${data.currentStation}${nextStopStr}`);
        console.log(`   Delay:    ${data.delay}`);
        console.log(`   GPS:      [${data.latitude}, ${data.longitude}]`);
        console.log('-'.repeat(50));

    } catch (error) {
        console.log(`[${trainNo}] ⚠️ Error fetching telemetry: ${error.message}`);
    }
}

async function runLiveAudit() {
    console.log("==================================================");
    console.log("📡 FETCHING LIVE TELEMETRY FOR STRATEGIC FLEET 📡");
    console.log("==================================================\n");

    for (const trainNo of targetTrains) {
        await fetchLiveStatusForTrain(trainNo);
        // Small 500ms delay to respect official API rate limits if applicable
        await new Promise(r => setTimeout(r, 500));
    }

    console.log("\n✅ LIVE TELEMETRY AUDIT COMPLETE");
}

runLiveAudit();
