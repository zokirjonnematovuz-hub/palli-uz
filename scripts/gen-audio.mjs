// Har bir so'z uchun koreyscha mp3 yaratadi: public/audio/<id>.mp3
// Google Cloud Text-to-Speech (rasmiy API, oyiga 1 mln belgigacha bepul — bizga ~5 ming belgi kerak).
//
// Ishlatish (PowerShell):
//   $env:GOOGLE_TTS_KEY = "API_KALIT"
//   npm run audio
//
// Ixtiyoriy: $env:TTS_VOICE = "ko-KR-Neural2-C"  (erkak ovozi; standart: ko-KR-Neural2-A, ayol)
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const KEY = process.env.GOOGLE_TTS_KEY;
const VOICE = process.env.TTS_VOICE || 'ko-KR-Neural2-A';
if (!KEY) {
  console.error('GOOGLE_TTS_KEY berilmagan. README.md dagi "Ovoz" bo‘limiga qarang.');
  process.exit(1);
}

const words = JSON.parse(fs.readFileSync(path.join(root, 'data', 'words.json'), 'utf8'));
const outDir = path.join(root, 'public', 'audio');
fs.mkdirSync(outDir, { recursive: true });

const todo = words.filter((w) => !fs.existsSync(path.join(outDir, `${w.id}.mp3`)));
console.log(`Jami ${words.length} ta so‘z, yaratiladigani: ${todo.length}`);

async function synth(w) {
  const text = w.ko.replace(/\(.*?\)/g, '').trim();
  const r = await fetch(`https://texttospeech.googleapis.com/v1/text:synthesize?key=${encodeURIComponent(KEY)}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      input: { text },
      voice: { languageCode: 'ko-KR', name: VOICE },
      audioConfig: { audioEncoding: 'MP3', speakingRate: 0.9 },
    }),
  });
  if (!r.ok) throw new Error(`${w.id} (${text}): ${r.status} ${await r.text()}`);
  const { audioContent } = await r.json();
  fs.writeFileSync(path.join(outDir, `${w.id}.mp3`), Buffer.from(audioContent, 'base64'));
}

let done = 0;
let failed = 0;
const queue = [...todo];
async function worker() {
  while (queue.length) {
    const w = queue.shift();
    try {
      await synth(w);
    } catch (e) {
      failed++;
      console.error(e.message);
      if (failed > 5) {
        console.error('Juda ko‘p xato — to‘xtatildi. Kalit va API yoqilganini tekshiring.');
        process.exit(1);
      }
    }
    done++;
    if (done % 50 === 0 || done === todo.length) console.log(`${done}/${todo.length}`);
  }
}
await Promise.all(Array.from({ length: 4 }, worker));
console.log(failed ? `Tugadi, ${failed} ta xato bilan. Qayta ishga tushirsangiz, faqat yetishmaganlari yaratiladi.` : 'Tayyor! Endi saytni qayta joylang: npm run deploy');
