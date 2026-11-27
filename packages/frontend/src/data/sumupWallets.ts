export interface GooglePayPaymentData {
  apiVersion: number
  apiVersionMinor: number
  paymentMethodData: {
    type: string
    description: string
    info: { cardNetwork: string; cardDetails: string }
    tokenizationData: { type: string; token: string }
  }
}

type GooglePayCardPaymentMethod = {
  type: 'CARD'
  parameters: {
    allowedAuthMethods: string[]
    allowedCardNetworks: string[]
  }
  tokenizationSpecification: {
    type: 'PAYMENT_GATEWAY'
    parameters: { gateway: 'sumup'; gatewayMerchantId: string }
  }
}

type GooglePayPaymentDataRequest = {
  apiVersion: number
  apiVersionMinor: number
  merchantInfo: { merchantId: string; merchantName: string }
  transactionInfo: {
    totalPriceStatus: 'FINAL'
    totalPriceLabel: string
    totalPrice: string
    currencyCode: string
    countryCode: string
  }
  allowedPaymentMethods: GooglePayCardPaymentMethod[]
}

type GooglePayClient = {
  isReadyToPay: (request: {
    apiVersion: number
    apiVersionMinor: number
    allowedPaymentMethods: GooglePayCardPaymentMethod[]
  }) => Promise<{ result: boolean }>
  createButton: (options: {
    onClick: () => void
    buttonType?:
      | 'buy'
      | 'plain'
      | 'book'
      | 'checkout'
      | 'donate'
      | 'order'
      | 'pay'
      | 'subscribe'
    buttonColor?: 'default' | 'black' | 'white'
    buttonLocale?: string
    buttonSizeMode?: 'static' | 'fill'
  }) => HTMLElement
  loadPaymentData: (
    request: GooglePayPaymentDataRequest,
  ) => Promise<GooglePayPaymentData>
}

type GooglePayNamespace = {
  payments: {
    api: {
      PaymentsClient: new (options: {
        environment: 'TEST' | 'PRODUCTION'
      }) => GooglePayClient
    }
  }
}

export interface ApplePayPaymentRequest {
  countryCode: string
  currencyCode: string
  merchantCapabilities: string[]
  supportedNetworks: string[]
  total: { label: string; amount: string; type?: 'final' }
}

export interface ApplePaySession {
  begin: () => void
  abort: () => void
  completeMerchantValidation: (merchantSession: unknown) => void
  completePayment: (status: number) => void
  onvalidatemerchant: ((event: { validationURL: string }) => void) | null
  onpaymentauthorized: ((event: { payment: unknown }) => void) | null
  oncancel: (() => void) | null
}

export interface ApplePaySessionConstructor {
  new (version: number, request: ApplePayPaymentRequest): ApplePaySession
  canMakePayments: () => boolean
  supportsVersion: (version: number) => boolean
  STATUS_SUCCESS: number
  STATUS_FAILURE: number
}

declare global {
  interface Window {
    google?: GooglePayNamespace
  }
}

const GOOGLE_PAY_SCRIPT_ID = 'google-pay-script'
const GOOGLE_PAY_SCRIPT_URL = 'https://pay.google.com/gp/p/js/pay.js'

export const loadGooglePayScript = (): Promise<void> => {
  return new Promise((resolve, reject) => {
    if (window.google?.payments?.api?.PaymentsClient) {
      resolve()
      return
    }
    if (document.getElementById(GOOGLE_PAY_SCRIPT_ID)) {
      const existing = document.getElementById(GOOGLE_PAY_SCRIPT_ID)
      existing?.addEventListener('load', () => resolve())
      existing?.addEventListener('error', () =>
        reject(new Error('Google Pay SDK konnte nicht geladen werden')),
      )
      return
    }
    const script = document.createElement('script')
    script.id = GOOGLE_PAY_SCRIPT_ID
    script.src = GOOGLE_PAY_SCRIPT_URL
    script.onload = () => resolve()
    script.onerror = () =>
      reject(new Error('Google Pay SDK konnte nicht geladen werden'))
    document.head.appendChild(script)
  })
}

export const getGooglePayClient = (): GooglePayClient => {
  const PaymentsClient = window.google?.payments?.api?.PaymentsClient
  if (!PaymentsClient) {
    throw new Error('Google Pay SDK nicht verfügbar')
  }
  return new PaymentsClient({ environment: 'PRODUCTION' })
}

const buildGooglePayCardPaymentMethod = (
  merchantCode: string,
): GooglePayCardPaymentMethod => ({
  type: 'CARD',
  parameters: {
    allowedAuthMethods: ['PAN_ONLY', 'CRYPTOGRAM_3DS'],
    allowedCardNetworks: ['MASTERCARD', 'VISA'],
  },
  tokenizationSpecification: {
    type: 'PAYMENT_GATEWAY',
    parameters: {
      gateway: 'sumup',
      gatewayMerchantId: merchantCode,
    },
  },
})

export const isGooglePayReady = async (
  merchantCode: string,
): Promise<boolean> => {
  const client = getGooglePayClient()
  const { result } = await client.isReadyToPay({
    apiVersion: 2,
    apiVersionMinor: 0,
    allowedPaymentMethods: [buildGooglePayCardPaymentMethod(merchantCode)],
  })
  return result
}

export const buildGooglePayPaymentDataRequest = ({
  merchantId,
  merchantName,
  merchantCode,
  amountCents,
}: {
  merchantId: string
  merchantName: string
  merchantCode: string
  amountCents: number
}): GooglePayPaymentDataRequest => ({
  apiVersion: 2,
  apiVersionMinor: 0,
  merchantInfo: { merchantId, merchantName },
  transactionInfo: {
    totalPriceStatus: 'FINAL',
    totalPriceLabel: 'Gesamt',
    totalPrice: (amountCents / 100).toFixed(2),
    currencyCode: 'EUR',
    countryCode: 'DE',
  },
  allowedPaymentMethods: [buildGooglePayCardPaymentMethod(merchantCode)],
})

export const getApplePaySessionConstructor =
  (): ApplePaySessionConstructor | null => {
    const applePaySession = (
      window as unknown as {
        ApplePaySession?: ApplePaySessionConstructor
      }
    ).ApplePaySession
    if (!applePaySession) return null
    if (!applePaySession.supportsVersion(3)) return null
    if (!applePaySession.canMakePayments()) return null
    return applePaySession
  }

export const buildApplePayPaymentRequest = ({
  amountCents,
}: {
  amountCents: number
}): ApplePayPaymentRequest => ({
  countryCode: 'DE',
  currencyCode: 'EUR',
  merchantCapabilities: ['supports3DS'],
  supportedNetworks: ['masterCard', 'visa'],
  total: {
    label: 'Christengemeinde Immanuel',
    amount: (amountCents / 100).toFixed(2),
    type: 'final',
  },
})
