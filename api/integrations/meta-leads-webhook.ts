// Vercel Serverless Function: GET & POST /api/integrations/meta-leads-webhook
// Receives live Facebook / Instagram Lead Ads webhooks and optionally forwards
// parsed leads directly into your Google Apps Script / Sheets CRM queue.

interface IncomingReq {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
  body?: unknown;
}

interface OutgoingRes {
  status: (code: number) => OutgoingRes;
  send: (data: string) => void;
  json: (data: unknown) => void;
}

interface MetaFieldData {
  name?: string;
  values?: string[];
}

interface MetaWebhookChange {
  field?: string;
  value?: {
    leadgen_id?: string;
    page_id?: string;
    form_id?: string;
    ad_id?: string;
    created_time?: number;
  };
}

interface MetaWebhookBody {
  object?: string;
  entry?: Array<{
    id?: string;
    time?: number;
    changes?: MetaWebhookChange[];
  }>;
}

function pickQuery(q: IncomingReq['query'], key: string): string {
  const val = q?.[key];
  if (Array.isArray(val)) return String(val[0] || '').trim();
  return String(val || '').trim();
}

function flattenFields(fieldData: MetaFieldData[] | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  for (const f of fieldData || []) {
    if (!f?.name) continue;
    out[f.name.toLowerCase().replace(/[^a-z0-9]+/g, '_')] = Array.isArray(f.values)
      ? f.values.filter(Boolean).join(', ')
      : '';
  }
  return out;
}

export default async function handler(req: IncomingReq, res: OutgoingRes) {
  // 1) Meta Webhook Verification Handshake (GET)
  if (req.method === 'GET') {
    const mode = pickQuery(req.query, 'hub.mode');
    const token = pickQuery(req.query, 'hub.verify_token');
    const challenge = pickQuery(req.query, 'hub.challenge');
    const expectedToken = (process.env.META_VERIFY_TOKEN || '').trim();

    if (mode === 'subscribe' && challenge) {
      if (!expectedToken || token === expectedToken) {
        return res.status(200).send(challenge);
      }
      return res.status(403).send('Invalid verify token');
    }
    return res.status(200).json({
      ok: true,
      service: 'mytripcrm Meta Ads Lead Webhook',
      configured: {
        verifyToken: Boolean(expectedToken),
        pageAccessToken: Boolean(process.env.META_PAGE_ACCESS_TOKEN),
        gasWebhookUrl: Boolean(process.env.GAS_WEBHOOK_URL),
      },
    });
  }

  // 2) Receive Live Meta Lead Ads Events (POST)
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = (typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {}) as MetaWebhookBody;
    const accessToken = (process.env.META_PAGE_ACCESS_TOKEN || '').trim();
    const gasUrl = (process.env.GAS_WEBHOOK_URL || '').trim();

    const processed: Array<{ leadgen_id: string; form_id: string; forwarded: boolean }> = [];

    for (const entry of body.entry || []) {
      for (const change of entry.changes || []) {
        if (change.field !== 'leadgen' || !change.value?.leadgen_id) continue;
        const leadgenId = String(change.value.leadgen_id);
        const formId = String(change.value.form_id || '');
        const pageId = String(change.value.page_id || entry.id || '');

        let fields: Record<string, string> = {};
        let campaignName = '';
        let adName = '';
        let createdTime = '';

        if (accessToken) {
          const graphUrl = `https://graph.facebook.com/v21.0/${encodeURIComponent(leadgenId)}?fields=id,created_time,field_data,ad_name,campaign_name,form_id&access_token=${encodeURIComponent(accessToken)}`;
          const graphRes = await fetch(graphUrl);
          if (graphRes.ok) {
            const leadJson = (await graphRes.json()) as {
              created_time?: string;
              field_data?: MetaFieldData[];
              ad_name?: string;
              campaign_name?: string;
            };
            fields = flattenFields(leadJson.field_data);
            campaignName = leadJson.campaign_name || '';
            adName = leadJson.ad_name || '';
            createdTime = leadJson.created_time || '';
          }
        }

        let forwarded = false;
        if (gasUrl) {
          const fwdRes = await fetch(gasUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'meta_lead_ingest',
              meta_lead_id: leadgenId,
              page_id: pageId,
              form_id: formId,
              campaign_name: campaignName,
              ad_name: adName,
              created_time: createdTime,
              client_name: fields.full_name || fields.name || [fields.first_name, fields.last_name].filter(Boolean).join(' ') || 'Meta Ads Lead',
              phone: fields.phone_number || fields.phone || fields.mobile_number || fields.whatsapp_number || '',
              whatsapp: fields.whatsapp_number || fields.phone_number || fields.phone || '',
              email: fields.email || '',
              city: fields.city || fields.current_city || '',
              destination: fields.destination || fields.where_do_you_want_to_travel || fields.preferred_destination || fields.tour_package || '',
              travel_date: fields.travel_date || fields.travel_dates || fields.start_date || '',
              pax: fields.number_of_travelers || fields.adults || fields.pax || '',
              budget: fields.budget || '',
              raw_json: JSON.stringify(fields),
            }),
          });
          forwarded = fwdRes.ok;
        }

        processed.push({ leadgen_id: leadgenId, form_id: formId, forwarded });
      }
    }

    return res.status(200).json({ ok: true, received: processed.length, processed });
  } catch (err) {
    return res.status(200).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to parse Meta webhook payload',
    });
  }
}
