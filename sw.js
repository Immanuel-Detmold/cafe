// Service worker: push notification clicks + offline caching for the menu.
//
// Caching strategy (everything else goes straight to the network, untouched):
// - Navigations (HTML) in scope: network-first, falls back to the cached app
//   shell when offline / very slow. A new deploy is picked up whenever online.
// - Hashed build assets (<scope>assets/*): cache-first (immutable filenames).
// - Product images (Supabase storage, public ProductImages bucket) and Google
//   Fonts: stale-while-revalidate, capped by entry count.
// - Supabase REST GETs for menu tables, anonymous requests only: network-first
//   with cached fallback. Never: non-GET, logged-in requests, auth, edge
//   functions (sumup-*, tts, ...), realtime, other tables.
//
// Bump CACHE_VERSION when the caching logic changes: activate deletes every
// cache with CACHE_PREFIX that is not in CACHE_NAMES.

const CACHE_VERSION = 'v1'
const CACHE_PREFIX = 'cafe-'
const CACHE_NAMES = {
  shell: `${CACHE_PREFIX}shell-${CACHE_VERSION}`,
  assets: `${CACHE_PREFIX}assets-${CACHE_VERSION}`,
  images: `${CACHE_PREFIX}images-${CACHE_VERSION}`,
  fonts: `${CACHE_PREFIX}fonts-${CACHE_VERSION}`,
  api: `${CACHE_PREFIX}api-${CACHE_VERSION}`,
}
// Max entries per cache; oldest entries are dropped first (FIFO).
const CACHE_LIMITS = {
  assets: 300,
  images: 150,
  fonts: 40,
  api: 40,
}
// After this, an offline-ish navigation is answered from cache (the network
// response still refreshes the cache in the background).
const NAVIGATION_TIMEOUT_MS = 4000

// Scope is the deployed base path, e.g. https://host/cafe/
const SCOPE_URL = new URL(self.registration.scope)
const BASE_PATH = SCOPE_URL.pathname
const ASSETS_PATH = `${BASE_PATH}assets/`
const SHELL_KEY = new URL('index.html', SCOPE_URL).href

const PRODUCT_IMAGES_PATH = '/storage/v1/object/public/ProductImages/'
const MENU_TABLES = new Set(['Products', 'ProductCategories', 'AppData'])
const FONT_HOSTS = new Set(['fonts.googleapis.com', 'fonts.gstatic.com'])

// ---------------------------------------------------------------------------
// Lifecycle
// ---------------------------------------------------------------------------

self.addEventListener('install', (event) => {
  event.waitUntil(
    precacheShell()
      .catch((error) => console.warn('[sw] precache failed', error))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set(Object.values(CACHE_NAMES))
      const names = await caches.keys()
      await Promise.all(
        names
          .filter((name) => name.startsWith(CACHE_PREFIX) && !keep.has(name))
          .map((name) => caches.delete(name)),
      )
      if (self.registration.navigationPreload) {
        await self.registration.navigationPreload.enable().catch(() => {})
      }
      await self.clients.claim()
    })(),
  )
})

// The page that installs the SW loaded its HTML and entry bundle before the SW
// existed, so cache them now; otherwise the first offline reload would fail.
async function precacheShell() {
  const response = await fetch(SCOPE_URL.href, { cache: 'no-store' })
  if (!isCacheableHtml(response)) return
  const html = await response.clone().text()
  const shellCache = await caches.open(CACHE_NAMES.shell)
  await shellCache.put(SHELL_KEY, response)

  const assetPattern = new RegExp(
    `${escapeRegExp(ASSETS_PATH)}[^"'\\s)>]+`,
    'g',
  )
  const assetUrls = [...new Set(html.match(assetPattern) ?? [])]
  const assetCache = await caches.open(CACHE_NAMES.assets)
  await Promise.all(
    assetUrls.map(async (path) => {
      const url = new URL(path, SCOPE_URL).href
      if (await assetCache.match(url)) return
      const assetResponse = await fetch(url)
      if (isCacheableAsset(assetResponse)) {
        await assetCache.put(url, assetResponse)
      }
    }),
  )
}

// ---------------------------------------------------------------------------
// Fetch routing
// ---------------------------------------------------------------------------

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  // DevTools quirk: only-if-cached is only valid for same-origin requests
  if (request.cache === 'only-if-cached' && request.mode !== 'same-origin') {
    return
  }

  const url = new URL(request.url)
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return

  if (url.origin === self.location.origin) {
    if (request.mode === 'navigate') {
      if (url.pathname.startsWith(BASE_PATH)) {
        event.respondWith(handleNavigation(event))
      }
      return
    }
    if (url.pathname.startsWith(ASSETS_PATH)) {
      event.respondWith(cacheFirst(event, CACHE_NAMES.assets, 'assets'))
    }
    return
  }

  if (url.hostname.endsWith('.supabase.co')) {
    if (url.pathname.startsWith(PRODUCT_IMAGES_PATH)) {
      event.respondWith(
        staleWhileRevalidate(event, CACHE_NAMES.images, 'images'),
      )
    } else if (isAnonymousMenuRead(request, url)) {
      event.respondWith(networkFirst(event, CACHE_NAMES.api, 'api'))
    }
    return
  }

  if (FONT_HOSTS.has(url.hostname)) {
    event.respondWith(staleWhileRevalidate(event, CACHE_NAMES.fonts, 'fonts'))
  }
})

