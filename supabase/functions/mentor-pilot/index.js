const scenarios = {
  ride: "a passenger checking a ride destination",
  house: "a person introducing herself in a new community",
  ward: "a new nurse greeting a fictional patient or coworker and asking for directions",
  review: "a newcomer introducing herself and asking someone to repeat",
  time: "a fictional coworker confirming a time",
  shop: "a customer confirming a price",
  help: "a newcomer asking for help and repetition",
};

const headers = {
  "Access-Control-Allow-Origin": "https://englishadventureub.netlify.app",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
  "Content-Type": "application/json",
};
const result = (value, status = 200) => new Response(JSON.stringify(value), { status, headers });
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const fields = ["line", "translation", "exercise"];

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (request.method !== "POST") return result({ error: "method" }, 405);
  const authorization = request.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return result({ error: "auth" }, 401);

  try {
    const { enrollment, topic } = await request.json();
    if (typeof enrollment !== "string" || !uuid.test(enrollment) || typeof topic !== "string" || !Object.hasOwn(scenarios, topic)) {
      return result({ error: "input" }, 400);
    }

    const origin = Deno.env.get("SUPABASE_URL");
    const anon = Deno.env.get("SUPABASE_ANON_KEY");
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const gemini = Deno.env.get("GEMINI_API_KEY");
    if (!origin || !anon || !service || !gemini) return result({ error: "configuration" }, 503);
    const authHeaders = { apikey: anon, Authorization: authorization };
    const me = await fetch(origin + "/auth/v1/user", { headers: authHeaders, signal: AbortSignal.timeout(5000) });
    if (!me.ok) return result({ error: "auth" }, 401);
    const user = await me.json();
    if (typeof user.id !== "string" || !uuid.test(user.id)) return result({ error: "auth" }, 401);
    const permitted = await fetch(origin + "/rest/v1/personal_track_enrollments?select=id&id=eq." +
      enrollment + "&student_id=eq." + user.id + "&active=eq.true", { headers: authHeaders, signal: AbortSignal.timeout(5000) });
    if (!permitted.ok) return result({ error: "access_check" }, 503);
    if (!(await permitted.json()).length) return result({ error: "access" }, 403);

    const quota = await fetch(origin + "/rest/v1/rpc/personal_track_take_call", {
      method: "POST",
      headers: { apikey: service, Authorization: "Bearer " + service, "Content-Type": "application/json" },
      body: JSON.stringify({ p_enrollment: enrollment, p_student: user.id }),
      signal: AbortSignal.timeout(5000),
    });
    if (!quota.ok) return result({ error: "quota_check" }, 503);
    if (await quota.json() !== true) return result({ error: "limit" }, 429);

    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent", {
      method: "POST",
      headers: { "x-goog-api-key": gemini, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(14000),
      body: JSON.stringify({
        contents: [{ parts: [{ text: "Create one pre-A1 English practice turn for " + scenarios[topic] +
          ". Use only fictional details. Teach language, no clinical advice. Return a short line in English, its translation in Brazilian Portuguese, and one short instruction in Brazilian Portuguese asking the learner to reply in English." }] }],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: { type: "OBJECT", required: fields, properties: Object.fromEntries(fields.map(field => [field, { type: "STRING" }])) },
          maxOutputTokens: 600,
        },
      }),
    });
    if (!response.ok) return result({ error: response.status === 429 ? "limit" : "model" }, response.status === 429 ? 429 : 503);
    const data = await response.json();
    const candidate = JSON.parse(data.candidates?.[0]?.content?.parts?.filter((part) => !part.thought).map((part) => part.text).join("") ?? "");
    if (!candidate || !fields.every(field => typeof candidate[field] === "string" && candidate[field].trim().length > 0 && candidate[field].length <= 400)) {
      return result({ error: "model_response" }, 503);
    }
    return result({ practice: Object.fromEntries(fields.map(field => [field, candidate[field].trim()])) });
  } catch {
    return result({ error: "unavailable" }, 503);
  }
});
