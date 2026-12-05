const vec2 = require('../maths/vec2')
const vec3 = require('../maths/vec3')

/*
 * Compute the minimum enclosing circle of a set of 2D points (z is kept as 0).
 * Deterministic Welzl-style recursion over the points in their given order.
 * @param {Array} points - array of [x, y] points
 * @returns {[[x, y, z], radius]} center (3D, z = 0) and radius
 */
const minimumEnclosingCircle2 = (points2D) => {
  // remove duplicate points so boundary sets never contain repeated vertices
  const points = []
  const seen = new Set()
  points2D.forEach((p) => {
    const key = `${p[0]}|${p[1]}`
    if (!seen.has(key)) {
      seen.add(key)
      points.push(p)
    }
  })

  const circleFrom2Points = (a, b) => {
    const center = [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, 0]
    const radius = Math.hypot(a[0] - b[0], a[1] - b[1]) * 0.5
    return [center, radius]
  }

  const circleFrom3Points = (a, b, c) => {
    const ax = a[0]; const ay = a[1]
    const bx = b[0]; const by = b[1]
    const cx = c[0]; const cy = c[1]
    const determinant = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by))
    const a2 = ax * ax + ay * ay
    const b2 = bx * bx + by * by
    const c2 = cx * cx + cy * cy
    const ux = (a2 * (by - cy) + b2 * (cy - ay) + c2 * (ay - by)) / determinant
    const uy = (a2 * (cx - bx) + b2 * (ax - cx) + c2 * (bx - ax)) / determinant
    return [[ux, uy, 0], Math.hypot(ux - ax, uy - ay)]
  }

  const trivialCircle = (boundary) => {
    if (boundary.length === 1) return [[boundary[0][0], boundary[0][1], 0], 0]
    if (boundary.length === 2) return circleFrom2Points(boundary[0], boundary[1])
    return circleFrom3Points(boundary[0], boundary[1], boundary[2])
  }

  const contains = (circle, point) =>
    vec2.squaredDistance(circle[0], point) <= circle[1] * circle[1] * (1 + Number.EPSILON * 1024)

  const welzl = (count, boundary) => {
    if (count === 0 || boundary.length === 3) {
      return boundary.length === 0 ? [[0, 0, 0], 0] : trivialCircle(boundary)
    }
    const point = points[count - 1]
    const circle = welzl(count - 1, boundary)
    if (contains(circle, point)) return circle
    return welzl(count - 1, boundary.concat([point]))
  }

  return welzl(points.length, [])
}

/*
 * Compute the minimum enclosing sphere of a set of 3D points.
 * Deterministic Welzl-style recursion over the points in their given order.
 * @param {Array} points - array of [x, y, z] points
 * @returns {[[x, y, z], radius]} center and radius
 */
const minimumEnclosingSphere3 = (points3D) => {
  // remove duplicate points (vertices are shared across polygons)
  const points = []
  const seen = new Set()
  points3D.forEach((p) => {
    const key = `${p[0]}|${p[1]}|${p[2]}`
    if (!seen.has(key)) {
      seen.add(key)
      points.push(p)
    }
  })

  const sphereFrom2Points = (a, b) => {
    const center = vec3.scale(vec3.create(), vec3.add(vec3.create(), a, b), 0.5)
    const radius = vec3.distance(a, b) * 0.5
    return [center, radius]
  }

  // circumsphere of three points; the center lies in the plane of the points
  const sphereFrom3Points = (a, b, c) => {
    const ab = vec3.subtract(vec3.create(), b, a)
    const ac = vec3.subtract(vec3.create(), c, a)
    // collinear points: fall back to the two farthest points
    const crossLength2 = vec3.squaredLength(vec3.cross(vec3.create(), ab, ac))
    const scale2 = vec3.squaredLength(ab) * vec3.squaredLength(ac)
    if (crossLength2 <= scale2 * Number.EPSILON * 2) {
      const distances = [
        vec3.squaredDistance(a, b),
        vec3.squaredDistance(a, c),
        vec3.squaredDistance(b, c)
      ]
      const farthest = distances.indexOf(Math.max.apply(null, distances))
      const pairs = [[a, b], [a, c], [b, c]]
      return sphereFrom2Points(pairs[farthest][0], pairs[farthest][1])
    }
    const ab2 = vec3.dot(ab, ab)
    const ac2 = vec3.dot(ac, ac)
    const abac = vec3.dot(ab, ac)
    const determinant = ab2 * ac2 - abac * abac
    const rhsB = (vec3.dot(b, b) - vec3.dot(a, a)) * 0.5 - vec3.dot(ab, a)
    const rhsC = (vec3.dot(c, c) - vec3.dot(a, a)) * 0.5 - vec3.dot(ac, a)
    const s = (rhsB * ac2 - rhsC * abac) / determinant
    const t = (ab2 * rhsC - abac * rhsB) / determinant
    const center = vec3.clone(a)
    vec3.add(center, center, vec3.scale(vec3.create(), ab, s))
    vec3.add(center, center, vec3.scale(vec3.create(), ac, t))
    return [center, vec3.distance(center, a)]
  }

  const determinant3 = (m) =>
    m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
    m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
    m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0])

  // circumsphere through four non-coplanar points
  const sphereFrom4Points = (a, b, c, d) => {
    const rows = [
      vec3.subtract(vec3.create(), b, a),
      vec3.subtract(vec3.create(), c, a),
      vec3.subtract(vec3.create(), d, a)
    ]
    const rhs = rows.map((row) => vec3.dot(row, row) * 0.5)
    const determinant = determinant3(rows)
    // coplanar / degenerate points: smallest sphere built from any three of them
    const scale = rows.reduce((product, row) => product * vec3.length(row), 1)
    if (Math.abs(determinant) <= scale * Number.EPSILON * 2) {
      const candidates = [
        sphereFrom3Points(a, b, c),
        sphereFrom3Points(a, b, d),
        sphereFrom3Points(a, c, d),
        sphereFrom3Points(b, c, d)
      ]
      return candidates.reduce((best, sphere) => (sphere[1] < best[1] ? sphere : best))
    }
    const replaced = (column) => rows.map((row, i) => row.map((value, j) => (j === column ? rhs[i] : value)))
    const u = [
      determinant3(replaced(0)) / determinant,
      determinant3(replaced(1)) / determinant,
      determinant3(replaced(2)) / determinant
    ]
    const center = vec3.add(vec3.create(), a, u)
    return [center, vec3.length(u)]
  }

  const trivialSphere = (boundary) => {
    if (boundary.length === 1) return [vec3.clone(boundary[0]), 0]
    if (boundary.length === 2) return sphereFrom2Points(boundary[0], boundary[1])
    if (boundary.length === 3) return sphereFrom3Points(boundary[0], boundary[1], boundary[2])
    return sphereFrom4Points(boundary[0], boundary[1], boundary[2], boundary[3])
  }

  const contains = (sphere, point) =>
    vec3.squaredDistance(sphere[0], point) <= sphere[1] * sphere[1] * (1 + Number.EPSILON * 1024)

  const welzl = (count, boundary) => {
    if (count === 0 || boundary.length === 4) {
      return boundary.length === 0 ? [[0, 0, 0], 0] : trivialSphere(boundary)
    }
    const point = points[count - 1]
    const sphere = welzl(count - 1, boundary)
    if (contains(sphere, point)) return sphere
    return welzl(count - 1, boundary.concat([point]))
  }

  return welzl(points.length, [])
}

module.exports = { minimumEnclosingCircle2, minimumEnclosingSphere3 }
