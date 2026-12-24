// Lädt vorschau/index.html mit dem Pan-Konto in die Datenbank. Passwort kommt aus der Umgebung und wird nicht gespeichert.
import { readFileSync } from 'node:fs';
const URL_DB = 'https://xgutbeabqmyvmvlgqlwu.supabase.co';
const KEY = readFileSync('docs/index.html', 'utf8').match(/KEY = '([^']+)'/)[1];
const a = await fetch(URL_DB + '/auth/v1/token?grant_type=password', { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'pan@haushalt.local', password: process.env.PASSWORT }) });
if (!a.ok) { console.error('Anmeldung fehlgeschlagen. Passwort prüfen.'); process.exit(1); }
const r = await fetch(URL_DB + '/rest/v1/lds_karte', { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + (await a.json()).access_token, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify({ id: 1, html: readFileSync('vorschau/index.html', 'utf8'), stand: new Date().toISOString() }) });
if (!r.ok) { console.error('Hochladen fehlgeschlagen (ist lds.sql schon ausgeführt?):', r.status, await r.text()); process.exit(1); }
console.log('Karte hochgeladen.');
