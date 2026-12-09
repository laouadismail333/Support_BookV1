const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const routes = require('./routes');
const { notFound, errorHandler } = require('./middlewares/errorHandler');

const app = express();

app.set('trust proxy', 'loopback');
app.disable('x-powered-by');
app.use(cors({ origin: process.env.CORS_ORIGIN || true }));
app.use(express.json({ limit: '1mb' }));

app.use('/api', routes);
app.use('/api', notFound);

// ----- Frontend compilé (npm run build) servi par la même adresse : http://IP:PORT -----
const dist = path.resolve(process.env.FRONTEND_DIST || path.join(__dirname, '../../frontend/dist'));
if (fs.existsSync(path.join(dist, 'index.html'))) {
  app.use(express.static(dist, { index: false, maxAge: '7d' }));
  // Toutes les routes React (/planning, /clients/3…) renvoient index.html
  app.get('*', (req, res) => res.sendFile(path.join(dist, 'index.html')));
  app.locals.frontend = dist;
}

app.use(errorHandler);

module.exports = app;
