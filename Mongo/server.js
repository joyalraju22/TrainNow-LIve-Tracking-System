require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

mongoose.set('strictQuery', false);

const app = express();
app.use(express.json());

const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || 'http://localhost:3000';

// During development allow requests from localhost/127.0.0.1 to avoid CORS issues.
if (process.env.NODE_ENV === 'production') {
  app.use(cors({ origin: FRONTEND_ORIGIN }));
} else {
  app.use(cors()); // allow all in development
}

// Simple request logger for debugging
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} -> ${req.method} ${req.url}`);
  next();
});

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/train', require('./routes/train'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/booking', require('./routes/booking'));

// Basic health
app.get('/api/health', (req, res) => res.json({ ok: true }));

// Connect to MongoDB
const MONGO_URI = process.env.MONGO_URI;
if (!MONGO_URI) {
  console.error('Missing MONGO_URI in environment. See .env.example');
  process.exit(1);
}

mongoose
  .connect(MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(async () => {
    console.log('MongoDB connected');

    // Allow the same email address to be used by multiple usernames.
    try {
      const indexes = await mongoose.connection.collection('users').indexes();
      if (indexes.some((index) => index.name === 'email_1')) {
        await mongoose.connection.collection('users').dropIndex('email_1');
        console.log('Removed legacy unique email index');
      }
    } catch (err) {
      console.error('Could not remove legacy unique email index:', err.message || err);
    }
  })
  .catch((err) => {
    console.error('Mongo connect error:', err.message || err);
    process.exit(1);
  });

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server listening on port ${PORT}`));
