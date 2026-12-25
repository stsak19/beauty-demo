{
  const $ = (id) => document.getElementById(id)
  const site = window.SITE
  const keep = {
    read(key) { try { return sessionStorage.getItem(`site-${key}`) } catch { return null } },
    write(key, value) { try { value === null ? sessionStorage.removeItem(`site-${key}`) : sessionStorage.setItem(`site-${key}`, value) } catch { /* the page works without it */ } },
  }

  /* who we are */
  $('draft').hidden = !site.draft
  if (site.name) {
    document.title = `${site.name}, ψηφιακή φόρμα και σελίδα για ινστιτούτα αισθητικής`
    document.querySelectorAll('[data-name]').forEach((x) => { x.textContent = site.name })
  }
  const reach = [
    site.phone && [`tel:${site.phone.replace(/[^\d+]/g, '')}`, site.phone],
    site.email && [`mailto:${site.email}`, site.email],
  ].filter(Boolean)
  reach.forEach(([href, text], i) => {
    const a = document.createElement('a')
    a.href = href
    a.textContent = text
    $('reach').append(i ? ', ' : '', a)
  })

  /* packages: a quote opens the message with that package in it */
  const PACKS = ['το πακέτο «Φόρμα»', 'το πακέτο «Φόρμα + Σελίδα»', 'το πακέτο «Πλήρες»', 'κάτι εξατομικευμένο', 'μια ιστοσελίδα για την επιχείρησή μου']
  const CUSTOM = 3
  // Every package shows the month or the year, whichever the visitor picks. The setup is the same in both.
  let when = 'month'
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  function price(x, animate) {
    const next = site.prices[x.dataset.price]?.[when]
    if (!next) return
    x.innerHTML = `<b></b><i>€</i> <span>${when === 'month' ? 'τον μήνα' : 'τον χρόνο'}</span>`
    const from = Number(x.dataset.now) || next
    const start = performance.now()
    const count = (now) => {
      const t = animate && !still ? Math.min(1, Math.max(0, now - start) / 450) : 1
      x.firstChild.textContent = Math.round(from + (next - from) * (1 - (1 - t) ** 3))
      if (t < 1 && x.dataset.now === String(next)) requestAnimationFrame(count)
    }
    x.dataset.now = next
    count(start)
  }
  const costs = [...document.querySelectorAll('[data-price]')]
  costs.forEach((x) => price(x))
  document.querySelectorAll('[data-setup]').forEach((x) => {
    const setup = site.prices[x.dataset.setup]?.setup
    if (setup) x.textContent = `Στήσιμο ${setup} €, μία φορά`
  })
  $('when').hidden = !Object.values(site.prices).some(Boolean)
  // The gift is written only while it is the same in every package.
  const gifts = new Set(Object.values(site.prices).filter(Boolean).map((x) => 12 - x.year / x.month))
  const [gift] = gifts
  if (gifts.size === 1 && gift > 1 && Number.isInteger(gift)) $('gift').textContent = `${gift} μήνες δώρο`
  $('when').addEventListener('click', (e) => {
    const button = e.target.closest('button')
    if (!button || button.dataset.when === when) return
    when = button.dataset.when
    $('when').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === button))
    costs.forEach((x) => price(x, true))
  })
  let pack = Number(keep.read('pack') ?? -1) // -1: none asked for yet
  let edited = false
  const want = () => `με ενδιαφέρει ${PACKS[pack] ?? 'η εφαρμογή σας'}${pack < CUSTOM && when === 'year' ? ', με πληρωμή τον χρόνο' : ''}`
  function write() {
    $('message').value = `Καλησπέρα,\n\n${want()}. Θα ήθελα μια προσφορά.\n\n${pack === CUSTOM ? 'Θέλω να φτιάξουμε: \n\n' : ''}Ινστιτούτο: \nΌνομα: \nΤηλέφωνο: `
  }
  document.querySelectorAll('[data-pack]').forEach((a) => a.addEventListener('click', () => {
    pack = Number(a.dataset.pack)
    keep.write('pack', pack)
    if (!edited) return write()
    // What the reader has written stays, only the package in it changes.
    $('message').value = $('message').value.replace(/με ενδιαφέρει (η εφαρμογή σας|κάτι εξατομικευμένο|μια ιστοσελίδα για την επιχείρησή μου|το πακέτο «[^»]*»)/, want())
    typed($('message').value)
  }))

  /* message */
  function typed(text) {
    edited = text !== null
    $('reset').hidden = !edited
    keep.write('message', text)
  }
  const draft = keep.read('message')
  if (draft !== null) {
    $('message').value = draft
    typed(draft)
  }
  if (!edited) write()
  $('message').addEventListener('input', () => { typed($('message').value); $('sent').textContent = '' })
  $('reset').addEventListener('click', () => { typed(null); write(); $('sent').textContent = '' })
  if (site.email) $('send').textContent = 'Άνοιγμα στο email σας'
  $('ask').addEventListener('submit', async (e) => {
    e.preventDefault()
    if (site.email) {
      location.href = `mailto:${site.email}?subject=${encodeURIComponent('Ζήτηση προσφοράς')}&body=${encodeURIComponent($('message').value)}`
      return
    }
    try {
      await navigator.clipboard.writeText($('message').value)
      $('sent').textContent = 'Αντιγράφηκε.'
    } catch {
      $('message').select()
      $('sent').textContent = 'Δεν αντιγράφηκε αυτόματα. Το κείμενο είναι επιλεγμένο, αντιγράψτε το από εκεί.'
    }
  })

  /* small screens: the menu, and lists that open one line at a time */
  const menu = (open) => $('burger').setAttribute('aria-expanded', open)
  $('burger').addEventListener('click', () => menu($('burger').getAttribute('aria-expanded') !== 'true'))
  document.addEventListener('click', (e) => { if (!e.target.closest('#burger') && (e.target.closest('#menu a') || !e.target.closest('#menu'))) menu(false) })
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || $('burger').getAttribute('aria-expanded') !== 'true') return
    menu(false)
    $('burger').focus()
  })
  const handheld = matchMedia('(max-width: 760px)')
  function fold() {
    if (!handheld.matches) return
    handheld.removeEventListener('change', fold)
    document.querySelectorAll(':is(.dates .say, .office .screens) > ul').forEach((list) => {
      list.classList.add('folds')
      list.querySelectorAll('li').forEach((item, i) => {
        const [title, ...rest] = item.childNodes
        const button = document.createElement('button')
        button.type = 'button'
        button.append(...title.childNodes)
        title.append(button)
        const more = document.createElement('div')
        const text = document.createElement('p')
        text.append(...rest)
        more.append(text)
        item.append(more)
        button.setAttribute('aria-expanded', i === 0)
        button.addEventListener('click', () => button.setAttribute('aria-expanded', button.getAttribute('aria-expanded') !== 'true'))
      })
    })
  }
  handheld.addEventListener('change', fold)
  fold()
}
