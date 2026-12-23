import test from 'node:test'
import assert from 'node:assert/strict'
import { paintLens } from '../browser-extension/glass.js'

test('the lens bends opposing edges inward and leaves the center neutral', () => {
  for (const [w,h,r] of [[183,42,14],[70,34,17],[26,24,12]]) {
    const map = new Uint8ClampedArray(w*h*16)
    const light = new Uint8ClampedArray(map.length)
    paintLens(w,h,r,map,light)
    const pixel = (x:number,y:number) => 4*(2*w*y+x)
    assert(map[pixel(0,h)] > 220)
    assert(map[pixel(2*w-1,h)] < 35)
    assert(map[pixel(w,0)+1] > 220)
    assert(map[pixel(w,2*h-1)+1] < 35)
    assert.equal(map[pixel(w,h)],128)
    assert.equal(map[pixel(w,h)+1],128)
    assert.equal(light[pixel(w,h)+3],0)
    assert(light[pixel(w,1)+3] > 50)
  }
})
