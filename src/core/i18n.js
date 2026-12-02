// Lightweight i18n. Persian is the default; English mirrors every key.
import { settings } from './settings.js';

const fa = {
  'brand.tag': 'استودیوی هوش مصنوعی',
  'nav.dashboard': 'داشبورد', 'nav.chat': 'چت هوشمند', 'nav.image': 'ساخت تصویر',
  'nav.video': 'ساخت ویدیو', 'nav.audio': 'صدا و گفتار', 'nav.vision': 'بینایی و OCR',
  'nav.models': 'مدل‌ها', 'nav.settings': 'تنظیمات',
  'user.guest': 'مهمان', 'user.signInHint': 'برای ذخیره و سهمیه رایگان وارد شو',
  'user.signIn': 'ورود', 'user.signOut': 'خروج',
  'side.note': 'بدون API Key · هزینه با کاربر · متن‌باز',
  'top.online': 'آنلاین', 'top.offline': 'آفلاین',
  'foot.powered': 'قدرت‌گرفته از Puter.js — همه مدل‌ها واقعی‌اند',

  'dash.title': 'داشبورد', 'dash.sub': 'همه‌ی ابزارهای AI در یک جا',
  'dash.hero.title': 'به Apijoon خوش اومدی 👋',
  'dash.hero.body': 'با معروف‌ترین مدل‌های دنیا چت کن، تصویر و ویدیو بساز، متن رو به گفتار تبدیل کن و از تصاویر متن استخراج کن. بدون کلید API، بدون کارت بانکی، بدون دردسر.',
  'dash.hero.ctaChat': 'شروع چت', 'dash.hero.ctaImage': 'ساخت تصویر',
  'dash.hero.ctaVideo': 'ساخت ویدیو',
  'dash.stats.chats': 'گفتگو', 'dash.stats.images': 'تصویر', 'dash.stats.videos': 'ویدیو',
  'dash.stats.audio': 'فایل صوتی', 'dash.stats.tokens': 'توکن این جلسه',
  'dash.quick.title': 'ابزارها', 'dash.how.title': 'چطور کار می‌کنه؟',
  'dash.how.1.t': '۱. وارد شو', 'dash.how.1.b': 'با یه حساب رایگان Puter وارد می‌شی؛ نه کارت بانکی می‌خواد نه API Key.',
  'dash.how.2.t': '۲. مدل رو انتخاب کن', 'dash.how.2.b': 'از بین GPT، Claude، Gemini، Grok، DeepSeek و صدها مدل دیگه انتخاب کن.',
  'dash.how.3.t': '۳. بساز', 'dash.how.3.b': 'خروجی واقعی می‌گیری: متن استریم‌شده، تصویر باکیفیت، ویدیوی MP4، صدای طبیعی.',
  'dash.privacy.title': 'چرا بن نمی‌شیم؟',
  'dash.privacy.body': 'در Apijoon هیچ API Key مخفی یا سرور واسط وجود نداره. درخواست‌ها مستقیم از مرورگر خودت به سرویس Puter می‌رن و با اعتبار رایگان حساب خودت انجام می‌شن. نه محدودیت IP مشترک داریم، نه خطر لو رفتن کلید.',
  'dash.recent': 'آخرین ساخت‌ها',

  'chat.title': 'چت هوشمند', 'chat.sub': 'با ۵۰۰+ مدل واقعی صحبت کن',
  'chat.new': 'گفتگوی جدید', 'chat.empty.title': 'یه گفتگوی تازه شروع کن',
  'chat.empty.hint': 'مدل رو از بالا انتخاب کن و هر سوالی داری بپرس. می‌تونی تصویر هم ضمیمه کنی.',
  'chat.placeholder': 'پیامت رو بنویس…  (Enter برای ارسال، Shift+Enter برای خط جدید)',
  'chat.system': 'System Prompt', 'chat.system.ph': 'مثلاً: تو یک مترجم حرفه‌ای فارسی ↔ انگلیسی هستی.',
  'chat.attach': 'ضمیمه تصویر', 'chat.removeAttach': 'حذف ضمیمه',
  'chat.stop': 'توقف', 'chat.send': 'ارسال', 'chat.model': 'مدل',
  'chat.temp': 'Temperature', 'chat.stream': 'پاسخ استریم', 'chat.reasoning': 'میزان استدلال',
  'chat.tokens': 'توکن', 'chat.deleteConfirm.t': 'حذف گفتگو؟',
  'chat.deleteConfirm.b': 'این گفتگو برای همیشه پاک می‌شه.',
  'chat.noConv': 'هنوز گفتگویی نداری.', 'chat.you': 'تو', 'chat.assistant': 'دستیار',
  'chat.copy': 'کپی', 'chat.regenerate': 'تولید دوباره', 'chat.export': 'خروجی Markdown',

  'image.title': 'ساخت تصویر', 'image.sub': 'متن → تصویر با GPT Image، Nano Banana، FLUX، Grok و Seedream',
  'image.prompt': 'توصیف تصویر', 'image.prompt.ph': 'چیزی که می‌خوای ببینی رو دقیق توصیف کن…',
  'image.model': 'مدل', 'image.ratio': 'نسبت تصویر', 'image.quality': 'کیفیت',
  'image.input': 'تصویر مرجع (اختیاری — برای ویرایش/ترکیب)',
  'image.generate': 'ساخت تصویر', 'image.generating': 'در حال ساخت تصویر…',
  'image.empty.title': 'هنوز تصویری نساختی',
  'image.empty.hint': 'یه پرامپت بنویس و دکمه ساخت رو بزن. نتیجه واقعی از مدل انتخابی میاد.',
  'image.history': 'گالری', 'image.download': 'دانلود', 'image.useAsRef': 'استفاده به‌عنوان مرجع',
  'image.testMode': 'حالت تست (بدون مصرف اعتبار)',

  'video.title': 'ساخت ویدیو', 'video.sub': 'متن/تصویر → ویدیو با Veo، Kling، Seedance، Wan، Hailuo و …',
  'video.prompt': 'توصیف ویدیو', 'video.prompt.ph': 'سوژه، حرکت، حرکت دوربین و حال‌وهوا رو بنویس…',
  'video.model': 'مدل', 'video.seconds': 'مدت (ثانیه)', 'video.size': 'کیفیت/ابعاد',
  'video.audio': 'تولید صدا/موسیقی', 'video.generate': 'ساخت ویدیو',
  'video.generating': 'در حال رندر ویدیو… (ممکنه چند دقیقه طول بکشه)',
  'video.empty.title': 'هنوز ویدیویی نساختی',
  'video.empty.hint': 'تولید ویدیو بین چند ده ثانیه تا چند دقیقه طول می‌کشه. صبور باش و صفحه رو نبند.',
  'video.i2v': 'تصویر شروع (اختیاری — Image-to-Video)',
  'video.note': 'نکته: ویدیوها روی سرور موقت می‌مونن؛ همین حالا دانلودشون کن.',
  'video.history': 'ویدیوهای من',

  'audio.title': 'صدا و گفتار', 'audio.sub': 'تبدیل متن به گفتار با ElevenLabs، OpenAI، Gemini و Polly + تبدیل صوت به متن',
  'audio.tab.tts': 'متن به گفتار', 'audio.tab.stt': 'گفتار به متن',
  'audio.text': 'متن', 'audio.text.ph': 'متنی که می‌خوای شنیده بشه…',
  'audio.provider': 'موتور', 'audio.voice': 'گوینده', 'audio.language': 'زبان',
  'audio.speak': 'تولید و پخش', 'audio.instructions': 'لحن و سبک (اختیاری)',
  'audio.drop': 'فایل صوتی رو اینجا بنداز یا کلیک کن', 'audio.transcribe': 'رونویسی',
  'audio.transcript': 'متن خروجی', 'audio.empty': 'هنوز خروجی صوتی نداری.',
  'audio.testMode': 'حالت تست (بدون مصرف اعتبار)',

  'vision.title': 'بینایی و OCR', 'vision.sub': 'تحلیل تصویر با مدل‌های چندوجهی و استخراج متن (OCR)',
  'vision.tab.chat': 'تحلیل هوشمند تصویر', 'vision.tab.ocr': 'استخراج متن (OCR)',
  'vision.drop': 'تصویر رو بنداز اینجا یا کلیک کن', 'vision.ask': 'سؤالت درباره تصویر',
  'vision.ask.ph': 'مثلاً: این تصویر رو توصیف کن؛ جدول رو به markdown تبدیل کن؛ خطاها رو پیدا کن…',
  'vision.run': 'تحلیل', 'vision.ocrRun': 'استخراج متن', 'vision.result': 'نتیجه',

  'models.title': 'مدل‌ها', 'models.sub': 'فهرست زنده از Puter + انتخاب‌های آماده Apijoon',
  'models.search': 'جستجوی مدل… (مثلاً claude، gpt، gemini)',
  'models.live': 'لیست زنده از Puter', 'models.curated': 'انتخاب Apijoon',
  'models.refresh': 'به‌روزرسانی', 'models.count': 'مدل',
  'models.providers': 'ارائه‌دهنده‌ها',

  'settings.title': 'تنظیمات', 'settings.sub': 'شخصی‌سازی تجربه‌ات',
  'settings.general': 'عمومی', 'settings.chat': 'چت', 'settings.defaults': 'پیش‌فرض مدل‌ها',
  'settings.data': 'داده‌ها', 'settings.export': 'خروجی از همه داده‌ها',
  'settings.import': 'بازیابی داده‌ها', 'settings.wipe': 'پاک‌سازی کامل',
  'settings.wipeConfirm.t': 'همه‌چیز پاک بشه؟',
  'settings.wipeConfirm.b': 'گفتگوها، گالری و تنظیمات از این مرورگر حذف می‌شن.',
  'settings.saved': 'ذخیره شد',
  'settings.about': 'درباره Apijoon',

  'common.cancel': 'انصراف', 'common.save': 'ذخیره', 'common.delete': 'حذف',
  'common.loading': 'در حال بارگذاری…', 'common.error': 'خطا', 'common.retry': 'تلاش دوباره',
  'common.copy': 'کپی شد', 'common.empty': 'موردی نیست',
  'common.needAuth': 'برای استفاده از مدل‌های واقعی اول وارد شو (رایگانه).',
  'common.login': 'ورود با Puter',
  'common.failed': 'انجام نشد',
  'common.demo': 'حالت تست فعاله؛ خروجی نمونه است.',
};

