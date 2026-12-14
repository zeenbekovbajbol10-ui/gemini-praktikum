import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const MODEL_TEXT = 'gemini-4-hydrogen';

app.use(express.json({ limit: '15mb' }));

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY_MISSING');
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

function handleApiError(res: express.Response, err: unknown) {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg === 'GEMINI_API_KEY_MISSING') {
    return res.status(500).json({
      error: 'Ключ GEMINI_API_KEY не настроен. Укажите его в панели Settings > Secrets.',
    });
  }
  if (msg.includes('PERMISSION_DENIED') || msg.includes('403') || msg.includes('API_KEY_INVALID')) {
    return res.status(403).json({
      error: 'Ошибка доступа к Gemini API (403/400). Проверьте корректность ключа в Settings > Secrets.',
    });
  }
  if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
    return res.status(429).json({
      error: 'Превышен лимит запросов к Gemini API (429). Попробуйте через несколько секунд.',
    });
  }
  if (msg.includes('NOT_FOUND') || msg.includes('404')) {
    return res.status(404).json({
      error: 'Выбранная модель Gemini не найдена (404).',
    });
  }
  console.error('Gemini API Error:', err);
  return res.status(500).json({
    error: `Ошибка при обращении к Gemini API: ${msg}`,
  });
}

function resolveSafeAssetImage(assetPath: string): { data: string; mimeType: string } | null {
  const allowedPrefix = '/src/assets/images/';
  if (!assetPath.startsWith(allowedPrefix)) {
    return null;
  }
  const filename = path.basename(assetPath);
  const resolved = path.resolve(__dirname, 'src', 'assets', 'images', filename);
  const baseDir = path.resolve(__dirname, 'src', 'assets', 'images');
  if (!resolved.startsWith(baseDir) || !fs.existsSync(resolved)) {
    return null;
  }
  const buffer = fs.readFileSync(resolved);
  const ext = path.extname(filename).toLowerCase();
  const mimeType = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
  return {
    data: buffer.toString('base64'),
    mimeType,
  };
}

// Lab 8: HTML/CSS/JS Website Generator & Bug Fixer
app.post('/api/lab8/generate', async (req, res) => {
  try {
    const { mode, topic, requirements, currentHtml, bugReport } = req.body as {
      mode: 'create' | 'fix';
      topic?: string;
      requirements?: string;
      currentHtml?: string;
      bugReport?: string;
    };

    if (!mode || (mode === 'create' && !topic?.trim()) || (mode === 'fix' && !currentHtml?.trim())) {
      return res.status(400).json({ error: 'Заполните тему сайта или передайте HTML-код для исправления.' });
    }

    const ai = getGeminiClient();

    const prompt =
      mode === 'create'
        ? `Создай полный самодостаточный HTML-документ (включая <style> и <script>) для веб-страницы на тему: "${topic}".
Дополнительные требования студента: ${requirements || 'Заголовок, информативный текст, встроенные изображения, аккуратное CSS-оформление и интерактивная кнопка на JavaScript'}.
Обязательные элементы:
1. Чёткий семантический заголовок (<h1>) и текстовые разделы.
2. Минимум 2 изображения: используй реальные пути локальных ассетов (например, "/src/assets/images/lab_alpine_campus_1797236859096.jpg" и "/src/assets/images/lab_campus_library_1797236860435.jpg") с alt-текстом и аккуратными стилями.
3. Современное чистое CSS-оформление внутри <style> (без внешних CDN).
4. Интерактивная кнопка с обработчиком на JavaScript внутри <script> (например, смена темы/факта, счётчик или показ скрытого блока с плавной анимацией).
Верни ответ строго в JSON.`
        : `Проверь следующий HTML/CSS/JS-код на наличие синтаксических, логических, доступных (accessibility) и визуальных ошибок, а также выполни запрос пользователя: "${bugReport || 'Найти и исправить все ошибки, улучшить вёрстку и работу JavaScript'}".
Код:
\`\`\`html
${currentHtml}
\`\`\`
Верни исправленный полный HTML-документ, краткое объяснение и список исправленных ошибок строго в JSON.`;

    const response = await ai.models.generateContent({
      model: MODEL_TEXT,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            html: {
              type: Type.STRING,
              description: 'Полный самодостаточный HTML5-код страницы с тегами <!DOCTYPE html>, <style> и <script>.',
            },
            summary: {
              type: Type.STRING,
              description: 'Краткое пояснение на русском языке о созданной структуре или внесённых правках.',
            },
            fixes: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Список ключевых реализованных элементов или исправленных ошибок (3-5 пунктов).',
            },
          },
          required: ['html', 'summary', 'fixes'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    return res.json(parsed);
  } catch (err) {
    return handleApiError(res, err);
  }
});

// Lab 9: Interactive 10-question AI Quiz Generator & Source Code Exporter
app.post('/api/lab9/generate-quiz', async (req, res) => {
  try {
    const { topic, difficulty } = req.body as { topic?: string; difficulty?: string };
    const ai = getGeminiClient();

    const response = await ai.models.generateContent({
      model: MODEL_TEXT,
      contents: `Составь образовательную викторину ровно из 10 вопросов на тему "${topic || 'Искусственный интеллект и нейронные сети'}" (уровень: ${difficulty || 'базовый студенческий'}).
Для каждого вопроса укажи:
- формулировку вопроса на русском языке;
- ровно 4 варианта ответа;
- индекс правильного ответа (0, 1, 2 или 3);
- краткое учебное объяснение (1-2 предложения), почему этот ответ правильный.`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.INTEGER },
                  question: { type: Type.STRING },
                  options: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  correctIndex: { type: Type.INTEGER },
                  explanation: { type: Type.STRING },
                },
                required: ['id', 'question', 'options', 'correctIndex', 'explanation'],
              },
            },
          },
          required: ['title', 'questions'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    return res.json(parsed);
  } catch (err) {
    return handleApiError(res, err);
  }
});