/**
 * Only plain anonymous PostgREST reads of menu tables. A logged-in user sends
 * their own JWT as Authorization; supabase-js sends `Bearer <apikey>` only when
 * there is no session, so those responses are the same for every visitor.
 */
function isAnonymousMenuRead(request, url) {
  const match = /^\/rest\/v1\/([^/]+)$/.exec(url.pathname)
  if (!match || !MENU_TABLES.has(decodeURIComponent(match[1]))) return false
  const apikey = request.headers.get('apikey')
  const authorization = request.headers.get('authorization')
  return Boolean(apikey) && authorization === `Bearer ${apikey}`
}

// ---------------------------------------------------------------------------
// Strategies
// ---------------------------------------------------------------------------

async function handleNavigation(event) {
  const cache = await caches.open(CACHE_NAMES.shell)

  const network = (async () => {
    const preloaded = await event.preloadResponse
    const response = preloaded || (await fetch(event.request))
    if (isCacheableHtml(response)) {
      await cache.put(SHELL_KEY, response.clone())
    }
    return response
  })()
  // Keep the SW alive until the cache update finished, even after a fallback
  event.waitUntil(network.catch(() => {}))

  const cached = await cache.match(SHELL_KEY)
  if (!cached) return network

  try {
    const response = await withTimeout(network, NAVIGATION_TIMEOUT_MS)
    // nginx/Coolify error page during a deploy: the cached shell is better
    return response.status >= 500 ? cached : response
  } catch {
    return cached
  }
}

async function cacheFirst(event, cacheName, limitKey) {
  const { request } = event
  const cache = await caches.open(cacheName)
  const cached = await cache.match(request, { ignoreVary: true })
  if (cached) return cached

  const response = await fetch(request)
  if (isCacheableAsset(response)) {
    event.waitUntil(putAndTrim(cache, request, response.clone(), limitKey))
  }
  return response
}

async function staleWhileRevalidate(event, cacheName, limitKey) {
  const { request } = event
  const cache = await caches.open(cacheName)
  const cached = await cache.match(request.url, { ignoreVary: true })

  const network = fetchCorsIfPossible(request).then(async (response) => {
    // Never store opaque responses: unreadable, and Chrome pads each one to
    // several MB of quota.
    if (response.ok && response.type !== 'opaque') {
      await putAndTrim(cache, request.url, response.clone(), limitKey)
    }
    return response
  })

  if (cached) {
    event.waitUntil(network.catch(() => {}))
    return cached
  }
  return network
}

async function networkFirst(event, cacheName, limitKey) {
  const { request } = event
  const cache = await caches.open(cacheName)
  try {
    const response = await fetch(request)
    if (response.ok) {
      event.waitUntil(putAndTrim(cache, request, response.clone(), limitKey))
    }
    return response
  } catch (error) {
    const cached = await cache.match(request, { ignoreVary: true })
    if (cached) return cached
    throw error
  }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * <img>/<link> requests without a crossorigin attribute are no-cors and would
 * give an opaque response. Supabase storage and Google Fonts send CORS headers,
 * so refetch in cors mode to get a readable, cacheable response (answering a
 * no-cors request with a cors response is allowed).
 */
async function fetchCorsIfPossible(request) {
  if (request.mode !== 'no-cors') return fetch(request)
  try {
    return await fetch(request.url, { mode: 'cors', credentials: 'omit' })
  } catch {
    return fetch(request)
  }
}

function isCacheableHtml(response) {
  return (
    response.ok &&
    !response.redirected &&
    (response.headers.get('content-type') ?? '').includes('text/html')
  )
}

// A missing hashed file must not be cached as the SPA's index.html
function isCacheableAsset(response) {
  return (
    response.ok &&
    response.type !== 'opaque' &&
    !(response.headers.get('content-type') ?? '').includes('text/html')
  )
}

async function putAndTrim(cache, key, response, limitKey) {
  try {
    await cache.put(key, response)
    await trimCache(cache, CACHE_LIMITS[limitKey])
  } catch (error) {
    // Quota exceeded or Vary: * – caching is best-effort
    console.warn('[sw] cache put failed', error)
  }
}

async function trimCache(cache, maxEntries) {
  const keys = await cache.keys()
  const excess = keys.length - maxEntries
  if (excess <= 0) return
  await Promise.all(keys.slice(0, excess).map((key) => cache.delete(key)))
}

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms)
    promise.then(
      (value) => {
        clearTimeout(timer)
        resolve(value)
      },
      (error) => {
        clearTimeout(timer)
        reject(error)
      },
    )
  })
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

// ---------------------------------------------------------------------------
// Push notifications
// ---------------------------------------------------------------------------

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    self.clients.matchAll({ type: 'window' }).then((clients) => {
      for (const client of clients) {
        if (client.url.includes('/menu') && 'focus' in client) {
          return client.focus()
        }
      }
      if (self.clients.openWindow) {
        // scope is the deployed base path (e.g. https://host/cafe/)
        return self.clients.openWindow(
          new URL('menu/orders', self.registration.scope).href,
        )
      }
    }),
  )
})
