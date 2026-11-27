const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
}

type WalletPaymentType = 'google_pay' | 'apple_pay'

type RequestBody =
  | {
      action: 'process'
      checkout_id: string
      payment_type: WalletPaymentType
      wallet_payload: unknown
    }
  | {
      action: 'apple-pay-session'
      checkout_id: string
      validation_url: string
      domain: string
    }

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  // Public endpoint — no auth required (menu page customers)
  const body = (await req.json()) as RequestBody
  const SUMUP_API_KEY = Deno.env.get('SUMUP_API_KEY') ?? ''

  if (!SUMUP_API_KEY) {
    return jsonResponse({ error: 'SumUp API-Key fehlt' }, 500)
  }

  if (body.action === 'apple-pay-session') {
    const { checkout_id, validation_url, domain } = body

    if (!checkout_id || !validation_url || !domain) {
      return jsonResponse({ error: 'Fehlende Pflichtfelder' }, 400)
    }

    const sessionResponse = await fetch(
      `https://api.sumup.com/v0.1/checkouts/${encodeURIComponent(checkout_id)}/apple-pay-session`,
      {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${SUMUP_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          target: validation_url,
          context: domain,
        }),
      },
    )

    const sessionBody = await sessionResponse.json()

    if (!sessionResponse.ok) {
      return jsonResponse(
        { error: 'Apple-Pay-Session fehlgeschlagen', details: sessionBody },
        502,
      )
    }

    return jsonResponse(sessionBody)
  }

  if (body.action !== 'process') {
    return jsonResponse({ error: 'Unbekannte Aktion' }, 400)
  }

  const { checkout_id, payment_type, wallet_payload } = body

  if (!checkout_id || !payment_type || !wallet_payload) {
    return jsonResponse({ error: 'Fehlende Pflichtfelder' }, 400)
  }

  if (payment_type !== 'google_pay' && payment_type !== 'apple_pay') {
    return jsonResponse({ error: 'Ungültige Zahlungsart' }, 400)
  }

  const processResponse = await fetch(
    `https://api.sumup.com/v0.1/checkouts/${encodeURIComponent(checkout_id)}`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${SUMUP_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        payment_type,
        [payment_type]: wallet_payload,
      }),
    },
  )

  const processBody = await processResponse.json()

  if (!processResponse.ok) {
    return jsonResponse(
      { error: 'Wallet-Zahlung fehlgeschlagen', details: processBody },
      502,
    )
  }

  const transaction = Array.isArray(processBody.transactions)
    ? processBody.transactions[0]
    : null

  return jsonResponse({
    status: processBody.status ?? 'UNKNOWN',
    transaction_code: transaction?.transaction_code ?? null,
    next_step: processBody.next_step ?? null,
  })
})
