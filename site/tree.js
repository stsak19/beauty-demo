// Το δέντρο που από πάνω γίνεται QR. Κάθε [data-tree] στο index.html παίρνει το δικό του, μόλις πλησιάσει στην οθόνη.
// Κάθε τετραγωνάκι του κωδικού είναι ένα φύλλο που κρατά τη θέση του και έχει ελεύθερο μόνο το ύψος.
{
  // https://stsak19.github.io/beauty-demo/ , error correction Q, one string per row, 1 = dark. For another link: npm qrcode, same level.
  const QR = [
    '111111100101111001111011101111111',
    '100000101001100010100111101000001',
    '101110101110100001011001001011101',
    '101110100001100100001001101011101',
    '101110100110010001001000101011101',
    '100000100010101001011010101000001',
    '111111101010101010101010101111111',
    '000000000000011101001011100000000',
    '011101100101011101011111000000110',
    '100110011100001010111011001101101',
    '001001101100000101001111111111001',
    '010000010111101000110000010101001',
    '010010110100101000110100110011011',
    '110001000000110100100100110100110',
    '101000111011110100000010101111100',
    '000101011101100101111110011001100',
    '001001111000011111011101011011100',
    '101100000001011101001111101011011',
    '011010111111111001000010001110110',
    '110010001110010110100100011010011',
    '001101110101111111111000010101111',
    '111011000000101110000001001000101',
    '000110111011101100100111001101111',
    '010100010100011001010010101011011',
    '101101111100100000001010111110010',
    '000000001100101111010000100011000',
    '111111100001011000111011101010000',
    '100000101011110010100111100011101',
    '101110100011010100111001111110110',
    '101110101010101000111000000101011',
    '101110101001001011010011111101100',
    '100000101000101010010011110110001',
    '111111100101000010000101000010100',
  ]
  const N = QR.length
  const HALF = (N - 1) / 2
  // dark: tones for dark modules. light: tones for light ones. rest: seen only from the side.
  const DARK = ['#4a2c1c', '#553423', '#3f2518']
  const LIGHT = ['#fbefe2', '#fdf5ec', '#f7e6d3']
  const REST = ['#d9a878', '#e8c39c', '#c48f5f', '#f2dcc2']
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const TOP = Math.PI / 2
  const TURN = Math.PI * 2
  const SIDE = .2
  const mix = (a, b, t) => a + (b - a) * t
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
  const ease = (a, b, x) => { const v = clamp((x - a) / (b - a), 0, 1); return v * v * (3 - 2 * v) }

  let library
  const load = () => library ??= new Promise((done, fail) => {
    const script = document.createElement('script')
    script.src = 'three.min.js?v=128'
    script.onload = () => done(window.THREE)
    script.onerror = fail
    document.head.append(script)
  })

  function grow(host, THREE) {
    const canvas = host.querySelector('canvas')
    const section = host.closest('.grove')
    const pin = host.closest('.hold')
    const button = section.querySelector('[data-turn]')
    let seed = 7
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
    const gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
    gl.outputEncoding = THREE.sRGBEncoding
    gl.shadowMap.enabled = true
    gl.shadowMap.type = THREE.PCFSoftShadowMap
    gl.shadowMap.autoUpdate = false
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(26, 1, 1, 400)
    const color = (hex) => new THREE.Color(hex).convertSRGBToLinear()
    const paint = (hex) => new THREE.MeshLambertMaterial({ color: color(hex) })
    const air = new THREE.AmbientLight(0xffffff, 1)
    const sun = new THREE.DirectionalLight(0xfff1e2, 1)
    sun.position.set(-26, 58, 30)
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 40, bottom: -34, near: 1, far: 140 })
    sun.shadow.bias = -.0006
    sun.shadow.normalBias = .15
    scene.add(air, sun)

    /* the stand: together with the light page it leaves the empty margin a QR code needs */
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(24.6, 24.6, .6, 96), paint('#fffaf5'))
    plate.position.y = -.3
    plate.receiveShadow = true
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(23.8, 23, 1.8, 96), paint('#c9b29b'))
    foot.position.y = -1.5
    scene.add(plate, foot)

    /* the crown: overlapping balls, of which only the skin is built */
    const balls = [[0, 24, 0, 8.5], [8, 20, 3, 6.6], [-8, 21, 2, 6.8], [2, 20, 9, 6.4], [-3, 21, -8, 6.8], [7, 22, -6, 6], [-7, 17, 8, 5], [-11, 17, -5, 4.8], [11, 16.5, -3, 4.6], [8, 16, 9, 4.4], [4, 17, -11, 4.6]]
    const inside = (x, y, z) => balls.some((b) => (x - b[0]) ** 2 + (y - b[1]) ** 2 * 1.15 + (z - b[2]) ** 2 < b[3] ** 2)
    const buried = (x, y, z) => inside(x + 1, y, z) && inside(x - 1, y, z) && inside(x, y, z + 1) && inside(x, y, z - 1) && inside(x, y - 1, z)
    const leaves = []
    for (let row = 0; row < N; row++) for (let column = 0; column < N; column++) {
      const x = column - HALF
      const z = row - HALF
      const own = QR[row][column] === '1' ? DARK : LIGHT
      let first = true
      for (let y = 34; y > 6; y--) if (inside(x, y, z)) {
        if (first || !buried(x, y, z)) leaves.push({ x, y, z, tones: first ? own : rnd() < .2 ? DARK : REST })
        first = false
      }
      if (!first) { if (rnd() < .12) leaves.push({ x, y: .1, z, tones: REST, low: true }) }
      else if (own === DARK) leaves.push({ x, y: .15 + rnd() * .9, z, tones: DARK, low: true })
      else if (rnd() < .22) leaves.push({ x, y: .1, z, tones: LIGHT, low: true })
    }
    const angle = () => new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd() * 6.3, rnd() * 6.3, rnd() * 6.3))
    for (const leaf of leaves) Object.assign(leaf, { size: leaf.low ? .62 + rnd() * .3 : .86 + rnd() * .42, off: [rnd() - .5, rnd() - .5, rnd() - .5], turn: angle() })

    /* one soft-cornered block for every leaf */
    const block = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3)
    {
      const { position, normal } = block.attributes
      const out = new THREE.Vector3()
      const core = new THREE.Vector3()
      for (let i = 0; i < position.count; i++) {
        out.fromBufferAttribute(position, i)
        core.copy(out).clampScalar(-.3, .3)
        out.sub(core).normalize()
        normal.setXYZ(i, out.x, out.y, out.z)
        core.addScaledVector(out, .2)
        position.setXYZ(i, core.x, core.y, core.z)
      }
    }
    const many = (count) => {
      const mesh = new THREE.InstancedMesh(block, new THREE.MeshLambertMaterial(), count)
      mesh.frustumCulled = false
      scene.add(mesh)
      return mesh
    }
    const tones = new Map([DARK, LIGHT, REST].map((x) => [x, x.map(color)]))
    const crown = many(leaves.length)
    crown.castShadow = crown.receiveShadow = true
    leaves.forEach((leaf, i) => crown.setColorAt(i, tones.get(leaf.tones)[Math.floor(rnd() * 3)]))
    const petals = Array.from({ length: calm ? 0 : 14 }, () => ({ at: rnd() * 6.3, far: 4 + rnd() * 12, high: rnd(), speed: .035 + rnd() * .03, tilt: rnd() * 6 }))
    const falling = calm ? null : many(petals.length)
    petals.forEach((_, i) => falling.setColorAt(i, tones.get(REST)[i % REST.length]))

    /* trunk and branches stay under the crown, so they never show from above */
    const bark = paint('#6b5140')
    const limb = (points, from, to) => {
      const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)))
      const tube = new THREE.TubeGeometry(curve, 20, 1, 9)
      const { position } = tube.attributes
      const middle = new THREE.Vector3()
      const v = new THREE.Vector3()
      for (let i = 0; i <= 20; i++) {
        curve.getPointAt(i / 20, middle)
        const width = mix(from, to, (i / 20) ** .6)
        for (let j = 0; j <= 9; j++) {
          v.fromBufferAttribute(position, i * 10 + j).sub(middle).multiplyScalar(width).add(middle)
          position.setXYZ(i * 10 + j, v.x, v.y, v.z)
        }
      }
      tube.computeVertexNormals()
      const mesh = new THREE.Mesh(tube, bark)
      mesh.castShadow = mesh.receiveShadow = true
      scene.add(mesh)
    }
    limb([[.6, -.2, .4], [-.5, 5, 0], [.7, 11, .2], [0, 20, 0]], 2.7, 1)
    limb([[0, 8, 0], [3.5, 12.5, 1.5], [8, 18, 3]], 1.25, .5)
    limb([[.2, 9, 0], [-4, 13, 1], [-8, 19, 2]], 1.2, .5)
    limb([[.4, 10, 0], [1.5, 14, 4.5], [2, 18, 8]], 1, .4)
    limb([[.4, 10, 0], [-1.5, 14.5, -4], [-3, 19, -8]], 1, .4)
    for (const a of [.3, 1.7, 2.9, 4.2, 5.3]) limb([[0, 1.6, 0], [Math.cos(a) * 2.4, .7, Math.sin(a) * 2.4], [Math.cos(a) * 4.6, -.1, Math.sin(a) * 4.6]], 1.1, .3)

    /* flat 0: loose leaves. flat 1: every leaf squared up on its module */
    const matrix = new THREE.Matrix4()
    const place = new THREE.Vector3()
    const scale = new THREE.Vector3()
    const turn = new THREE.Quaternion()
    const still = new THREE.Quaternion()
    let laid = -1
    function lay(flat) {
      if (Math.abs(flat - laid) < 1e-4) return
      laid = flat
      const loose = .7 * (1 - flat)
      leaves.forEach((leaf, i) => {
        const size = mix(leaf.size, 1.12, flat)
        turn.copy(leaf.turn).slerp(still, flat)
        place.set(leaf.x + leaf.off[0] * loose, leaf.y + leaf.off[1] * loose, leaf.z + leaf.off[2] * loose)
        crown.setMatrixAt(i, matrix.compose(place, turn, scale.set(size, mix(size * .55, leaf.low ? .3 : 1, flat), size)))
      })
      crown.instanceMatrix.needsUpdate = true
      gl.shadowMap.needsUpdate = true
    }

    /* the scroll lifts the eye over the tree, and the hand only spins it. With reduced motion a button does it at once */
    let round = .5
    let up = SIDE
    let spin = round
    let toRound = round
    let toUp = up
    let hold = null
    let idle = 0
    let stale = true
    let above = false
    button.hidden = !calm
    button.addEventListener('click', () => { above = !above; button.textContent = above ? 'Πίσω στο δέντρο' : 'Δείξτε το QR' })
    // 0 while the section arrives, 1 for its last quarter, so the code stands still long enough to be scanned.
    function risen() {
      if (calm) return above ? 1 : 0
      const room = section.offsetHeight - pin.offsetHeight
      const gone = pin.getBoundingClientRect().top - section.getBoundingClientRect().top
      return ease(.08, .7, gone / Math.max(1, room))
    }
    canvas.addEventListener('pointerdown', (e) => { if (e.button) return; canvas.setPointerCapture(e.pointerId); hold = { x: e.clientX } })
    canvas.addEventListener('pointermove', (e) => {
      if (!hold) return
      spin -= (e.clientX - hold.x) * .009
      hold.x = e.clientX
      idle = 0
    })
    for (const end of ['pointerup', 'pointercancel']) canvas.addEventListener(end, () => { hold = null })

    let width = 0
    let height = 0
    new ResizeObserver(() => {
      width = host.clientWidth
      height = host.clientHeight
      gl.setPixelRatio(Math.min(devicePixelRatio || 1, 2))
      gl.setSize(width, height, false)
      stale = true
    }).observe(host)

    let last = 0
    let running = false
    let seen = false
    function frame(now) {
      running = seen
      if (!running) return
      requestAnimationFrame(frame)
      const gap = Math.min(.05, (now - last) / 1000)
      last = now
      idle += gap
      const lift = risen()
      if (!calm && !hold && !lift && idle > 1.5) spin += gap * .16
      toUp = mix(SIDE, TOP, lift)
      toRound = mix(spin, Math.round(spin / TURN) * TURN, lift)
      // From above nothing moves, so nothing is drawn again.
      if (!width || (!stale && up === toUp && round === toRound && (calm || up === TOP))) return
      stale = false
      const pull = calm ? 1 : 1 - Math.exp(-gap * (hold ? 16 : 9))
      round = Math.abs(toRound - round) < .0004 ? toRound : mix(round, toRound, pull)
      up = Math.abs(toUp - up) < .0008 ? toUp : mix(up, toUp, pull)
      const flat = ease(.95, 1.53, up)
      lay(flat)
      // Shadows fade out from above, so they cannot spoil the code.
      air.color.setRGB(1, mix(.93, 1, flat), mix(.88, 1, flat))
      air.intensity = mix(.6, 1, flat)
      sun.intensity = mix(.6, 0, flat)
      petals.forEach((p, i) => {
        const high = (p.high - now / 1000 * p.speed % 1 + 1) % 1
        const at = p.at + high * 2
        const size = .75 * (1 - ease(0, .3, flat)) * Math.min(1, high * 12, (1 - high) * 8)
        place.set(Math.cos(at) * p.far, high * 17, Math.sin(at) * p.far)
        turn.setFromEuler(new THREE.Euler(high * 20 + p.tilt, high * 13, p.tilt))
        falling.setMatrixAt(i, matrix.compose(place, turn, scale.set(size, size * .4, size)))
      })
      if (falling) falling.instanceMatrix.needsUpdate = true
      // The lens gets longer towards the top, until the view is flat and every leaf sits on its module.
      const lens = mix(26, 1, flat)
      const high = clamp((up - SIDE) / (TOP - SIDE), 0, 1)
      const half = Math.max(mix(20.5, 25.2, flat), mix(25.6, 21, flat) * height / width) + 4.5 * Math.sin(Math.PI * high)
      const away = half / Math.tan(lens * Math.PI / 360)
      const target = mix(11.8, 0, high)
      const [cu, su, cr, sr] = [Math.cos(up), Math.sin(up), Math.cos(round), Math.sin(round)]
      Object.assign(camera, { fov: lens, aspect: width / height, near: Math.max(1, away - 70), far: away + 70 })
      camera.updateProjectionMatrix()
      camera.position.set(sr * cu * away, target + su * away, cr * cu * away)
      camera.up.set(-sr * su, cu, -cr * su)
      camera.lookAt(0, target, 0)
      gl.render(scene, camera)
    }
    new IntersectionObserver(([x]) => {
      seen = x.isIntersecting
      if (seen && !running) { running = true; stale = true; last = performance.now(); requestAnimationFrame(frame) }
    }).observe(host)
    host.classList.add('grown')
  }

  const near = new IntersectionObserver((entries) => entries.forEach((x) => {
    if (!x.isIntersecting) return
    near.unobserve(x.target)
    // Without 3D the plain code in the page stays, and the section needs no scroll of its own.
    load().then((THREE) => grow(x.target, THREE)).catch(() => x.target.closest('.grove').classList.add('flat'))
  }), { rootMargin: '900px 0px' })
  document.querySelectorAll('[data-tree]').forEach((x) => near.observe(x))
}
