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
  // The table shows the month. The year and the setup are on the bottle, and here for whoever listens to the page.
  document.querySelectorAll('[data-price]').forEach((x) => {
    const price = site.prices[x.dataset.price]
    if (!price) return
    x.innerHTML = `<b>${price.month} €</b> τον μήνα<span class="sr">, ή ${price.year} € τον χρόνο. Στήσιμο ${price.setup} €, μία φορά.</span>`
    $('vat').hidden = false
  })
  let pack = Number(keep.read('pack') ?? -1) // -1: none asked for yet
  let edited = false
  const want = () => `με ενδιαφέρει ${PACKS[pack] ?? 'η εφαρμογή σας'}`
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
}
