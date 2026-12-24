// The contact form. It checks what was typed, but nothing is connected yet.
import { t, onLang, lang } from './i18n/index.js';

// To connect it later, put an async function here that delivers `data` (POST over HTTPS) and throws if it fails:
// const SEND = async (data) => { const r = await fetch('https://...', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }); if (!r.ok) throw new Error(r.status); };
const SEND = null;
const TO = 'hieule080705@gmail.com';

export function createForm(form) {
  const $ = (s) => form.querySelector(s), status = $('#f-status'), btn = $('.send'), day = $('#f-day'), time = $('#f-time'), bad = {};
  const option = (sel, value, text) => { const o = document.createElement('option'); o.value = value; o.textContent = text; sel.append(o); };
  for (let i = 0; i < 7; i++) option(day, i ? String(i) : '', ''); option(time, '', ''); for (let h = 8; h <= 18; h++) { const s = `${String(h).padStart(2, '0')}:00`; option(time, s, s); }
  const weekday = (i, l) => new Intl.DateTimeFormat(l, { weekday: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2026, 0, 4 + i))); // 4 January 2026 is a Sunday
  const rules = { name: (v) => (v ? '' : 'f.need'), email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'f.bad'), phone: (v) => (!v || /^\+?[\d\s().-]{8,20}$/.test(v) ? '' : 'f.badphone') };
  const show = (k) => { const el = form.elements[k], e = $(`#f-${k}-e`); e.textContent = bad[k] ? t(bad[k]) : ''; el.setAttribute('aria-invalid', !!bad[k]); if (bad[k]) el.setAttribute('aria-describedby', e.id); else el.removeAttribute('aria-describedby'); };
  const check = (k) => { bad[k] = rules[k](form.elements[k].value.trim()); show(k); return !bad[k]; };
  for (const k of Object.keys(rules)) { form.elements[k].addEventListener('blur', () => { if (form.elements[k].value) check(k); }); form.elements[k].addEventListener('input', () => { if (bad[k]) check(k); }); }
  $('#f-others').addEventListener('change', (e) => { $('#f-other-w').hidden = !e.target.checked; if (e.target.checked) $('#f-other').focus(); });

  let said = null; const say = (fn) => { said = fn; status.replaceChildren(); fn?.(); };
  const mail = (d) => {
    const a = document.createElement('a'), body = [d.message, '', `${d.name}, ${d.email}${d.phone ? `, ${d.phone}` : ''}`, d.about.join(', '), d.other, [d.day, d.time].filter(Boolean).join(' ')].filter((x, i) => x || i === 1).join('\n');
    a.href = `mailto:${TO}?subject=${encodeURIComponent(t('f.subject', { n: d.name }))}&body=${encodeURIComponent(body)}`; a.textContent = t('f.mailto'); return a;
  };
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); say(null);
    const wrong = Object.keys(rules).filter((k) => !check(k)); if (wrong.length) { form.elements[['name', 'phone', 'email'].find((k) => wrong.includes(k))].focus(); return; }
    const f = new FormData(form), d = { ...Object.fromEntries(['name', 'phone', 'email', 'message', 'other', 'time'].map((k) => [k, (f.get(k) || '').trim()])), about: f.getAll('about'), day: f.get('day') ? weekday(+f.get('day'), 'en') : '', lang: lang.id };
    if (!SEND) { say(() => status.append(`${t('f.off')} `, mail(d))); return; }
    btn.disabled = true; say(() => status.append(t('f.sending')));
    try { await SEND(d); form.reset(); $('#f-other-w').hidden = true; say(() => status.append(t('f.sent'))); } catch { say(() => status.append(`${t('f.fail')} `, mail(d))); }
    btn.disabled = false;
  });
  onLang(() => { day.options[0].textContent = t('f.day'); time.options[0].textContent = t('f.time'); for (let i = 1; i < 7; i++) day.options[i].textContent = weekday(i, lang.html); Object.keys(bad).forEach(show); if (said) say(said); });
  btn.disabled = false;
}
