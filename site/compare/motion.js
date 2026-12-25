// Όλη η κίνηση της σελίδας. Με μειωμένη κίνηση στη συσκευή τα ίδια γίνονται χωρίς εφέ. Χωρίς αυτό το αρχείο μένουν κείμενα, εικόνες και πακέτα.
{
  const $ = (id) => document.getElementById(id)
  const all = (query, from = document) => [...from.querySelectorAll(query)]
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const root = document.documentElement
  root.classList.add('js')
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))

  /* ---------- living ground: a slow liquid that follows the hand and rests when nobody moves ---------- */
  const REST = 5000
  const VERTEX = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'
  const FRAGMENT = `precision mediump float;
uniform vec2 size,hand;uniform float t,press,dark;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float flow(vec2 p){return noise(p)*.6+noise(p*2.1+3.)*.28+noise(p*4.3)*.12;}
void main(){
  vec2 uv=gl_FragCoord.xy/size.y,h=hand/size.y;
  vec2 d=uv-h;float near=exp(-dot(d,d)*7.);
  float ring=sin(length(d)*34.-press*15.)*exp(-length(d)*3.)*max(0.,1.-press*.7)*step(.001,press);
  vec2 q=uv*1.5+d*near*1.1+ring*.12;
  float a=flow(q+vec2(t*.09,-t*.06)),b=flow(q*1.3+a*2.4-t*.05);
  float fold=smoothstep(.3,.75,b);
  // Beige to near white under dark text, or warm browns under white text.
  vec3 c=mix(mix(vec3(.845,.765,.675),vec3(.968,.937,.900),fold),mix(vec3(.365,.285,.215),vec3(.475,.380,.295),fold),dark);
  c+=vec3(mix(.05,.035,dark))*smoothstep(.035,0.,abs(b-.52))+vec3(mix(.03,.02,dark))*near;
  gl_FragColor=vec4(min(c,1.),1.);
}`
  function pour(canvas) {
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' })
    if (!gl) return
    const program = gl.createProgram()
    for (const [kind, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
      const shader = gl.createShader(kind)
      gl.shaderSource(shader, text)
      gl.compileShader(shader)
      gl.attachShader(program, shader)
    }
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return
    gl.useProgram(program)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.bindAttribLocation(program, 0, 'p')
    gl.vertexAttribPointer(gl.getAttribLocation(program, 'p'), 2, gl.FLOAT, false, 0, 0)
    const at = Object.fromEntries(['size', 'hand', 't', 'press', 'dark'].map((n) => [n, gl.getUniformLocation(program, n)]))
    gl.uniform1f(at.dark, canvas.closest('.top') ? 1 : 0)
    const box = canvas.parentElement
    let scale = .5
    let hand = [0, 0]
    let goal = [0, 0]
    let time = 8
    let pressed = 0
    let until = 0
    let last = 0
    let seen = false
    let running = false
    let slow = 0
    function draw() {
      gl.uniform2f(at.size, canvas.width, canvas.height)
      gl.uniform2f(at.hand, hand[0] * canvas.width, (1 - hand[1]) * canvas.height)
      gl.uniform1f(at.t, time)
      gl.uniform1f(at.press, pressed)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
    function fit() {
      canvas.width = Math.max(1, Math.round(box.clientWidth * scale))
      canvas.height = Math.max(1, Math.round(box.clientHeight * scale))
      gl.viewport(0, 0, canvas.width, canvas.height)
      draw()
    }
    function frame(now) {
      const gap = Math.min(100, now - last)
      last = now
      // A device that cannot keep up gets less detail, and then a still picture.
      slow = gap > 40 ? slow + 1 : Math.max(0, slow - 1)
      if (slow > 25) {
        slow = 0
        if (scale < .2) return void (running = false, until = -1)
        scale /= 2
        fit()
      }
      const ease = clamp((until - now) / 1500)
      time += gap / 1000 * ease
      if (pressed) pressed = pressed > 1.4 ? 0 : pressed + gap / 1000
      hand = hand.map((x, i) => x + (goal[i] - x) * .07)
      draw()
      running = seen && ease > 0
      if (running) requestAnimationFrame(frame)
    }
    function wake() {
      if (calm || until < 0 || !seen) return
      until = performance.now() + REST
      if (running) return
      running = true
      last = performance.now()
      requestAnimationFrame(frame)
    }
    new ResizeObserver(fit).observe(box)
    new IntersectionObserver(([x]) => { seen = x.isIntersecting; wake() }).observe(box)
    box.addEventListener('pointermove', (e) => {
      const r = box.getBoundingClientRect()
      goal = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]
      wake()
    })
    box.addEventListener('pointerdown', () => { hand = [...goal]; pressed = .01; wake() })
    addEventListener('scroll', wake, { passive: true })
    canvas.classList.add('on')
  }
  all('.serum').forEach(pour)

  /* ---------- hero: the paper forms go into the phone ---------- */
  const stage = document.querySelector('.stage')
  if (!calm) {
    const set = stage.querySelector('.set')
    const phone = set.querySelector('.phone')
    const label = (y, text) => `<text class="print" x="16" y="${y}">${text}</text><path class="rule" d="M16 ${y + 25}h178"/>`
    const ask = (y, text, yes) => `<text class="print" x="16" y="${y}">${text}</text><path class="box" d="M142 ${y - 8}h10v10h-10zM170 ${y - 8}h10v10h-10z"/><path class="pen" d="M${yes ? 142 : 170} ${y - 5}l4 6 9-13"/>`
    const FORMS = [
      ['Συγκατάθεση', `<path class="type" d="M16 58h178M16 68h170M16 78h176M16 88h120M16 106h178M16 116h164M16 126h90"/><text class="print" x="16" y="160">Ημερομηνία</text><text class="hand-ink" x="84" y="160">24 Δεκ.</text><text class="print" x="16" y="200">Υπογραφή</text><path class="pen" d="M34 238c10-34 22-34 16-6-4 16-12 12-4-4 10-18 20-14 16 0-2 8 8 4 14-6 6-8 10 0 8 6 8 2 14-14 22-12 6 2-4 14 6 12 14-4 26-10 50-12"/><path class="rule" d="M16 248h178"/>`],
      ['Ιστορικό υγείας', '<text class="small" x="140" y="53">Ναι</text><text class="small" x="167" y="53">Όχι</text>' + ask(68, 'Αλλεργίες', 1) + ask(92, 'Εγκυμοσύνη') + ask(118, 'Φάρμακα') + ask(144, 'Δερματικές παθήσεις') + ask(170, 'Βηματοδότης') + '<text class="print" x="16" y="200">Σημειώσεις</text><text class="hand-ink" x="18" y="222">ευαίσθητη στα αρώματα</text><path class="rule" d="M16 227h178M16 249h178"/><path class="stain" d="M150 214a27 27 0 1 0 28 12"/>'],
      ['Νέος πελάτης', label(62, 'Ονοματεπώνυμο') + '<text class="hand-ink" x="20" y="83">Δανάη Σαββίδη</text>' + label(106, 'Τηλέφωνο') + '<path class="pen" d="M20 126c2-12 10-10 6 0s-8 4-1-4m14-8c-6 4-8 14 0 14s6-10-2-7m16-7h9l-6 14m16-14c-8 0-7 14 0 14s8-14 0-14m14 1c8-2 6 6 0 6 8 0 6 9-2 7m20-14l-8 9h11m-4-5v10"/>' + label(150, 'Θεραπεία') + '<text class="hand-ink" x="20" y="171">Καθαρισμός προσώπου</text>' + label(194, 'Πώς μας βρήκατε') + '<text class="hand-ink" x="20" y="215">από μια φίλη</text>'],
    ]
    const sheets = FORMS.map(([title, inside], i) => {
      const paper = document.createElement('div')
      paper.className = `paper p${i}`
      paper.setAttribute('aria-hidden', 'true')
      paper.innerHTML = `<svg viewBox="0 0 210 280"><text class="title" x="16" y="32">${title}</text><path class="bar" d="M16 41h178"/>${inside}</svg>`
      set.append(paper)
      return paper
    })
    stage.classList.add('covered')
    let timer = 0
    let held = 0
    function leave(paper) {
      sheets.splice(sheets.indexOf(paper), 1)
      paper.style.pointerEvents = 'none'
      const from = getComputedStyle(paper).translate
      return from === 'none' ? [0, 0] : [...from.split(' ').map(parseFloat), 0].slice(0, 2)
    }
    // The notes are written when the last sheet has left.
    const gone = (paper) => {
      paper.remove()
      if (!set.querySelector('.paper')) stage.classList.remove('covered')
    }
    /** The sheet shrinks in an arc into the screen of the phone, and the phone takes it in. */
    function scan(paper) {
      const [x, y] = leave(paper)
      const [a, b] = [phone, paper].map((el) => [el.offsetLeft + el.offsetWidth / 2, el.offsetTop + el.offsetHeight / 2])
      const [dx, dy] = [a[0] - b[0], a[1] - b[1]]
      paper.style.zIndex = 5
      const turn = (deg, size) => `rotate(${deg}deg) scale(${size})`
      paper.animate([
        { translate: `${x}px ${y}px`, transform: turn(0, 1), opacity: 1, easing: 'cubic-bezier(.3, 0, .6, .7)' },
        { translate: `${x + (dx - x) * .35}px ${Math.min(y, 0) - set.offsetWidth * .07}px`, transform: turn(-7, .8), opacity: 1, offset: .42, easing: 'cubic-bezier(.4, .2, .8, .7)' },
        { translate: `${dx}px ${dy}px`, transform: turn(4, .14), opacity: .9, offset: .97 },
        { translate: `${dx}px ${dy}px`, transform: turn(4, .1), opacity: 0 },
      ], { duration: 850, fill: 'forwards' }).onfinish = () => {
        gone(paper)
        phone.animate([{ transform: 'none', filter: 'none' }, { transform: 'scale(1.045)', filter: 'brightness(1.12)', offset: .3 }, { transform: 'none', filter: 'none' }], { duration: 380, easing: 'ease-out' })
      }
    }
    function toss(paper, vx, vy) {
      const [x, y] = leave(paper)
      const far = Math.max(900, innerWidth * .8)
      paper.style.zIndex = 5
      paper.animate([
        { translate: `${x}px ${y}px`, transform: 'none', opacity: 1 },
        { translate: `${x + vx * far}px ${y + vy * far}px`, transform: `rotate(${vx * 110}deg) rotateX(50deg)`, opacity: 0 },
      ], { duration: 800, easing: 'cubic-bezier(.2, .5, .6, 1)', fill: 'forwards' }).onfinish = () => gone(paper)
    }
    const next = (wait) => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        if (held || !sheets.length) return
        scan(sheets.at(-1))
        next(330)
      }, wait)
    }
    const clear = new IntersectionObserver(([x]) => {
      if (!x.isIntersecting) return
      clear.disconnect()
      next(1300)
    }, { threshold: .4 })
    clear.observe(stage)
    // Any sheet can also be taken by hand: a throw sends it away, a tap sends it to the phone.
    sheets.slice().forEach((paper) => paper.addEventListener('pointerdown', (e) => {
      if (e.button || held) return
      held = 1
      paper.setPointerCapture(e.pointerId)
      paper.style.zIndex = 5
      const start = [e.clientX, e.clientY]
      let track = [[e.clientX, e.clientY, e.timeStamp]]
      const move = (m) => {
        track = [...track.slice(-5), [m.clientX, m.clientY, m.timeStamp]]
        paper.style.translate = `${m.clientX - start[0]}px ${m.clientY - start[1]}px`
      }
      const end = () => {
        held = 0
        paper.removeEventListener('pointermove', move)
        const [a, b] = [track[0], track.at(-1)]
        const time = Math.max(16, b[2] - a[2])
        const [dx, dy] = [b[0] - start[0], b[1] - start[1]]
        const [vx, vy] = [(b[0] - a[0]) / time, (b[1] - a[1]) / time]
        const speed = Math.hypot(vx, vy)
        if (speed > .25) toss(paper, vx / speed, vy / speed)
        else if (Math.hypot(dx, dy) > 60) toss(paper, dx / Math.hypot(dx, dy), dy / Math.hypot(dx, dy))
        else scan(paper)
        next(1500)
      }
      paper.addEventListener('pointermove', move)
      paper.addEventListener('pointerup', end, { once: true })
      paper.addEventListener('pointercancel', end, { once: true })
    }))
    document.querySelector('.top').addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return
      stage.style.setProperty('--px', (e.clientX / innerWidth - .5).toFixed(3))
      stage.style.setProperty('--py', (e.clientY / innerHeight - .5).toFixed(3))
    })
  }

  /* ---------- headings rise word by word, once ---------- */
  if (!calm) {
    const rise = new IntersectionObserver((entries) => entries.forEach((x) => {
      if (!x.isIntersecting) return
      rise.unobserve(x.target)
      x.target.classList.remove('wait')
      all('.word > span', x.target).forEach((word, i) => word.animate(
        [{ translate: '0 110%', rotate: '6deg' }, { translate: '0 0', rotate: '0deg' }],
        { duration: 700, delay: i * 45, easing: 'cubic-bezier(.2, .8, .2, 1)', fill: 'backwards' },
      ))
    }), { rootMargin: '9999px 0px -9% 0px' })
    all('h1, h2').forEach((heading) => {
      heading.innerHTML = heading.textContent.split(' ').map((w) => `<span class="word"><span>${w}</span></span>`).join(' ')
      heading.classList.add('wait')
      rise.observe(heading)
    })
  }

  /* ---------- signature ---------- */
  const pad = $('pad')
  const pen = pad.getContext('2d')
  const HINT = [[.12, .6], [.2, .25], [.17, .72], [.27, .42], [.33, .64], [.4, .3], [.38, .7], [.48, .48], [.55, .64], [.62, .4], [.68, .62], [.78, .46], [.9, .56]]
  let strokes = []
  let own = false
  let hinting = 0
  function ink() {
    const [w, h] = [pad.clientWidth, pad.clientHeight]
    if (!w) return
    const sharp = Math.min(3, devicePixelRatio || 1)
    pad.width = w * sharp
    pad.height = h * sharp
    pen.scale(sharp, sharp)
    pen.lineWidth = Math.max(1.6, w / 110)
    pen.lineCap = pen.lineJoin = 'round'
    pen.strokeStyle = '#1c1215'
    for (const line of strokes) {
      pen.beginPath()
      line.forEach(([x, y], i) => {
        const before = line[i - 1]
        if (!before) pen.moveTo(x * w, y * h)
        else pen.quadraticCurveTo(before[0] * w, before[1] * h, (before[0] + x) / 2 * w, (before[1] + y) / 2 * h)
      })
      pen.lineTo(line.at(-1)[0] * w, line.at(-1)[1] * h)
      pen.stroke()
    }
    pad.classList.toggle('inked', strokes.length > 0)
    $('wipe').hidden = !strokes.length
    $('slip').hidden = !own
    if (own) $('signed').src = pad.toDataURL()
  }
  function hint() {
    if (own || strokes.length || hinting) return
    if (calm) return void (strokes = [HINT], ink())
    const began = performance.now()
    const step = (now) => {
      const reach = clamp((now - began) / 1200) * (HINT.length - 1)
      const i = Math.floor(reach)
      const [a, b] = [HINT[i], HINT[i + 1] ?? HINT[i]]
      strokes = [[...HINT.slice(0, i + 1), a.map((v, k) => v + (b[k] - v) * (reach - i))]]
      ink()
      hinting = reach < HINT.length - 1 ? requestAnimationFrame(step) : 0
    }
    hinting = requestAnimationFrame(step)
  }
  const spot = (e) => {
    const r = pad.getBoundingClientRect()
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]
  }
  pad.addEventListener('pointerdown', (e) => {
    cancelAnimationFrame(hinting)
    hinting = 0
    if (!own) strokes = []
    own = true
    pad.setPointerCapture(e.pointerId)
    strokes.push([spot(e)])
    ink()
  })
  pad.addEventListener('pointermove', (e) => {
    if (!pad.hasPointerCapture(e.pointerId)) return
    strokes.at(-1).push(spot(e))
    ink()
  })
  $('wipe').addEventListener('click', () => {
    cancelAnimationFrame(hinting)
    hinting = 0
    strokes = []
    own = false
    ink()
  })
  new ResizeObserver(ink).observe(pad)

  /* ---------- a hand that shows once what can be dragged, and stops at the reader's first touch ---------- */
  function pointer(host) {
    const hand = document.createElement('div')
    hand.className = 'hand'
    hand.innerHTML = '<svg viewBox="0 0 24 24" fill="#fff" stroke="#2c2119" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round"><path d="M7 13.5V3.7a1.7 1.7 0 0 1 3.4 0v6.1-1a1.6 1.6 0 0 1 3.2 0v1.4-.6a1.6 1.6 0 0 1 3.2 0v1.5-.4a1.5 1.5 0 0 1 3 0v5.1c0 3.7-2.3 6.2-6 6.2-2.9 0-4.4-1.1-5.8-3.3l-3.7-5.7c-1.1-1.8 1.1-3.2 2.7-1.5z"/></svg>'
    host.append(hand)
    let [hx, hy] = [0, 0]
    const place = (x, y) => { [hx, hy] = [x, y]; hand.style.translate = `${x}px ${y}px` }
    const tween = (ms, step) => new Promise((done, stop) => {
      const start = performance.now()
      requestAnimationFrame(function tick(now) {
        if (guide.over) return stop(guide.over)
        const t = clamp((now - start) / ms)
        step(t < .5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2)
        if (t < 1) requestAnimationFrame(tick)
        else done()
      })
    })
    const guide = {
      over: false,
      hand,
      place,
      at: () => [hx, hy],
      wait: (ms) => tween(ms, () => {}),
      glide(x, y, ms, also = () => {}) {
        const [fx, fy] = [hx, hy]
        return tween(ms, (t) => { place(fx + (x - fx) * t, fy + (y - fy) * t); also(hx, hy) })
      },
      /** Plays `show` when `seen` is in view. Any touch inside `area` ends it, and `settle` puts everything in its place at once. */
      play(seen, threshold, area, show, settle) {
        const calls = ['pointerdown', 'keydown', 'click']
        const end = () => {
          guide.over = true
          calls.forEach((x) => area.removeEventListener(x, halt, true))
        }
        const halt = () => {
          end()
          settle()
        }
        calls.forEach((x) => area.addEventListener(x, halt, true))
        const watch = new IntersectionObserver(([x]) => {
          if (!x.isIntersecting) return
          watch.disconnect()
          if (!guide.over) show().then(end, () => {})
        }, { threshold })
        watch.observe(seen)
      },
    }
    return guide
  }

  /* ---------- what the scroll moves ---------- */
  const story = document.querySelector('.story')
  const beats = all('.beats li')
  const cards = all('.reel .card')
  let beat = -1
  let stop = -1
  // Which step tells about each card. The last step has two cards: the consent and the signature.
  const STEP = [0, 1, 2, 3, 3]
  const SIGN = 4
  const phone = cards[0].parentElement
  // On a small screen the heading and its paragraph scroll away before the steps begin.
  let head = 0
  function measure() {
    const ol = story.querySelector('.beats')
    head = innerWidth <= 980 ? Math.max(0, Math.round(ol.getBoundingClientRect().top - story.querySelector('.pin').getBoundingClientRect().top - 24)) : 0
    story.style.setProperty('--head', `${head}px`)
  }
  /** `at` is the card in sight. */
  function tell(at) {
    if (at === stop) return
    stop = at
    cards.forEach((x, k) => { x.inert = k !== at })
    phone.classList.toggle('first', at < 2)
    const i = STEP[at]
    if (i === beat) return
    beat = i
    beats.forEach((x, k) => { x.classList.toggle('now', k === i); x.firstElementChild.setAttribute('aria-expanded', String(k === i)) })
    document.querySelector('.qr').classList.toggle('gone', i !== 1)
  }
  beats.forEach((x, i) => x.firstElementChild.addEventListener('click', () => {
    const top = story.getBoundingClientRect().top + scrollY
    scrollTo({ top: top + head + (story.offsetHeight - innerHeight - head) * (STEP.lastIndexOf(i) + .5) / cards.length })
  }))
  /* A small page to rebuild. Rows from top to bottom, one or two pieces in each; everything always fits the same sheet. */
  const plan = document.querySelector('.plan')
  const bits = [...plan.children]
  const NAMES = ['Λογότυπο', 'Φωτογραφία', 'Θεραπείες', 'Ομάδα και ώρες', 'Φόρμα']
  const toggles = all('.parts button')
  const [GAP, EDGE, LEAST] = [8, 12, 36]
  // Every row: its share of the height, and its pieces as [which, share of the width].
  const PLANS = [
    [[.6, [0, 1]], [3.4, [1, 1]], [2, [2, 1]], [.8, [3, 1]], [.7, [4, 1]]],
    [[.5, [0, 1]], [4, [1, .58], [2, .42]], [1.2, [3, .5], [4, .5]]],
    [[2.6, [1, 1]], [1.2, [0, .4], [4, .6]], [2.2, [2, .62], [3, .38]]],
    [[.5, [0, .5], [4, .5]], [2, [2, 1]], [3, [3, .36], [1, .64]]],
  ]
  const read = (list) => list.map(([h, ...cells]) => ({ h, cells: cells.map(([id, w]) => ({ id, w })) }))
  let turn = 0
  let rows = read(PLANS[0])
  let spots = []
  const find = (id) => rows.findIndex((r) => r.cells.some((x) => x.id === id))
  const room = () => plan.clientHeight - EDGE * 2 - GAP * (rows.length - 1) - LEAST * rows.length
  function lay() {
    const wide = plan.clientWidth - EDGE * 2
    const sum = rows.reduce((a, r) => a + r.h, 0)
    const spare = room()
    let top = EDGE
    spots = []
    rows.forEach((r, row) => {
      const height = LEAST + spare * r.h / sum
      let left = EDGE
      r.cells.forEach((x) => {
        const width = (wide - GAP * (r.cells.length - 1)) * x.w
        spots[x.id] = { left, top, width, height, row }
        bits[x.id].style.cssText = `left:${left}px;top:${top}px;width:${width}px;height:${height}px`
        left += width + GAP
      })
      top += height + GAP
    })
    bits.forEach((x, id) => x.classList.toggle('out', find(id) < 0))
    toggles.forEach((x, id) => x.setAttribute('aria-pressed', String(find(id) >= 0)))
  }
  function take(id) {
    const at = find(id)
    if (at < 0) return
    const cells = rows[at].cells.filter((x) => x.id !== id)
    if (cells.length) cells[0].w = 1, rows[at].cells = cells
    else rows.splice(at, 1)
  }
  const pick = (id) => bits.forEach((x, k) => x.classList.toggle('picked', k === id))
  /** `mate` is the piece next to which it goes; `side` is left, right, above or below it. */
  function move(id, mate, side) {
    const h = rows[find(id)].h
    const alone = rows[find(id)].cells.length === 1
    take(id)
    const at = find(mate)
    if (side === 'left' || side === 'right') {
      const cell = { id, w: .5 }
      rows[at].cells[0].w = .5
      rows[at].cells[side === 'left' ? 'unshift' : 'push'](cell)
    } else rows.splice(at + (side === 'below' ? 1 : 0), 0, { h: alone ? h : h / 2, cells: [{ id, w: 1 }] })
    lay()
  }
  function aim(id, x, y) {
    const mate = spots.findIndex((s, k) => s && k !== id && find(k) >= 0 && x >= s.left - GAP && x <= s.left + s.width + GAP && y >= s.top - GAP / 2 && y <= s.top + s.height + GAP / 2)
    if (mate < 0) return null
    const s = spots[mate]
    const across = (x - s.left) / s.width
    const others = rows[s.row].cells.filter((c) => c.id !== id).length
    if (others < 2 && (across < .3 || across > .7)) return { mate, side: across < .5 ? 'left' : 'right' }
    return { mate, side: y < s.top + s.height / 2 ? 'above' : 'below' }
  }
  const mark = document.createElement('div')
  mark.className = 'mark'
  mark.hidden = true
  function point(goal) {
    mark.hidden = !goal
    if (!goal) return
    const s = spots[goal.mate]
    const flat = goal.side === 'above' || goal.side === 'below'
    mark.style.cssText = flat
      ? `left:${EDGE}px;width:${plan.clientWidth - EDGE * 2}px;height:4px;top:${(goal.side === 'above' ? s.top - GAP / 2 : s.top + s.height + GAP / 2) - 2}px`
      : `top:${s.top}px;height:${s.height}px;width:4px;left:${(goal.side === 'left' ? s.left - GAP / 2 : s.left + s.width + GAP / 2) - 2}px`
  }
  function size(id, width, height) {
    const row = rows[find(id)]
    const rest = rows.reduce((a, r) => a + (r === row ? 0 : r.h), 0)
    const share = clamp((height - LEAST) / room(), .01, .85)
    if (rest) row.h = share / (1 - share) * rest
    if (row.cells.length === 2) {
      const w = clamp(width / (plan.clientWidth - EDGE * 2 - GAP), .28, .72)
      row.cells.forEach((x) => { x.w = x.id === id ? w : 1 - w })
    }
    lay()
  }
  /** Follows one pointer until it lets go. */
  function follow(e, step, done) {
    const box = e.currentTarget
    box.setPointerCapture(e.pointerId)
    const go = (m) => m.pointerId === e.pointerId && step(m)
    const end = (m) => {
      if (m.pointerId !== e.pointerId) return
      box.removeEventListener('pointermove', go)
      box.removeEventListener('pointerup', end)
      box.removeEventListener('pointercancel', end)
      done(m.type === 'pointerup')
    }
    box.addEventListener('pointermove', go)
    box.addEventListener('pointerup', end)
    box.addEventListener('pointercancel', end)
  }
  bits.forEach((bit, id) => {
    bit.tabIndex = 0
    bit.setAttribute('role', 'button')
    bit.setAttribute('aria-label', `${NAMES[id]}. Βέλη για θέση, συν και πλην για μέγεθος.`)
    const corner = document.createElement('div')
    corner.className = 'corner'
    const grab = document.createElement('div')
    grab.className = 'grab'
    grab.innerHTML = '<div class="grip"></div>'
    bit.append(grab, corner)
    corner.addEventListener('pointerdown', (e) => {
      if (e.button) return
      e.stopPropagation()
      pick(id)
      const from = { ...spots[id] }
      // Outwards is always bigger, also for the last piece, whose neighbours make the room.
      plan.classList.add('sizing')
      follow(e, (m) => size(id, from.width + m.clientX - e.clientX, from.height + m.clientY - e.clientY), () => plan.classList.remove('sizing'))
    })
    bit.addEventListener('pointerdown', (e) => {
      if (e.button) return
      // A finger first chooses a piece and then drags it, so that the page can still be scrolled from here. The handle works at once.
      const ready = e.pointerType === 'mouse' || bit.classList.contains('picked') || grab.contains(e.target)
      if (!ready) return
      pick(id)
      let goal = null
      let far = false
      follow(e, (m) => {
        const [dx, dy] = [m.clientX - e.clientX, m.clientY - e.clientY]
        if (!far && Math.hypot(dx, dy) < 6) return
        far = true
        bit.classList.add('held')
        bit.style.translate = `${dx}px ${dy}px`
        const r = plan.getBoundingClientRect()
        point(goal = aim(id, m.clientX - r.left, m.clientY - r.top))
      }, (kept) => {
        const s = spots[id]
        const [dx, dy] = (bit.style.translate || '0px 0px').split(' ').map(parseFloat)
        bit.style.cssText = `left:${s.left + dx}px;top:${s.top + (dy || 0)}px;width:${s.width}px;height:${s.height}px`
        bit.offsetWidth // lands from where it was dropped
        bit.classList.remove('held')
        point(null)
        if (kept && goal) move(id, goal.mate, goal.side)
        else lay()
      })
    })
    bit.addEventListener('click', () => pick(id))
    bit.addEventListener('focus', () => bit.matches(':focus-visible') && pick(id))
    bit.addEventListener('keydown', (e) => {
      const at = find(id)
      const mates = rows[at].cells
      const near = (k) => rows[at + k]?.cells[0].id
      const s = spots[id]
      const keys = {
        ArrowUp: () => mates.length > 1 ? move(id, mates.find((x) => x.id !== id).id, 'above') : near(-1) !== undefined && move(id, near(-1), 'above'),
        ArrowDown: () => mates.length > 1 ? move(id, mates.find((x) => x.id !== id).id, 'below') : near(1) !== undefined && move(id, near(1), 'below'),
        ArrowLeft: () => beside('left'),
        ArrowRight: () => beside('right'),
        '+': () => size(id, s.width + 24, s.height + 24),
        '=': () => size(id, s.width + 24, s.height + 24),
        '-': () => size(id, s.width - 24, s.height - 24),
      }
      function beside(side) {
        if (mates.length > 1) return move(id, mates.find((x) => x.id !== id).id, side)
        const row = [rows[at + 1], rows[at - 1]].find((r) => r?.cells.length === 1)
        if (row) move(id, row.cells[0].id, side)
      }
      if (!keys[e.key]) return
      e.preventDefault()
      keys[e.key]()
    })
  })
  toggles.forEach((x, id) => x.addEventListener('click', () => {
    if (find(id) < 0) rows.push({ h: Math.max(.7, rows.reduce((a, r) => a + r.h, 0) / 5), cells: [{ id, w: 1 }] })
    else if (rows.length > 1 || rows[0].cells.length > 1) take(id)
    lay()
  }))
  $('shuffle').addEventListener('click', () => {
    turn = (turn + 1) % PLANS.length
    rows = read(PLANS[turn])
    lay()
  })
  plan.append(mark)
  plan.classList.add('live')
  new ResizeObserver(lay).observe(plan)
  lay()
  if (!calm) {
    // The page is put together once, piece by piece, in front of the reader.
    const build = new IntersectionObserver(([x]) => {
      if (!x.isIntersecting) return
      build.disconnect()
      plan.classList.remove('wait')
      bits.forEach((bit, i) => bit.animate(
        [{ translate: `${i % 2 ? 130 : -130}px -60px`, rotate: `${i % 2 ? 9 : -9}deg`, opacity: 0 }, { translate: '0 0', rotate: '0deg', opacity: 1 }],
        { duration: 750, delay: 150 + i * 190, easing: 'cubic-bezier(.2, .9, .3, 1.1)', fill: 'backwards' },
      ))
      setTimeout(() => guide.play(plan, .6, page, show, settle), 1700)
    }, { threshold: .35 })
    plan.classList.add('wait')
    build.observe(plan)

    // Then a hand shows, once, that the pieces can be moved and resized. The first touch of the reader ends it.
    const page = $('page')
    const guide = pointer(plan)
    const { hand, place, wait, glide } = guide
    const settle = () => {
      bits.forEach((x) => x.classList.remove('held'))
      plan.classList.remove('sizing')
      hand.classList.remove('on', 'down')
      point(null)
      lay()
    }
    async function show() {
      const [photo, care] = [1, 2]
      const s = spots[care]
      place(s.left + s.width / 2 + 60, s.top + 90)
      hand.classList.add('on')
      await glide(s.left + s.width / 2, s.top, 700)
      hand.classList.add('down')
      pick(care)
      await wait(250)
      const [x, y] = guide.at()
      const p = spots[photo]
      bits[care].classList.add('held')
      await glide(p.left + p.width * .84, p.top + p.height / 2, 1100, (a, b) => {
        bits[care].style.translate = `${a - x}px ${b - y}px`
        point(aim(care, a, b))
      })
      await wait(350)
      const [ex, ey] = guide.at()
      const [dx, dy] = [ex - x, ey - y]
      Object.assign(bits[care].style, { left: `${s.left + dx}px`, top: `${s.top + dy}px`, translate: 'none' })
      bits[care].offsetWidth
      bits[care].classList.remove('held')
      hand.classList.remove('down')
      point(null)
      move(care, photo, 'right')
      await wait(700)
      const q = { ...spots[photo] }
      await glide(q.left + q.width - 7, q.top + q.height - 7, 700)
      hand.classList.add('down')
      pick(photo)
      await wait(250)
      plan.classList.add('sizing')
      const [cx, cy] = guide.at()
      await glide(cx + q.width * .3, cy + 45, 900, (a, b) => size(photo, q.width + a - cx, q.height + b - cy))
      await wait(250)
      await glide(cx + q.width * .12, cy + 20, 600, (a, b) => size(photo, q.width + a - cx, q.height + b - cy))
      settle()
    }
  }
  const steps = document.querySelector('.start ol')
  /* The page moves in jumps, one for each notch of the wheel. What follows it glides to where the scroll says,
     and once the scroll rests the phone goes on to the nearest card, so that it never stays between two. */
  const [HOLD, GLIDE] = [.1, 150]
  let [roll, line] = [null, 0] // what is shown now
  let [rollTo, lineTo] = [0, 0]
  let gliding = 0
  let ticked = 0
  let rest = 0
  function look() {
    const s = story.getBoundingClientRect()
    const x = clamp((-s.top - head) / (s.height - innerHeight - head)) * cards.length
    const near = clamp(Math.round(x), 1, cards.length - 1)
    const t = clamp((x - near + .5 - HOLD) / (1 - 2 * HOLD))
    rollTo = near - 1 + t * t * (3 - 2 * t)
    tell(clamp(Math.floor(x), 0, cards.length - 1))
    const o = steps.getBoundingClientRect()
    lineTo = clamp((innerHeight * .85 - o.top) / Math.max(innerHeight * .4, o.height))
  }
  function paint() {
    phone.style.setProperty('--at', roll.toFixed(4))
    if (calm) return
    steps.style.setProperty('--p', line.toFixed(4))
    ;[...steps.children].forEach((x, i) => x.classList.toggle('on', line > i / steps.children.length + .02))
  }
  function glide(now) {
    const part = 1 - Math.exp(-Math.min(50, now - ticked) / GLIDE)
    ticked = now
    roll += (rollTo - roll) * part
    line += (lineTo - line) * part
    const moving = Math.abs(rollTo - roll) > .001
    phone.classList.toggle('rolls', moving && Math.abs(rollTo - roll) > .02)
    if (!moving) roll = rollTo
    if (Math.abs(lineTo - line) < .001) line = lineTo
    paint()
    gliding = moving || line !== lineTo ? requestAnimationFrame(glide) : 0
    if (roll === SIGN) hint()
  }
  function keepUp() {
    look()
    if (calm || roll === null) {
      ;[roll, line] = [stop, lineTo]
      paint()
      if (stop === SIGN) hint()
    }
    if (calm) return
    clearTimeout(rest)
    rest = setTimeout(() => { rollTo = stop; go() }, 170)
    go()
  }
  function go() {
    if (gliding) return
    ticked = performance.now()
    gliding = requestAnimationFrame(glide)
  }
  addEventListener('scroll', keepUp, { passive: true })
  addEventListener('resize', () => { measure(); keepUp() })
  document.fonts.ready.then(() => { measure(); keepUp() })
  measure()
  keepUp()

  /* ---------- calendar: five hours, two people, half-hour steps ---------- */
  const STAFF = ['Ρένα', 'Θάνος']
  const SLOTS = 10
  const visits = [
    { who: 'Ειρήνη', what: 'Ενυδάτωση', c: 0, s: 0, l: 2 },
    { who: 'Μάρθα', what: 'Βαθύς καθαρισμός', c: 0, s: 5, l: 3 },
    { who: 'Δανάη', what: 'Anti-ageing', c: 1, s: 2, l: 3 },
    { who: 'Αναστασία', what: 'Βαθύς καθαρισμός', c: 1, s: 6, l: 3 },
  ]
  const hour = (s) => `${10 + Math.floor(s / 2)}:${s % 2 ? '30' : '00'}`
  const cal = $('cal')
  cal.innerHTML = `${STAFF.map((x) => `<b>${x}</b>`).join('')}<div class="hours">${[10, 11, 12, 13, 14].map((x) => `<span>${x}:00</span>`).join('')}</div><div class="day"></div>`
  const day = cal.querySelector('.day')
  const free = (visit, c, s) => c >= 0 && c < 2 && s >= 0 && s + visit.l <= SLOTS && visits.every((x) => x === visit || x.c !== c || s >= x.s + x.l || x.s >= s + visit.l)
  const ghost = document.createElement('i')
  ghost.className = 'ghost'
  ghost.hidden = true
  day.append(ghost)
  /** Marks where a visit would land, if it fits there. */
  function shade(visit, c, s) {
    ghost.hidden = !free(visit, c, s)
    ghost.style.cssText = `--c:${c};--s:${s};--l:${visit.l}`
  }
  const near = (left, top) => [Math.round(left / (day.offsetWidth / 2)), Math.round(top / (day.offsetHeight / SLOTS))]
  function add(visit, light) {
    const slot = document.createElement('button')
    slot.type = 'button'
    slot.className = light ? 'slot light' : 'slot'
    day.append(slot)
    const place = () => {
      slot.style.cssText = `--c:${visit.c};--s:${visit.s};--l:${visit.l}`
      slot.innerHTML = `<b>${hour(visit.s)} ${visit.who}</b>${visit.what}`
      slot.setAttribute('aria-label', `${visit.who}, ${visit.what}, ${hour(visit.s)}, ${STAFF[visit.c]}. Μετακίνηση με τα βέλη.`)
    }
    function put(c, s) {
      if (c === visit.c && s === visit.s) return place()
      if (free(visit, c, s)) {
        Object.assign(visit, { c, s })
        $('moved').textContent = `${visit.who}: ${hour(s)}, ${STAFF[c]}.`
        offer()
      } else {
        $('moved').textContent = 'Εκεί δεν χωρά, οπότε το ραντεβού έμεινε στη θέση του.'
        if (!calm) slot.animate({ transform: ['none', 'translateX(-7px)', 'translateX(7px)', 'translateX(-4px)', 'none'] }, { duration: 320, delay: 200 })
      }
      place()
    }
    slot.addEventListener('keydown', (e) => {
      const go = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key]
      if (!go) return
      e.preventDefault()
      put(visit.c + go[0], visit.s + go[1])
    })
    slot.addEventListener('pointerdown', (e) => {
      if (e.button) return
      slot.setPointerCapture(e.pointerId)
      const [x, y] = [e.clientX, e.clientY]
      const [left, top] = [slot.offsetLeft, slot.offsetTop]
      const box = day.getBoundingClientRect()
      const move = (m) => {
        slot.classList.add('held')
        slot.style.left = `${clamp(left + m.clientX - x, 0, box.width / 2)}px`
        slot.style.top = `${clamp(top + m.clientY - y, 0, box.height - slot.offsetHeight)}px`
        shade(visit, ...near(slot.offsetLeft, slot.offsetTop))
      }
      const stop = (m) => {
        slot.removeEventListener('pointermove', move)
        slot.removeEventListener('pointerup', stop)
        slot.removeEventListener('pointercancel', stop)
        slot.classList.remove('held')
        ghost.hidden = true
        if (m.type === 'pointercancel' || !slot.style.left) return place()
        put(...near(slot.offsetLeft, slot.offsetTop))
      }
      slot.addEventListener('pointermove', move)
      slot.addEventListener('pointerup', stop)
      slot.addEventListener('pointercancel', stop)
    })
    place()
    return { slot, put, place }
  }
  const slots = visits.map((visit, i) => add(visit, i === 1))

  // The reader books as a client would: a treatment, then one of the hours that are free for it.
  const CARE = [['Ενυδάτωση', 2], ['Βαθύς καθαρισμός', 3], ['Λάμψη', 2]]
  let care = 0
  let mine = null
  const pill = (box, text, press, on) => {
    const x = document.createElement('button')
    x.type = 'button'
    x.textContent = text
    x.setAttribute('aria-pressed', String(on))
    x.addEventListener('click', press)
    box.append(x)
  }
  function offer() {
    const back = document.activeElement?.parentElement === $('hours') ? document.activeElement.textContent : null
    $('care').replaceChildren()
    CARE.forEach(([what], i) => pill($('care'), what, () => { care = i; offer(); $('care').children[i].focus({ preventScroll: true }) }, i === care))
    $('hours').replaceChildren()
    const [what, l] = CARE[care]
    const other = mine?.visit ?? { l }
    for (let s = 0; s <= SLOTS - l; s++) {
      const c = STAFF.findIndex((_, k) => k >= 0 && visits.every((x) => x === other || x.c !== k || s >= x.s + x.l || x.s >= s + l))
      if (c >= 0) pill($('hours'), hour(s), () => book(what, l, c, s), mine?.visit.s === s && mine.visit.what === what)
    }
    if (back) [...$('hours').children].find((x) => x.textContent === back)?.focus({ preventScroll: true })
  }
  function book(what, l, c, s) {
    if (mine) {
      visits.splice(visits.indexOf(mine.visit), 1)
      mine.slot.remove()
    }
    const visit = { who: 'Νέος πελάτης', what, c, s, l }
    visits.push(visit)
    mine = { visit, slot: add(visit).slot }
    mine.slot.classList.add('mine')
    if (!calm) mine.slot.animate([{ transform: 'translateY(-46px) scale(1.12)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.3, 1.4, .5, 1)' })
    $('moved').textContent = `Νέο ραντεβού στις ${hour(s)}, ${STAFF[c]}. Μπορείτε να το σύρετε.`
    offer()
  }
  offer()

  const screens = document.querySelector('.diary')
  if (!calm) {
    const guide = pointer(screens)
    const { hand, place, wait, glide } = guide
    const spot = (el, fx = .5, fy = .5) => {
      const [a, b] = [el.getBoundingClientRect(), screens.getBoundingClientRect()]
      return [a.left - b.left + a.width * fx, a.top - b.top + a.height * fy]
    }
    const first = slots[0]
    const hint = $('moved').textContent
    const settle = () => {
      hand.classList.remove('on', 'down')
      ghost.hidden = true
      first.slot.classList.remove('held')
      first.place()
    }
    const press = async (down) => { hand.classList.toggle('down', down); await wait(260) }
    /** The hand takes the first appointment to another hour or person. */
    async function carry(c, s) {
      const visit = visits[0]
      const [x, y] = spot(first.slot, .6, .6)
      const [left, top] = [first.slot.offsetLeft, first.slot.offsetTop]
      const [w, row] = [day.offsetWidth / 2, day.offsetHeight / SLOTS]
      await press(true)
      first.slot.classList.add('held')
      await glide(x + (c - visit.c) * w, y + (s - visit.s) * row, 950, (a, b) => {
        first.slot.style.left = `${left + a - x}px`
        first.slot.style.top = `${top + b - y}px`
        shade(visit, ...near(left + a - x, top + b - y))
      })
      await wait(200)
      first.slot.classList.remove('held')
      ghost.hidden = true
      first.put(c, s)
      await press(false)
      await wait(550)
    }
    guide.play(cal, .75, screens, async () => {
      const [x, y] = spot(first.slot, .6, .6)
      place(x + 60, y + 70)
      hand.classList.add('on')
      await glide(x, y, 600)
      // Another hour, another person, and back where it was.
      await carry(0, 2)
      await carry(1, 0)
      await carry(0, 0)
      hand.classList.remove('on')
      $('moved').textContent = hint
    }, settle)
  }

  /* ---------- packages ---------- */
  // The bottle is nearly empty until the reader points at a package. Then it goes to the level of that one and stays there.
  const bottle = document.querySelector('.bottle')
  const EMPTY = 294
  const LEVELS = [259, 209, 162]
  const goal = (pack) => LEVELS[pack] ?? EMPTY
  let chosen = -1
  let level = EMPTY
  let speed = 0
  let slosh = 0
  let clock = 0
  let bubbles = []
  let pouring = 0
  function flow(now) {
    const step = Math.min(.032, (now - clock) / 1000)
    clock = now
    const target = goal(chosen)
    if (calm) [level, speed] = [target, 0]
    speed += ((target - level) * 15 - speed * 5.4) * step
    level += speed * step
    slosh += (Math.min(9, Math.abs(speed) * .075) - slosh) * Math.min(1, step * (Math.abs(speed) > 12 ? 7 : 1.5))
    // The surface is a tilted disc: its far edge, its near edge, and a wave that dies out.
    const edge = (side) => Array.from({ length: 27 }, (_, i) => {
      const x = 35 + i * 5
      const round = Math.sqrt(Math.max(0, 1 - ((x - 100) / 64) ** 2)) * 6.5
      return `${x} ${(level + side * round + Math.sin(x * .05 + now / 170 + side) * slosh + (x - 100) * .04 * slosh * Math.sin(now / 260)).toFixed(1)}`
    })
    const near = edge(1)
    $('surface').setAttribute('d', `M${edge(-1).join('L')}L${[...near].reverse().join('L')}z`)
    const body = `M${near.join('L')}L165 312L35 312z`
    $('liquid').setAttribute('d', body)
    $('depth').setAttribute('d', body)
    bottle.style.setProperty('--full', ((EMPTY - level) / (EMPTY - 162)).toFixed(3))
    if (target < level - 12 && bubbles.length < 16 && Math.random() < .35) bubbles.push({ x: 100 + (Math.random() - .5) * 16, y: 288, r: 1 + Math.random() * 3, way: (Math.random() - .5) * 26 })
    bubbles = bubbles.filter((b) => (b.y -= (34 + b.r * 16) * step) > level + 5)
    $('bubbles').innerHTML = bubbles.map((b) => `<circle cx="${(b.x + b.way * (288 - b.y) / 100).toFixed(1)}" cy="${b.y.toFixed(1)}" r="${b.r.toFixed(1)}" fill-opacity=".5"/>`).join('')
    const still = Math.abs(target - level) < .2 && Math.abs(speed) < .5 && slosh < .12 && !bubbles.length
    pouring = still ? 0 : requestAnimationFrame(flow)
  }
  function wake() {
    if (pouring) return
    clock = performance.now()
    pouring = requestAnimationFrame(flow)
  }
  function fill() {
    all('.marks path').forEach((mark, i) => mark.classList.toggle('on', i === chosen))
    if (!calm && goal(chosen) < level - 5) bottle.querySelector('.bulb').animate({ transform: ['none', 'scale(.74, .88)', 'none', 'scale(.8, .92)', 'none'] }, { duration: 1100, easing: 'ease-in-out' })
    wake()
  }
  const matrix = $('matrix')
  const names = all('.pname', matrix).map((x) => x.textContent)
  // A handwritten word on the bottle for each package, written in from the left.
  const CHEERS = ['Ωραία αρχή! Έχει κι άλλο.', 'Όσο περισσότερα, τόσο καλύτερα!', 'Γεμάτο ως πάνω!']
  const cheer = (text) => {
    $('cheer').textContent = text
    if (!calm) $('cheer').animate([{ clipPath: 'inset(-20% 100% -20% -5%)' }, { clipPath: 'inset(-20% -5% -20% -5%)' }], { duration: 800, delay: 150, fill: 'backwards', easing: 'ease-out' })
  }
  cheer(`${matchMedia('(hover: none)').matches ? 'Πατήστε' : 'Δείξτε'} ένα πακέτο και γεμίστε το!`)
  // The price card over the bottle: the year with the months it saves, and the setup. Before a choice it shows the package we suggest.
  const PRICES = ['form', 'page', 'full'].map((x) => window.SITE.prices[x])
  const SUGGESTED = 1
  function quote(pack) {
    const price = PRICES[pack]
    $('deal').hidden = !price
    if (!price) return
    const free = 12 - price.year / price.month
    const gift = free > 0 && Number.isInteger(free) ? `<small>${free === 1 ? '1 μήνας' : `${free} μήνες`} δώρο</small>` : ''
    const [name, year, setup] = [names[pack], `${price.year} €`, `Στήσιμο ${price.setup} €`]
    const months = gift.replace(/<[^>]+>/g, '')
    now = pack
    const deal = $('deal')
    if (way === 1) deal.innerHTML = `<svg class="thread" viewBox="0 0 100 100" preserveAspectRatio="none"><path/></svg><div class="tag"><i></i><h3>${name}</h3><p class="year"><b>${year}</b><span>τον χρόνο</span></p><p class="gift">${months}</p><p class="setup">${setup}<span>, </span><br>μία φορά</p></div>`
    if (way === 2) deal.innerHTML = `<h3>${name}</h3><p class="year"><b>${year}</b><span>τον χρόνο<br>${months}</span></p><i></i><p class="setup">${setup}, μία φορά</p>`
    if (way === 3) deal.innerHTML = `<div class="seal"><svg viewBox="-50 -50 100 100"><defs><linearGradient id="g-seal" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#b98a4a"/><stop offset=".28" stop-color="#f6dfae"/><stop offset=".5" stop-color="#e2b974"/><stop offset=".72" stop-color="#f9e8c3"/><stop offset="1" stop-color="#b07f3f"/></linearGradient></defs><path d="${SEAL}" fill="url(#g-seal)"/><circle r="41.5" fill="none" stroke="#8a6231" stroke-width=".7"/></svg><p><b>${year}</b>τον χρόνο<strong>${months.replace(' δώρο', '<br>δώρο')}</strong></p></div><div class="side"><h3>${name}</h3><p class="setup">${setup}<br>μία φορά</p></div>`
    if (calm) return
    if (way === 1) deal.querySelector('.tag').animate({ rotate: ['0deg', '-9deg', '7deg', '-4deg', '2deg', '0deg'] }, { duration: 1700, easing: 'ease-in-out' })
    if (way === 2) {
      all('h3, .year, .setup', deal).forEach((x, i) => x.animate({ opacity: [0, 1], translate: ['0 8px', '0 0'] }, { duration: 420, delay: i * 70, fill: 'backwards', easing: 'ease-out' }))
      deal.querySelector('i').animate({ scale: ['0 1', '1 1'] }, { duration: 700, easing: 'cubic-bezier(.2, .8, .2, 1)' })
    }
    if (way === 3) {
      deal.querySelector('.seal svg').animate({ rotate: ['-40deg', '0deg'] }, { duration: 900, easing: 'cubic-bezier(.2, .8, .2, 1)' })
      deal.querySelector('.seal').animate({ scale: [.9, 1.04, 1] }, { duration: 500, easing: 'ease-out' })
    }
  }
  // The edge of the seal: 28 soft teeth.
  const SEAL = `M${Array.from({ length: 168 }, (_, i) => { const a = i / 168 * Math.PI * 2; const r = 47.6 + Math.cos(a * 28) * 1.7; return `${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}` }).join('L')}z`
  let now = SUGGESTED
  let way = 0
  function choose(next) {
    way = next
    document.documentElement.dataset.way = way
    all('[data-way]', document.querySelector('.pickbar')).forEach((x) => x.setAttribute('aria-pressed', +x.dataset.way === way))
    quote(now)
  }
  document.querySelector('.pickbar').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { choose(+b.dataset.way); history.replaceState(null, '', `${location.pathname}?e=${way}`) } })
  choose(Math.min(3, Math.max(1, +new URLSearchParams(location.search).get('e') || 1)))
  /** The package under the mouse, the finger or the focus. */
  function show(e) {
    const pack = (e.target.closest('td, th')?.cellIndex ?? 0) - 1
    if (pack < 0 || pack === chosen) return
    chosen = pack
    matrix.dataset.show = pack
    cheer(CHEERS[pack])
    quote(pack)
    fill()
  }
  matrix.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse') show(e) })
  matrix.addEventListener('click', show)
  matrix.addEventListener('focusin', show)
  wake() // draws the little that is in it

  /* ---------- the made-to-measure card shines ---------- */
  {
    const best = $('best')
    const canvas = best.querySelector('canvas')
    const pen = canvas.getContext('2d')
    const between = (a, b) => a + Math.random() * (b - a)
    let w = 0
    let h = 0
    let dust = []
    let sparks = []
    let frame = 0
    let last = 0
    function star(x, y, r, light, turn = 0) {
      pen.save()
      pen.translate(x, y)
      pen.rotate(turn)
      pen.globalAlpha = light
      pen.beginPath()
      pen.moveTo(0, -r)
      for (const [cx, cy, ex, ey] of [[1, -1, r, 0], [1, 1, 0, r], [-1, 1, -r, 0], [-1, -1, 0, -r]]) pen.quadraticCurveTo(cx * r * .1, cy * r * .1, ex, ey)
      pen.fill()
      pen.restore()
    }
    const mote = () => ({ x: between(0, w), y: between(0, h), r: between(1.5, Math.random() < .25 ? 18 : 6), up: between(4, 16), beat: between(.6, 1.7), at: between(0, 7) })
    function draw(now) {
      const step = Math.min(.05, (now - last) / 1000)
      last = now
      pen.clearRect(0, 0, w, h)
      pen.fillStyle = '#ffe9c2'
      for (const m of dust) {
        m.y -= m.up * step
        if (m.y < -14) Object.assign(m, mote(), { y: h + 14 })
        const light = Math.max(0, Math.sin(now / 1000 * m.beat + m.at)) ** 3
        star(m.x, m.y, m.r * (.5 + light / 2), light * .85)
      }
      sparks = sparks.filter((s) => (s.life -= step) > 0)
      for (const s of sparks) {
        s.vy += 160 * step
        s.x += s.vx * step
        s.y += s.vy * step
        star(s.x, s.y, s.r, Math.min(1, s.life * 1.6), s.life * 3)
      }
    }
    function run(now) {
      draw(now)
      frame = requestAnimationFrame(run)
    }
    function burst(x, y, many) {
      if (calm) return
      for (let i = 0; i < many; i++) {
        const way = between(0, Math.PI * 2)
        const speed = between(60, 420)
        sparks.push({ x, y, vx: Math.cos(way) * speed, vy: Math.sin(way) * speed - 90, r: between(3, 12), life: between(.6, 1.6) })
      }
    }
    new ResizeObserver(() => {
      const sharp = Math.min(2, devicePixelRatio)
      w = canvas.offsetWidth
      h = canvas.offsetHeight
      canvas.width = w * sharp
      canvas.height = h * sharp
      pen.scale(sharp, sharp)
      dust = Array.from({ length: w < 600 ? 34 : 64 }, mote)
      if (calm) draw(0)
    }).observe(canvas)
    if (!calm) {
      // It moves only while it is in sight, and greets the reader once.
      let greeted = false
      new IntersectionObserver(([seen]) => {
        best.classList.toggle('lit', seen.isIntersecting)
        cancelAnimationFrame(frame)
        if (seen.isIntersecting) frame = requestAnimationFrame(run)
      }).observe(best)
      new IntersectionObserver(([seen], watch) => {
        if (!seen.isIntersecting || greeted) return
        greeted = true
        watch.disconnect()
        burst(w / 2, h / 2, 60)
      }, { threshold: .5 }).observe(best)
      // The light and the card lean towards the hand.
      const box = best.querySelector('.in')
      best.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return
        const r = best.getBoundingClientRect()
        const x = clamp((e.clientX - r.left) / r.width)
        const y = clamp((e.clientY - r.top) / r.height)
        box.style.setProperty('--x', `${x * 100}%`)
        box.style.setProperty('--y', `${y * 100}%`)
        best.style.transform = `perspective(1400px) rotateX(${(.5 - y) * 5}deg) rotateY(${(x - .5) * 4}deg)`
      })
      best.addEventListener('pointerleave', () => { best.style.transform = '' })
    }
  }
}
