const test = require('ava')

const { geom2, geom3, path2, poly3 } = require('../geometries')

const { line, rectangle, ellipsoid, cuboid } = require('../primitives')

const { measureBoundingSphere } = require('./index')

test('measureBoundingSphere (single objects)', (t) => {
  const aline = line([[10, 10], [15, 15]])
  const arect = rectangle()
  const aellipsoid = ellipsoid({ radius: [5, 10, 15], center: [5, 5, 5] })

  const apath2 = path2.create()
  const ageom2 = geom2.create()
  const ageom3 = geom3.create()

  const n = null
  const o = {}
  const x = 'hi'

  const lbounds = measureBoundingSphere(aline)
  const rbounds = measureBoundingSphere(arect)
  const cbounds = measureBoundingSphere(aellipsoid)

  const p2bounds = measureBoundingSphere(apath2)
  const g2bounds = measureBoundingSphere(ageom2)
  const g3bounds = measureBoundingSphere(ageom3)

  const nbounds = measureBoundingSphere(n)
  const obounds = measureBoundingSphere(o)
  const xbounds = measureBoundingSphere(x)

  t.deepEqual(lbounds, [[12.5, 12.5, 0], 3.5355339059327378])
  t.deepEqual(rbounds, [[0, 0, 0], 1.4142135623730951])
  t.deepEqual(cbounds, [[5, 5, 5], 15])

  t.deepEqual(p2bounds, [[0, 0, 0], 0])
  t.deepEqual(g2bounds, [[0, 0, 0], 0])
  t.deepEqual(g3bounds, [[0, 0, 0], 0])

  t.deepEqual(nbounds, [[0, 0, 0], 0])
  t.deepEqual(obounds, [[0, 0, 0], 0])
  t.deepEqual(xbounds, [[0, 0, 0], 0])
})

test('measureBoundingSphere (multiple objects)', (t) => {
  const aline = line([[10, 10], [15, 15]])
  const arect = rectangle()
  const aellipsoid = ellipsoid({ radius: [5, 10, 15], center: [5, 5, 5] })
  const o = {}

  let allbounds = measureBoundingSphere(aline, arect, aellipsoid, o)
  t.deepEqual(allbounds, [[[12.5, 12.5, 0], 3.5355339059327378], [[0, 0, 0], 1.4142135623730951], [[5, 5, 5], 15], [[0, 0, 0], 0]])

  // test caching
  allbounds = measureBoundingSphere(aline, arect, aellipsoid, o)
  t.deepEqual(allbounds, [[[12.5, 12.5, 0], 3.5355339059327378], [[0, 0, 0], 1.4142135623730951], [[5, 5, 5], 15], [[0, 0, 0], 0]])
})

test('measureBoundingSphere (smallest enclosing sphere of the packing parts)', (t) => {
  const plate = geom2.fromPoints([[0, 0], [2, 0], [2, 2], [0, 2]])
  const acute = geom2.fromPoints([[0, 0], [4, 0], [1, 3]])
  const slice = geom2.fromPoints([[0, 0], [5, 1], [1, 2]])
  const openPath = path2.fromPoints({}, [[0, 0], [5, 1], [1, 2]])
  const block = cuboid({ size: [1, 1, 1], center: [0.5, 0.5, 0.5] })

  t.deepEqual(measureBoundingSphere(plate), [[1, 1, 0], 1.4142135623730951])
  t.deepEqual(measureBoundingSphere(acute), [[2, 1, 0], 2.23606797749979])
  t.deepEqual(measureBoundingSphere(slice), [[2.5, 0.5, 0], 2.5495097567963927])
  // the open path over the same points gets the same sphere as the face
  t.deepEqual(measureBoundingSphere(openPath), [[2.5, 0.5, 0], 2.5495097567963927])
  t.deepEqual(measureBoundingSphere(block), [[0.5, 0.5, 0.5], 0.8660254037844386])

  const corners = [[0, 0, 0], [6, 0, 0], [0, 1, 0], [0, 0, 1]]
  const faces = [[0, 2, 1], [0, 1, 3], [0, 3, 2], [1, 2, 3]]
    .map((ids) => poly3.create(ids.map((i) => corners[i])))
  const spike = geom3.create(faces)
  t.deepEqual(measureBoundingSphere(spike),
    [[2.958904109589041, 0.2534246575342466, 0.2534246575342466], 3.0621417878287613])
})
