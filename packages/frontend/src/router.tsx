import { ComponentType } from 'react'
import { RouteObject, createBrowserRouter, redirect } from 'react-router-dom'

import { ErrorPage } from './components/ErrorPage'
import { getUser } from './services/supabase'

// Alle Seiten werden per Route-`lazy` nachgeladen (eigene Chunks). So lädt die
// öffentliche Speisekarte (/menu) nicht den ganzen Admin-Bereich mit
// (react-pdf, recharts, Statistik …). Loader laufen parallel zum Chunk-Download.
// Fehler (auch fehlgeschlagene Chunk-Loads nach einem Deploy) → `ErrorPage`.

type LazyRoute = NonNullable<RouteObject['lazy']>

/** Seite mit Default-Export ohne Pflicht-Props. */
const page =
  (load: () => Promise<{ default: ComponentType }>): LazyRoute =>
  async () => ({ Component: (await load()).default })

const adminRoutes: RouteObject[] = [
  {
    path: 'cafe-cards',
    lazy: page(() => import('./pages/CafeCards/CafeCardsPage')),
  },
  {
    path: 'create-product',
    lazy: page(
      () => import('./pages/AllProducts/CreateProduct/CreateProductV2'),
    ),
  },
  {
    path: 'inventory',
    lazy: page(() => import('./pages/Inventory/Inventory/Inventory')),
  },
  {
    path: 'inventory/:id',
    lazy: page(() => import('./pages/Inventory/NewItem')),
  },
  {
    path: 'inventory/new-item',
    lazy: page(() => import('./pages/Inventory/NewItem')),
  },
  {
    path: 'all-products/deleted',
    lazy: page(() => import('./pages/AllProducts/DeletedProducts')),
  },
  {
    path: 'all-products/:productId',
    lazy: page(
      () => import('./pages/AllProducts/CreateProduct/CreateProductV2'),
    ),
  },
  {
    path: 'settings',
    lazy: page(() => import('./pages/Settings/SettingsPage')),
  },
  {
    path: 'audio',
    lazy: page(() => import('./pages/AudioPage/AudioPage')),
  },
  {
    path: 'settings/manage-users',
    lazy: page(() => import('./pages/Settings/ManageUsers/ManageUsers')),
  },
  {
    path: 'settings/organisation',
    lazy: async () => ({
      Component: (await import('./pages/Settings/Organisation')).Organisation,
    }),
  },
  {
    path: 'settings/manage-users/:userId',
    lazy: page(() => import('./pages/Settings/ManageUsers/UserInfo')),
  },
  {
    path: 'settings/user-actions',
    lazy: page(() => import('./pages/Settings/UserActions/UserActions')),
  },
  {
    path: 'settings/network',
    lazy: page(() => import('./pages/Settings/NetworkPage/NetworkPage')),
  },
  {
    path: 'settings/printer',
    lazy: page(
      () => import('./pages/Settings/PrinterPage/Printer/PrinterPage'),
    ),
  },
  {
    path: 'settings/printer/new-printer',
    lazy: page(() => import('./pages/Settings/PrinterPage/NewPrinter')),
  },
  {
    path: 'settings/printer/new-printer/:printerId',
    lazy: page(() => import('./pages/Settings/PrinterPage/NewPrinter')),
  },
  {
    path: 'settings/advertisement',
    lazy: page(() => import('./pages/Settings/AdvertismentSettings')),
  },
  {
    path: 'settings/revenue-streams',
    lazy: page(
      () => import('./pages/Settings/RevenueStreamManagement/StreamManagement'),
    ),
  },
  {
    path: 'settings/table-qr-codes',
    lazy: page(() => import('./pages/Settings/TableQrCodes')),
  },
  {
    path: 'settings/voice',
    lazy: page(() => import('./pages/Settings/VoiceSettings/VoiceSettings')),
  },
  {
    path: 'login',
    lazy: page(() => import('./pages/Authentication/LoginPw')),
    loader: async () => {
      const user = await getUser()
      if (user) {
        return redirect('/admin/new-order')
      }
      return null
    },
  },
  {
    path: 'forgot-pw',
    lazy: page(() => import('./pages/Authentication/ForgotPassword')),
  },
  {
    path: 'update-pw',
    lazy: page(() => import('./pages/Authentication/UpdatePassword')),
  },
  {
    path: 'open',
    lazy: async () => {
      const { default: Open } = await import('./pages/Open/Open')
      return {
        element: (
          <Open statusList={['waiting', 'processing']} paymentPage={false} />
        ),
      }
    },
  },
  {
    path: 'ready-for-pickup',
    lazy: async () => {
      const { default: ReadyForPickup } = await import(
        './pages/ReadyForPickup/ReadyForPickup'
      )
      return { element: <ReadyForPickup hideTableNumber={false} /> }
    },
  },
  {
    path: 'new-order',
    lazy: page(() => import('./pages/NewOrder/NewOrder')),
  },
  {
    path: 'new-order/edit/:orderId',
    lazy: page(() => import('./pages/NewOrder/NewOrder')),
  },
  {
    path: 'all-products',
    lazy: page(() => import('./pages/AllProducts/AllProducts')),
  },
  {
    path: 'closed-orders',
    lazy: page(() => import('./pages/ClosedOrdersToday')),
  },
  {
    path: 'statistic',
    lazy: page(() => import('./pages/Statistic/StatisticPage')),
  },
  {
    path: 'expense',
    lazy: page(() => import('./pages/ExpensePage/Expense/ExpenseTable')),
  },
  {
    path: 'new-expense',
    lazy: page(() => import('./pages/ExpensePage/NewExpense')),
  },
  {
    path: 'new-expense/:expenseId',
    lazy: page(() => import('./pages/ExpensePage/NewExpense')),
  },
  {
    path: 'test',
    lazy: page(() => import('./TestComponent')),
  },
]

