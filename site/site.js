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
  const PACKS = ['το πακέτο «Φόρμα»', 'το πακέτο «Φόρμα + Σελίδα»', 'το πακέτο «Πλήρες»', 'κάτι εξατομικευμένο', 'μια ιστοσελίδα από την αρχή']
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
  // The setup says its total, and opens to what each part of it costs.
  const sum = (rows) => rows.reduce((all, x) => all + x.price, 0)
  document.querySelectorAll('[data-setup]').forEach((x) => {
    const rows = (site.setup ?? []).filter((y) => y.packs.includes(x.dataset.setup))
    if (!rows.length) return
    const must = rows.filter((y) => !y.optional)
    const line = (what, cost) => `<li><span>${what}</span><b>${cost} €</b></li>`
    x.innerHTML = `<details><summary>Στήσιμο ${must.length < rows.length ? 'έως ' : ''}${sum(rows)} €, μία φορά</summary><ul class="bill">${rows.map((y) => line(y.what + (y.optional ? ' <small>προαιρετικό</small>' : ''), y.price)).join('')}${must.length < rows.length ? line('Χωρίς τα προαιρετικά', sum(must)) : ''}</ul></details>`
  })
  // On a computer the three open together, so that they can be compared.
  const bills = [...document.querySelectorAll('.offer .setup details')]
  bills.forEach((x) => x.addEventListener('toggle', () => bills.forEach((y) => { y.open = x.open })))
  const switches = [...document.querySelectorAll('.when')]
  switches.forEach((x) => { x.hidden = !Object.values(site.prices).some(Boolean) })
  // The gift is written only while it is the same in every package.
  const gifts = new Set(Object.values(site.prices).filter(Boolean).map((x) => 12 - x.year / x.month))
  const [gift] = gifts
  if (gifts.size === 1 && gift > 1 && Number.isInteger(gift)) document.querySelectorAll('.gift').forEach((x) => { x.textContent = `${gift} μήνες δώρο` })
  switches.forEach((x) => x.addEventListener('click', (e) => {
    const button = e.target.closest('button')
    if (!button || button.dataset.when === when) return
    when = button.dataset.when
    switches.forEach((y) => y.querySelectorAll('button').forEach((z) => z.setAttribute('aria-pressed', z.dataset.when === when)))
    costs.forEach((y) => price(y, true))
  }))
  let pack = Number(keep.read('pack') ?? -1) // -1: none asked for yet
  let edited = false
  const want = () => `με ενδιαφέρει ${PACKS[pack] ?? 'η εφαρμογή σας'}${pack < CUSTOM && when === 'year' ? ', με πληρωμή τον χρόνο' : ''}`
  function write() {
    $('message').value = `Καλησπέρα,\n\n${want()}. Θα ήθελα μια προσφορά.${pack === CUSTOM ? '\n\nΘέλω να φτιάξουμε: ' : ''}`
  }
  document.querySelectorAll('[data-pack]').forEach((a) => a.addEventListener('click', () => {
    pack = Number(a.dataset.pack)
    keep.write('pack', pack)
    if (!edited) return write()
    // What the reader has written stays, only the package in it changes.
    $('message').value = $('message').value.replace(/με ενδιαφέρει (η εφαρμογή σας|κάτι εξατομικευμένο|μια ιστοσελίδα από την αρχή|το πακέτο «[^»]*»)/, want())
    typed($('message').value)
  }))

  /* message: what is in the big box, and under it the details from the small ones that are filled in */
  site.text = (section) => [$('message').value.trim(), [...section.querySelectorAll('.who input')].filter((x) => x.value.trim()).map((x) => `${x.name}: ${x.value.trim()}`).join('\n')].filter(Boolean).join('\n\n')
  function typed(text) {
    edited = text !== null
    $('reset').hidden = !edited
    keep.write('note', text)
  }
  const draft = keep.read('note')
  if (draft !== null) {
    $('message').value = draft
    typed(draft)
  }
  if (!edited) write()
  $('message').addEventListener('input', () => { typed($('message').value); $('sent').textContent = '' })
  $('reset').addEventListener('click', () => { typed(null); write(); $('sent').textContent = '' })
  if (site.email) $('send').textContent = 'Άνοιγμα στο email σας'
  $('ask').addEventListener('submit', (e) => {
    e.preventDefault()
    if (site.email) {
      location.href = `mailto:${site.email}?subject=${encodeURIComponent('Ζήτηση προσφοράς')}&body=${encodeURIComponent(site.text($('contact')))}`
      return
    }
    // Εκκρεμεί: η πραγματική αποστολή. Ως τότε το κουμπί δεν λέει ότι στάλθηκε κάτι.
    $('sent').textContent = 'Η αποστολή δεν λειτουργεί ακόμη. Το σάιτ είναι προσχέδιο.'
  })

  /* the bar: thin once the page moves, away on phones while one scrolls down, and a mark on the section in sight */
  const bar = document.querySelector('header')
  const marks = [...document.querySelectorAll('#menu a')]
  const narrow = matchMedia('(max-width: 760px)')
  let last = scrollY
  let waiting = false
  function follow() {
    waiting = false
    const y = Math.max(0, scrollY)
    const open = $('burger').getAttribute('aria-expanded') === 'true'
    bar.classList.toggle('thin', y > $('draft').offsetHeight + 12)
    if (Math.abs(y - last) > 6 || y < 80) {
      bar.classList.toggle('away', narrow.matches && !open && y > last && y > 300)
      last = y
    }
    let here = null
    for (const x of marks) {
      const id = x.hash.slice(1)
      const section = (narrow.matches && $(`m-${id}`)) || $(id)
      if (section.getBoundingClientRect().top < innerHeight * .4) here = x
    }
    marks.forEach((x) => x === here ? x.setAttribute('aria-current', 'true') : x.removeAttribute('aria-current'))
  }
  const soon = () => { if (!waiting) waiting = !!requestAnimationFrame(follow) }
  addEventListener('scroll', soon, { passive: true })
  addEventListener('resize', soon)
  follow()

  /* small screens: the menu */
  const menu = (open) => $('burger').setAttribute('aria-expanded', open)
  $('burger').addEventListener('click', () => menu($('burger').getAttribute('aria-expanded') !== 'true'))
  document.addEventListener('click', (e) => { if (!e.target.closest('#burger') && (e.target.closest('#menu a') || !e.target.closest('#menu'))) menu(false) })
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || $('burger').getAttribute('aria-expanded') !== 'true') return
    menu(false)
    $('burger').focus()
  })
}
