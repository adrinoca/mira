// Carries an ad's campaign token from the landing URL onto every App Store
// link, so App Analytics can say which creative brought the install. Visits
// without one use the landing page's campaign or the `site_web` fallback.
const DEFAULT_CT = 'site_web'

export function withCampaign(href, pageSearch, providerToken, defaultCampaign = DEFAULT_CT) {
  const ct = new URLSearchParams(pageSearch).get('ct') || defaultCampaign
  if (!providerToken) return href
  const url = new URL(href)
  url.searchParams.set('pt', providerToken)
  url.searchParams.set('ct', ct.slice(0, 30))
  url.searchParams.set('mt', '8')
  return url.toString()
}

export function applyCampaign(doc = document, search = location.search) {
  const { pt, campaign } = doc.documentElement.dataset
  for (const a of doc.querySelectorAll('a[data-app-store]')) a.href = withCampaign(a.href, search, pt, campaign)
}
