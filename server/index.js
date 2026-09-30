import { createApp } from './app.js';
const server = createApp({ serveStatic: process.env.SERVE_STATIC === 'true' });
const port = Number(process.env.PORT || 3001);
server.listen(port, '0.0.0.0', () => console.log(`LeadPilot API listening on ${port}`));
process.on('SIGTERM', () => server.close(() => process.exit(0)));
