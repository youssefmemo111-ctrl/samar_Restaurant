import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { MENU_ITEMS } from './src/data/catalog.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'sammar-kitchen-roastery' });
  });

  app.post('/api/ai/recommend', async (req, res) => {
    try {
      const { moodPrompt, dietaryPreference, language } = req.body as {
        moodPrompt?: string;
        dietaryPreference?: string;
        language?: 'ar' | 'en';
      };

      const cleanPrompt = (moodPrompt ?? '').trim().slice(0, 400);
      if (!cleanPrompt) {
        res.status(400).json({
          error: language === 'ar' ? 'يرجى كتابة مزاجك أو تفضيلك أولاً.' : 'Please describe your mood or preference first.',
        });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(500).json({
          error:
            language === 'ar'
              ? 'مفتاح Gemini API غير مهيأ على الخادم. يرجى إعداده في لوحة Secrets.'
              : 'GEMINI_API_KEY is not configured on the server. Please set it in Settings > Secrets.',
        });
        return;
      }

      const catalogSummary = MENU_ITEMS.map((item) => ({
        id: item.id,
        category: item.category,
        nameEn: item.nameEn,
        nameAr: item.nameAr,
        price: item.price,
        calories: item.calories,
        dietary: item.dietary,
      }));

      const targetLang = language === 'en' ? 'English' : 'Egyptian/Modern Standard Arabic (natural hospitality tone)';
      const systemInstruction = `You are the head sommelier and culinary concierge at SAMMAR Kitchen & Roastery.
You MUST ONLY select item IDs that exist verbatim in the provided menu catalog:
- mealId must be one of the items with category "mains" or "brunch".
- drinkId must be one of the items with category "coffee" or "cold".
- dessertId must be one of the items with category "desserts".
Respect the user's dietaryPreference ("${dietaryPreference ?? 'any'}") whenever possible (for example, if "caffeine-free", pick "mint-citrus-fizz"; if "vegan", prioritize vegan items).
Write pairingTitle and sommelierNote in ${targetLang}. Keep sommelierNote warm, appetizing, and under 45 words.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Guest request: "${cleanPrompt}"\nDietary filter: "${dietaryPreference ?? 'any'}"\nMenu Catalog:\n${JSON.stringify(catalogSummary)}`,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              pairingTitle: {
                type: Type.STRING,
                description: 'A short appetizing title for the curated pairing.',
              },
              sommelierNote: {
                type: Type.STRING,
                description: 'A concise culinary note explaining why these 3 items harmonize.',
              },
              mealId: {
                type: Type.STRING,
                description: 'Exact menu item ID from mains or brunch.',
              },
              drinkId: {
                type: Type.STRING,
                description: 'Exact menu item ID from coffee or cold.',
              },
              dessertId: {
                type: Type.STRING,
                description: 'Exact menu item ID from desserts.',
              },
            },
            required: ['pairingTitle', 'sommelierNote', 'mealId', 'drinkId', 'dessertId'],
          },
        },
      });

      const rawText = response.text;
      if (!rawText) {
        throw new Error('Empty response from Gemini API');
      }

      const parsed = JSON.parse(rawText) as {
        pairingTitle: string;
        sommelierNote: string;
        mealId: string;
        drinkId: string;
        dessertId: string;
      };

      const meal = MENU_ITEMS.find((i) => i.id === parsed.mealId) ?? MENU_ITEMS.find((i) => i.category === 'mains' || i.category === 'brunch')!;
      const drink = MENU_ITEMS.find((i) => i.id === parsed.drinkId) ?? MENU_ITEMS.find((i) => i.category === 'coffee' || i.category === 'cold')!;
      const dessert = MENU_ITEMS.find((i) => i.id === parsed.dessertId) ?? MENU_ITEMS.find((i) => i.category === 'desserts')!;

      res.json({
        pairingTitle: parsed.pairingTitle,
        sommelierNote: parsed.sommelierNote,
        mealId: meal.id,
        drinkId: drink.id,
        dessertId: dessert.id,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown Gemini API error';
      console.error('AI recommendation error:', message);
      res.status(502).json({
        error: message,
      });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SAMMAR server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
