// Apijoon model catalog — curated IDs that appear in Puter.js docs/examples (Dec 2026).
// Puter.js exposes 500+ chat models; the live catalog is always one click away
// in the UI (chat model picker → "همه مدل‌های زنده") and the Models page.

export const CHAT_MODELS = [
  { id: 'gpt-5.4-nano', label: 'GPT-5.4 Nano', vendor: 'OpenAI', tag: 'پیش‌فرض · سریع', fast: true, vision: true },
  { id: 'gpt-5.5', label: 'GPT-5.5', vendor: 'OpenAI', tag: 'پرچم‌دار', vision: true, reasoning: true },
  { id: 'gpt-4o', label: 'GPT-4o', vendor: 'OpenAI', tag: 'چندوجهی', vision: true },
  { id: 'claude-opus-4-8', label: 'Claude Opus 4.8', vendor: 'Anthropic', tag: 'پرچم‌دار', vision: true, reasoning: true },
  { id: 'claude-sonnet-4-6', label: 'Claude Sonnet 4.6', vendor: 'Anthropic', tag: 'متعادل', vision: true, reasoning: true },
  { id: 'claude-sonnet-5', label: 'Claude Sonnet 5', vendor: 'Anthropic', tag: 'جدید', vision: true, reasoning: true },
  { id: 'claude-haiku-4-5', label: 'Claude Haiku 4.5', vendor: 'Anthropic', tag: 'سریع', fast: true, vision: true },
  { id: 'gemini-3.1-pro-preview', label: 'Gemini 3.1 Pro', vendor: 'Google', tag: 'پرچم‌دار', vision: true, reasoning: true },
  { id: 'gemini-3.1-flash-image', label: 'Gemini 3.1 Flash Image', vendor: 'Google', tag: 'چت تصویری', vision: true },
  { id: 'grok-4', label: 'Grok 4', vendor: 'xAI', tag: 'پرچم‌دار', vision: true, reasoning: true },
  { id: 'grok-4-fast-reasoning', label: 'Grok 4 Fast', vendor: 'xAI', tag: 'سریع', fast: true, vision: true },
  { id: 'grok-3-mini', label: 'Grok 3 Mini', vendor: 'xAI', tag: 'ارزان', fast: true },
  { id: 'deepseek-chat', label: 'DeepSeek Chat', vendor: 'DeepSeek', tag: 'ارزان', fast: true },
  { id: 'deepseek-reasoner', label: 'DeepSeek Reasoner', vendor: 'DeepSeek', tag: 'استدلال', reasoning: true },
  { id: 'meta-llama/llama-4-maverick', label: 'Llama 4 Maverick', vendor: 'Meta', tag: 'متن‌باز', vision: true },
  { id: 'mistral-large-latest', label: 'Mistral Large', vendor: 'Mistral', tag: 'متن‌باز' },
  { id: 'qwen-max', label: 'Qwen Max', vendor: 'Alibaba', tag: 'چندزبانه' },
  { id: 'moonshotai/kimi-k2', label: 'Kimi K2', vendor: 'Moonshot', tag: 'عامل‌محور' },
];

// Puter.js image models. `opts` map to the options each provider supports.
export const IMAGE_MODELS = [
  { id: 'gpt-image-2.6-flare', label: 'GPT Image 2.6', vendor: 'OpenAI', quality: ['low', 'medium', 'high', 'xhigh', 'max', 'auto'], ratio: true },
  { id: 'gpt-image-2.5-flare', label: 'GPT Image 2.5', vendor: 'OpenAI', quality: ['low', 'medium', 'high', 'xhigh', 'max', 'auto'], ratio: true },
  { id: 'gpt-image-2', label: 'GPT Image 2', vendor: 'OpenAI', quality: ['low', 'medium', 'high', 'auto'], ratio: true },
  { id: 'gemini-3.1-flash-image', label: 'Nano Banana · Gemini 3.1 Flash', vendor: 'Google', ratio: true, quality: ['512', '1K', '2K', '4K'], edit: true },
  { id: 'gemini-3-pro-image', label: 'Gemini 3 Pro Image', vendor: 'Google', ratio: true, quality: ['1K', '2K', '4K'], edit: true },
  { id: 'gemini-nano-banana-2.1', label: 'Nano Banana 2.1', vendor: 'Google', ratio: true, quality: ['1K', '2K', '4K'], edit: true },
  { id: 'grok-imagine-image-2.0', label: 'Grok Imagine 2.0', vendor: 'xAI', ratio: true, edit: true },
  { id: 'grok-imagine-image', label: 'Grok Imagine', vendor: 'xAI', ratio: true },
  { id: 'seedream-5-0-lite-260128', label: 'Seedream 5.0 Lite', vendor: 'ByteDance', ratio: true, quality: ['2K', '3K', '4K'], edit: true },
  { id: 'seedream-4-5-251128', label: 'Seedream 4.5', vendor: 'ByteDance', ratio: true, quality: ['2K', '4K'], edit: true },
  { id: 'black-forest-labs/flux-2-pro', label: 'FLUX.2 Pro', vendor: 'Black Forest Labs', ratio: true },
  { id: 'black-forest-labs/flux-schnell', label: 'FLUX.1 Schnell', vendor: 'Black Forest Labs', ratio: true, fast: true },
  { id: 'replicate:google/nano-banana-2', label: 'Nano Banana 2 (Replicate)', vendor: 'Replicate', ratio: true, quality: ['1K', '2K', '4K'], edit: true },
  { id: '@cf/black-forest-labs/flux-1-schnell', label: 'FLUX.1 Schnell (Cloudflare)', vendor: 'Cloudflare', fast: true },
];

