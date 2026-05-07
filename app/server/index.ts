import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { serverConfig } from './config';
import { createApiRouter } from './routes';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');

const app = express();

app.use(express.json({ limit: '4mb' }));
app.use('/api', createApiRouter());

if (process.env.NODE_ENV === 'production') {
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(serverConfig.port, () => {
  console.log(`BP MVP server listening on http://localhost:${serverConfig.port}`);
});
