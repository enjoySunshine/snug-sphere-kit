const test = require('ava')

const { minimumEnclosingCircle2, minimumEnclosingSphere3 } = require('./minimumEnclosingSphere')

const dist2 = (a, b) => {
  let sum = 0
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const av = a[i] || 0
    const bv = b[i] || 0
    sum += (av - bv) * (av - bv)
  }
  return sum
}

const containsAll = (sphere, points) => {
  const r2 = sphere[1] * sphere[1]
  return points.every((p) => dist2(sphere[0], p) <= r2 * (1 + 1e-12) + 1e-12)
}

test('minimumEnclosingCircle2: square is bounded by its circumcircle', (t) => {
  const points = [[0, 0], [2, 0], [2, 2], [0, 2]]
  const sphere = minimumEnclosingCircle2(points)
  t.deepEqual(sphere, [[1, 1, 0], 1.4142135623730951])
  t.true(containsAll(sphere, points))
})

test('minimumEnclosingCircle2: acute triangle is bounded by its circumcircle', (t) => {
  const points = [[0, 0], [4, 0], [1, 3]]
  const sphere = minimumEnclosingCircle2(points)
  t.deepEqual(sphere, [[2, 1, 0], 2.23606797749979])
  t.true(containsAll(sphere, points))
  // every vertex lies on the sphere
  points.forEach((p) => t.true(Math.abs(Math.sqrt(dist2(sphere[0], p)) - sphere[1]) < 1e-12))
})

test('minimumEnclosingCircle2: obtuse triangle collapses onto its longest edge', (t) => {
  const points = [[0, 0], [5, 1], [1, 2]]
  const sphere = minimumEnclosingCircle2(points)
  t.deepEqual(sphere, [[2.5, 0.5, 0], 2.5495097567963927])
  t.true(containsAll(sphere, points))
  // the third vertex is strictly inside the diameter sphere of the longest edge
  t.true(Math.sqrt(dist2(sphere[0], [1, 2])) < sphere[1])
})

test('minimumEnclosingCircle2: handles empty, single and collinear points', (t) => {
  t.deepEqual(minimumEnclosingCircle2([]), [[0, 0, 0], 0])
  t.deepEqual(minimumEnclosingCircle2([[3, 4]]), [[3, 4, 0], 0])
  t.deepEqual(minimumEnclosingCircle2([[0, 0], [2, 0], [5, 0]]), [[2.5, 0, 0], 2.5])
})

test('minimumEnclosingCircle2: ignores duplicate points', (t) => {
  const sphere = minimumEnclosingCircle2([[0, 0], [5, 1], [5, 1], [1, 2], [0, 0]])
  t.deepEqual(sphere, [[2.5, 0.5, 0], 2.5495097567963927])
})

test('minimumEnclosingSphere3: cube is bounded by its circumsphere', (t) => {
  const points = [
    [0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0],
    [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]
  ]
  const sphere = minimumEnclosingSphere3(points)
  t.deepEqual(sphere, [[0.5, 0.5, 0.5], 0.8660254037844386])
  t.true(containsAll(sphere, points))
})

test('minimumEnclosingSphere3: tetrahedron uses the smallest enclosing sphere', (t) => {
  const points = [[0, 0, 0], [6, 0, 0], [0, 1, 0], [0, 0, 1]]
  const sphere = minimumEnclosingSphere3(points)
  // the sphere through the three non-origin vertices already contains the origin,
  // so it is smaller than the four-point circumsphere
  t.deepEqual(sphere, [[2.958904109589041, 0.2534246575342466, 0.2534246575342466], 3.0621417878287613])
  t.true(containsAll(sphere, points))
  // the origin is strictly inside, the other three lie on the sphere
  t.true(Math.sqrt(dist2(sphere[0], [0, 0, 0])) < sphere[1])
  ;[[6, 0, 0], [0, 1, 0], [0, 0, 1]].forEach((p) =>
    t.true(Math.abs(Math.sqrt(dist2(sphere[0], p)) - sphere[1]) < 1e-12))
})

test('minimumEnclosingSphere3: handles coplanar and collinear points', (t) => {
  t.deepEqual(minimumEnclosingSphere3([[0, 0, 0], [2, 0, 0], [2, 2, 0], [0, 2, 0]]),
    [[1, 1, 0], 1.4142135623730951])
  t.deepEqual(minimumEnclosingSphere3([[0, 0, 0], [2, 0, 0], [5, 0, 0]]), [[2.5, 0, 0], 2.5])
  t.deepEqual(minimumEnclosingSphere3([]), [[0, 0, 0], 0])
})

test('minimumEnclosingSphere3: ignores duplicate shared vertices', (t) => {
  const unique = [[0, 0, 0], [6, 0, 0], [0, 1, 0], [0, 0, 1]]
  const withDuplicates = unique.concat([[6, 0, 0], [0, 1, 0], [0, 0, 0], [0, 0, 1]])
  t.deepEqual(minimumEnclosingSphere3(withDuplicates), minimumEnclosingSphere3(unique))
})

test('minimumEnclosingSphere3: is deterministic across calls', (t) => {
  const points = [[0, 0, 0], [6, 0, 0], [0, 1, 0], [0, 0, 1]]
  const first = minimumEnclosingSphere3(points)
  for (let i = 0; i < 10; i++) t.deepEqual(minimumEnclosingSphere3(points), first)
})
