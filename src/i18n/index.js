// Languages. English copy lives in index.html and content.js and is read from the page once; the others are dictionaries.
import en from './en.js';
import vi from './vi.js';
import ko from './ko.js';
import zh from './zh.js';
import ja from './ja.js';
import pvi from '../data/projects.vi.json';
import pko from '../data/projects.ko.json';
import pzh from '../data/projects.zh.json';
import pja from '../data/projects.ja.json';

export const LANGS = [
  { id: 'en', code: 'EN', name: 'English', html: 'en', dict: en },
  { id: 'vi', code: 'VN', name: 'Tiếng Việt', html: 'vi', dict: vi, projects: pvi },
  { id: 'ko', code: 'KR', name: '한국어', html: 'ko', dict: ko, projects: pko, font: 'Noto KR' },
  { id: 'zh', code: 'CN', name: '中文', html: 'zh-Hans', dict: zh, projects: pzh, font: 'Noto SC' },
  { id: 'ja', code: 'JP', name: '日本語', html: 'ja', dict: ja, projects: pja, font: 'Noto JP' },
];
const page = {}, subs = [], fonts = {}, meta = { title: document.title, desc: document.querySelector('meta[name=description]').content };
const parts = (el) => el.dataset.ta.split(';').map((x) => { const i = x.indexOf(':'); return [x.slice(0, i), x.slice(i + 1)]; });
document.querySelectorAll('[data-t]').forEach((el) => { page[el.dataset.t] ??= el.innerHTML; });
document.querySelectorAll('[data-ta]').forEach((el) => parts(el).forEach(([a, k]) => { page[k] ??= el.getAttribute(a); }));

const saved = () => { try { return localStorage.getItem('lang'); } catch { return null; } };
const find = (id) => LANGS.find((l) => l.id === id);
export let lang = find(new URLSearchParams(location.search).get('lang')) || find(saved()) || LANGS[0];

export const t = (key, vars) => { const s = lang.dict.ui[key] ?? en.ui[key] ?? page[key] ?? key; return vars ? s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '') : s; };
export const onLang = (fn) => { subs.push(fn); };

function face({ font, id }) {
  if (!font) return Promise.resolve();
  return (fonts[id] ??= new FontFace(font, `url(./fonts/noto-${id}.woff2) format('woff2')`, { weight: '100 900' }).load().then((f) => { document.fonts.add(f); }).catch(() => {})); // system fonts take over
}
export function applyLang() {
  document.documentElement.lang = lang.html; document.title = lang.dict.title || meta.title; document.querySelector('meta[name=description]').content = lang.dict.desc || meta.desc;
  document.querySelectorAll('[data-t]').forEach((el) => { el.innerHTML = t(el.dataset.t); });
  document.querySelectorAll('[data-ta]').forEach((el) => parts(el).forEach(([a, k]) => el.setAttribute(a, t(k))));
  subs.forEach((f) => f());
  return face(lang);
}
export function setLang(id) { lang = find(id) || LANGS[0]; try { localStorage.setItem('lang', lang.id); } catch { /* private mode */ } return applyLang(); }
