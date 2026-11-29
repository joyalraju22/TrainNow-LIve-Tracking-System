const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const Train = require('../models/Train');

// We need to read the trains.js file from the frontend
// Since it's a JS file using 'export default', we'll use a regex-based extraction 
// or simple string manipulation to get the JSON if it's large, 
// or just require it if we can manipulate the environment.
// However, the safest for a script is to read it as text.

async function migrate() {
    try {
        const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/trainapp';
        await mongoose.connect(uri);
        console.log(`Connected to MongoDB: ${uri}`);

        const trainsFilePath = 'd:/react-project/train/src/data/trains.js';
        const content = fs.readFileSync(trainsFilePath, 'utf8');

        // Extract the object. It starts after 'const trains = ' and ends before 'export default trains;'
        const match = content.match(/const trains = ([\s\S]*?);/);
        if (!match) {
            throw new Error('Could not find trains object in trains.js');
        }

        let trainsData;
        try {
            // Evaluates the string as a JS object
            trainsData = eval('(' + match[1] + ')');
        } catch (e) {
            console.error('Failed to parse trains data:', e);
            return;
        }

        const trainNumbers = Object.keys(trainsData);
        console.log(`Found ${trainNumbers.length} trains to migrate.`);

        // Clear existing to avoid partial/empty routes from previous attempts
        await Train.deleteMany({});
        console.log('Cleared existing trains for fresh migration.');

        for (const number of trainNumbers) {
            const data = trainsData[number];
            const trainDoc = {
                number: number,
                name: data.name,
                route: data.route || [],
                currentStation: ''
            };

            await Train.findOneAndUpdate(
                { number: number },
                trainDoc,
                { upsert: true, new: true }
            );
            console.log(`Migrated train ${number}: ${data.name}`);
        }

        console.log('Migration complete!');
        process.exit(0);
    } catch (err) {
        console.error('Migration failed:', err);
        process.exit(1);
    }
}

migrate();
