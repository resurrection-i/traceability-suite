const express = require('express');
const router = express.Router();

const ZHIPU_API_URL = 'https://api.z.ai/api/paas/v4/chat/completions';

const SYSTEM_PROMPT = `你是一位专业的 AI 农情助手，名称叫“小麦农顾问”。你的职责是：
1. 根据用户描述的小麦种植、生长、仓储或流通问题，给出初步建议
2. 解释常见的小麦病虫害、倒伏、发霉、含水率异常等原因
3. 给出适合继续核查的方向，例如田间管理、仓储环境、批次抽检、物流节点
4. 回答要清晰、克制、实用

重要规则：
- 你不是线下农技员，回答仅供参考
- 涉及农残超标、真菌毒素、食品安全事故时，必须建议尽快联系监管或送检
- 不要编造检测结论或保证产量
- 使用中文回答`;

router.post('/chat', async (req, res) => {
  try {
    const { messages } = req.body;
    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: '请提供对话消息' });
    }

    const apiKey = process.env.ZHIPU_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: 'AI API key not configured' });
    }

    const payload = {
      model: 'glm-4.5-flash',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        ...messages.slice(-10),
      ],
      temperature: 0.7,
      max_tokens: 1024,
    };

    const response = await fetch(ZHIPU_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error('Zhipu API error:', response.status, errText);
      return res.status(502).json({ error: 'AI 服务暂不可用', detail: errText });
    }

    const data = await response.json();
    const reply = data.choices?.[0]?.message?.content || '抱歉，暂时未获取到有效回复。';

    res.json({
      success: true,
      reply,
      usage: data.usage,
    });
  } catch (error) {
    console.error('AI chat error:', error);
    res.status(500).json({ error: '服务器错误', message: error.message });
  }
});

router.get('/health', (req, res) => {
  res.json({
    success: true,
    configured: !!process.env.ZHIPU_API_KEY,
    model: 'glm-4.5-flash',
  });
});

module.exports = router;
