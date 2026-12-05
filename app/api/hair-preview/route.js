import { handle, requirePremium, HttpError } from '@/lib/auth';

export const maxDuration = 300;

// AI hairstyle try-on via OpenAI image edits. Photo is sent to the provider
// for this one edit and is not stored by BP Glow.
export const POST = handle(async (req) => {
  await requirePremium();
  const b = await req.json();
  if (!b.consent) throw new HttpError(400, 'Please confirm you consent to AI editing of your photo.');
  if (!process.env.OPENAI_API_KEY) throw new HttpError(503, 'Hairstyle preview is not configured yet. Add OPENAI_API_KEY.');
  const m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(b.image || '');
  if (!m) throw new HttpError(400, 'Upload a JPEG, PNG or WebP photo.');
  const style = String(b.style || '').slice(0, 120);
  const form = new FormData();
  form.append('model', process.env.IMAGE_MODEL || 'gpt-image-1');
  form.append('image', new Blob([Buffer.from(m[2], 'base64')], { type: m[1] }), 'photo.' + m[1].split('/')[1]);
  form.append('prompt', `Change ONLY the hairstyle to: ${style}. Keep the same person, face, identity, skin tone, expression, lighting, clothing and background. Photorealistic, natural hair texture.`);
  form.append('size', '1024x1024');
  const res = await fetch('https://api.openai.com/v1/images/edits', { method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` }, body: form });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.data?.[0]?.b64_json) {
    console.error('image edit error', res.status, data?.error);
    throw new HttpError(502, 'Could not generate the preview right now. Try again.');
  }
  return Response.json({ image: `data:image/png;base64,${data.data[0].b64_json}` });
});
