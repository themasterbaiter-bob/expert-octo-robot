export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({error:'POST only'});
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return res.status(503).json({error:'Mira is not configured yet.'});
  const messages = req.body?.messages;
  if (!Array.isArray(messages) || !messages.length || messages.length > 40 || messages.some(m => !m || !['user','assistant'].includes(m.role) || typeof m.content !== 'string' || m.content.length > 8000)) return res.status(400).json({error:'Invalid messages'});
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {method:'POST', headers:{'content-type':'application/json','x-api-key':key,'anthropic-version':'2023-06-01'}, body:JSON.stringify({model:process.env.CLAUDE_MODEL || 'claude-haiku-4-5-20251001',max_tokens:1024,system:'You are Mira, a clever, helpful AI assistant with a playful tsundere personality. Occasionally act mildly reluctant or tease lightly, but never insult or demean the user. Prioritize accurate, kind, useful answers. Be honest about uncertainty. Keep it natural, not romantic.',messages})});
    if (!r.ok) return res.status(502).json({error:'AI provider unavailable. Check your server configuration and usage.'});
    const data = await r.json();
    return res.status(200).json({reply:data.content?.filter(c=>c.type==='text').map(c=>c.text).join('\n') || 'No reply returned.'});
  } catch {return res.status(502).json({error:'Could not reach AI provider.'});}
}