const en = {
  'brand.tag': 'AI studio',
  'nav.dashboard': 'Dashboard', 'nav.chat': 'AI Chat', 'nav.image': 'Image Studio',
  'nav.video': 'Video Studio', 'nav.audio': 'Audio & Speech', 'nav.vision': 'Vision & OCR',
  'nav.models': 'Models', 'nav.settings': 'Settings',
  'user.guest': 'Guest', 'user.signInHint': 'Sign in for free credits & sync',
  'user.signIn': 'Sign in', 'user.signOut': 'Sign out',
  'side.note': 'No API key · user-pays · open source',
  'top.online': 'Online', 'top.offline': 'Offline',
  'foot.powered': 'Powered by Puter.js — every model is real',

  'dash.title': 'Dashboard', 'dash.sub': 'Every AI tool in one place',
  'dash.hero.title': 'Welcome to Apijoon 👋',
  'dash.hero.body': 'Chat with the world\'s best models, generate images and videos, turn text into speech and read text from images. No API keys, no credit card, no hassle.',
  'dash.hero.ctaChat': 'Start chatting', 'dash.hero.ctaImage': 'Create image', 'dash.hero.ctaVideo': 'Create video',
  'dash.stats.chats': 'Chats', 'dash.stats.images': 'Images', 'dash.stats.videos': 'Videos',
  'dash.stats.audio': 'Audio', 'dash.stats.tokens': 'Tokens this session',
  'dash.quick.title': 'Tools', 'dash.how.title': 'How it works',
  'dash.how.1.t': '1. Sign in', 'dash.how.1.b': 'A free Puter account. No credit card, no API key.',
  'dash.how.2.t': '2. Pick a model', 'dash.how.2.b': 'Choose between GPT, Claude, Gemini, Grok, DeepSeek and hundreds more.',
  'dash.how.3.t': '3. Create', 'dash.how.3.b': 'Real output: streamed text, crisp images, MP4 video, natural voices.',
  'dash.privacy.title': 'Why your key never leaks',
  'dash.privacy.body': 'Apijoon ships no embedded API keys and no proxy server. Requests go straight from your browser to Puter and run on your own account credit, so there is no shared key to leak or shared IP to throttle. Provider quotas and content rules still apply.',
  'dash.recent': 'Recent creations',

  'chat.title': 'AI Chat', 'chat.sub': 'Talk to 500+ real models',
  'chat.new': 'New chat', 'chat.empty.title': 'Start a fresh conversation',
  'chat.empty.hint': 'Pick a model above and ask anything. You can attach an image too.',
  'chat.placeholder': 'Write a message… (Enter to send, Shift+Enter for a new line)',
  'chat.system': 'System prompt', 'chat.system.ph': 'e.g. You are a professional Persian ↔ English translator.',
  'chat.attach': 'Attach image', 'chat.removeAttach': 'Remove',
  'chat.stop': 'Stop', 'chat.send': 'Send', 'chat.model': 'Model',
  'chat.temp': 'Temperature', 'chat.stream': 'Streaming', 'chat.reasoning': 'Reasoning effort',
  'chat.tokens': 'tokens', 'chat.deleteConfirm.t': 'Delete chat?',
  'chat.deleteConfirm.b': 'This conversation will be permanently removed.',
  'chat.noConv': 'No conversations yet.', 'chat.you': 'You', 'chat.assistant': 'Assistant',
  'chat.copy': 'Copy', 'chat.regenerate': 'Regenerate', 'chat.export': 'Export Markdown',

  'image.title': 'Image Studio', 'image.sub': 'Text → image with GPT Image, Nano Banana, FLUX, Grok & Seedream',
  'image.prompt': 'Prompt', 'image.prompt.ph': 'Describe exactly what you want to see…',
  'image.model': 'Model', 'image.ratio': 'Aspect ratio', 'image.quality': 'Quality',
  'image.input': 'Reference image (optional — edit/compose)',
  'image.generate': 'Generate image', 'image.generating': 'Generating image…',
  'image.empty.title': 'No images yet',
  'image.empty.hint': 'Write a prompt and hit generate. The result comes straight from the model you picked.',
  'image.history': 'Gallery', 'image.download': 'Download', 'image.useAsRef': 'Use as reference',
  'image.testMode': 'Test mode (no credit used)',

  'video.title': 'Video Studio', 'video.sub': 'Text/image → video with Veo, Kling, Seedance, Wan, Hailuo & more',
  'video.prompt': 'Prompt', 'video.prompt.ph': 'Describe subject, motion, camera move and mood…',
  'video.model': 'Model', 'video.seconds': 'Duration (s)', 'video.size': 'Quality/size',
  'video.audio': 'Generate audio', 'video.generate': 'Generate video',
  'video.generating': 'Rendering video… (can take a few minutes)',
  'video.empty.title': 'No videos yet',
  'video.empty.hint': 'Video generation takes from tens of seconds to minutes. Keep this tab open.',
  'video.i2v': 'Start frame (optional — image-to-video)',
  'video.note': 'Note: provider video URLs are temporary — download them now.',
  'video.history': 'My videos',

  'audio.title': 'Audio & Speech', 'audio.sub': 'TTS with ElevenLabs, OpenAI, Gemini & Polly + speech-to-text',
  'audio.tab.tts': 'Text to speech', 'audio.tab.stt': 'Speech to text',
  'audio.text': 'Text', 'audio.text.ph': 'What should be spoken…',
  'audio.provider': 'Engine', 'audio.voice': 'Voice', 'audio.language': 'Language',
  'audio.speak': 'Generate & play', 'audio.instructions': 'Style instructions (optional)',
  'audio.drop': 'Drop an audio file or click', 'audio.transcribe': 'Transcribe',
  'audio.transcript': 'Transcript', 'audio.empty': 'No audio outputs yet.',
  'audio.testMode': 'Test mode (no credit used)',

  'vision.title': 'Vision & OCR', 'vision.sub': 'Image analysis with multimodal models + OCR',
  'vision.tab.chat': 'Smart image analysis', 'vision.tab.ocr': 'OCR',
  'vision.drop': 'Drop an image or click', 'vision.ask': 'Question about the image',
  'vision.ask.ph': 'e.g. Describe this image; turn the table into markdown; find errors…',
  'vision.run': 'Analyze', 'vision.ocrRun': 'Extract text', 'vision.result': 'Result',

  'models.title': 'Models', 'models.sub': 'Live catalog from Puter + Apijoon picks',
  'models.search': 'Search models… (e.g. claude, gpt, gemini)',
  'models.live': 'Live from Puter', 'models.curated': 'Apijoon picks',
  'models.refresh': 'Refresh', 'models.count': 'models',
  'models.providers': 'Providers',

  'settings.title': 'Settings', 'settings.sub': 'Make it yours',
  'settings.general': 'General', 'settings.chat': 'Chat', 'settings.defaults': 'Default models',
  'settings.data': 'Data', 'settings.export': 'Export all data',
  'settings.import': 'Import data', 'settings.wipe': 'Wipe everything',
  'settings.wipeConfirm.t': 'Wipe everything?',
  'settings.wipeConfirm.b': 'Chats, gallery and settings will be erased from this browser.',
  'settings.saved': 'Saved',
  'settings.about': 'About Apijoon',

  'common.cancel': 'Cancel', 'common.save': 'Save', 'common.delete': 'Delete',
  'common.loading': 'Loading…', 'common.error': 'Error', 'common.retry': 'Retry',
  'common.copy': 'Copied', 'common.empty': 'Nothing here',
  'common.needAuth': 'Sign in first to use the real models (free).',
  'common.login': 'Sign in with Puter',
  'common.failed': 'Failed',
  'common.demo': 'Test mode is on; output is a sample.',
};

const dicts = { fa, en };
let current = settings.get('lang') || 'fa';

export function t(key) {
  return dicts[current]?.[key] ?? dicts.fa[key] ?? key;
}

export function setLang(lang) {
  current = lang === 'en' ? 'en' : 'fa';
  settings.set('lang', current);
  document.documentElement.lang = current;
  document.documentElement.dir = current === 'fa' ? 'rtl' : 'ltr';
}

export function getLang() {
  return current;
}

export function applyI18n(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((node) => {
    node.textContent = t(node.dataset.i18n);
  });
}