export const IMAGE_RATIOS = [
  { id: '1:1', w: 1, h: 1, label: 'مربع' },
  { id: '16:9', w: 16, h: 9, label: 'سینمایی' },
  { id: '9:16', w: 9, h: 16, label: 'استوری' },
  { id: '4:3', w: 4, h: 3, label: 'کلاسیک' },
  { id: '3:4', w: 3, h: 4, label: 'پرتره' },
  { id: '21:9', w: 21, h: 9, label: 'التراواید' },
];

// Puter.js video models (txt2vid). Grouped to keep the picker human.
export const VIDEO_MODELS = [
  { id: 'seedance-2-0-mini', label: 'Seedance 2.0 Mini', vendor: 'ByteDance', group: 'سریع و مقرون‌به‌صرفه', seconds: [4, 5, 8, 10, 15], sizes: ['480p', '720p'], audio: true },
  { id: 'seedance-2-0', label: 'Seedance 2.0', vendor: 'ByteDance', group: 'سینمایی', seconds: [4, 5, 8, 10, 15], sizes: ['480p', '720p', '1080p', '4k'], audio: true },
  { id: 'seedance-2-5', label: 'Seedance 2.5', vendor: 'ByteDance', group: 'سینمایی', seconds: [4, 5, 8, 10, 15, 30], sizes: ['480p', '720p', '1080p'], audio: true },
  { id: 'seedance-2-0-fast', label: 'Seedance 2.0 Fast', vendor: 'ByteDance', group: 'سریع و مقرون‌به‌صرفه', seconds: [4, 5, 8, 10, 15], sizes: ['480p', '720p'], audio: true },
  { id: 'kling-4.0', label: 'Kling 4.0', vendor: 'Kling', group: 'سینمایی', seconds: [3, 5, 8, 10, 15, 20, 30], sizes: ['720p', '1080p'], audio: true },
  { id: 'kling-4.0-flash', label: 'Kling 4.0 Flash', vendor: 'Kling', group: 'سریع و مقرون‌به‌صرفه', seconds: [3, 5, 8, 10, 15, 20], sizes: ['720p'], audio: true },
  { id: 'wan2.7-t2v', label: 'Wan 2.7 (متن به ویدیو)', vendor: 'Alibaba', group: 'متن‌باز', seconds: [2, 5, 8, 10, 15], sizes: ['720P', '1080P'], audio: true },
  { id: 'wan-ai/wan2.7-i2v', label: 'Wan 2.7 (تصویر به ویدیو)', vendor: 'Alibaba', group: 'تصویر به ویدیو', seconds: [2, 5, 8, 10, 15], sizes: ['720P', '1080P'], i2v: true, audio: true },
  { id: 'google/veo-3.1-lite', label: 'Veo 3.1 Lite', vendor: 'Google', group: 'سینمایی', seconds: [4, 6, 8], sizes: ['720p', '1080p'], audio: true, i2v: true },
  { id: 'gemini-omni-1.1-flash', label: 'Gemini Omni Flash', vendor: 'Google', group: 'بدون محدودیت مدت', seconds: [], sizes: ['360p', '720p', '1080p', '4k'], audio: false, i2v: true, editVideo: true },
  { id: 'minimax-h3-highspeed', label: 'MiniMax H3 Highspeed', vendor: 'MiniMax', group: 'سریع و مقرون‌به‌صرفه', seconds: [4, 5, 8, 10, 15], sizes: ['768p'], audio: true },
  { id: 'minimax-h3', label: 'MiniMax H3', vendor: 'MiniMax', group: 'سینمایی', seconds: [4, 5, 8, 10, 15], sizes: ['768p', '2k'], audio: true, i2v: true },
  { id: 'minimax-hailuo-2.3', label: 'Hailuo 2.3', vendor: 'MiniMax', group: 'سینمایی', seconds: [6, 10], sizes: ['768p', '1080p'], audio: false },
  { id: 'pixverse/pixverse-v5', label: 'PixVerse V5', vendor: 'PixVerse', group: 'افکت و انیمیشن', seconds: [5], sizes: ['1280x720', '720x1280', '720x720', '960x720'], audio: false },
  { id: 'vidu/vidu-q1', label: 'Vidu Q1', vendor: 'Vidu', group: 'افکت و انیمیشن', seconds: [5], sizes: ['1920x1080', '1080x1080', '1080x1920'], audio: false },
];

