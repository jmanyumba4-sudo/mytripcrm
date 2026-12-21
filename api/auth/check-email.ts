// Vercel Serverless Function: POST /api/auth/check-email
// Zero-API-key real-time check blocking temporary/disposable/rotated email domains.

interface IncomingReq {
  method?: string;
  body?: unknown;
}

interface OutgoingRes {
  status: (code: number) => OutgoingRes;
  json: (data: unknown) => void;
}

const TRUSTED_MAJOR_PROVIDERS = new Set([
  'gmail.com',
  'googlemail.com',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'yahoo.com',
  'yahoo.co.in',
  'icloud.com',
  'zoho.com',
  'zoho.in',
  'proton.me',
  'protonmail.com',
  'rediffmail.com',
]);

const PLUS_ALIAS_FREE_PROVIDERS = new Set([
  'gmail.com',
  'googlemail.com',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'yahoo.com',
  'yahoo.co.in',
  'icloud.com',
  'proton.me',
  'protonmail.com',
]);

const STATIC_DISPOSABLE_DOMAINS = new Set([
  '10minutemail.com',
  '10minutemail.net',
  '10minutemail.org',
  '10minmail.com',
  '1secmail.com',
  '1secmail.net',
  '1secmail.org',
  '20minutemail.com',
  '33mail.com',
  'addy.io',
  'anonaddy.com',
  'burnermail.io',
  'celebgp.com',
  'crazymailing.com',
  'discard.email',
  'discardmail.com',
  'disposablemail.com',
  'dispostable.com',
  'dropmail.me',
  'duck.com',
  'emailfake.com',
  'emailondeck.com',
  'example.com',
  'example.net',
  'example.org',
  'fakeinbox.com',
  'fakemailgenerator.com',
  'fakermail.com',
  'generator.email',
  'getnada.com',
  'grr.la',
  'guerrillamail.com',
  'guerrillamail.net',
  'guerrillamail.org',
  'harakirimail.com',
  'inboxes.com',
  'inboxkitten.com',
  'invalid.com',
  'linshiyou.com',
  'mail-temp.com',
  'mail.gw',
  'mail.tm',
  'mail7.io',
  'mailcatch.com',
  'maildrop.cc',
  'mailgen.club',
  'mailinator.com',
  'mailnesia.com',
  'mailpoof.com',
  'mailsac.com',
  'minuteinbox.com',
  'moakt.com',
  'mohmal.com',
  'mozmail.com',
  'mytemp.email',
  'nada.email',
  'privaterelay.appleid.com',
  'relay.firefox.com',
  'sharklasers.com',
  'simplelogin.co',
  'simplelogin.com',
  'slmail.me',
  'smailpro.com',
  'snapmail.cc',
  'spam4.me',
  'temp-mail.io',
  'temp-mail.org',
  'temp-mail.ru',
  'temp-mailbox.com',
  'tempail.com',
  'tempemail.co',
  'tempemail.net',
  'tempinbox.com',
  'tempmail.com',
  'tempmail.dev',
  'tempmail.net',
  'tempmail.org',
  'tempmail.plus',
  'tempmailo.com',
  'tempmails.net',
  'tempr.email',
  'test.com',
  'throwawaymail.com',
  'tmail.ws',
  'tmailor.com',
  'tmpmail.net',
  'tmpmail.org',
  'trash-mail.com',
  'trashmail.com',
  'trashmail.me',
  'trashmail.net',
  'wegwerfmail.de',
  'yopmail.com',
  'yopmail.fr',
  'yopmail.net',
]);

