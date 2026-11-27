import {
  buildApplePayPaymentRequest,
  buildGooglePayPaymentDataRequest,
  getApplePaySessionConstructor,
  getGooglePayClient,
  isGooglePayReady,
  loadGooglePayScript,
} from '@/data/sumupWallets'
import { supabase } from '@/services/supabase'
import { useCallback, useEffect, useRef, useState } from 'react'

interface ProcessWalletResponse {
  status?: string
  error?: string
  next_step?: { url?: string } | null
}

interface WalletProps {
  checkoutId: string
  amountCents: number
  merchantCode: string
  onSuccess: () => void
  onError: (message: string) => void
}

const GOOGLE_PAY_MERCHANT_NAME = 'Christengemeinde Immanuel e.V.'

const isGooglePayCancellation = (err: unknown) => {
  if (typeof err !== 'object' || err === null) return false
  return (err as { statusCode?: string }).statusCode === 'CANCELED'
}

const MenuWalletButtons = ({
  checkoutId,
  amountCents,
  merchantCode,
  onSuccess,
  onError,
}: WalletProps) => {
  const [googlePayReady, setGooglePayReady] = useState(false)
  const [applePayReady, setApplePayReady] = useState(false)
  const [processing, setProcessing] = useState(false)
  const googlePayButtonRef = useRef<HTMLDivElement>(null)
  const processingRef = useRef(false)
  const propsRef = useRef({
    checkoutId,
    amountCents,
    merchantCode,
    onSuccess,
    onError,
  })

  useEffect(() => {
    propsRef.current = {
      checkoutId,
      amountCents,
      merchantCode,
      onSuccess,
      onError,
    }
  })

  useEffect(() => {
    let cancelled = false

    const init = async () => {
      const googlePayMerchantId = import.meta.env
        .VITE_GOOGLE_PAY_MERCHANT_ID as string | undefined

      if (googlePayMerchantId) {
        try {
          await loadGooglePayScript()
          const ready = await isGooglePayReady(merchantCode)
          if (!cancelled) setGooglePayReady(ready)
        } catch {
          if (!cancelled) setGooglePayReady(false)
        }
      }

      if (!cancelled) setApplePayReady(getApplePaySessionConstructor() !== null)
    }

    void init()

    return () => {
      cancelled = true
    }
  }, [merchantCode])

  const processWalletPayment = useCallback(
    async (paymentType: 'google_pay' | 'apple_pay', walletPayload: unknown) => {
      const { checkoutId, onSuccess } = propsRef.current

      const { data, error } =
        await supabase.functions.invoke<ProcessWalletResponse>(
          'sumup-process-wallet-checkout',
          {
            body: {
              action: 'process',
              checkout_id: checkoutId,
              payment_type: paymentType,
              wallet_payload: walletPayload,
            },
          },
        )

      if (error || data?.error) {
        throw new Error(data?.error ?? 'Wallet-Zahlung fehlgeschlagen')
      }

      if (data?.next_step?.url) {
        window.location.assign(data.next_step.url)
        return
      }

      if (data?.status !== 'PAID') {
        throw new Error(
          `Zahlung nicht bestätigt (${data?.status ?? 'UNKNOWN'})`,
        )
      }

      onSuccess()
    },
    [],
  )

  const startGooglePay = useCallback(async () => {
    if (processingRef.current) return
    processingRef.current = true
    setProcessing(true)

    try {
      const { amountCents, merchantCode } = propsRef.current
      const merchantId = import.meta.env.VITE_GOOGLE_PAY_MERCHANT_ID as
        | string
        | undefined

      if (!merchantId) {
        throw new Error('Google Pay ist nicht konfiguriert')
      }

      const client = getGooglePayClient()
      const paymentData = await client.loadPaymentData(
        buildGooglePayPaymentDataRequest({
          merchantId,
          merchantName: GOOGLE_PAY_MERCHANT_NAME,
          merchantCode,
          amountCents,
        }),
      )

      await processWalletPayment('google_pay', paymentData)
    } catch (err) {
      if (!isGooglePayCancellation(err)) {
        propsRef.current.onError(
          err instanceof Error
            ? err.message
            : 'Google Pay Zahlung fehlgeschlagen',
        )
      }
    } finally {
      processingRef.current = false
      setProcessing(false)
    }
  }, [processWalletPayment])

  const startApplePay = useCallback(() => {
    if (processingRef.current) return

    const ApplePaySession = getApplePaySessionConstructor()
    if (!ApplePaySession) {
      propsRef.current.onError('Apple Pay ist auf diesem Gerät nicht verfügbar')
      return
    }

    const { checkoutId, amountCents } = propsRef.current
    const session = new ApplePaySession(
      3,
      buildApplePayPaymentRequest({ amountCents }),
    )

    processingRef.current = true
    setProcessing(true)

    session.onvalidatemerchant = async (event) => {
      try {
        const { data, error } = await supabase.functions.invoke<{
          error?: string
        }>('sumup-process-wallet-checkout', {
          body: {
            action: 'apple-pay-session',
            checkout_id: checkoutId,
            validation_url: event.validationURL,
            domain: window.location.hostname,
          },
        })

        if (error || data?.error) {
          throw new Error(data?.error ?? 'Apple Pay Validierung fehlgeschlagen')
        }

        if (!data) {
          throw new Error('Apple Pay Validierung fehlgeschlagen')
        }

        session.completeMerchantValidation(data)
      } catch (err) {
        session.abort()
        processingRef.current = false
        setProcessing(false)
        propsRef.current.onError(
          err instanceof Error
            ? err.message
            : 'Apple Pay Validierung fehlgeschlagen',
        )
      }
    }

    session.onpaymentauthorized = async (event) => {
      try {
        await processWalletPayment('apple_pay', event.payment)
        session.completePayment(ApplePaySession.STATUS_SUCCESS)
      } catch (err) {
        session.completePayment(ApplePaySession.STATUS_FAILURE)
        processingRef.current = false
        setProcessing(false)
        propsRef.current.onError(
          err instanceof Error
            ? err.message
            : 'Apple Pay Zahlung fehlgeschlagen',
        )
      }
    }

    session.oncancel = () => {
      processingRef.current = false
      setProcessing(false)
    }

    session.begin()
  }, [processWalletPayment])

  useEffect(() => {
    if (!googlePayReady || !googlePayButtonRef.current) return

    const client = getGooglePayClient()
    const button = client.createButton({
      onClick: () => {
        void startGooglePay()
      },
      buttonType: 'buy',
      buttonColor: 'default',
      buttonLocale: 'de',
      buttonSizeMode: 'fill',
    })

    const container = googlePayButtonRef.current
    container.innerHTML = ''
    container.appendChild(button)

    return () => {
      container.innerHTML = ''
    }
  }, [googlePayReady, startGooglePay])

  if (!googlePayReady && !applePayReady) return null

  return (
    <div className="flex flex-col gap-3">
      <p className="text-muted-foreground text-center text-xs font-medium uppercase tracking-wide">
        Schnell bezahlen
      </p>
      <div className="flex flex-col gap-2">
        {googlePayReady && (
          <div ref={googlePayButtonRef} className="min-h-11" />
        )}
        {applePayReady && (
          <button
            type="button"
            onClick={() => {
              void startApplePay()
            }}
            disabled={processing}
            aria-label="Mit Apple Pay zahlen"
            className="apple-pay-button"
          />
        )}
      </div>
      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-background text-muted-foreground px-2">
            oder mit Karte zahlen
          </span>
        </div>
      </div>
    </div>
  )
}

export default MenuWalletButtons