export const router = createBrowserRouter(
  [
    {
      // Pfadlose Wurzel: fängt Render-/Loader-/Chunk-Fehler und 404 ab
      errorElement: <ErrorPage />,
      children: [
        {
          path: '/',
          loader: async () => {
            const user = await getUser()
            if (user) {
              return redirect('/admin/new-order')
            } else {
              return redirect('/admin/login')
            }
          },
        },
        {
          path: 'screen',
          lazy: async () => {
            const { default: ReadyForPickup } = await import(
              './pages/ReadyForPickup/ReadyForPickup'
            )
            return { element: <ReadyForPickup hideTableNumber /> }
          },
        },
        {
          path: 'orders-pdf',
          lazy: page(() => import('./pages/Statistic/GeneratePDF/OrdersPDF')),
        },
        {
          path: 'menu',
          lazy: page(() => import('./pages/MenuCard/MenuCard')),
        },
        {
          path: 'menu/orders',
          lazy: page(() => import('./pages/MenuCard/OrderTracking')),
        },
        {
          path: 'menu/impressum',
          lazy: page(() => import('./pages/MenuCard/MenuImpressum')),
        },
        {
          path: 'menu/datenschutz',
          lazy: page(() => import('./pages/MenuCard/MenuDatenschutz')),
        },
        {
          path: 'menu/agb',
          lazy: page(() => import('./pages/MenuCard/MenuAGB')),
        },
        {
          path: 'advertisement',
          lazy: page(() => import('./pages/AdvertismentPage')),
        },
        {
          path: 'admin',
          lazy: async () => ({
            Component: (await import('./components/Navigation')).Navigation,
          }),
          loader: async ({ request }) => {
            const user = await getUser()
            const url = new URL(request.url)
            const publicPaths = [
              '/admin/login',
              '/admin/forgot-pw',
              '/admin/update-pw',
            ]
            const isPublicPath = publicPaths.some((p) =>
              url.pathname.endsWith(p),
            )
            if (!user && !isPublicPath) {
              return redirect('/admin/login')
            }
            return null
          },
          children: [
            {
              // Fehler einer Admin-Seite: Navigation bleibt sichtbar
              errorElement: <ErrorPage inline />,
              children: adminRoutes,
            },
          ],
        },
      ],
    },
  ],
  {
    basename: import.meta.env.BASE_URL,
  },
)
