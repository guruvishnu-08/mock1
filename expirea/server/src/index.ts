import dotenv from 'dotenv';
import { createApp } from './app.js';

dotenv.config({ path: '../.env' });
dotenv.config();

const port = Number(process.env.PORT ?? 4000);
const host = process.env.HOST ?? 'localhost';
const clientOrigin = process.env.CLIENT_ORIGIN ?? 'http://localhost:5173';

const app = createApp({ clientOrigin });

app.listen(port, host, () => {
  console.log(`Expirea server listening at http://${host}:${port}`);
});
