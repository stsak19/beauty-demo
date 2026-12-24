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
    { name: 'Πλήρες', price: site.prices.full },
  ]
  const FEATURES = [
    { name: 'Ψηφιακή φόρμα, υπογραφή, QR', in: [2, 2, 2] },
    { name: 'Λίστα και καρτέλα πελατών', in: [2, 2, 2] },
    { name: 'Λογότυπο και χρώματά σας', in: [2, 2, 2] },
    { key: 'page', name: 'Σελίδα με θεραπείες', in: [0, 2, 2] },
    { key: 'reviews', name: 'Αξιολογήσεις και follow', in: [1, 2, 2] },
    { key: 'calendar', name: 'Ημερολόγιο ραντεβού', in: [0, 1, 2] },
    { key: 'newsletter', name: 'Newsletter', note: 'Mailchimp σε προετοιμασία', in: [1, 1, 2] },
    { key: 'photos', name: 'Φωτογραφίες πριν και μετά', in: [1, 1, 2] },
    { key: 'roles', name: 'Ρόλοι προσωπικού', in: [0, 0, 2] },
    { key: 'offers', name: 'Προσφορές', note: 'τις βάζετε εσείς στη σελίδα σας', in: [0, 0, 2] },
    { key: 'payments', name: 'Πληρωμές', note: 'δέσμευση ποσού με το ημερολόγιο, σε προετοιμασία', in: [0, 1, 1] },
  ]
  const CHOICES = FEATURES.filter((f) => f.key)
  const TICK = '<svg viewBox="0 0 20 20" role="img" aria-label="Περιλαμβάνεται"><path d="M3 10.5l4.5 4.5L17 5" fill="none" stroke="currentColor" stroke-width="2.6"/></svg>'
  const CELL = ['<span aria-label="Δεν προσφέρεται">–</span>', '<span class="addon">πρόσθετο</span>', TICK]
  $('matrix').tBodies[0].innerHTML = FEATURES.map((f) => {
    const text = `<span>${f.name}${f.note ? `<small>${f.note}</small>` : ''}</span>`
    const head = f.key ? `<label><input type="checkbox" id="need-${f.key}">${text}</label>` : `<div><span class="always" aria-hidden="true">${TICK}</span>${text}</div>`
    return `<tr><th scope="row">${head}</th>${f.in.map((x) => `<td>${CELL[x]}</td>`).join('')}</tr>`
  }).join('')

  const quote = (list) => list.map((f) => f.name.toLowerCase()).join(', ')
  function choose(needs) {
    let pack = PACKS.findIndex((_, i) => needs.every((f) => f.in[i] > 0))
    const extras = (i) => needs.filter((f) => f.in[i] === 1)
    // With every add-on that the full package includes, the full one is the simpler answer.
    const all = pack === 1 && CHOICES.filter((f) => f.in[1] === 1 && f.in[2] === 2).every((f) => needs.includes(f))
    if (all) pack = 2
    const free = CHOICES.filter((f) => f.in[pack] === 2 && !needs.includes(f))
    return { pack, extras: extras(pack), free }
  }
  function letter({ pack, extras }) {
    return `Καλησπέρα,\n\nμε ενδιαφέρει το πακέτο «${PACKS[pack].name}»${extras.length ? ` με πρόσθετα: ${quote(extras)}` : ''}. Θα ήθελα μια προσφορά.\n\nΙνστιτούτο: \nΌνομα: \nΤηλέφωνο: `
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
    $('extra').textContent = extras.length ? `Με πρόσθετα: ${quote(extras)}.` : ''
    $('why').textContent = free.length ? `Περιλαμβάνει και: ${quote(free)}.` : ''
    $('price').textContent = PACKS[pack].price ? `${PACKS[pack].price}${extras.length ? ', συν τα πρόσθετα' : ''}` : 'Τιμή με προσφορά'
    dispatchEvent(new CustomEvent('pack', { detail: { pack, level: 3 + needs.length } }))
    keep.write('needs', needs.map((f) => f.key).join())
    if (!edited) $('message').value = letter(found)
  }
  const mark = (keys) => CHOICES.forEach((f) => { $(`need-${f.key}`).checked = keys.includes(f.key) })
  mark((keep.read('needs') ?? 'page,reviews').split(','))
  $('matrix').addEventListener('change', (e) => {
    // An amount is held when an appointment is booked, so payments need the calendar.
    if (e.target.id === 'need-payments' && e.target.checked) $('need-calendar').checked = true
    if (e.target.id === 'need-calendar' && !e.target.checked) $('need-payments').checked = false
    count()
  })
  document.querySelectorAll('[data-pack]').forEach((b) => b.addEventListener('click', () => {
    // Payments are in no package, so they stay as the reader left them wherever they are offered.
    const pays = b.dataset.pack > 0 && $('need-payments').checked
    mark(CHOICES.filter((f) => f.in[b.dataset.pack] === 2 || (pays && ['payments', 'calendar'].includes(f.key))).map((f) => f.key))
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
