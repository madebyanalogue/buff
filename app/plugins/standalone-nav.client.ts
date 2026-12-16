/**
 * Keep same-origin in-app links on Vue Router (no full document loads).
 * Full reloads can surface Safari chrome in iOS standalone PWAs.
 * External guidance links (target=_blank / other origins) are left alone.
 */
export default defineNuxtPlugin((nuxtApp) => {
  const router = useRouter()

  const onClick = (event: MouseEvent) => {
    if (event.defaultPrevented || event.button !== 0) return
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return

    const el = event.target
    if (!(el instanceof Element)) return
    const anchor = el.closest('a')
    if (!anchor) return
    if (anchor.target && anchor.target !== '_self') return
    if (anchor.hasAttribute('download')) return

    const hrefAttr = anchor.getAttribute('href')
    if (
      !hrefAttr
      || hrefAttr.startsWith('mailto:')
      || hrefAttr.startsWith('tel:')
      || hrefAttr.startsWith('javascript:')
    ) {
      return
    }

    let url: URL
    try {
      url = new URL(anchor.href, window.location.href)
    } catch {
      return
    }

    if (url.origin !== window.location.origin) return

    event.preventDefault()

    // Prefer hash-mode app routes (`/#/week` → `/week`); else path+search+hash.
    const to = url.hash.startsWith('#/')
      ? `${url.hash.slice(1)}${url.search}`
      : `${url.pathname}${url.search}${url.hash}`

    if (to && to !== router.currentRoute.value.fullPath) {
      void router.push(to)
    }
  }

  document.addEventListener('click', onClick, true)

  nuxtApp.hook('app:unmounted', () => {
    document.removeEventListener('click', onClick, true)
  })
})
