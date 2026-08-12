import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';

// Load environment variables from root directory .env or local .env
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config();

import healthRoutes from './routes/health.routes';
import speechRoutes from './routes/speech.routes';
import tutorRoutes from './routes/tutor.routes';

const app = express();
const PORT = process.env.PORT || 5001;

// Middleware
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// API Routes
app.use('/api/health', healthRoutes);
app.use('/api/speech', speechRoutes);
app.use('/api/tutor', tutorRoutes);

// Catch-all 404 handler
app.use((_req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

app.listen(PORT, () => {
  console.log(`[Server] AI English Tutor Backend running on http://localhost:${PORT}`);
  console.log(
    '[CONFIG] Deepgram API key loaded:',
    Boolean(process.env.DEEPGRAM_API_KEY && process.env.DEEPGRAM_API_KEY !== 'your_deepgram_api_key_here')
  );
  console.log(
    '[CONFIG] OpenRouter API key loaded:',
    Boolean(process.env.OPENROUTER_API_KEY && process.env.OPENROUTER_API_KEY !== 'your_openrouter_api_key_here')
  );
  console.log('[CONFIG] OpenRouter model:', process.env.OPENROUTER_MODEL || 'anthropic/claude-3.5-haiku');
});
