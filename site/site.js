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

  /* packages: 2 = included, 1 = add-on, 0 = not offered */
  const PACKS = [
    { name: 'Φόρμα', price: site.prices.form },
    { name: 'Φόρμα + Σελίδα', price: site.prices.page },
    { name: 'Ραντεβού + Πληρωμές', price: site.prices.booking },
    { name: 'Πλήρες', price: site.prices.full },
  ]
  const FEATURES = [
    { name: 'Έτοιμη ψηφιακή φόρμα', note: 'με υπογραφή και QR', in: [2, 2, 2, 2] },
    { name: 'Λίστα και καρτέλα πελατών', in: [2, 2, 2, 2] },
    { name: 'Λογότυπο και χρώματά σας', in: [2, 2, 2, 2] },
    { key: 'page', name: 'Εξατομικευμένη σελίδα', note: 'τη φτιάχνουμε για εσάς, με τις θεραπείες σας', in: [0, 2, 0, 2] },
    { key: 'reviews', name: 'Αξιολογήσεις και follow', in: [1, 2, 1, 2] },
    { key: 'calendar', name: 'Ημερολόγιο ραντεβού', in: [0, 1, 2, 2] },
    { key: 'payments', name: 'Πληρωμές', note: 'κράτηση με προπληρωμή, σε προετοιμασία', in: [0, 1, 2, 1] },
    { key: 'newsletter', name: 'Newsletter', note: 'email με νέα και προσφορές σε όσους είπαν ναι', in: [1, 1, 1, 2] },
    { key: 'photos', name: 'Φωτογραφίες πριν και μετά', in: [1, 1, 1, 2] },
    { key: 'roles', name: 'Ρόλοι προσωπικού', card: true, in: [0, 0, 0, 2] },
    { key: 'offers', name: 'Προσφορές', card: true, in: [0, 0, 0, 2] },
    { key: 'own', name: 'Κάτι δικό σας', card: true, in: [0, 0, 0, 2] },
  ]
  const FULL = 3 // Has its own card under the table, with the features marked `card`.
  const CHOICES = FEATURES.filter((f) => f.key)
  const PAYMENTS = FEATURES.find((f) => f.key === 'payments')
  const TICK = '<svg viewBox="0 0 20 20" role="img" aria-label="Περιλαμβάνεται"><path d="M3 10.5l4.5 4.5L17 5" fill="none" stroke="currentColor" stroke-width="2.6"/></svg>'
  const CELL = ['<span aria-label="Δεν προσφέρεται">–</span>', '<span class="addon">πρόσθετο</span>', TICK]
  $('matrix').tBodies[0].innerHTML = FEATURES.filter((f) => !f.card).map((f) => {
    const text = `<span>${f.name}${f.note ? `<small>${f.note}</small>` : ''}</span>`
    const head = f.key ? `<label><input type="checkbox" id="need-${f.key}">${text}</label>` : `<div><span class="always" aria-hidden="true">${TICK}</span>${text}</div>`
    return `<tr><th scope="row">${head}</th>${f.in.map((x) => `<td>${CELL[x]}</td>`).join('')}</tr>`
  }).join('')

  const quote = (list) => list.map((f) => f.name.toLowerCase()).join(', ')
  function choose(needs) {
    const fits = PACKS.map((_, pack) => ({
      pack,
      extras: needs.filter((f) => f.in[pack] === 1),
      free: CHOICES.filter((f) => f.in[pack] === 2 && !needs.includes(f)),
    })).filter(({ pack }) => needs.every((f) => f.in[pack] > 0))
    // The closest package has the fewest add-ons and the fewest things nobody asked for. In a tie, the smaller one.
    const off = (x) => x.extras.length + x.free.length
    return fits.reduce((best, x) => (off(x) < off(best) ? x : best))
  }
  function letter({ pack, extras }) {
    const own = $('need-own').checked ? 'Θέλω να φτιάξουμε και: \n\n' : ''
    return `Καλησπέρα,\n\nμε ενδιαφέρει το πακέτο «${PACKS[pack].name}»${extras.length ? ` με πρόσθετα: ${quote(extras)}` : ''}. Θα ήθελα μια προσφορά.\n\n${own}Ινστιτούτο: \nΌνομα: \nΤηλέφωνο: `
  }
  let edited = false
  let found
  function count() {
    const needs = CHOICES.filter((f) => $(`need-${f.key}`).checked)
    found = choose(needs)
    const { pack, extras, free } = found
    $('matrix').dataset.pick = pack
    document.querySelectorAll('[data-pack]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.pack) === pack)))
    $('pick').textContent = PACKS[pack].name
const soon = PAYMENTS.in[pack] === 2 || needs.includes(PAYMENTS)
    $('extra').textContent = [pack === FULL && 'Στα μέτρα σας.', extras.length && `Με πρόσθετα: ${quote(extras)}.`, soon && 'Οι πληρωμές ετοιμάζονται.'].filter(Boolean).join(' ')
    $('why').textContent = free.length ? `Περιλαμβάνει και: ${quote(free)}.` : ''
    $('price').textContent = PACKS[pack].price ? `${PACKS[pack].price}${extras.length ? ', συν τα πρόσθετα' : ''}` : 'Τιμή με προσφορά'
    dispatchEvent(new CustomEvent('pack', { detail: { pack, level: 3 + needs.length } }))
    keep.write('needs', needs.map((f) => f.key).join())
    if (!edited) $('message').value = letter(found)
  }
  const mark = (keys) => CHOICES.forEach((f) => { $(`need-${f.key}`).checked = keys.includes(f.key) })
  mark((keep.read('needs') ?? 'page,reviews').split(','))
  let asked = false
  $('packages').addEventListener('change', (e) => {
    // Payment comes before the booking, so payments need the calendar.
    if (e.target.id === 'need-payments') asked = e.target.checked
    if (e.target.id === 'need-payments' && e.target.checked) $('need-calendar').checked = true
    if (e.target.id === 'need-calendar' && !e.target.checked) asked = $('need-payments').checked = false
    count()
  })
  document.querySelectorAll('[data-pack]').forEach((b) => b.addEventListener('click', () => {
    const pack = Number(b.dataset.pack)
    // Payments that were ticked by hand stay wherever they are an add-on, together with the calendar they need.
    const pays = asked && PAYMENTS.in[pack] === 1
    mark(CHOICES.filter((f) => f.in[pack] === 2 || (pays && ['payments', 'calendar'].includes(f.key))).map((f) => f.key))
    count()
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
  addEventListener('load', count)
  count()
  $('message').addEventListener('input', () => { typed($('message').value); $('sent').textContent = '' })
  $('reset').addEventListener('click', () => { typed(null); count(); $('sent').textContent = '' })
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
}
