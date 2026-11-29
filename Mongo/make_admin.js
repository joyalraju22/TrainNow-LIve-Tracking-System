/**
 * make_admin.js
 * Run once to promote the 'admin' user to isAdmin=true in MongoDB.
 * Usage: node make_admin.js
 */
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');

(async () => {
    await mongoose.connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true });
    console.log('MongoDB connected');

    const ADMIN_USERNAME = 'admin';
    const ADMIN_PASSWORD = 'admin123';

    let user = await User.findOne({ username: ADMIN_USERNAME });

    if (!user) {
        // Create the admin user if it doesn't exist
        const salt = await bcrypt.genSalt(10);
        const hash = await bcrypt.hash(ADMIN_PASSWORD, salt);
        user = await User.create({
            username: ADMIN_USERNAME,
            email: 'admin@trainnow.local',
            password: hash,
            isAdmin: true,
        });
        console.log(`✓ Created admin user: ${ADMIN_USERNAME}`);
    } else {
        await User.findByIdAndUpdate(user._id, { isAdmin: true });
        console.log(`✓ Promoted existing user '${ADMIN_USERNAME}' to admin`);
    }

    await mongoose.disconnect();
    console.log('Done. You can now log in with admin / admin123 and get a real JWT.');
})();
