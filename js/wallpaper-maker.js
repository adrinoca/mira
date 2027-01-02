const PALETTES = {
  espresso: ['#30211C', '#FFF0DE'],
  ink: ['#192435', '#EFF5FC'],
  olive: ['#272E22', '#F6F1DF'],
  sand: ['#EBDBC5', '#352922'],
}

const SAMPLES = ['travel_1', 'home_1', 'calm_1', 'growth_1']
const FILE_LIMIT = 4
const root = document.querySelector('[data-wallpaper-maker]')
const canvas = root.querySelector('canvas')
const context = canvas.getContext('2d')
const picker = root.querySelector('#wallpaper-photos')
const title = root.querySelector('#wallpaper-title')
const color = root.querySelector('#wallpaper-color')
const download = root.querySelector('[data-wallpaper-download]')
const sample = root.querySelector('[data-wallpaper-sample]')
const status = root.querySelector('[data-wallpaper-status]')
let images = []
let request = 0
let temporaryLink

function photoSlots(count) {
  const left = 95
  const top = 890
  const width = 1100
  const height = 1430
  const gap = 28
  const halfWidth = (width - gap) / 2
  const halfHeight = (height - gap) / 2
  const right = left + halfWidth + gap
  const bottom = top + halfHeight + gap
  const full = [left, top, width, height]
  const upper = [left, top, width, halfHeight]
  const lower = [left, bottom, width, halfHeight]
  const tiles = [[left, top], [right, top], [left, bottom], [right, bottom]]
    .map(([x, y]) => [x, y, halfWidth, halfHeight])

  return [[full], [upper, lower], [upper, ...tiles.slice(2)], tiles][Math.max(1, count) - 1]
}

function drawPhoto(image, [x, y, width, height]) {
  context.save()
  context.beginPath()
  context.roundRect(x, y, width, height, 36)
  context.clip()
  if (image) {
    const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight)
    const drawWidth = image.naturalWidth * scale
    const drawHeight = image.naturalHeight * scale
    context.drawImage(image, x + (width - drawWidth) / 2, y + (height - drawHeight) / 2, drawWidth, drawHeight)
  } else {
    context.globalAlpha = 0.12
    context.fillRect(x, y, width, height)
  }
  context.restore()
}

function render() {
  const [background, foreground] = PALETTES[color.value]
  root.style.color = foreground
  context.fillStyle = background
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.fillStyle = foreground
  photoSlots(images.length).forEach((slot, i) => drawPhoto(images[i], slot))
  context.font = '74px Georgia, serif'
  context.textAlign = 'center'
  context.fillText(title.value.trim(), canvas.width / 2, 805, 1090)
}

function loadImage(source) {
  const image = new Image()
  image.src = source
  return image.decode().then(() => image)
}

async function loadPhotos(loaders, errorMessage) {
  const current = ++request
  download.disabled = true
  status.textContent = 'Loading photos…'
  try {
    const next = await Promise.all(loaders.map((load) => load()))
    if (current !== request) return
    images = next
    render()
    status.textContent = images.length === 1 ? 'One photo ready.' : `${images.length} photos ready.`
  } catch {
    if (current === request) status.textContent = errorMessage
  } finally {
    if (current === request) download.disabled = images.length === 0
  }
}

picker.addEventListener('change', () => {
  const files = Array.from(picker.files)
  picker.value = ''
  if (files.length === 0) return
  if (files.length > FILE_LIMIT) {
    status.textContent = 'Choose four photos or fewer.'
    return
  }
  const loaders = files.map((file) => async () => {
    const url = URL.createObjectURL(file)
    try {
      return await loadImage(url)
    } finally {
      URL.revokeObjectURL(url)
    }
  })
  loadPhotos(loaders, 'A photo couldn’t be opened. Try a JPEG, PNG or WebP.')
})

sample.addEventListener('click', () => {
  loadPhotos(SAMPLES.map((key) => () => loadImage(new URL(`../img/area_${key}-800.webp`, import.meta.url))),
    'The sample photos couldn’t load. Try choosing photos from your device.')
})

title.addEventListener('input', render)
color.addEventListener('change', render)
download.addEventListener('click', () => {
  const current = request
  download.disabled = true
  status.textContent = 'Preparing your PNG…'
  canvas.toBlob((blob) => {
    if (current !== request) return
    download.disabled = false
    if (!blob) {
      status.textContent = 'The PNG couldn’t be created. Try again.'
      return
    }
    if (temporaryLink) URL.revokeObjectURL(temporaryLink)
    temporaryLink = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = temporaryLink
    link.download = 'mira-vision-board.png'
    link.click()
    status.textContent = 'PNG ready. On iPhone, open it from Downloads and save it to Photos.'
  }, 'image/png')
})

render()
root.hidden = false