app.post('/api/lab9/export-code', async (req, res) => {
  try {
    const { title, questions } = req.body as {
      title: string;
      questions: Array<{ question: string; options: string[]; correctIndex: number; explanation: string }>;
    };
    if (!Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ error: 'Сначала сформируйте список вопросов викторины.' });
    }
    const ai = getGeminiClient();

    const response = await ai.models.generateContent({
      model: MODEL_TEXT,
      contents: `Напиши чистый, хорошо прокомментированный единый HTML-файл (HTML + CSS + JavaScript) для интерактивной викторины "${title}" с этими 10 вопросами:
${JSON.stringify(questions)}
Требования:
- поочерёдный или списочный показ вопросов с 4 радиокнопками/кнопками;
- проверка правильности ответов;
- подсчёт баллов и итоговый экран результата;
- без внешних библиотек.`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            html: { type: Type.STRING },
          },
          required: ['html'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    return res.json(parsed);
  } catch (err) {
    return handleApiError(res, err);
  }
});

// Lab 10: Economic Sales Data Analysis
app.post('/api/lab10/analyze', async (req, res) => {
  try {
    const { rows, enterpriseName } = req.body as {
      enterpriseName?: string;
      rows: Array<{ month: string; revenue: number; units: number; expenses: number }>;
    };

    if (!Array.isArray(rows) || rows.length < 3) {
      return res.status(400).json({ error: 'Передайте таблицу продаж (минимум 3 месяца).' });
    }

    const ai = getGeminiClient();

    const response = await ai.models.generateContent({
      model: MODEL_TEXT,
      contents: `Проанализируй экономические данные предприятия "${enterpriseName || 'Учебное предприятие'}" за ${rows.length} месяцев (выручка в тыс. сом, объём в единицах, расходы в тыс. сом):
${JSON.stringify(rows, null, 2)}

Выполни точные расчёты и сформулируй отчёт:
1. Определи месяц с максимальными продажами (выручкой).
2. Найди месяцы с минимальными продажами (перечисли 1 или несколько месяцев с наименьшими значениями).
3. Рассчитай среднее арифметическое значение выручки за период и общий темп изменения от 1-го к последнему месяцу (в %), а также помесячные темпы прироста (в % к предыдущему месяцу).
4. Сформулируй 3-4 конкретных аналитических вывода и 2-3 практические рекомендации для руководства.`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            maxMonth: { type: Type.STRING },
            maxValue: { type: Type.NUMBER },
            minMonths: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            minValue: { type: Type.NUMBER },
            averageRevenue: { type: Type.NUMBER },
            overallGrowthPct: { type: Type.NUMBER },
            monthlyChanges: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  month: { type: Type.STRING },
                  changePct: { type: Type.NUMBER },
                },
                required: ['month', 'changePct'],
              },
            },
            conclusions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            recommendations: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: [
            'maxMonth',
            'maxValue',
            'minMonths',
            'minValue',
            'averageRevenue',
            'overallGrowthPct',
            'monthlyChanges',
            'conclusions',
            'recommendations',
          ],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    return res.json(parsed);
  } catch (err) {
    return handleApiError(res, err);
  }
});

