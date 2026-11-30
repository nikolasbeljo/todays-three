// Sends Today's Three reminders. Runs on a schedule in GitHub Actions (see .github/workflows/reminders.yml).
// Needs two repository secrets: PUSH_CONFIG (the reminder code from the app's Settings) and VAPID_PRIVATE_KEY.
const fs = require('fs');
const webpush = require('web-push');

const VAPID_PUBLIC = 'BDjrn0l2kHCAhRsRyHzSB4cSObXXB_EA4JkEYgjD-diqYI0MwKJr-ALKRKsDV9p0xQdKetPAEQw1xthH9eqqsbg';
const STATE = '.push-state.json';
const WINDOW_MIN = 90; // a reminder can still go out up to 90 minutes late if GitHub runs the job late
const out = (k, v) => { if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `${k}=${v}\n`); };

function nowIn(tz) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(new Date()).map(x => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, min: (+p.hour) * 60 + (+p.minute) };
}
const toMin = hhmm => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };

async function main() {
  const raw = process.env.PUSH_CONFIG, key = process.env.VAPID_PRIVATE_KEY;
  if (!raw || !key) { console.log('Reminders are not set up yet: add the PUSH_CONFIG and VAPID_PRIVATE_KEY secrets.'); return; }
  let cfg;
  try { cfg = JSON.parse(Buffer.from(raw.trim(), 'base64').toString('utf8')); }
  catch (e) { console.log('PUSH_CONFIG is not a valid reminder code. Copy it again from the app\'s Settings.'); process.exitCode = 1; return; }
  webpush.setVapidDetails('https://nikolasbeljo.github.io/todays-three/', VAPID_PUBLIC, key.trim());

  let state = {}; try { state = JSON.parse(fs.readFileSync(STATE, 'utf8')); } catch (e) {}
  const { date, min } = nowIn(cfg.tz || 'America/Toronto');
  const due = [];
  if (process.env.TEST === 'true') due.push('test');
  for (const [type, at] of Object.entries(cfg.r || {})) {
    const start = toMin(at), id = `${date}:${type}:${at}`;
    if (min >= start && min < start + WINDOW_MIN && !state[id]) due.push(type);
  }
  if (!due.length) { console.log(`Nothing due at ${date} ${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')} (${cfg.tz}).`); return; }

  for (const type of due) {
    try {
      await webpush.sendNotification(cfg.s, JSON.stringify({ type }), { TTL: 3600, urgency: 'normal' });
      console.log('Sent', type);
      if (type !== 'test') state[`${date}:${type}:${cfg.r[type]}`] = 1;
    } catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) console.log('This phone is no longer subscribed. Turn notifications on again in the app and update PUSH_CONFIG.');
      else console.log('Could not send', type, e.statusCode || '', e.body || e.message);
      process.exitCode = 1;
    }
  }
  // keep only the last few days of "already sent" marks
  const keep = Object.fromEntries(Object.entries(state).filter(([k]) => k >= dateMinus(date, 3)));
  fs.writeFileSync(STATE, JSON.stringify(keep));
  out('changed', 'true');
}
function dateMinus(d, n) { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() - n); return x.toISOString().slice(0, 10); }
main();
