import express from 'express';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

async function startServer() {
  const app = express();
  app.use(express.json());

  const ai = new GoogleGenAI();

  app.post('/api/generate-cards', async (req, res) => {
    try {
      const { topic, count = 5 } = req.body;
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `Create ${count} flashcards for studying "${topic}" in KUMA3 app. Return ONLY valid JSON array of objects with "front" (question/term) and "back" (answer/definition) keys. No markdown backticks.`,
      });
      let text = response.text || '[]';
      text = text.replace(/```json/g, '').replace(/```/g, '').trim();
      const cards = JSON.parse(text);
      res.json({ cards });
    } catch (err: any) {
      const { topic = 'Общая тема' } = req.body || {};
      const fallback = [
        { front: `Что такое ${topic}?`, back: `Основное понятие и определение в рамках темы ${topic}.` },
        { front: `Ключевой принцип ${topic}`, back: `Главное правило или закон для эффективного изучения.` },
        { front: `Пример применения ${topic}`, back: `Практический пример из реальной жизни или программирования.` }
      ];
      res.json({ cards: fallback });
    }
  });

  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });

  app.use(vite.middlewares);

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${port}`);
  });
}

startServer();