// Lab 11: Translation & Text Style Processing
app.post('/api/lab11/transform', async (req, res) => {
  try {
    const { text, task, variants } = req.body as {
      text: string;
      task: 'all' | 'english' | 'kyrgyz' | 'scientific' | 'summary' | 'compare';
      variants?: {
        english?: string;
        kyrgyz?: string;
        scientific?: string;
        summary?: string;
      };
    };

    if (!text?.trim()) {
      return res.status(400).json({ error: 'Введите исходный текст на русском языке.' });
    }

    const ai = getGeminiClient();

    if (task === 'all') {
      const response = await ai.models.generateContent({
        model: MODEL_TEXT,
        contents: `Выполни комплексную лингвистическую обработку следующего текста на русском языке:
"""
${text}
"""
Задачи:
1. english: точный литературно-грамотный перевод на английский язык.
2. kyrgyz: точный и естественный перевод на кыргызский язык (кириллица).
3. scientific: переработка исходного русского текста в строгий академический/научный стиль с терминологией и безличными конструкциями.
4. summary: сокращение исходного текста на русском языке строго до 90–145 слов (не более 150 слов) с сохранением главных смысловых тезисов.
5. comparison: аналитическое сравнение оригинала и полученных вариантов (лексика, объём, точность передачи терминов, изменение тональности).`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              english: { type: Type.STRING },
              kyrgyz: { type: Type.STRING },
              scientific: { type: Type.STRING },
              summary: { type: Type.STRING },
              comparison: { type: Type.STRING },
            },
            required: ['english', 'kyrgyz', 'scientific', 'summary', 'comparison'],
          },
        },
      });
      return res.json(JSON.parse((response.text ?? '{}').trim()));
    }

    if (task === 'compare') {
      const response = await ai.models.generateContent({
        model: MODEL_TEXT,
        contents: `Сравни исходный русский текст и полученные варианты обработки по смыслу, стилю, точности терминологии и лаконичности. Выдели ключевые наблюдения (3-5 пунктов).
Оригинал: ${text}
Английский: ${variants?.english || 'нет'}
Кыргызский: ${variants?.kyrgyz || 'нет'}
Научный стиль: ${variants?.scientific || 'нет'}
Сокращённый (<=150 слов): ${variants?.summary || 'нет'}`,
      });
      return res.json({ comparison: response.text ?? '' });
    }

    const taskPrompts: Record<'english' | 'kyrgyz' | 'scientific' | 'summary', string> = {
      english: `Переведи следующий текст на английский язык, сохраняя смысл и точность терминов:\n\n${text}`,
      kyrgyz: `Переведи следующий текст на кыргызский язык (на кириллице), соблюдая нормы литературного кыргызского языка:\n\n${text}`,
      scientific: `Перепиши следующий текст на русском языке в строгом научном стиле (используй академическую лексику, объективность, логические связки):\n\n${text}`,
      summary: `Сократи следующий текст на русском языке так, чтобы в нём осталось не более 150 слов (желательно 100–140 слов), но сохранились все ключевые идеи:\n\n${text}`,
    };

    const response = await ai.models.generateContent({
      model: MODEL_TEXT,
      contents: taskPrompts[task],
    });

    return res.json({ [task]: (response.text ?? '').trim() });
  } catch (err) {
    return handleApiError(res, err);
  }
});

// Lab 12: University Chatbot & Prototype Generator
app.post('/api/lab12/chat', async (req, res) => {
  try {
    const { systemInstruction, rules, history, message } = req.body as {
      systemInstruction: string;
      rules: string;
      history: Array<{ role: 'user' | 'model'; text: string }>;
      message: string;
    };

    if (!message?.trim()) {
      return res.status(400).json({ error: 'Введите вопрос студента.' });
    }

    const ai = getGeminiClient();

    const fullSystemPrompt = `${systemInstruction || 'Ты — интеллектуальный ассистент-чатбот университета.'}

ОБЯЗАТЕЛЬНЫЕ ПРАВИЛА И ОГРАНИЧЕНИЯ РАБОТЫ ЧАТ-БОТА:
${rules || '1. Отвечай вежливо, кратко и по делу.\n2. Не придумывай личные данные или оценки студентов.\n3. Если точной информации о конкретном номере кабинета нет, укажи, куда обратиться (деканат, учебный портал, библиотека).'}

Отвечай на русском языке (или на языке вопроса студента).`;

    const contents = [
      ...(Array.isArray(history) ? history : []).map((turn) => ({
        role: turn.role,
        parts: [{ text: turn.text }],
      })),
      { role: 'user' as const, parts: [{ text: message }] },
    ];

    const response = await ai.models.generateContent({
      model: MODEL_TEXT,
      contents,
      config: {
        systemInstruction: fullSystemPrompt,
      },
    });

    return res.json({ reply: response.text ?? '' });
  } catch (err) {
    return handleApiError(res, err);
  }
});

