// backend/server.js
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const historyRouter = require("./routes/history");
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// debug request logger — add this after app.use(express.json());
app.use((req, res, next) => {
  console.log(new Date().toISOString(), req.method, req.originalUrl);
  next();
});


const MONGO = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/vendor-admin';
mongoose.connect(MONGO, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => console.log('Mongo connected'))
  .catch(err => console.error('Mongo connect error', err));

// register routes
app.use('/api/products', require('./routes/products'));
app.use('/api/requests', require('./routes/requests'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/admin', require('./routes/admin'));


app.use("/api/history", historyRouter);


// root
app.get('/', (req, res) => res.json({ ok: true }));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on ${PORT}`));
