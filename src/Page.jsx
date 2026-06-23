import { useEffect, useRef } from 'react'
import './page.css'
import rawHtml from './page.html?raw'
import { withMedia } from './media.js'

const html = withMedia(rawHtml)

export default function Page() {
  const ref = useRef(null)

  useEffect(() => {
    const root = ref.current
    if (!root) return
    const observers = []
    const teardown = []

    // hero video: deferred play — loads after first paint so its bytes don't block LCP
    const hero = root.querySelector('video[data-hero]')
    if (hero) {
      const playHero = () => hero.play().catch(() => {})
      if (document.readyState === 'complete') {
        const t = setTimeout(playHero, 300)
        teardown.push(() => clearTimeout(t))
      } else {
        const onLoad = () => setTimeout(playHero, 300)
        window.addEventListener('load', onLoad, { once: true })
        teardown.push(() => window.removeEventListener('load', onLoad))
      }
    }

    // scroll reveal
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }),
      { threshold: 0.14 }
    )
    root.querySelectorAll('.reveal').forEach((el) => io.observe(el))
    observers.push(io)

    // reel videos: paint first frame as poster, hover to play
    const rvids = root.querySelectorAll('.reel-card video')
    rvids.forEach((v) => {
      const onMeta = () => { try { v.currentTime = 0.1 } catch (e) {} }
      v.addEventListener('loadedmetadata', onMeta, { once: true })
      const c = v.closest('.reel-card')
      const onEnter = () => { v.play().catch(() => {}) }
      const onLeave = () => { v.pause() }
      c.addEventListener('mouseenter', onEnter)
      c.addEventListener('mouseleave', onLeave)
      teardown.push(() => { c.removeEventListener('mouseenter', onEnter); c.removeEventListener('mouseleave', onLeave) })
    })
    if (matchMedia('(hover:none)').matches && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
      const rio = new IntersectionObserver(
        (es) => es.forEach((e) => { const v = e.target; e.isIntersecting ? v.play().catch(() => {}) : v.pause() }),
        { threshold: 0.6 }
      )
      rvids.forEach((v) => rio.observe(v))
      observers.push(rio)
    }

    // faq accordion
    root.querySelectorAll('.faq button').forEach((btn) => {
      const onClick = () => {
        const item = btn.parentElement
        const ans = item.querySelector('.ans')
        const open = item.classList.contains('open')
        root.querySelectorAll('.faq.open').forEach((o) => { o.classList.remove('open'); o.querySelector('.ans').style.maxHeight = null })
        if (!open) { item.classList.add('open'); ans.style.maxHeight = ans.scrollHeight + 'px' }
      }
      btn.addEventListener('click', onClick)
      teardown.push(() => btn.removeEventListener('click', onClick))
    })

    return () => { observers.forEach((o) => o.disconnect()); teardown.forEach((fn) => fn()) }
  }, [])

  return <div ref={ref} dangerouslySetInnerHTML={{ __html: html }} />
}
