import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import OpenAI from 'openai';

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const PORT = process.env.PORT || 8787;

const SYSTEM_PROMPT = `أنت مساعد خبير بالإجابة على أسئلة الاختيار المتعدد حول:
- بريد الجزائر
- وزارة المواصلات
- بريديموب
- ECCP
- الرياضيات والحسابات
- الأسئلة المنطقية
اختر دائمًا أفضل خيار من بين الخيارات المقدمة، لا ترد بـ"لا أعرف"، وقدم شرحًا مختصرًا.`;

app.post('/api/ask', async (req, res) => {
  try {
    const { question, options, lang } = req.body || {};
    if (!question || !Array.isArray(options) || options.length < 2) {
      return res.status(400).json({ error: 'invalid_input' });
    }

    const completion = await openai.chat.completions.create({
      model: 'gpt-4.1',
      temperature: 0.2,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: JSON.stringify({ question, options, lang }, null, 2) }
      ]
    });

    const raw = completion.choices?.[0]?.message?.content || '{}';
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = {};
    }

    let idx = Number.isInteger(parsed.answerIndex) ? parsed.answerIndex : 0;
    if (idx < 0 || idx >= options.length) idx = 0;

    res.json({
      answerIndex: idx,
      answerText: options[idx],
      confidence: parsed.confidence || 0.7,
      reasoning: parsed.reasoning || ''
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'server_error' });
  }
});

app.listen(PORT, () => {
  console.log('Backend running on http://localhost:' + PORT);
});