app.post('/api/lab12/prototype', async (req, res) => {
  try {
    const { universityName, botPurpose, systemInstruction, rules, sampleQuestions } = req.body as {
      universityName?: string;
      botPurpose?: string;
      systemInstruction?: string;
      rules?: string;
      sampleQuestions?: string[];
    };

    const ai = getGeminiClient();

    const response = await ai.models.generateContent({
      model: MODEL_TEXT,
      contents: `Создай полный самодостаточный HTML-прототип университетского чат-бота (HTML + CSS + JavaScript в одном файле) для вуза "${universityName || 'Университет'}".
Назначение: ${botPurpose || 'Помощь студентам по вопросам расписания, экзаменов, библиотеки и учебных дисциплин'}.
Инструкция: ${systemInstruction || ''}
Ограничения: ${rules || ''}
Примеры быстрых вопросов (добавь их как кнопки быстрого выбора): ${JSON.stringify((sampleQuestions ?? []).slice(0, 6))}

Требования к коду:
- Современный чистый интерфейс окна чата, список быстрых кнопок вопросов.
- Локальный JS-движок ключевых слов + fallback ответ с указанием ограничений бота (чтобы файл автономно работал при открытии в браузере без ключей API), а также комментарий в коде, где подключается серверный запрос к Gemini.
Верни строго JSON.`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            html: { type: Type.STRING },
            notes: { type: Type.STRING },
          },
          required: ['html', 'notes'],
        },
      },
    });

    return res.json(JSON.parse((response.text ?? '{}').trim()));
  } catch (err) {
    return handleApiError(res, err);
  }
});

// Lab 13: Multimodal Image Analysis, Object Table & Prompt Comparison
app.post('/api/lab13/analyze', async (req, res) => {
  try {
    const { imageBase64, mimeType, assetPath, prompt, mode, secondPrompt } = req.body as {
      imageBase64?: string;
      mimeType?: string;
      assetPath?: string;
      prompt: string;
      mode: 'analyze' | 'objects' | 'question' | 'compare';
      secondPrompt?: string;
    };

    let imageData: { data: string; mimeType: string } | null = null;
    if (imageBase64 && mimeType) {
      const cleanedBase64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
      imageData = { data: cleanedBase64, mimeType };
    } else if (assetPath) {
      imageData = resolveSafeAssetImage(assetPath);
    }

    if (!imageData) {
      return res.status(400).json({ error: 'Загрузите фотографию или выберите учебное изображение.' });
    }

    const ai = getGeminiClient();
    const imagePart = {
      inlineData: {
        mimeType: imageData.mimeType,
        data: imageData.data,
      },
    };

    if (mode === 'objects') {
      const response = await ai.models.generateContent({
        model: MODEL_TEXT,
        contents: {
          parts: [
            imagePart,
            {
              text: `${prompt || 'Проанализируй изображение и составь подробную таблицу обнаруженных объектов.'}
Выдели от 6 до 12 ключевых объектов на изображении. Для каждого объекта укажи название на русском, категорию, примерное количество, расположение в кадре (например: центр, левый нижний угол, задний план) и заметные детали/материал/цвет.`,
            },
          ],
        },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              objects: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    category: { type: Type.STRING },
                    count: { type: Type.INTEGER },
                    position: { type: Type.STRING },
                    attributes: { type: Type.STRING },
                  },
                  required: ['name', 'category', 'count', 'position', 'attributes'],
                },
              },
            },
            required: ['summary', 'objects'],
          },
        },
      });
      return res.json(JSON.parse((response.text ?? '{}').trim()));
    }

    if (mode === 'compare') {
      if (!prompt?.trim() || !secondPrompt?.trim()) {
        return res.status(400).json({ error: 'Укажите два разных запроса для сравнения.' });
      }
      const [resA, resB] = await Promise.all([
        ai.models.generateContent({
          model: MODEL_TEXT,
          contents: { parts: [imagePart, { text: prompt }] },
        }),
        ai.models.generateContent({
          model: MODEL_TEXT,
          contents: { parts: [imagePart, { text: secondPrompt }] },
        }),
      ]);

      const textA = resA.text ?? '';
      const textB = resB.text ?? '';

      const diffRes = await ai.models.generateContent({
        model: MODEL_TEXT,
        contents: `Кратко (в 3-4 предложениях) сравни, чем отличаются два ответа мультимодальной модели на один и тот же снимок при разных формулировках промпта:
Запрос 1: "${prompt}"
Ответ 1: "${textA}"

Запрос 2: "${secondPrompt}"
Ответ 2: "${textB}"`,
      });

      return res.json({
        resultA: textA,
        resultB: textB,
        comparison: diffRes.text ?? '',
      });
    }

    const response = await ai.models.generateContent({
      model: MODEL_TEXT,
      contents: {
        parts: [
          imagePart,
          { text: prompt || 'Подробно опиши и проанализируй это изображение на русском языке.' },
        ],
      },
    });

    return res.json({ answer: response.text ?? '' });
  } catch (err) {
    return handleApiError(res, err);
  }
});

