// node build.mjs            -> vorschau/index.html (unverschlüsselt, nur lokal)
// PASSWORT=... node build.mjs -> docs/index.html (verschlüsselt, darf online)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { webcrypto as c } from 'node:crypto';

const betriebe = JSON.parse(readFileSync('daten/betriebe.json', 'utf8'));
const esc = s => String(s ?? '').replace(/[&<>"']/g, m => `&#${m.charCodeAt(0)};`);
const web = u => /^https?:\/\//i.test(u || '') ? u : u ? 'http://' + u : '';

// [Muster für die Branche, dunkle Farbe, Akzent, heller Grund, Symbol, Schlagzeile]
const STILE = [
  [/friseur|kosmetik|beauty|salon/i, '#3b2436', '#c2577f', '#fbf3f6', '✂️', 'Schön, dass Sie da sind.'],
  [/gast|restaurant|café|cafe|imbiss|bäck|back|fleisch|hotel|pension/i, '#3a1f14', '#c8692f', '#fbf5ee', '🍽️', 'Nehmen Sie Platz und genießen Sie.'],
  [/blume|garten|gärtner|hof|landwirt|baumschule/i, '#1f3526', '#5c9457', '#f4f8ef', '🌿', 'Frisch aus der Region.'],
  [/boot|marina|wasser|angel|camping|freizeit/i, '#10324a', '#1f93b5', '#eef7fa', '⛵', 'Raus aufs Wasser.'],
  [/kfz|auto|werkstatt|reifen|zweirad|fahrrad/i, '#1c232e', '#e2a01b', '#f5f5f2', '🔧', 'Läuft wieder. Versprochen.'],
  [/./, '#1d2b33', '#d2702a', '#f7f4ef', '🛠️', 'Gutes Handwerk von nebenan.'],
];

function neueSeite(b) {
  const [, dunkel, akzent, hell, symbol, spruch] = STILE.find(s => s[0].test(b.branche + ' ' + b.name));
  const tel = (b.telefon || '').replace(/[^\d+]/g, '');
  const anruf = tel ? `<a class="knopf" href="tel:${esc(tel)}">Anrufen: ${esc(b.telefon)}</a>` : '';
  const route = `https://www.openstreetmap.org/?mlat=${+b.lat}&mlon=${+b.lon}#map=17/${+b.lat}/${+b.lon}`;
  const karten = (b.leistungen || []).map(l => `<li>${esc(l)}</li>`).join('');
  return `<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(b.name)} (Entwurf)</title><style>
*{box-sizing:border-box;margin:0}body{font:17px/1.6 system-ui,sans-serif;background:${hell};color:#222}
.hinweis{background:#fff3b0;color:#333;font-size:13px;text-align:center;padding:6px 12px}
header{background:linear-gradient(135deg,${dunkel},${akzent});color:#fff;padding:64px 24px 72px;text-align:center}
.symbol{font-size:56px}h1{font-size:clamp(32px,7vw,56px);line-height:1.1;margin:12px 0}header p{opacity:.9;font-size:19px}
.knopf{display:inline-block;margin:24px 6px 0;background:#fff;color:${dunkel};padding:14px 26px;border-radius:40px;font-weight:700;text-decoration:none}
section{max-width:860px;margin:0 auto;padding:48px 24px}h2{color:${dunkel};font-size:28px;margin-bottom:18px}
ul{list-style:none;padding:0;display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(220px,1fr))}
li,.box{background:#fff;border-radius:16px;padding:22px;box-shadow:0 6px 24px #0000000f;border-top:4px solid ${akzent}}
.box a{color:${akzent};font-weight:600}footer{background:${dunkel};color:#fff;text-align:center;padding:28px;font-size:14px}
</style><body><div class="hinweis">Entwurf von Wildner Visuals. Nicht die offizielle Seite von ${esc(b.name)}.</div>
<header><div class="symbol">${symbol}</div><h1>${esc(b.name)}</h1><p>${esc(spruch)}<br>${esc(b.branche)} in ${esc(b.ort)}</p>${anruf}</header>
${karten ? `<section><h2>Was wir für Sie tun</h2><ul>${karten}</ul></section>` : ''}
<section><h2>Besuchen Sie uns</h2><div class="box"><p>${esc(b.adresse)}</p>${b.oeffnungszeiten ? `<p>${esc(b.oeffnungszeiten)}</p>` : ''}<p><a href="${route}" target="_blank" rel="noopener">Auf der Karte zeigen</a></p></div></section>
<footer>${esc(b.name)} · ${esc(b.ort)}<br>Gestaltungsvorschlag, Angaben vor Veröffentlichung prüfen.</footer></body></html>`;
}

const daten = betriebe.filter(b => +b.lat && +b.lon)
  .map(b => ({ n: b.name, o: b.ort, lat: +b.lat, lon: +b.lon, alt: web(b.website), m: b.maengel || [], seite: neueSeite(b) }));
const app = readFileSync('app.html', 'utf8')
  .replace('__DATEN__', () => JSON.stringify(daten).replace(/</g, '\\u003c'));

const pw = process.env.PASSWORT;
if (!pw) {
  mkdirSync('vorschau', { recursive: true });
  writeFileSync('vorschau/index.html', app);
  console.log(`vorschau/index.html mit ${daten.length} Betrieben`);
} else {
  if (pw.length < 12) throw new Error('Passwort braucht mindestens 12 Zeichen.');
  const salt = c.getRandomValues(new Uint8Array(16)), iv = c.getRandomValues(new Uint8Array(12));
  const basis = await c.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
  const key = await c.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 600000, hash: 'SHA-256' }, basis, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
  const geheim = await c.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(app));
  const b64 = x => Buffer.from(x).toString('base64');
  mkdirSync('docs', { recursive: true });
  writeFileSync('docs/index.html', readFileSync('schloss.html', 'utf8')
    .replace('__SALT__', b64(salt)).replace('__IV__', b64(iv)).replace('__GEHEIM__', () => b64(geheim)));
  console.log(`docs/index.html verschlüsselt, ${daten.length} Betriebe`);
}
