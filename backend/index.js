const express = require('express');
const dotenv = require('dotenv');

// Load environment variables IMMEDIATELY at the top
dotenv.config();

const cors = require('cors');
const connectDB = require('./config/db');

// Now, import the route files that use the variables
const userRoutes = require('./routes/userRoutes');
const zoneRoutes = require('./routes/zoneRoutes');
const alertRoutes = require('./routes/alertRoutes');
const routeRoutes = require('./routes/routeRoutes'); // <-- 1. Import routeRoutes
const aiRoutes = require('./routes/aiRoutes');
// Connect to the database
connectDB();

const app = express();

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.send('Roamly API is running...');
});

// Mount all the routes
app.use('/api/users', userRoutes);
app.use('/api/zones', zoneRoutes);
app.use('/api/alert', alertRoutes);
app.use('/api/route', routeRoutes); // <-- 2. Mount routeRoutes
app.use('/api/ai', aiRoutes); // <-- 3. Mount aiRoutes

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});