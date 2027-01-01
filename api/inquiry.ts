import { createHmac, scryptSync, timingSafeEqual } from 'node:crypto';
import nodemailer from 'nodemailer';
import { EMAIL } from '../src/consts.js';
import {
  BUDGETS,
  LIMITS,
  MIN_FILL_MS,
  PROJECT_TYPES,
  TIMELINES,
  emailOk,
} from '../src/lib/inquiry.js';

/**
 * Emails intake form answers from Goran's own Gmail. Runs as a Vercel Function.
 *
 *   GET  hands out a signed, timestamped token when the form opens
 *   POST checks the answers and sends the email
 *
 * Needs SMTP_USER (the Gmail address) and SMTP_PASS (a Google app password) in
 * the Vercel project settings. SMTP_USER also gets a copy.
 *
 * Every refusal is an error, never a fake success: the form then offers the
 * visitor a prefilled email, so a real person caught by a check can still write.
 */

const MAX_BODY = 20_000;
const MAX_AGE_MS = 24 * 60 * 60 * 1000;
const MAX_PER_HOUR = 5;
const HOUR_MS = 60 * 60 * 1000;

const json = (status: number, body: object) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

// The signing key is stretched from the password, so there is one secret to
// set up and a token gives nothing away about it.
let key: Buffer | undefined;
const sign = (issued: string) => {
  key ??= scryptSync(process.env.SMTP_PASS!, 'intake-form-token', 32);
  return createHmac('sha256', key).update(issued).digest('hex');
};

const tokenOk = (token: unknown) => {
  if (typeof token !== 'string') return false;
  const [issued = '', signature = ''] = token.split('.');
  const expected = Buffer.from(sign(issued));
  const given = Buffer.from(signature);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return false;
  const age = Date.now() - Number(issued);
  return age >= MIN_FILL_MS && age <= MAX_AGE_MS;
};

// Kept in memory, so each running copy of the function counts on its own. It
// slows a flood down; it is not an exact limit.
const recent = new Map<string, number[]>();
const tooMany = (ip: string) => {
  const now = Date.now();
  if (recent.size > 1000) recent.clear();
  const times = (recent.get(ip) ?? []).filter((t) => now - t < HOUR_MS);
  if (times.length >= MAX_PER_HOUR) return true;
  recent.set(ip, [...times, now]);
  return false;
};

const fromThisSite = (request: Request) => {
  try {
    return new URL(request.headers.get('origin') ?? '').host === request.headers.get('host');
  } catch {
    return false;
  }
};

const escapeHtml = (v: string) =>
  v.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const configured = () => Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);

export function GET() {
  if (!configured()) return json(503, { error: 'Email is not set up' });
  const issued = String(Date.now());
  return json(200, { token: `${issued}.${sign(issued)}` });
}

export async function POST(request: Request) {
  if (!configured()) return json(503, { error: 'Email is not set up' });
  if (!fromThisSite(request)) return json(403, { error: 'Wrong origin' });

  const raw = await request.text();
  if (raw.length > MAX_BODY) return json(413, { error: 'Too long' });
  let body: Record<string, unknown>;
  try {
    body = Object(JSON.parse(raw));
  } catch {
    return json(400, { error: 'Not JSON' });
  }

  // `website` is the hidden field: people never see it, bots fill it in
  if (body.website || !tokenOk(body.token)) return json(400, { error: 'Refused' });

  const text = (field: string) => String(body[field] ?? '').trim();
  const line = (field: string) => text(field).replace(/\s+/g, ' ');
  const projectType = text('projectType');
  const budget = text('budget');
  const timeline = text('timeline');
  const name = line('name');
  const company = line('company');
  const email = text('email');
  const details = text('details');

  const valid =
    PROJECT_TYPES.includes(projectType) &&
    BUDGETS.includes(budget) &&
    TIMELINES.includes(timeline) &&
    name.length > 1 &&
    name.length <= LIMITS.name &&
    company.length <= LIMITS.company &&
    emailOk(email) &&
    email.length <= LIMITS.email &&
    details.length <= LIMITS.details;
  if (!valid) return json(400, { error: 'Check the answers' });

  const ip = request.headers.get('x-real-ip') ?? 'unknown';
  if (tooMany(ip)) return json(429, { error: 'Too many messages' });

  // Link-heavy messages are labelled, not dropped: a real brief can have links.
  const links = `${name} ${company} ${details}`.match(/https?:\/\//gi)?.length ?? 0;
  const label = links > 3 ? '[Possible spam] ' : '';

  const rows = [
    ['Project type', projectType],
    ['Budget', budget],
    ['Timeline', timeline],
    ['Name', name],
    ['Company', company],
    ['Email', email],
    ['Details', details],
  ].filter(([, value]) => value);

  try {
    await nodemailer
      .createTransport({
        host: 'smtp.gmail.com',
        port: 465,
        secure: true,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
        connectionTimeout: 8000,
        greetingTimeout: 8000,
        socketTimeout: 8000,
      })
      .sendMail({
        from: { name: 'babarogic.com', address: process.env.SMTP_USER! },
        to: EMAIL,
        cc: process.env.SMTP_USER,
        replyTo: { name, address: email },
        subject: `${label}New project inquiry: ${projectType} (${budget})`,
        text: rows.map(([title, value]) => `${title}: ${value}`).join('\n'),
        html: `<table cellpadding="8" style="font:15px/1.5 sans-serif;border-collapse:collapse">${rows
          .map(
            ([title, value]) =>
              `<tr><td valign="top" style="color:#6b6b6b">${title}</td><td style="white-space:pre-wrap">${escapeHtml(value)}</td></tr>`,
          )
          .join('')}</table>`,
      });
  } catch (error) {
    // the code only: the full error can carry the visitor's details
    console.error('Inquiry email failed', (error as { code?: string }).code);
    return json(502, { error: 'Not sent' });
  }
  return json(200, { ok: true });
}
