const express = require('express');
const router = express.Router();
const adminAuth = require('../middleware/adminAuth');
const Train = require('../models/Train');
const Station = require('../models/Station');
const User = require('../models/User');

// All routes below require a valid admin JWT
router.use(adminAuth);

/* ─────────────────────────────────────────────
   STATS  GET /api/admin/stats
───────────────────────────────────────────── */
router.get('/stats', async (req, res) => {
    try {
        const [trainCount, userCount, stationCount] = await Promise.all([
            Train.countDocuments(),
            User.countDocuments(),
            Station.countDocuments(),
        ]);
        res.json({ trainCount, userCount, stationCount });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

/* ─────────────────────────────────────────────
   TRAINS  /api/admin/trains
───────────────────────────────────────────── */

// GET all trains
router.get('/trains', async (req, res) => {
    try {
        const trains = await Train.find().sort({ number: 1 }).lean();
        res.json(trains);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// POST create train
router.post('/trains', async (req, res) => {
    try {
        const { number, name, currentStation, route } = req.body;
        if (!number || !name) {
            return res.status(400).json({ message: 'number and name are required' });
        }
        // Upsert so the admin can "add" or overwrite without error
        const train = await Train.findOneAndUpdate(
            { number },
            { number, name, currentStation: currentStation || '', route: route || [] },
            { upsert: true, new: true }
        );
        res.status(201).json(train);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// PUT update train by MongoDB _id
router.put('/trains/:id', async (req, res) => {
    try {
        const train = await Train.findByIdAndUpdate(
            req.params.id,
            { $set: req.body },
            { new: true, runValidators: true }
        );
        if (!train) return res.status(404).json({ message: 'Train not found' });
        res.json(train);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// DELETE train by MongoDB _id
router.delete('/trains/:id', async (req, res) => {
    try {
        const train = await Train.findByIdAndDelete(req.params.id);
        if (!train) return res.status(404).json({ message: 'Train not found' });
        res.json({ message: 'Deleted', id: req.params.id });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// POST /api/admin/trains/seed — bulk-insert strategic fleet from trains_index.json
router.post('/trains/seed', async (req, res) => {
    try {
        const trainIndex = require('../utils/trainNames.json');
        const allowedNumbers = [
            '12081', '12623', '12625', '16127', '16301', '16307',
            '16308', '16343', '16345', '16346', '16348', '16381',
            '16603', '16629', '16649', '20631'
        ];

        const ops = allowedNumbers
            .filter(n => trainIndex[n])
            .map(number => ({
                updateOne: {
                    filter: { number },
                    update: {
                        $setOnInsert: {
                            number,
                            name: trainIndex[number],
                            currentStation: '',
                            route: [],
                        }
                    },
                    upsert: true,
                }
            }));

        const result = await Train.bulkWrite(ops);
        res.json({ message: 'Seed complete', upserted: result.upsertedCount, matched: result.matchedCount });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// GET /api/admin/trains/:number - get single train by number
router.get('/trains/by-number/:number', async (req, res) => {
    try {
        const train = await Train.findOne({ number: req.params.number });
        if (!train) return res.status(404).json({ message: 'Train not found' });
        res.json(train);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

/* ─────────────────────────────────────────────
   STATIONS  /api/admin/stations
───────────────────────────────────────────── */

// GET all stations
router.get('/stations', async (req, res) => {
    try {
        const stations = await Station.find().sort({ name: 1 }).lean();
        res.json(stations);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// POST create station
router.post('/stations', async (req, res) => {
    try {
        const { name, code, city, lat, lng } = req.body;
        if (!name || !code) {
            return res.status(400).json({ message: 'name and code are required' });
        }
        const station = await Station.findOneAndUpdate(
            { code: code.toUpperCase() },
            { name, code: code.toUpperCase(), city: city || '', lat, lng },
            { upsert: true, new: true }
        );
        res.status(201).json(station);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// PUT update station by MongoDB _id
router.put('/stations/:id', async (req, res) => {
    try {
        const station = await Station.findByIdAndUpdate(
            req.params.id,
            { $set: req.body },
            { new: true, runValidators: true }
        );
        if (!station) return res.status(404).json({ message: 'Station not found' });
        res.json(station);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// POST /api/admin/stations/seed — bulk-insert from local stations.json
router.post('/stations/seed', async (req, res) => {
    try {
        const stationsData = require('../utils/stations.json').slice(0, 500); // cap for safety
        const ops = stationsData.map(s => ({
            updateOne: {
                filter: { code: (s.code || '').toUpperCase() },
                update: { $setOnInsert: { name: s.name, code: (s.code || '').toUpperCase(), city: s.city || '', lat: s.lat, lng: s.lng } },
                upsert: true,
            }
        }));
        const result = await Station.bulkWrite(ops);
        res.json({ message: 'Seed complete', upserted: result.upsertedCount });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

/* ─────────────────────────────────────────────
   USERS  GET /api/admin/users
───────────────────────────────────────────── */
router.get('/users', async (req, res) => {
    try {
        const users = await User.find({}, '-password').lean();
        res.json(users);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// PATCH promote/demote admin - PATCH /api/admin/users/:id/role
router.patch('/users/:id/role', async (req, res) => {
    try {
        const { isAdmin } = req.body;
        const user = await User.findByIdAndUpdate(
            req.params.id,
            { isAdmin: !!isAdmin },
            { new: true, select: '-password' }
        );
        if (!user) return res.status(404).json({ message: 'User not found' });
        res.json(user);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