function isLocalDisposable(email: string): boolean {
  const atIdx = email.lastIndexOf('@');
  if (atIdx === -1) return true;
  const localPart = email.slice(0, atIdx);
  const domain = email.slice(atIdx + 1);
  if (!localPart || !domain || domain.includes('..') || !domain.includes('.')) return true;
  if (/^\[?(\d{1,3}\.){3}\d{1,3}\]?$/.test(domain)) return true;
  const tld = domain.split('.').pop() || '';
  if (/^(test|local|invalid|localhost|onion|internal|example)$/.test(tld) || tld.length < 2) return true;
  if (localPart.includes('+') && PLUS_ALIAS_FREE_PROVIDERS.has(domain)) return true;
  if (STATIC_DISPOSABLE_DOMAINS.has(domain)) return true;
  return /(tempmail|temp-mail|10min|20min|1secmail|throwaway|disposable|guerrilla|trashmail|fakeinbox|fakemail|fakermail|emailfake|yopmail|mailinator|burnermail|tempinbox|minuteinbox|spambox|spam4|getnada|maildrop|mohmal|mailpoof|dropmail|tmail)/i.test(
    domain
  );
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 2500): Promise<Record<string, unknown> | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return (await res.json()) as Record<string, unknown>;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export default async function handler(req: IncomingReq, res: OutgoingRes) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  let rawBody: unknown = req.body;
  if (typeof rawBody === 'string') {
    try {
      rawBody = JSON.parse(rawBody);
    } catch {
      rawBody = {};
    }
  }
  const body = (rawBody && typeof rawBody === 'object' ? rawBody : {}) as Record<string, unknown>;
  const email = String(body.email ?? '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return res.status(400).json({ valid: false, error: 'Please enter a valid email address.' });
  }

  if (isLocalDisposable(email)) {
    return res.status(200).json({
      valid: false,
      disposable: true,
      error:
        'Temporary, disposable, or +alias email addresses are not allowed. Please use your original Gmail or official business email.',
    });
  }

  const domain = email.slice(email.lastIndexOf('@') + 1);
  if (TRUSTED_MAJOR_PROVIDERS.has(domain)) {
    return res.status(200).json({ valid: true, disposable: false, trustedProvider: true });
  }

  const [debounceData, mailcheckData, kickboxData, dnsData] = await Promise.all([
    fetchJsonWithTimeout(`https://disposable.debounce.io/?email=${encodeURIComponent(email)}`),
    fetchJsonWithTimeout(`https://api.mailcheck.ai/domain/${encodeURIComponent(domain)}`),
    fetchJsonWithTimeout(`https://open.kickbox.com/v1/disposable/${encodeURIComponent(domain)}`),
    fetchJsonWithTimeout(`https://dns.google/resolve?name=${encodeURIComponent(domain)}&type=MX`),
  ]);

  const debounceFlag =
    debounceData?.disposable === true || String(debounceData?.disposable).toLowerCase() === 'true';
  const mailcheckFlag =
    mailcheckData?.disposable === true ||
    mailcheckData?.relay_domain === true ||
    mailcheckData?.spam === true;
  const mailcheckNoMx = mailcheckData?.mx === false;
  const kickboxFlag = kickboxData?.disposable === true;

  if (debounceFlag || mailcheckFlag || kickboxFlag) {
    return res.status(200).json({
      valid: false,
      disposable: true,
      error: `Temporary or disposable domain "${domain}" is blocked. Please use your original Gmail or genuine agency email.`,
    });
  }

  const answers = Array.isArray(dnsData?.Answer) ? (dnsData.Answer as Array<{ data?: string }>) : [];
  const hasRealMx = answers.some((rec) => {
    const mx = String(rec?.data || '').trim();
    return mx.length > 0 && mx !== '0 .';
  });

  if (dnsData && (dnsData.Status === 3 || dnsData.Status !== 0 || !hasRealMx)) {
    return res.status(200).json({
      valid: false,
      disposable: false,
      error: `The email domain "${domain}" cannot receive real emails. Please use your original Gmail or working business email.`,
    });
  }

  if (mailcheckNoMx) {
    return res.status(200).json({
      valid: false,
      disposable: false,
      error: `The email domain "${domain}" has no valid mail server.`,
    });
  }

  return res.status(200).json({ valid: true, disposable: false });
}
