// Runs on the phone: records someone talking and sends it. If sending fails, the
// recording stays on the phone until they try again.
const $ = (s) => document.querySelector(s);
const box = $('#talk'), button = $('#rec'), line = $('#recmsg'), cancel = $('#cancel');
let recorder, chunks, timer, started, kept, lock, thrown;
const clock = () => { const s = Math.floor((Date.now() - started) / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const idle = (text) => { button.textContent = kept ? 'Try sending again' : 'Tap and talk'; button.disabled = false; cancel.hidden = !kept; line.textContent = text; };

async function send() {
  button.disabled = true; cancel.hidden = true; button.textContent = 'Sending…'; line.textContent = '';
  try {
    const r = await fetch('/voice', { method: 'POST', headers: { 'content-type': 'application/octet-stream' }, body: kept });
    if (r.ok) { kept = null; location.assign(`/check-in?note=${await r.text()}`); return; }
    if (r.status === 422) { kept = null; idle('I could not hear any words. Please try again, a little closer to the phone.'); return; }
    idle(r.status === 401 ? 'You are signed out. Open your private link again.' : 'That did not send. Your recording is still here.');
  } catch { idle('There is no connection. Your recording is still here.'); }
}
async function start() {
  thrown = false; chunks = [];
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { idle('The microphone is blocked. Allow it in your phone settings, or type below.'); return; }
  recorder = new MediaRecorder(stream, { audioBitsPerSecond: 32000 });
  recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
  recorder.onstop = () => {
    clearInterval(timer); lock?.release().catch(() => {}); lock = null;
    stream.getTracks().forEach((t) => t.stop());
    if (thrown || !chunks.length) { kept = null; idle(''); return; }
    kept = new Blob(chunks, { type: recorder.mimeType }); send();
  };
  recorder.start(1000); started = Date.now();
  lock = await navigator.wakeLock?.request('screen').catch(() => null);
  button.textContent = 'Done, send it'; cancel.hidden = false; line.textContent = 'Listening… 0:00';
  timer = setInterval(() => { line.textContent = `Listening… ${clock()}`; if (Date.now() - started > 600_000) recorder.stop(); }, 500);
}
if (navigator.mediaDevices && window.MediaRecorder) {
  box.hidden = false;
  button.onclick = () => { if (recorder?.state === 'recording') recorder.stop(); else if (kept) send(); else start(); };
  cancel.onclick = () => { if (recorder?.state === 'recording') { thrown = true; recorder.stop(); } else { kept = null; idle(''); } };
}
