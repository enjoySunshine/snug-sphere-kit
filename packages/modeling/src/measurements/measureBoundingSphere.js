const flatten = require('../utils/flatten')

const geom2 = require('../geometries/geom2')
const geom3 = require('../geometries/geom3')
const path2 = require('../geometries/path2')

const { minimumEnclosingCircle2, minimumEnclosingSphere3 } = require('./minimumEnclosingSphere')

const cacheOfBoundingSpheres = new WeakMap()

/*
 * Collect the unique 2D points of a path2 geometry.
 */
const path2Points = (geometry) => path2.toPoints(geometry)

/*
 * Collect the unique 2D points of a geom2 geometry from its sides.
 */
const geom2Points = (geometry) => {
  const points = []
  geom2.toSides(geometry).forEach((side) => {
    points.push(side[0])
  })
  return points
}

/*
 * Collect the unique 3D vertices of a geom3 geometry from its polygons.
 */
const geom3Points = (geometry) => {
  const points = []
  geom3.toPolygons(geometry).forEach((polygon) => {
    polygon.vertices.forEach((vertex) => points.push(vertex))
  })
  return points
}

/*
 * Measure the bounding sphere of the given (path2) geometry.
 * The sphere is the smallest sphere enclosing every point of the path.
 * @return {[[x, y, z], radius]} the bounding sphere for the geometry
 */
const measureBoundingSphereOfPath2 = (geometry) => {
  let boundingSphere = cacheOfBoundingSpheres.get(geometry)
  if (boundingSphere !== undefined) return boundingSphere

  boundingSphere = minimumEnclosingCircle2(path2Points(geometry))
  cacheOfBoundingSpheres.set(geometry, boundingSphere)

  return boundingSphere
}

/*
 * Measure the bounding sphere of the given (geom2) geometry.
 * The sphere is the smallest sphere enclosing every vertex of the geometry.
 * @return {[[x, y, z], radius]} the bounding sphere for the geometry
 */
const measureBoundingSphereOfGeom2 = (geometry) => {
  let boundingSphere = cacheOfBoundingSpheres.get(geometry)
  if (boundingSphere !== undefined) return boundingSphere

  boundingSphere = minimumEnclosingCircle2(geom2Points(geometry))
  cacheOfBoundingSpheres.set(geometry, boundingSphere)

  return boundingSphere
}

/*
 * Measure the bounding sphere of the given (geom3) geometry.
 * The sphere is the smallest sphere enclosing every vertex of the geometry.
 * @return {[[x, y, z], radius]} the bounding sphere for the geometry
 */
const measureBoundingSphereOfGeom3 = (geometry) => {
  let boundingSphere = cacheOfBoundingSpheres.get(geometry)
  if (boundingSphere !== undefined) return boundingSphere

  boundingSphere = minimumEnclosingSphere3(geom3Points(geometry))
  cacheOfBoundingSpheres.set(geometry, boundingSphere)

  return boundingSphere
}

/**
 * Measure the smallest enclosing sphere of the given geometries.
 * The sphere contains every vertex, and its radius is no larger than necessary.
 * @see https://en.wikipedia.org/wiki/Bounding_sphere
 * @param {...Object} geometries - the geometries to measure
 * @return {Array} the bounding sphere for each geometry, i.e. [center, radius]
 * @alias module:modeling/measurements.measureBoundingSphere
 *
 * @example
 * let bounds = measureBoundingSphere(cube())
 */
const measureBoundingSphere = (...geometries) => {
  geometries = flatten(geometries)

  const results = geometries.map((geometry) => {
    if (path2.isA(geometry)) return measureBoundingSphereOfPath2(geometry)
    if (geom2.isA(geometry)) return measureBoundingSphereOfGeom2(geometry)
    if (geom3.isA(geometry)) return measureBoundingSphereOfGeom3(geometry)
    return [[0, 0, 0], 0]
  })
  return results.length === 1 ? results[0] : results
}

module.exports = measureBoundingSphere
