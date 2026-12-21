import test from 'node:test'
import assert from 'node:assert/strict'
import { widthFor } from '../model.js'
import { square, drawing, reference, validLength, lineSize, projection, screenKey } from './metrics.js'

test('7-inch estimate and provisional panel share the LCD transform', () => {
  assert.ok(Math.abs(Math.hypot(square.width, square.height) - 177.8) < 1e-9)
  assert.deepEqual(drawing, { width: 85.92, height: 154.214 })
  for (const physical of [true, false]) {
    for (const px of [52, 160, 260, 1024]) {
      const { mm, zoom } = projection('actual', physical, px, 2)
      assert.ok(Math.abs((widthFor(physical) * zoom * reference) / px - mm.width) < 1e-9)
      assert.ok(Math.abs((1024 * zoom * reference) / px - mm.height) < 1e-9)
      assert.equal(projection('fit', physical, px, 2).zoom, null)
    }
  }
})
test('integer factors stay square and compensate for DPR', () => {
  for (const ratio of [0.75, 1, 1.25, 2, 3]) {
    for (const factor of [1, 2, 3, 4]) {
      const { physical, zoom } = projection(String(factor), true, null, ratio)
      assert.equal(physical, false)
      assert.equal(zoom * ratio, factor)
    }
  }
})
test('calibration rejects invalid measurements and keeps short references proportional', () => {
  for (const bad of [undefined, null, 0, 51, 1025, NaN, Infinity, 100.5, '200']) {
    assert.equal(validLength(bad), false)
    assert.equal(projection('actual', false, bad, 1).zoom, null)
  }
  for (const width of [240, 400, 720]) {
    for (const px of [52, 160, 240, 520, 1024]) {
      const span = lineSize(px, width)
      assert.ok(span.width <= width)
      assert.equal((span.width * reference) / span.mm, px)
    }
  }
})
test('profiles survive rotation and isolate screen sizes, densities and touch displays', () => {
  const key = (w, h, dpr = 2, mobile = true) => screenKey({ width: w, height: h }, dpr, mobile)
  assert.equal(key(390, 844), key(844, 390))
  assert.notEqual(key(390, 844), key(390, 844, 3))
  assert.notEqual(key(390, 844), key(390, 844, 2, false))
  assert.notEqual(key(390, 844), key(392, 844))
})
