const express = require('express');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const busRoutes = require('./routes/buses');
const assignmentRoutes = require('./routes/assignments');
const maintenanceRoutes = require('./routes/maintenances');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.json({ success: true, message: 'ArmadaKu REST API v1.0 is running', data: null });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/buses', busRoutes);
app.use('/api/assignments', assignmentRoutes);
app.use('/api/maintenances', maintenanceRoutes);

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server ArmadaKu berjalan di http://localhost:${PORT}`);
});