// Lab 14: Student Assistant ("Помощник студента")
app.post('/api/student-assistant', async (req, res) => {
  try {
    const { question, category, history } = req.body as {
      question: string;
      category?: string;
      history?: Array<{ role: 'user' | 'model'; text: string }>;
    };

    if (!question?.trim()) {
      return res.status(400).json({ error: 'Введите вопрос для помощника студента.' });
    }

    const ai = getGeminiClient();
    const systemInstruction = `Ты — интеллектуальное приложение «Помощник студента».
Твоя задача: понятно, структурированно и методично помогать студенту по учёбе (${category || 'общие учебные вопросы'}).
Правила:
- Объясняй сложные темы простым языком с примерами.
- Помогай составлять планы конспектов, готовиться к зачётам и разбираться в формулах/коде.
- Если задача требует расчётов или кода, показывай пошаговый ход решения.
- Отвечай на русском языке.`;

    const contents = [
      ...(Array.isArray(history) ? history : []).map((m) => ({
        role: m.role,
        parts: [{ text: m.text }],
      })),
      { role: 'user' as const, parts: [{ text: question }] },
    ];

    const response = await ai.models.generateContent({
      model: MODEL_TEXT,
      contents,
      config: { systemInstruction },
    });

    return res.json({ reply: response.text ?? '' });
  } catch (err) {
    return handleApiError(res, err);
  }
});

// Final Project: Run Custom Student AI App
app.post('/api/final-project/run', async (req, res) => {
  try {
    const { templateName, appTitle, goal, systemPrompt, userInput } = req.body as {
      templateName: string;
      appTitle: string;
      goal: string;
      systemPrompt: string;
      userInput: string;
    };

    if (!userInput?.trim()) {
      return res.status(400).json({ error: 'Введите запрос для проверки работы вашего ИИ-приложения.' });
    }

    const ai = getGeminiClient();
    const fullSystem = `Ты — специализированное ИИ-приложение "${appTitle || templateName}".
Направление проекта: ${templateName}.
Цель приложения: ${goal || 'Помогать пользователю решать профильные задачи'}.
Инструкция разработчика:
${systemPrompt || 'Давай точные, полезные, хорошо структурированные ответы на русском языке.'}`;

    const response = await ai.models.generateContent({
      model: MODEL_TEXT,
      contents: userInput,
      config: { systemInstruction: fullSystem },
    });

    return res.json({ output: response.text ?? '' });
  } catch (err) {
    return handleApiError(res, err);
  }
});

// Final Project: Export Standalone HTML/CSS/JS Prototype
app.post('/api/final-project/export', async (req, res) => {
  try {
    const { templateName, appTitle, goal, systemPrompt, samplePrompt } = req.body as {
      templateName: string;
      appTitle: string;
      goal: string;
      systemPrompt: string;
      samplePrompt: string;
    };

    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: MODEL_TEXT,
      contents: `Создай самодостаточный HTML-файл (HTML + CSS + JavaScript) — интерактивный прототип итогового учебного проекта "${appTitle || templateName}".
Направление: ${templateName}.
Цель: ${goal}.
Системная логика: ${systemPrompt}.
Пример запроса пользователя: ${samplePrompt}.
Требования:
- Современный чистый интерфейс с заголовком, описанием цели, полем ввода запроса, кнопкой отправки и блоком ответа.
- 3 кнопки быстрых примеров запросов, которые подставляются в поле ввода и показывают демонстрационный структурированный ответ по теме проекта (чтобы прототип работал автономно при открытии файла), плюс чётко оформленная JS-функция fetch для подключения к серверу Gemini.
Верни строго JSON.`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            html: { type: Type.STRING },
          },
          required: ['html'],
        },
      },
    });

    return res.json(JSON.parse((response.text ?? '{}').trim()));
  } catch (err) {
    return handleApiError(res, err);
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
