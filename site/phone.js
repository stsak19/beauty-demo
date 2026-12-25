// Οι ενότητες του κινητού (.small στο index.html, phone.css). Σε υπολογιστή δεν κάνει τίποτα.
{
  const $ = (id) => document.getElementById(id)
  const phone = matchMedia('(max-width: 760px)')

  /* a link to a section goes to its phone version */
  const twin = (hash) => phone.matches && hash.length > 1 && $(`m-${hash.slice(1)}`)
  function go(section, smooth) {
    section.tabIndex = -1
    section.focus({ preventScroll: true })
    section.scrollIntoView({ behavior: smooth ? 'smooth' : 'instant' })
  }
  document.addEventListener('click', (e) => {
    const hash = e.target.closest('a[href^="#"]')?.getAttribute('href')
    const section = hash && twin(hash)
    if (!section) return
    e.preventDefault()
    history.pushState(null, '', hash)
    go(section, !matchMedia('(prefers-reduced-motion: reduce)').matches)
  })
  const land = () => { const section = twin(location.hash); if (section) go(section) }
  addEventListener('load', land)
  addEventListener('popstate', land)

  /* pictures that move once, when they come in sight */
  const seen = new IntersectionObserver((entries) => entries.forEach((x) => {
    if (!x.isIntersecting) return
    x.target.classList.add('shown')
    seen.unobserve(x.target)
  }), { rootMargin: '0px 0px -28% 0px' })
  document.querySelectorAll('.m-week, .m-pack[data-level]').forEach((x) => seen.observe(x))

  /* the form: the three steps play once in sight, and a tap on a word shows its step */
  const screen = document.querySelector('.m-phone')
  const steps = [...document.querySelectorAll('.m-steps button')]
  let next
  const step = (i) => {
    screen.dataset.at = i
    steps.forEach((x, k) => x.setAttribute('aria-pressed', String(k === i)))
  }
  const play = (i) => { step(i); if (i < 2) next = setTimeout(play, 2400, i + 1) }
  steps.forEach((x, i) => x.addEventListener('click', () => { start.disconnect(); clearTimeout(next); screen.classList.add('shown'); step(i) }))
  step(0)
  const start = new IntersectionObserver(([x]) => {
    if (!x.isIntersecting) return
    start.disconnect()
    screen.classList.add('shown')
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) play(0)
  }, { threshold: .7 })
  start.observe(screen)

  /* questions: the first ones, then all */
  if (phone.matches) document.querySelector('.faq details[open]').open = false
  $('more').addEventListener('click', () => {
    const list = $('more').parentElement
    const rest = [...list.querySelectorAll('details:not(.key)')]
    list.append(...rest)
    document.querySelector('.faq').classList.add('full')
    rest[0].querySelector('summary').focus({ preventScroll: true })
  })

  /* the message is the one site.js keeps ready, and the phone's own share sheet sends it */
  const message = $('message')
  const show = () => { $('m-want').textContent = message.value.split('\n').filter(Boolean).slice(0, 2).join(' ') }
  document.addEventListener('click', (e) => { if (e.target.closest('[data-pack], [data-when]')) show() })
  show()
  $('m-send').addEventListener('click', async () => {
    const { email } = window.SITE
    if (email) {
      location.href = `mailto:${email}?subject=${encodeURIComponent('Ζήτηση προσφοράς')}&body=${encodeURIComponent(message.value)}`
      return
    }
    try {
      if (navigator.share) return await navigator.share({ text: message.value })
      await navigator.clipboard.writeText(message.value)
      $('m-sent').textContent = 'Το μήνυμα αντιγράφηκε. Επικολλήστε το όπου θέλετε να το στείλετε.'
    } catch (error) {
      if (error.name !== 'AbortError') $('m-sent').textContent = 'Δεν άνοιξε η αποστολή. Δοκιμάστε ξανά.'
    }
  })
}
