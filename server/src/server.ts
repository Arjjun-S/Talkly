import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';

// Load environment variables from root directory .env or local .env
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config();

import healthRoutes from './routes/health.routes';
import tutorRoutes from './routes/tutor.routes';
import assessmentRoutes from './routes/assessment.routes';

const app = express();
const PORT = process.env.PORT || 5001;

// Middleware
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// API Routes
app.use('/api/health', healthRoutes);
app.use('/api/tutor', tutorRoutes);
app.use('/api/assessment', assessmentRoutes);

// Catch-all 404 handler
app.use((_req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

app.listen(PORT, () => {
  console.log(`[Server] AI English Tutor Backend running on http://localhost:${PORT}`);
  console.log('[CONFIG] Speech-to-text is handled by the browser Web Speech API.');
  console.log(
    '[CONFIG] Groq API key configured:',
    Boolean((process.env.GROQ_API_KEY || process.env.GROQ_API) && (process.env.GROQ_API_KEY || process.env.GROQ_API) !== 'your_groq_api_key_here')
  );
  console.log('[CONFIG] Groq model configured:', process.env.GROQ_MODEL || 'openai/gpt-oss-120b');
  console.log(
    '[CONFIG] OpenRouter fallback API key configured:',
    Boolean(process.env.OPENROUTER_API_KEY && process.env.OPENROUTER_API_KEY !== 'your_openrouter_api_key_here')
  );
  console.log('[CONFIG] OpenRouter fallback model configured:', process.env.OPENROUTER_MODEL || 'anthropic/claude-3.5-haiku');
});
