/**
 * /api/track  —  이용 통계 받기 (로그인 전에도 받는다)
 *
 * POST body: { dev, lang, br, ref, ev: [[종류, 값, ...]] }
 *   visit({os,back,ms}) · step(단계) · login · page(화면) · stay(화면, 초) · click(버튼) · run({...}) · err(종류, 위치)
 * 정해 둔 이름만 받고 나머지는 버린다. 로그인 방식은 화면이 보낸 값이 아니라 세션에서 읽는다.
 */
import { blocked, limited, readSession, ipOf } from './_guard.js';
import { statsReady, writeStats, visitorOf, hourKST } from './_stats.js';

const set = s => new Set(s.split(' '));
const PAGE = set('dashboard summary wordcloud timeseries sentiment fandom export');
const CLICK = set('run count order history history_open history_clear terms guide byok guest members logout lang csv json pdf word wc_filter ts_filter ts_chart crowd crowd_zoom block comment_filter more stream reply_copy video fandom_run fandom_tab contact contact_error');
const ERR = set('yt_quota yt_perm yt_off yt_missing yt_conn yt_bad ai_down ai_key ai_solution ai_summary expired network busy guest_quota guest_login member_code member_login byok_login url_bad js other');
const DEV = set('pc mobile tablet'), LANG = set('ko en'), BR = set('chrome safari edge samsung firefox whale kakao instagram naver other');
const OS = set('ios android windows mac linux other'), BACK = set('new day week later none'), STEP = set('in run done');
const CNT = set('100 500 1000 1500 3000 4500 6000');
const num = (v, max) => Math.min(max, Math.max(0, Math.round(Number(v)) || 0));

export default async function handler(req, res) {
  if (blocked(req, res) || limited(req, res, 'track', 300)) return;
  const ua = String(req.headers['user-agent'] || '');
  if (!statsReady() || /bot|crawl|spider|headless|preview|lighthouse/i.test(ua)) return res.status(204).end();

  const b = req.body ?? {}, ev = Array.isArray(b.ev) ? b.ev.slice(0, 40) : [];
  const s = readSession(req), mode = !s ? 'none' : s.own ? 'byok' : s.guest ? 'guest' : 'members';
  const dev = DEV.has(b.dev) ? b.dev : 'pc', lang = LANG.has(b.lang) ? b.lang : 'ko', hour = String(hourKST()).padStart(2, '0');
  const inc = {}, runs = [], errs = [], t = Date.now();
  const add = (k, n = 1) => { if (n) inc[k] = (inc[k] || 0) + n; };
  let uid = '';

  for (const e of ev) {
    if (!Array.isArray(e)) continue;
    const [k, a, v] = e;
    if (k === 'visit') {
      uid = visitorOf(ipOf(req), ua.slice(0, 400));
      add('visit'); add(`vh|${hour}`); add(`dev|${dev}`); add(`lang|${lang}`); add(`br|${BR.has(b.br) ? b.br : 'other'}`);
      const x = a && typeof a === 'object' ? a : {}, ms = num(x.ms, 60000);
      add(`os|${OS.has(x.os) ? x.os : 'other'}`); add(`back|${BACK.has(x.back) ? x.back : 'none'}`); if (ms) { add('ms', ms); add('msn'); }
      const geo = String(req.headers['x-vercel-ip-country'] || ''); if (/^[A-Z]{2}$/.test(geo)) add(`geo|${geo}`);
      const ref = String(b.ref || '').toLowerCase(); add(`ref|${/^[a-z0-9.-]{3,60}$/.test(ref) ? ref : 'direct'}`);
    } else if (k === 'step' && STEP.has(a)) add(`step|${a}`);
    else if (k === 'login') add(`login|${mode}`);
    else if (k === 'page' && PAGE.has(a)) add(`page|${a}`);
    else if (k === 'stay' && PAGE.has(a)) add(`stay|${a}`, num(v, 1800));
    else if (k === 'click' && CLICK.has(a)) add(`click|${a}`);
    else if (k === 'err' && ERR.has(a)) {
      add('err'); add(`err|${a}`); add(`eh|${hour}`);
      errs.push({ t, k: a, m: mode, d: dev, l: lang, ...(/^[\w.-]{1,40}:\d{1,6}$/.test(v) ? { at: v } : {}) });
    } else if (k === 'run' && a && typeof a === 'object') {
      const r = { t, p: a.p === 'fandom' ? 'fandom' : 'video', r: ['ok', 'part', 'fail', 'left'].includes(a.r) ? a.r : 'fail', m: mode, d: dev, l: lang,
        n: CNT.has(String(a.n)) ? +a.n : 0, g: num(a.g, 20000), s: num(a.s, 1800), o: a.o === 'time' ? 'time' : 'top' };
      if (ERR.has(a.e)) r.e = a.e;
      runs.push(r);
      add('run'); add(`run|${r.r}`); add(`rp|${r.p}`); add(`rm|${mode}`); add(`rh|${hour}`); add(`cnt|${r.n}`); add(`order|${r.o}`); add('got', r.g);
      if (r.r === 'ok' || r.r === 'part') { add('sec', r.s); add('secn'); }
    }
  }
  if (Object.keys(inc).length) {
    try { await writeStats({ uid, inc, runs: runs.slice(0, 5), errs: errs.slice(0, 10) }); }
    catch (e) { console.error('[/api/track]', e.message); }
  }
  return res.status(204).end();
}
