// KOMPYUTERDA SINOV SERVERI (internetsiz sinash uchun).
// Ishga tushirish:  npm run sinov-broker   →  ws://localhost:8883
// Keyin .env faylga yozing:  VITE_MQTT_URL=ws://localhost:8883
import aedesPkg from 'aedes';
import { createServer } from 'node:http';
import { WebSocketServer, createWebSocketStream } from 'ws';

const aedes = await (aedesPkg.createBroker ? aedesPkg.createBroker() : aedesPkg());
const server = createServer();
const wss = new WebSocketServer({ server });
wss.on('connection', (ws) => aedes.handle(createWebSocketStream(ws)));
server.listen(8883, () => console.log('Sinov serveri ishlayapti: ws://localhost:8883'));