export const TTS_MODELS = [
  { id: 'aws-polly', label: 'Amazon Polly', provider: 'aws-polly', voices: 'Joanna,Matthew,Amy,Brian,Emma,Justin,Kendra,Salli,Joey,Ivy,Mizuki,Takumi,Seoyeon,Zhiyu,Hala,Zeina,Arlet,Hannah,Lea,Vicki,Bianca,Lucia,Conchita,Enrique,Miguel,Penelope,Lupe,Pedro'.split(',') },
  { id: 'openai', label: 'OpenAI TTS', provider: 'openai', voices: ['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer', 'ash', 'ballad', 'coral', 'sage', 'verse'] },
  { id: 'elevenlabs', label: 'ElevenLabs', provider: 'elevenlabs', voices: ['21m00Tcm4TlvDq8ikWAM', 'EXAVITQu4vr4xnSDxMaL', 'ErXwobaYiN019PkySvjV', 'MF3mGyEYCl7XYWbV9V6O', 'TxGEqnHWrfWFTfGW9XjX'] },
  { id: 'gemini', label: 'Gemini TTS', provider: 'gemini', voices: ['Kore', 'Puck', 'Charon', 'Fenrir', 'Aoede', 'Leda', 'Orus', 'Zephyr'] },
  { id: 'xai', label: 'Grok TTS (xAI)', provider: 'xai', voices: ['eve'] },
  { id: 'speechify', label: 'Speechify', provider: 'speechify', voices: ['geffen_32'] },
  { id: 'kling', label: 'Kling TTS', provider: 'kling', voices: ['oversea_male1', 'oversea_female1'] },
];

export const STT_MODELS = [
  { id: 'openai', label: 'OpenAI Transcribe' },
  { id: 'xai', label: 'Grok Transcribe' },
  { id: 'gemini', label: 'Gemini Transcribe' },
];

export const VISION_MODELS = CHAT_MODELS.filter((m) => m.vision);

export const QUICK_PROMPTS = {
  chat: ['یک ایده کسب‌وکار دیجیتال بده', 'این کد رو refactor کن', 'فرق debounce و throttle چیه؟', 'یک ایمیل رسمی فارسی بنویس'],
  image: ['یک گربه فضانورد روی ماه، نور سینمایی', 'شهر تهران در سال ۲۱۰۰، سایبرپانک، بارش نئون', 'لوگوی مینیمال برای کافه «جون»، وکتور تخت', 'پرتره دختری با چادر رنگی، سبک رنگ روغن'],
  video: ['یک قایق کاغذی که در خیابان بارانی حرکت می‌کند', 'نمای هوایی از جنگل مه‌آلود هنگام طلوع', 'روباه قرمز در حال دویدن در برف، اسلوموشن', 'ماهی رنگی در آکواریوم نئونی، ماکرو لنز'],
  audio: ['سلام! به آپی‌جون خوش اومدی؛ استودیوی هوش مصنوعی تو.', 'هوش مصنوعی فقط یه ابزاره؛ خلاقیت از توئه.'],
  vision: ['این تصویر رو دقیق توصیف کن و متن‌هاش رو بخون', 'این نمودار رو تحلیل کن و نکات کلیدی رو بگو'],
};

export const DEFAULT_SETTINGS = {
  chatModel: 'gpt-5.4-nano',
  imageModel: 'gemini-3.1-flash-image',
  videoModel: 'seedance-2-0-mini',
  systemPrompt: '',
  temperature: 0.7,
  stream: true,
  reasoningEffort: '',
  sendOnEnter: true,
  theme: 'dark',
  lang: 'fa',
  testMode: false,
};

export const STORE_KEYS = {
  settings: 'apijoon:settings',
  conversations: 'apijoon:conversations',
  gallery: 'apijoon:gallery',
  usage: 'apijoon:usage',
  audio: 'apijoon:audio',
};

export function findModel(list, id) {
  return list.find((m) => m.id === id) || null;
}

export function modelLabel(list, id) {
  const m = findModel(list, id);
  return m ? m.label : id;
}