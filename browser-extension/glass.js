// Shared by the extension popup and the React desktop controls.
// Rounded-rectangle optics based on https://aave.com/design/building-glass-for-the-web
const maps = new Map()
let sequence = 0

function lensMaps(w, h, r) {
  const key = [w, h, r].join('/')
  if (maps.has(key)) return maps.get(key)
  const canvas = document.createElement('canvas')
  // Two samples per CSS pixel keep the narrow highlight smooth on high-DPI screens.
  const width = canvas.width = w * 2
  const height = canvas.height = h * 2
  const ctx = canvas.getContext('2d')
  const map = ctx.createImageData(width, height)
  const light = ctx.createImageData(width, height)
  paintLens(w,h,r,map.data,light.data)
  ctx.putImageData(map, 0, 0)
  const displacement = canvas.toDataURL()
  ctx.putImageData(light, 0, 0)
  const result = {displacement, highlight:canvas.toDataURL()}
  if (maps.size >= 32) maps.delete(maps.keys().next().value)
  maps.set(key,result)
  return result
}

const ns = 'http://www.w3.org/2000/svg'
function svg(parent, tag, attributes) {
  const node = document.createElementNS(ns, tag)
  for (const [name,value] of Object.entries(attributes)) node.setAttribute(name, String(value))
  parent.append(node)
  return node
}

// Only the decorative layer is filtered. Its siblings retain normal hit testing and text.
export function mountGlass(surface, radius = 99, strength = 12) {
  const defs = svg(surface.parentElement,'svg',{width:0,height:0,'aria-hidden':true})
  defs.style.position = 'absolute'
  const observer = new ResizeObserver(([entry]) => {
    const w = Math.round(entry.contentRect.width)
    const h = Math.round(entry.contentRect.height)
    if (!w || !h) return
    const { displacement, highlight } = lensMaps(w,h,Math.min(radius,w/2,h/2))
    const id = 'dayarc-lens-'+(++sequence)
    defs.replaceChildren()
    const filter = svg(defs,'filter',{id, x:0,y:0,width:'100%',height:'100%','color-interpolation-filters':'sRGB'})
    const bounds = {x:0,y:0,width:w,height:h,preserveAspectRatio:'none'}
    svg(filter,'feImage',{...bounds,href:displacement,result:'map'})
    for (let channel = 0; channel < 3; channel++) {
      svg(filter,'feDisplacementMap',{in:'SourceGraphic',in2:'map',scale:strength+(channel-1)*1.4,xChannelSelector:'R',yChannelSelector:'G'})
      const matrix = Array(20).fill(0)
      matrix[channel*6] = matrix[18] = 1
      svg(filter,'feColorMatrix',{values:matrix.join(' '),result:'c'+channel})
    }
    svg(filter,'feBlend',{in:'c0',in2:'c1',mode:'screen',result:'rg'})
    svg(filter,'feBlend',{in:'rg',in2:'c2',mode:'screen',result:'rgb'})
    svg(filter,'feImage',{...bounds,href:highlight,result:'light'})
    svg(filter,'feComposite',{in:'light',in2:'rgb',operator:'over'})
    surface.style.filter = 'url(#'+id+')'
  })
  observer.observe(surface)
  return () => {
    observer.disconnect()
    surface.style.removeProperty('filter')
    defs.remove()
  }
}


// Fill two RGBA buffers at double resolution, independently of DOM layout.
export function paintLens(w,h,r,map,light) {
  const width = w*2, height = h*2
  const rim = Math.min(r, 10)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = r - (x + .5) / 2
      const dy = r - (y + .5) / 2
      const corner = Math.hypot(Math.max(dx, 0), Math.max(dy, 0))
      const inset = r - corner - Math.min(0, Math.max(dx, dy))
      const nx = corner ? Math.max(dx, 0) / corner : Number(dx > dy)
      const ny = corner ? Math.max(dy, 0) / corner : Number(dy >= dx)
      const bend = Math.pow(Math.max(0, 1 - Math.abs(inset) / rim), 2)
      // Mirror the normal in each quadrant. Neutral RG leaves central pixels intact.
      for (let sy = 1; sy >= -1; sy -= 2) {
        for (let sx = 1; sx >= -1; sx -= 2) {
          const i = 4 * ((sy > 0 ? y : height-1-y) * width + (sx > 0 ? x : width-1-x))
          map[i] = 127.5 + 127.5 * sx * nx * bend
          map[i+1] = 127.5 + 127.5 * sy * ny * bend
          map[i+3] = 255
          const reflection = Math.pow(Math.abs(.56*sx*nx + .83*sy*ny), 4)
          light[i] = light[i+1] = light[i+2] = 255
          light[i+3] = 220 * reflection * Math.exp(-Math.abs(inset-.65)*1.35)
        }
      }
    }
  }
}
