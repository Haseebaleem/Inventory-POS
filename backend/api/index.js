// Vercel serverless entry: the same Express app as `npm start`, without app.listen().
const { createApp } = require('../dist/app');

module.exports = createApp();
