// Har joylashdan oldin app.js/app.css/admin.js havolalariga yangi ?v= qo'yadi (eski kesh ishlatilmasin)
import fs from 'fs';
const v = new Date().toISOString().replace(/\D/g, '').slice(0, 12);
for (const f of ['public/index.html', 'public/admin.html', 'public/app.js', 'public/write.js', 'public/hand.js', 'public/game.js']) {
  const s = fs.readFileSync(f, 'utf8').replace(/(\/(?:app|admin|mock|write|write-data|write-check|services|hand|hand-data|game|cards|listen|type|sfx)\.(?:js|css))(\?v=[^"]*)?"/g, `$1?v=${v}"`);
  fs.writeFileSync(f, s);
}
console.log('versiya', v);
