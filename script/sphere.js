const Module = require("module")
const path = require("path")

const root = path.resolve(__dirname, "..")
const mapped = {
  "@jscad/modeling": path.join(root, "packages/modeling"),
  "@jscad/array-utils": path.join(root, "packages/utils/array-utils"),
  "@jscad/io-utils": path.join(root, "packages/io/io-utils")
}
const resolveFilename = Module._resolveFilename
Module._resolveFilename = function (request, parent, isMain, options) {
  if (Object.prototype.hasOwnProperty.call(mapped, request)) {
    return resolveFilename.call(this, mapped[request], parent, isMain, options)
  }
  return resolveFilename.call(this, request, parent, isMain, options)
}

const modeling = require("../packages/modeling")
const { geom2, path2, geom3, poly3 } = modeling.geometries
const sphere = modeling.measurements.measureBoundingSphere

const show = (name, geometry) => {
  const found = sphere(geometry)
  console.log(name, JSON.stringify(found[0]), found[1])
}

show("方板", geom2.fromPoints([[0, 0], [2, 0], [2, 2], [0, 2]]))
show("锐角", geom2.fromPoints([[0, 0], [4, 0], [1, 3]]))
show("斜片", geom2.fromPoints([[0, 0], [5, 1], [1, 2]]))
show("折线", path2.fromPoints({}, [[0, 0], [5, 1], [1, 2]]))
show("方块", modeling.primitives.cuboid({ size: [1, 1, 1], center: [0.5, 0.5, 0.5] }))

const corners = [[0, 0, 0], [6, 0, 0], [0, 1, 0], [0, 0, 1]]
const faces = [[0, 2, 1], [0, 1, 3], [0, 3, 2], [1, 2, 3]].map((ids) => poly3.create(ids.map((i) => corners[i])))
show("尖块", geom3.create(faces))
