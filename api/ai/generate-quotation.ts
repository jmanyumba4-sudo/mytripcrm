// Vercel Serverless Function fallback for POST /api/ai/generate-quotation
// Uses GEMINI_API_KEY configured in Vercel Project Environment Variables.

interface IncomingReq {
  method?: string;
  body?: unknown;
}

interface OutgoingRes {
  status: (code: number) => OutgoingRes;
  json: (data: unknown) => void;
}

function cleanStr(val: unknown, maxLen: number): string {
  return String(val ?? '').trim().slice(0, maxLen);
}

export default async function handler(req: IncomingReq, res: OutgoingRes) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    return res.status(503).json({
      error: 'GEMINI_API_KEY is not configured in Vercel environment variables.',
      missingGeminiKey: true,
    });
  }

  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
  const destinations = Array.isArray(body.destinations)
    ? body.destinations.map((d) => cleanStr(d, 100)).filter(Boolean)
    : [];

  if (destinations.length === 0) {
    return res.status(400).json({ error: 'Please select at least one destination first.' });
  }

  const days = Math.min(30, Math.max(1, Number(body.days || 5)));
  const nights = Math.min(29, Math.max(0, Number(body.nights ?? days - 1)));
  const selectedSightseeing =
    body.selectedSightseeing && typeof body.selectedSightseeing === 'object'
      ? (body.selectedSightseeing as Record<string, string[]>)
      : {};

  const sightseeingLines = destinations
    .map((dest) => {
      const spots = Array.isArray(selectedSightseeing[dest])
        ? selectedSightseeing[dest].map((s) => cleanStr(s, 120)).filter(Boolean)
        : [];
      return spots.length > 0 ? `${dest}: ${spots.join(', ')}` : '';
    })
    .filter(Boolean)
    .join(' | ');

  const prompt = `You are a senior Indian travel agency tour planner writing a polished quotation for "${cleanStr(body.agencyName, 120) || 'mytripcrm'}".
Create a realistic, practical, client-ready tour package itinerary in strict JSON ONLY.

Trip Parameters:
- Client Name: ${cleanStr(body.clientName, 120) || 'Valued Guest'}
- Destinations: ${destinations.join(', ')}
- Selected Sightseeing Spots: ${sightseeingLines || 'Standard popular highlights per destination'}
- Duration: ${nights} Nights / ${days} Days (${cleanStr(body.startDate, 20) || 'TBD'} to ${cleanStr(body.endDate, 20) || 'TBD'})
- Travellers: ${Math.max(1, Number(body.adults || 2))} Adults, ${Math.max(0, Number(body.children || 0))} Children
- Trip Style: ${cleanStr(body.tripStyle, 80) || 'Family & Sightseeing'}
- Meal Plan: ${cleanStr(body.mealPlan, 40) || 'MAP (Breakfast & Dinner)'}
- Pickup: ${cleanStr(body.pickupLocation, 140) || 'Airport / Railway Station'}
- Drop: ${cleanStr(body.dropLocation, 140) || 'Airport / Railway Station'}
- Hotels Planned: ${cleanStr(body.hotelsSummary, 300) || 'Standard / Deluxe Hotels'}
- Vehicle Planned: ${cleanStr(body.vehiclesSummary, 300) || 'Private Cab'}
- Client Notes / Preferences: ${cleanStr(body.specialRequirements, 500) || 'None'}

Return ONLY valid JSON with this exact schema:
{
  "itinerary": [
    {
      "dayNumber": 1,
      "dateLabel": "Day 1",
      "title": "Short punchy day heading",
      "location": "Main city/stop for the day",
      "description": "2-3 crisp sentences covering arrival/transfers, scenic highlights, and hotel check-in/overnight stay.",
      "activities": ["Activity 1", "Activity 2", "Activity 3"],
      "seasonalNote": "Practical travel/weather/permit tip for Indian travellers (or empty string)"
    }
  ],
  "inclusions": "Bullet-free multi-line string (5-6 clear inclusions tailored to these destinations & hotels/cabs)",
  "exclusions": "Bullet-free multi-line string (5-6 clear exclusions like airfare/train, personal expenses, optional permits)",
  "whatsappPitch": "Friendly 4-5 line WhatsApp message summarizing the trip highlights without inventing prices."
}

Rules:
- Generate EXACTLY ${days} items inside "itinerary", numbered 1 through ${days}.
- Write in VERY SIMPLE, clear, everyday English so customers can easily read and understand every day's plan.
- Clearly mention EVERY pickup, city-to-city transfer, and final drop with approximate travel time in hours/km (e.g., "Darjeeling to Kalimpong — approx. 2 to 2.5 hours drive").
- Prioritize the exact Selected Sightseeing Spots listed above.
- Mention the Meal Plan (${cleanStr(body.mealPlan, 40) || 'MAP'}) accurately in inclusions & WhatsApp pitch.
- Do NOT invent rupee package prices.`;

  const models = ['gemini-2.5-flash', 'gemini-2.0-flash'];
  let lastError = 'Gemini API request failed.';

  for (const model of models) {
    try {
      const apiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-goog-api-key': apiKey,
          },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.6,
              responseMimeType: 'application/json',
            },
          }),
        }
      );

      if (apiRes.ok) {
        const json = (await apiRes.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text || '';
        if (rawText) {
          const cleanedJson = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
          const parsed = JSON.parse(cleanedJson) as {
            itinerary?: Array<Record<string, unknown>>;
            inclusions?: string;
            exclusions?: string;
            whatsappPitch?: string;
          };
          const itinerary = Array.isArray(parsed.itinerary)
            ? parsed.itinerary.slice(0, days).map((d, idx) => ({
                dayNumber: idx + 1,
                dateLabel: cleanStr(d.dateLabel, 40) || `Day ${idx + 1}`,
                title: cleanStr(d.title, 160) || `Day ${idx + 1} Tour`,
                location: cleanStr(d.location, 100) || destinations[0],
                description: cleanStr(d.description, 1000),
                activities: Array.isArray(d.activities)
                  ? d.activities.map((a) => cleanStr(a, 140)).filter(Boolean).slice(0, 6)
                  : [],
                seasonalNote: cleanStr(d.seasonalNote, 240),
              }))
            : [];
          return res.status(200).json({
            itinerary,
            inclusions: cleanStr(parsed.inclusions, 2000),
            exclusions: cleanStr(parsed.exclusions, 2000),
            whatsappPitch: cleanStr(parsed.whatsappPitch, 1000),
            modelUsed: model,
          });
        }
      } else {
        const errBody = await apiRes.text().catch(() => '');
        lastError = `Gemini (${model}) returned ${apiRes.status}: ${errBody.slice(0, 200)}`;
        if (apiRes.status !== 404 && apiRes.status !== 400) break;
      }
    } catch (e) {
      lastError = e instanceof Error ? e.message : 'Gemini request error';
    }
  }

  return res.status(502).json({ error: lastError });
}
