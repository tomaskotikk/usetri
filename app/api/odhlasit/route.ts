import { createAdminClient } from '@/utils/supabase/admin'
import { verifyUnsubscribe } from '@/lib/email/unsubscribe'

/** Turns off "new offer" e-mails for the user in the signed link. */
async function unsubscribe(url: URL) {
  const userId = url.searchParams.get('u') ?? ''
  const token = url.searchParams.get('t') ?? ''
  if (!verifyUnsubscribe(userId, token)) return false
  const admin = createAdminClient()
  if (!admin) return false
  const { error } = await admin.from('profiles').update({ notify_offers: false }).eq('id', userId)
  return !error
}

function page(ok: boolean) {
  const title = ok ? 'Odhlášeno' : 'Odkaz nefunguje'
  const text = ok
    ? 'Upozornění na nové nabídky ti už chodit nebudou. Důležité e-maily k účtu ti dál přijdou.'
    : 'Tenhle odkaz je neplatný nebo vypršel. Napiš nám na podpora@usetri.app a odhlásíme tě ručně.'
  return new Response(
    `<!doctype html><html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} — Ušetři</title></head>
<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#f7f9fc;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
<div style="max-width:440px;margin:24px;padding:36px;background:#fff;border:1px solid #e3e8f2;border-radius:20px;">
<p style="margin:0;font-size:22px;font-weight:800;letter-spacing:-0.04em;color:#050b1a;">Ušetři<span style="color:#00d99a;">.</span></p>
<h1 style="margin:24px 0 0;font-size:24px;color:#050b1a;">${title}</h1>
<p style="margin:12px 0 0;font-size:16px;line-height:1.6;color:#5b6478;">${text}</p>
<a href="/" style="display:inline-block;margin-top:24px;background:#00d99a;color:#00251a;font-weight:700;text-decoration:none;padding:12px 22px;border-radius:12px;">Zpět na Ušetři</a>
</div></body></html>`,
    { status: ok ? 200 : 400, headers: { 'Content-Type': 'text/html; charset=utf-8' } },
  )
}

export async function GET(request: Request) {
  return page(await unsubscribe(new URL(request.url)))
}

/** One-click unsubscribe (RFC 8058): mail clients POST to the same link. */
export async function POST(request: Request) {
  const ok = await unsubscribe(new URL(request.url))
  return new Response(null, { status: ok ? 200 : 400 })
}
