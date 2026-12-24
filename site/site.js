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

  /* packages: each one holds everything of the one before it. `extras` are the add-ons it can take. */
  const PACKS = [
    { name: 'Φόρμα', price: site.prices.form, extras: ['reviews', 'newsletter', 'photos'] },
    { name: 'Φόρμα + Σελίδα', price: site.prices.page, extras: ['newsletter', 'photos'] },
    { name: 'Πλήρες', price: site.prices.full, extras: [], note: 'Οι πληρωμές ετοιμάζονται.' },
    { name: 'Εξατομίκευση', price: site.prices.custom, extras: [], note: 'Φτιάχνουμε αυτό που θέλετε εσείς.' },
  ]
  const FULL = 2
  const CUSTOM = 3
  const EXTRAS = { reviews: 'αξιολογήσεις και follow', newsletter: 'newsletter', photos: 'φωτογραφίες πριν και μετά' }
  const NONE = { name: 'Κανένα πακέτο ακόμη', extras: [] }
  let pack = Number(keep.read('pack') ?? -1) // -1: nothing chosen yet
  if (!PACKS[pack]) pack = -1
  for (const key of (keep.read('extras') ?? '').split(',')) if (EXTRAS[key]) $(`need-${key}`).checked = true

  let edited = false
  function letter(extras) {
    const want = pack < 0 ? 'με ενδιαφέρει η εφαρμογή σας' : pack === CUSTOM ? 'με ενδιαφέρει κάτι εξατομικευμένο' : `με ενδιαφέρει το πακέτο «${PACKS[pack].name}»`
    const own = pack === CUSTOM ? 'Θέλω να φτιάξουμε: \n\n' : ''
    return `Καλησπέρα,\n\n${want}${extras.length ? ` με πρόσθετα: ${extras.join(', ')}` : ''}. Θα ήθελα μια προσφορά.\n\n${own}Ινστιτούτο: \nΌνομα: \nΤηλέφωνο: `
  }
  function count() {
    const { name, price, note = '', extras: offered } = PACKS[pack] ?? NONE
    const ticked = Object.keys(EXTRAS).filter((key) => $(`need-${key}`).checked)
    // A tick stays when its package already includes it, and counts again if the reader steps down.
    const extras = ticked.filter((key) => offered.includes(key)).map((key) => EXTRAS[key])
    for (const key in EXTRAS) $(`need-${key}`).parentElement.hidden = !offered.includes(key)
    $('extras').hidden = !offered.length
    document.querySelectorAll('button[data-pack]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.pack) === pack)))
    $('pick').textContent = name
    $('pick').previousElementSibling.hidden = pack < 0
    $('shown').textContent = pack < 0 ? 'Διαλέξτε πακέτο' : name
    $('extra').textContent = [extras.length && `Με πρόσθετα: ${extras.join(', ')}.`, note].filter(Boolean).join(' ')
    $('why').textContent = ['newsletter', 'photos'].every((key) => ticked.includes(key)) && pack < FULL ? 'Το «Πλήρες» τα έχει ήδη, μαζί με προσφορές και ρόλους προσωπικού.' : ''
    $('price').textContent = pack < 0 ? '' : price ? `${price}${extras.length ? ', συν τα πρόσθετα' : ''}` : 'Τιμή με προσφορά'
    dispatchEvent(new CustomEvent('pack', { detail: { pack } }))
    keep.write('pack', pack)
    keep.write('extras', ticked.join())
    if (!edited) $('message').value = letter(extras)
  }
  $('extras').addEventListener('change', count)
  document.querySelectorAll('[data-pack]').forEach((b) => b.addEventListener('click', () => {
    pack = Number(b.dataset.pack)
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
