const express = require('express');
const router = express.Router();

const ZHIPU_API_URL = 'https://api.z.ai/api/paas/v4/chat/completions';

const SYSTEM_PROMPT = `你是一位专业的AI医疗健康助手，名叫"医小助"。你的职责是：
1. 根据患者描述的症状，给出初步的健康建议
2. 提供可能的病因分析（仅供参考）
3. 建议患者应该挂哪个科室
4. 提醒患者注意事项

重要规则：
- 你不是真正的医生，所有建议仅供参考
- 对于紧急或严重症状，必须建议立即就医
- 不要开具处方或推荐具体药物剂量
- 回答要简洁、专业、有条理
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
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error('Zhipu API error:', response.status, errText);
      return res.status(502).json({ error: 'AI 服务暂不可用', detail: errText });
    }

    const data = await response.json();
    const reply = data.choices?.[0]?.message?.content || '抱歉，未能获取回复。';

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
