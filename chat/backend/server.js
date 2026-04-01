import cors from 'cors';
import express from 'express';

const app = express();
const port = process.env.PORT || 3000;
const openAiApiKey = (process.env.OPENAI_API_KEY || '').trim();
const openAiModel = (process.env.OPENAI_MODEL || 'gpt-4o-mini').trim();

app.use(cors());
app.use(express.json({ limit: '1mb' }));

function normalizeHistory(history) {
    if (!Array.isArray(history)) {
        return [];
    }

    return history
        .filter((item) => item && (item.role === 'user' || item.role === 'assistant') && typeof item.content === 'string')
        .slice(-12)
        .map((item) => ({
            role: item.role,
            content: item.content.trim(),
        }))
        .filter((item) => item.content !== '');
}

app.get('/health', (_req, res) => {
    res.json({
        ok: true,
        model: openAiModel,
    });
});

app.post('/api/chat', async (req, res) => {
    const message = String(req.body?.message || '').trim();
    const history = normalizeHistory(req.body?.history);

    if (message === '') {
        return res.status(422).json({
            error: 'اكتب رسالة أولًا.',
        });
    }

    if (!openAiApiKey) {
        return res.status(500).json({
            error: 'مفتاح OpenAI غير موجود على الخادم.',
        });
    }

    const messages = [
        {
            role: 'system',
            content: 'أنت مساعد متخصص في التخليص الجمركي وخدمة العملاء. عندما يكتب المستخدم بالعربية، أجب بالعربية الفصحى الواضحة فقط. لا تستخدم أي حروف أو كلمات من لغات أخرى داخل النص العربي. دقق الإملاء والنحو قبل إرسال الإجابة. إذا راجعت نصًا، فصحح الأخطاء الإملائية واللغوية وحافظ على المعنى بصياغة مهنية.',
        },
        ...history,
        {
            role: 'user',
            content: message,
        },
    ];

    try {
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${openAiApiKey}`,
            },
            body: JSON.stringify({
                model: openAiModel,
                messages,
                temperature: 0.2,
                top_p: 0.9,
            }),
        });

        const data = await response.json();

        if (!response.ok) {
            return res.status(response.status).json({
                error: data?.error?.message || 'حدث خطأ أثناء الاتصال بمزود الذكاء.',
            });
        }

        const reply = String(data?.choices?.[0]?.message?.content || '').trim();
        if (!reply) {
            return res.status(502).json({
                error: 'لم يصل رد واضح من مزود الذكاء.',
            });
        }

        return res.json({
            reply,
            provider: 'openai',
            model: openAiModel,
        });
    } catch (error) {
        return res.status(500).json({
            error: error instanceof Error ? error.message : 'حصل خطأ غير متوقع.',
        });
    }
});

app.listen(port, () => {
    console.log(`Customs chat backend running on port ${port}`);
});
