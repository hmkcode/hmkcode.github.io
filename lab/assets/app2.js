"use strict";
const $ = (id) => document.getElementById(id),
num = (id) => Number($(id).value),
fmt = (n) =>
Number(n || 0).toLocaleString(undefined, {
maximumFractionDigits: 2,
}),
BBL = 6.28981077;
let depthSurfaces = [],
depthSeq = 1;
let bodies = [],
selected = new Set(),
seq = 1,
profile = [],
yaw = 0.65,
pitch = 0.3,
zoom = 1,
panX = 0,
panY = 0,
focus = { x: 0, y: 0, z: 0 },
fitScale = 1,
drag = null,
profileDrag = -1;
const canvas = $("scene"),
ctx = canvas.getContext("2d");
function notice(s) {
$("status").textContent = s;
}
function clamp(v, a, b) {
return Math.max(a, Math.min(b, v));
}
function profileFor(shape) {
const a = num("dtop"),
b = num("dmax"),
c = num("dbottom");
let ds;
switch (shape) {
case "cylinder":
ds = [a, a, a, a, a];
break;
case "cone":
ds = [a, (a + c) * 0.5, c, c, c];
break;
case "stepped":
ds = [a, a, b * 0.65, b * 0.65, c];
break;
case "hourglass":
ds = [b, b * 0.75, a, b * 0.8, c];
break;
case "pear":
ds = [a, a * 0.9, b * 0.58, b, c];
break;
default:
ds = [a, a * 0.9, b * 0.58, b, c];
}
return [0, 0.2, 0.45, 0.75, 1].map((t, i) => ({
t,
d: Math.max(0, ds[i]),
}));
}
function getProfile() {
return $("shape").value === "custom" && profile.length > 1
? profile
: profileFor($("shape").value);
}
function diameter(t, p) {
t = clamp(t, 0, 1);
for (let i = 1; i < p.length; i++)
if (t <= p[i].t) {
let f = (t - p[i - 1].t) / (p[i].t - p[i - 1].t || 1);
return p[i - 1].d + (p[i].d - p[i - 1].d) * f;
}
return p[p.length - 1].d;
}
function integrate(p, h) {
let n = 250,
sum = 0;
for (let i = 0; i < n; i++) {
let t = (i + 0.5) / n,
r = diameter(t, p) / 2;
sum += (Math.PI * r * r * h) / n;
}
return sum;
}
function makeBody(name, x, y, top, bottom, p, kind = "generated") {
if (!(bottom > top)) throw Error("Bottom depth must exceed top depth");
let surface = [],
interior = [],
n = Math.max(
8,
Math.ceil((bottom - top) / Math.max(1, num("surfstep"))),
),
stepXY = Math.max(1, num("xystep")),
stepZ = Math.max(1, num("zstep")),
maxPoints = Math.max(100, num("limit"));
for (let i = 0; i <= n; i++) {
let t = i / n,
z = top + t * (bottom - top),
r = diameter(t, p) / 2,
around = Math.max(
    12,
    Math.min(144, Math.ceil((2 * Math.PI * r) / Math.max(2, stepXY))),
);
for (let j = 0; j < around; j++) {
let a = (2 * Math.PI * j) / around;
surface.push([x + r * Math.cos(a), y + r * Math.sin(a), z]);
}
}
outer: for (let z = top + stepZ / 2; z < bottom; z += stepZ) {
let r = diameter((z - top) / (bottom - top), p) / 2;
for (let dx = -r; dx <= r; dx += stepXY)
for (let dy = -r; dy <= r; dy += stepXY)
    if (dx * dx + dy * dy <= r * r) {
    interior.push([x + dx, y + dy, z]);
    if (interior.length >= maxPoints) break outer;
    }
}
return {
id: seq++,
name,
x,
y,
top,
bottom,
kind,
profile: p.map((q) => ({ ...q })),
surface,
original: [],
interior,
volume: integrate(p, bottom - top),
visible: true,
well: true,
};
}
function convexHull(pts) {
let a = pts
.map((p) => [p[0], p[1]])
.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
if (a.length < 3) return a;
let cross = (o, p, q) =>
(p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]);
let lo = [],
hi = [];
for (let p of a) {
while (
lo.length > 1 &&
cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0
)
lo.pop();
lo.push(p);
}
for (let p of a.reverse()) {
while (
hi.length > 1 &&
cross(hi[hi.length - 2], hi[hi.length - 1], p) <= 0
)
hi.pop();
hi.push(p);
}
lo.pop();
hi.pop();
return lo.concat(hi);
}
function area(poly) {
let a = 0;
for (let i = 0; i < poly.length; i++) {
let p = poly[i],
q = poly[(i + 1) % poly.length];
a += p[0] * q[1] - q[0] * p[1];
}
return Math.abs(a) / 2;
}
function inside(x, y, poly) {
let ok = false;
for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
let a = poly[i],
b = poly[j];
if (
a[1] > y != b[1] > y &&
x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]
)
ok = !ok;
}
return ok;
}
function importedBody(name, points) {
let z = points.map((p) => p[2]),
top = Math.min(...z),
bottom = Math.max(...z),
x = points.reduce((s, p) => s + p[0], 0) / points.length,
y = points.reduce((s, p) => s + p[1], 0) / points.length;
return {
id: seq++,
name,
x,
y,
top,
bottom,
kind: "imported",
profile: [],
surface: [],
original: points,
interior: [],
volume: 0,
visible: true,
well: false,
};
}
function fillBody(b) {
if (b.kind !== "imported") return;
let thick = Math.max(0.1, num("slice")),
xy = Math.max(1, num("xystep")),
dz = Math.max(0.1, num("zstep")),
max = Math.max(100, num("limit")),
slices = [];
for (let z = b.top; z <= b.bottom; z += thick) {
let pts = b.original.filter(
(p) => Math.abs(p[2] - z) <= thick * 0.75,
);
if (pts.length >= 3) {
let hull = convexHull(pts);
if (hull.length >= 3 && area(hull) > 0)
    slices.push({ z, hull, area: area(hull) });
}
}
if (slices.length < 2) {
notice(
"Insufficient boundary coverage for " +
    b.name +
    "; need at least two valid depth slices",
);
return;
}
b.volume = 0;
for (let i = 1; i < slices.length; i++)
b.volume +=
(slices[i - 1].area + slices[i].area) *
0.5 *
(slices[i].z - slices[i - 1].z);
b.surface = [];
for (let s of slices)
for (let p of s.hull) b.surface.push([p[0], p[1], s.z]);
b.interior = [];
outer: for (
let z = slices[0].z;
z <= slices[slices.length - 1].z;
z += dz
) {
let nearest = slices.reduce((a, c) =>
Math.abs(c.z - z) < Math.abs(a.z - z) ? c : a,
);
let h = nearest.hull,
minX = Math.min(...h.map((p) => p[0])),
maxX = Math.max(...h.map((p) => p[0])),
minY = Math.min(...h.map((p) => p[1])),
maxY = Math.max(...h.map((p) => p[1]));
for (let x = minX + xy / 2; x <= maxX; x += xy)
for (let y = minY + xy / 2; y <= maxY; y += xy)
    if (inside(x, y, h)) {
    b.interior.push([x, y, z]);
    if (b.interior.length >= max) break outer;
    }
}
notice(
"Filled " +
b.name +
" with " +
fmt(b.interior.length) +
" interior points using " +
slices.length +
" depth slices",
);
}
function parseTable(text) {
let lines = text
.trim()
.split(/\r?\n/)
.filter((s) => s.trim());
if (!lines.length) return [];
let sep = lines[0].includes("\t")
? "\t"
: lines[0].includes(";")
? ";"
: lines[0].includes(",")
    ? ","
    : null;
return lines.map((line) =>
sep
? line.split(sep).map((s) => s.trim().replace(/^"|"$/g, ""))
: line.trim().split(/\s+/),
);
}
function parseXYZ(text, defaultName) {
let rows = parseTable(text),
header = rows[0].map((s) => s.toUpperCase()),
has =
header.includes("X") &&
header.includes("Y") &&
header.includes("Z");
let xi = has ? header.indexOf("X") : 0,
yi = has ? header.indexOf("Y") : 1,
zi = has ? header.indexOf("Z") : 2,
ni = has
? Math.max(
    header.indexOf("BODY"),
    header.indexOf("WELL"),
    header.indexOf("NAME"),
    )
: -1;
if (!has && rows[0].length >= 4 && isNaN(Number(rows[0][0]))) {
ni = 0;
xi = 1;
yi = 2;
zi = 3;
}
let groups = new Map();
for (let row of rows.slice(has ? 1 : 0)) {
let x = Number(row[xi]),
y = Number(row[yi]),
z = Number(row[zi]);
if (![x, y, z].every(Number.isFinite)) continue;
let name = ni >= 0 ? row[ni] || defaultName : defaultName;
if (!groups.has(name)) groups.set(name, []);
groups.get(name).push([x, y, z]);
}
let count = 0;
for (let [name, pts] of groups) {
if (pts.length < 3) continue;
let b = importedBody(name, pts);
bodies.push(b);
selected.add(b.id);
count++;
}
notice("Imported " + count + " XYZ shape(s)");
update();
fitAll();
}
function parseWells(text) {
let rows = parseTable(text),
header = rows[0].map((s) => s.toUpperCase()),
has = header.includes("X") && header.includes("Y");
let ix = has ? header.indexOf("X") : 1,
iy = has ? header.indexOf("Y") : 2,
iname = has
? Math.max(header.indexOf("WELL"), header.indexOf("NAME"))
: 0,
it = has ? header.indexOf("TOP") : 3,
ib = has ? header.indexOf("BOTTOM") : 4,
p = getProfile(),
count = 0;
for (let r of rows.slice(has ? 1 : 0)) {
let x = Number(r[ix]),
y = Number(r[iy]),
top =
    it >= 0 && r[it] !== undefined && r[it] !== ""
    ? Number(r[it])
    : num("top"),
bottom =
    ib >= 0 && r[ib] !== undefined && r[ib] !== ""
    ? Number(r[ib])
    : num("bottom");
if (![x, y, top, bottom].every(Number.isFinite) || bottom <= top)
continue;
let b = makeBody(
r[iname] || "Well-" + (count + 1),
x,
y,
top,
bottom,
p,
);
bodies.push(b);
selected.add(b.id);
count++;
}
notice("Created " + count + " bodies from well table");
update();
fitAll();
}
function project(p, w, h) {
let x = p[0] - focus.x,
y = p[1] - focus.y,
z = (p[2] - focus.z) * Number($("zExag").value || 1),
cy = Math.cos(yaw),
sy = Math.sin(yaw),
cp = Math.cos(pitch),
sp = Math.sin(pitch),
rx = x * cy - y * sy,
ry = x * sy + y * cy,
rz = -z,
yy = ry * cp - rz * sp;
return [
w / 2 + rx * fitScale * zoom + panX,
h / 2 - yy * fitScale * zoom + panY,
];
}
function resize() {
let r = canvas.getBoundingClientRect(),
d = window.devicePixelRatio || 1;
canvas.width = Math.max(1, Math.floor(r.width * d));
canvas.height = Math.max(1, Math.floor(r.height * d));
ctx.setTransform(d, 0, 0, d, 0, 0);
draw();
}
function sample(points, max) {
let step = Math.max(1, Math.ceil(points.length / max));
let out = [];
for (let i = 0; i < points.length; i += step) out.push(points[i]);
return out;
} // V9 offline painter's algorithm: triangulated ring surface with directional shading.
function renderShadedSweep(b, w, h) {
let rings = new Map();
for (let p of b.surface) {
let key = p[2];
if (!rings.has(key)) rings.set(key, []);
rings.get(key).push(p);
}
let levels = [...rings.values()].sort((a, b) => a[0][2] - b[0][2]);
if (levels.length < 2) return;
let triangles = [],
cy = Math.cos(yaw),
sy = Math.sin(yaw),
cp = Math.cos(pitch),
sp = Math.sin(pitch);
function depth(p) {
let x = p[0] - focus.x,
y = p[1] - focus.y,
z = -(p[2] - focus.z) * Number($("zExag").value || 1);
let ry = x * sy + y * cy;
return ry * sp + z * cp;
}
function triangle(a, b, c) {
let ab = [
    b[0] - a[0],
    b[1] - a[1],
    (b[2] - a[2]) * Number($("zExag").value || 1),
],
ac = [
    c[0] - a[0],
    c[1] - a[1],
    (c[2] - a[2]) * Number($("zExag").value || 1),
];
let nx = ab[1] * ac[2] - ab[2] * ac[1],
ny = ab[2] * ac[0] - ab[0] * ac[2],
nz = ab[0] * ac[1] - ab[1] * ac[0],
len = Math.hypot(nx, ny, nz) || 1;
let light = Math.abs((nx * 0.35 + ny * -0.45 + nz * 0.82) / len);
triangles.push({
pts: [project(a, w, h), project(b, w, h), project(c, w, h)],
d: (depth(a) + depth(b) + depth(c)) / 3,
light,
});
}
// Resample rings by their angular index. Generated rings are angularly ordered.
let steps = 48;
for (let k = 0; k < levels.length - 1; k++) {
let r0 = levels[k],
r1 = levels[k + 1];
for (let j = 0; j < steps; j++) {
let a = r0[Math.floor((j * r0.length) / steps) % r0.length],
    b = r0[Math.floor(((j + 1) * r0.length) / steps) % r0.length],
    c = r1[Math.floor((j * r1.length) / steps) % r1.length],
    d = r1[Math.floor(((j + 1) * r1.length) / steps) % r1.length];
triangle(a, b, c);
triangle(b, d, c);
}
}
// Draw farther triangles first, with semi-transparent fill and optional edges.
triangles.sort((a, b) => b.d - a.d);
let alpha = Number($("opacitySlider").value || 45) / 100;
for (let t of triangles) {
let lum = Math.round(100 + 125 * t.light);
ctx.fillStyle = `rgba(${Math.round(lum * 0.26)},${Math.round(lum * 0.79)},${lum},${alpha})`;
ctx.beginPath();
ctx.moveTo(...t.pts[0]);
ctx.lineTo(...t.pts[1]);
ctx.lineTo(...t.pts[2]);
ctx.closePath();
ctx.fill();
if ($("meshEdges").checked) {
ctx.strokeStyle = "rgba(125,213,239,.22)";
ctx.lineWidth = 0.55;
ctx.stroke();
}
}
}
function draw() {
let w = canvas.clientWidth,
h = canvas.clientHeight;
ctx.clearRect(0, 0, w, h);
ctx.fillStyle = "#06111f";
ctx.fillRect(0, 0, w, h);
for (let ds of depthSurfaces) {
if (!ds.visible) continue;
let pts = sample(
ds.points,
Math.max(
    100,
    Math.floor(
    (Number($("previewLimit").value) || 16000) /
        Math.max(1, depthSurfaces.length),
    ),
),
);
ctx.fillStyle = ds.color;
for (let pt of pts) {
let q = project(pt, w, h);
ctx.fillRect(q[0] - 1.5, q[1] - 1.5, 3, 3);
}
}
let vis = bodies.filter((b) => b.visible),
max = Math.max(100, Number($("previewLimit").value) || 16000),
per = Math.max(100, Math.floor(max / Math.max(1, vis.length * 3))),
mode = $("mode").value,
pointSize = clamp(num("pointSize") || 2, 1, 8),
count = 0;
for (let b of vis) {
let showSweep = ["sweep", "both", "all"].includes(mode),
showSurf = ["points", "both", "all"].includes(mode),
showInt = ["interior", "all", "both"].includes(mode),
showOrig = ["points", "all", "both"].includes(mode);
if (showSweep && b.surface.length > 2 && $("surfVisible").checked) {
renderShadedSweep(b, w, h);
}
function dots(arr, color) {
ctx.fillStyle = color;
for (let p of sample(arr, per)) {
    let q = project(p, w, h);
    ctx.fillRect(q[0], q[1], pointSize, pointSize);
    count++;
}
}
if (showSurf && $("surfVisible").checked) dots(b.surface, "#41b8ed");
if (showOrig && $("origVisible").checked) dots(b.original, "#ffb85f");
if (showInt && $("interVisible").checked) dots(b.interior, "#32d5a4");
if ($("wellsVisible").checked && b.well) {
ctx.strokeStyle = "#fff";
ctx.lineWidth = 2;
let a = project([b.x, b.y, b.top], w, h),
    c = project([b.x, b.y, b.bottom], w, h);
ctx.beginPath();
ctx.moveTo(...a);
ctx.lineTo(...c);
ctx.stroke();
}
}
$("hudCount").textContent =
fmt(count) + " displayed points · " + vis.length + " visible bodies";
}
function fitAll(only) {
let bs = only ? [only] : bodies.filter((b) => b.visible);
if (!bs.length && !depthSurfaces.some((d) => d.visible)) {
focus = { x: 0, y: 0, z: 0 };
fitScale = 1;
draw();
return;
}
let min = [Infinity, Infinity, Infinity],
max = [-Infinity, -Infinity, -Infinity];
for (let b of bs) {
let arr = b.original.length ? b.original : b.surface;
let step = Math.max(1, Math.floor(arr.length / 3000));
for (let i = 0; i < arr.length; i += step)
for (let j = 0; j < 3; j++) {
    min[j] = Math.min(min[j], arr[i][j]);
    max[j] = Math.max(max[j], arr[i][j]);
}
if (!arr.length) {
let r = Math.max(...b.profile.map((q) => q.d), 1) / 2;
for (let j = 0; j < 3; j++) {
    let a = j === 0 ? b.x - r : j === 1 ? b.y - r : b.top,
    c = j === 0 ? b.x + r : j === 1 ? b.y + r : b.bottom;
    min[j] = Math.min(min[j], a);
    max[j] = Math.max(max[j], c);
}
}
}
for (let ds of depthSurfaces) {
if (!ds.visible || only) continue;
for (let p of sample(ds.points, 3000))
for (let j = 0; j < 3; j++) {
    min[j] = Math.min(min[j], p[j]);
    max[j] = Math.max(max[j], p[j]);
}
}
focus = {
x: (min[0] + max[0]) / 2,
y: (min[1] + max[1]) / 2,
z: (min[2] + max[2]) / 2,
};
let span = Math.max(
max[0] - min[0],
max[1] - min[1],
max[2] - min[2],
1,
);
fitScale =
(Math.min(canvas.clientWidth, canvas.clientHeight) * 0.65) / span;
zoom = 1;
panX = panY = 0;
draw();
}
function update() {
renderDepthTree();
let tree = $("treeItems");
tree.innerHTML = "";
for (let b of bodies) {
let el = document.createElement("div");
el.className = "treeitem";
let head = document.createElement("div");
head.className = "treehead";
let check = document.createElement("input");
check.type = "checkbox";
check.checked = b.visible;
check.title = "Toggle visibility";
check.onchange = () => {
b.visible = check.checked;
draw();
};
let sel = document.createElement("input");
sel.type = "checkbox";
sel.checked = selected.has(b.id);
sel.title = "Select for export or filling";
sel.onchange = () => {
sel.checked ? selected.add(b.id) : selected.delete(b.id);
};
let name = document.createElement("strong");
name.textContent = b.name;
head.append(check, sel, name);
el.append(head);
let sub = document.createElement("div");
sub.className = "small";
sub.textContent =
b.kind +
" · " +
fmt(b.original.length + b.surface.length + b.interior.length) +
" points · " +
fmt(b.volume * BBL) +
" bbl";
el.append(sub);
let act = document.createElement("div");
act.className = "actions";
let z = document.createElement("button");
z.textContent = "Zoom to";
z.onclick = () => fitAll(b);
let rename = document.createElement("button");
rename.textContent = "Rename";
rename.onclick = () => {
let n = prompt("Body name", b.name);
if (n && n.trim()) {
    b.name = n.trim();
    update();
}
};
let del = document.createElement("button");
del.textContent = "Delete";
del.onclick = () => {
bodies = bodies.filter((q) => q.id !== b.id);
selected.delete(b.id);
update();
fitAll();
};
act.append(z, rename, del);
el.append(act);
tree.append(el);
}
let surface = bodies.reduce(
(s, b) => s + b.surface.length + b.original.length,
0,
),
inter = bodies.reduce((s, b) => s + b.interior.length, 0),
vol = bodies.reduce((s, b) => s + b.volume, 0);
$("mBodies").textContent = fmt(bodies.length);
$("mSurface").textContent = fmt(surface);
$("mInterior").textContent = fmt(inter);
$("mBbl").textContent = fmt(vol * BBL);
$("volumeRows").innerHTML =
bodies
.map(
    (b) =>
    `<tr><td>${escapeHtml(b.name)}</td><td>${fmt(b.volume)}</td><td>${fmt(b.volume * BBL)}</td><td>${((b.volume * BBL) / 1e6).toFixed(3)}</td></tr>`,
)
.join("") +
`<tr><th>TOTAL</th><th>${fmt(vol)}</th><th>${fmt(vol * BBL)}</th><th>${((vol * BBL) / 1e6).toFixed(3)}</th></tr>`;
$("infoRows").innerHTML = bodies
.map(
(b) =>
    `<tr><td>${escapeHtml(b.name)}</td><td>${fmt(b.x)}</td><td>${fmt(b.y)}</td><td>${fmt(b.top)}</td><td>${fmt(b.bottom)}</td><td>${b.kind}</td></tr>`,
)
.join("");
draw();
}
function escapeHtml(s) {
return String(s).replace(
/[&<>"']/g,
(c) =>
({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
})[c],
);
}
function download(name, header, rows) {
let blob = new Blob(
[header + "\n", ...rows.map((r) => r.join(",") + "\n")],
{ type: "text/csv;charset=utf-8" },
),
url = URL.createObjectURL(blob),
a = document.createElement("a");
a.href = url;
a.download = name;
a.click();
setTimeout(() => URL.revokeObjectURL(url), 1500);
}
function exportPoints(type, onlySelected = false) {
let rows = [];
for (let b of bodies) {
if (onlySelected && !selected.has(b.id)) continue;
let sets =
type === "new"
    ? [["interior", b.interior]]
    : [
        ["original", b.original],
        ["surface", b.surface],
        ["interior", b.interior],
    ];
for (let [kind, arr] of sets)
for (let p of arr) rows.push([b.name, kind, ...p]);
}
download("well_body_" + type + ".csv", "BODY,POINT_TYPE,X,Y,Z", rows);
notice("Exported " + fmt(rows.length) + " XYZ points");
}
function redrawProfile() {
let c = $("profileChart"),
r = c.getBoundingClientRect(),
d = devicePixelRatio || 1;
c.width = r.width * d;
c.height = r.height * d;
let x = c.getContext("2d");
x.setTransform(d, 0, 0, d, 0, 0);
let w = r.width,
h = r.height,
p = getProfile(),
max = Math.max(10, ...p.map((q) => q.d)) * 1.15;
x.clearRect(0, 0, w, h);
x.fillStyle = "#081a2d";
x.fillRect(0, 0, w, h);
x.strokeStyle = "#25465f";
for (let i = 0; i <= 4; i++) {
let y = 18 + (i * (h - 35)) / 4;
x.beginPath();
x.moveTo(35, y);
x.lineTo(w - 12, y);
x.stroke();
}
x.strokeStyle = "#5ed4e3";
x.lineWidth = 2;
x.beginPath();
p.forEach((q, i) => {
let xx = 35 + (q.d / max) * (w - 50),
yy = 18 + q.t * (h - 35);
i ? x.lineTo(xx, yy) : x.moveTo(xx, yy);
});
x.stroke();
for (let q of p) {
let xx = 35 + (q.d / max) * (w - 50),
yy = 18 + q.t * (h - 35);
x.fillStyle = "#ffcd68";
x.beginPath();
x.arc(xx, yy, 4, 0, Math.PI * 2);
x.fill();
}
x.fillStyle = "#abc8dc";
x.font = "10px Segoe UI";
x.fillText("Top", 4, 20);
x.fillText("Bottom", 3, h - 9);
x.fillText("Diameter →", w - 94, h - 8);
c.dataset.max = max;
let rows = $("profileRows");
rows.innerHTML = "";
p.forEach((q, i) => {
let row = document.createElement("div");
row.className = "grid2";
let t = document.createElement("input");
t.type = "number";
t.min = 0;
t.max = 100;
t.step = 1;
t.value = (q.t * 100).toFixed(1);
t.title = "Depth percent";
let v = document.createElement("input");
v.type = "number";
v.min = 0;
v.value = q.d.toFixed(2);
v.title = "Diameter (m)";
let change = () => {
profile = getProfile().map((o) => ({ ...o }));
profile[i] = {
    t: clamp(Number(t.value) / 100, 0, 1),
    d: Math.max(0, Number(v.value)),
};
profile.sort((a, b) => a.t - b.t);
$("shape").value = "custom";
redrawProfile();
};
t.onchange = change;
v.onchange = change;
row.append(t, v);
rows.append(row);
});
}
function profilePos(e) {
let r = $("profileChart").getBoundingClientRect(),
max = Number($("profileChart").dataset.max) || 200;
return {
t: clamp((e.clientY - r.top - 18) / (r.height - 35), 0, 1),
d: Math.max(0, ((e.clientX - r.left - 35) / (r.width - 50)) * max),
};
}
$("profileChart").addEventListener("pointerdown", (e) => {
let p = getProfile(),
q = profilePos(e),
max = Number($("profileChart").dataset.max) || 200,
r = $("profileChart").getBoundingClientRect();
let idx = p.findIndex(
(o) =>
Math.hypot(
    (o.t - q.t) * (r.height - 35),
    ((o.d - q.d) / max) * (r.width - 50),
) < 14,
);
if (idx >= 0) {
profile = p.map((v) => ({ ...v }));
profileDrag = idx;
$("profileChart").setPointerCapture(e.pointerId);
}
});
$("profileChart").addEventListener("pointermove", (e) => {
if (profileDrag < 0) return;
let q = profilePos(e),
i = profileDrag;
profile[i].d = q.d;
if (i > 0 && i < profile.length - 1)
profile[i].t = clamp(
q.t,
profile[i - 1].t + 0.001,
profile[i + 1].t - 0.001,
);
$("shape").value = "custom";
redrawProfile();
});
$("profileChart").addEventListener("pointerup", () => (profileDrag = -1));
$("profileChart").addEventListener("dblclick", (e) => {
let q = profilePos(e);
profile = getProfile().map((v) => ({ ...v }));
profile.push(q);
profile.sort((a, b) => a.t - b.t);
$("shape").value = "custom";
redrawProfile();
});
$("addProfile").onclick = () => {
profile = getProfile().map((q) => ({ ...q }));
let i = profile.findIndex((p, j) => j && p.t - profile[j - 1].t > 0.05);
if (i > 0)
profile.splice(i, 0, {
t: (profile[i - 1].t + profile[i].t) / 2,
d: (profile[i - 1].d + profile[i].d) / 2,
});
$("shape").value = "custom";
redrawProfile();
};
$("resetProfile").onclick = () => {
profile = [];
$("shape").value = "pear";
redrawProfile();
};
$("shape").onchange = redrawProfile;
["dtop", "dmax", "dbottom"].forEach(
(id) => ($(id).onchange = redrawProfile),
);

function parseDepthSurface(text, name) {
let rows = parseTable(text);
if (!rows.length) throw Error("No data");
let header = rows[0].map((v) => v.trim().toUpperCase());
let has =
header.includes("X") && header.includes("Y") && header.includes("Z");
let ix = has ? header.indexOf("X") : 0,
iy = has ? header.indexOf("Y") : 1,
iz = has ? header.indexOf("Z") : 2;
let pts = [];
for (let r of rows.slice(has ? 1 : 0)) {
let p = [Number(r[ix]), Number(r[iy]), Number(r[iz])];
if (p.every(Number.isFinite)) pts.push(p);
}
if (pts.length < 3) throw Error("Need at least 3 valid XYZ rows");
let ds = {
id: depthSeq++,
name: name || "Depth Surface",
points: pts,
visible: true,
color: ["#f4c76b", "#bd98ff", "#66d9e8", "#e48aa8"][
(depthSeq - 2) % 4
],
};
depthSurfaces.push(ds);
renderDepthTree();
fitAll();
notice(
"Loaded depth surface " +
ds.name +
" (" +
fmt(pts.length) +
" points)",
);
}
function renderDepthTree() {
let html = "";
for (let ds of depthSurfaces) {
html +=
'<div class="surface-item"><strong>' +
escapeHtml(ds.name) +
'</strong><div class="small">' +
fmt(ds.points.length) +
' XYZ points · depth horizon</div><div class="actions"><label><input type="checkbox" data-depth-toggle="' +
ds.id +
'" ' +
(ds.visible ? "checked" : "") +
'> Visible</label><button data-depth-zoom="' +
ds.id +
'">Zoom to</button><button data-depth-delete="' +
ds.id +
'">Delete</button></div></div>';
}
for (let id of ["surfaceTree", "surfaceTable"]) {
let el = $(id);
if (el)
el.innerHTML =
    html || '<p class="small">No depth surfaces loaded.</p>';
}
}
function depthAction(e) {
let el = e.target;
let id = Number(
el.dataset.depthToggle ||
el.dataset.depthZoom ||
el.dataset.depthDelete,
);
if (!id) return;
let ds = depthSurfaces.find((d) => d.id === id);
if (!ds) return;
if (el.dataset.depthToggle) {
ds.visible = el.checked;
renderDepthTree();
draw();
} else if (el.dataset.depthDelete) {
depthSurfaces = depthSurfaces.filter((d) => d !== ds);
renderDepthTree();
fitAll();
} else {
let pts = ds.points,
min = [Infinity, Infinity, Infinity],
max = [-Infinity, -Infinity, -Infinity];
for (let p of sample(pts, 5000))
for (let j = 0; j < 3; j++) {
    min[j] = Math.min(min[j], p[j]);
    max[j] = Math.max(max[j], p[j]);
}
focus = {
x: (min[0] + max[0]) / 2,
y: (min[1] + max[1]) / 2,
z: (min[2] + max[2]) / 2,
};
fitScale =
(Math.min(canvas.clientWidth, canvas.clientHeight) * 0.72) /
Math.max(1, ...max.map((v, j) => v - min[j]));
zoom = 1;
panX = panY = 0;
draw();
}
}
$("surfaceTree").addEventListener("click", depthAction);
$("surfaceTree").addEventListener("change", depthAction);
$("surfaceTable").addEventListener("click", depthAction);
$("surfaceTable").addEventListener("change", depthAction);
$("addDepth").onclick = () => {
try {
parseDepthSurface($("depthPaste").value, $("depthName").value);
} catch (e) {
notice("Depth surface: " + e.message);
}
};
$("loadDepth").onclick = () => $("depthFile").click();
$("depthFile").onchange = async (e) => {
let f = e.target.files[0];
if (f) {
try {
parseDepthSurface(await f.text(), $("depthName").value || f.name);
} catch (err) {
notice(err.message);
}
}
e.target.value = "";
};
$("exportDepth").onclick = () =>
download(
"depth_surfaces_xyz.csv",
"SURFACE,X,Y,Z",
depthSurfaces
.filter((d) => d.visible)
.flatMap((d) => d.points.map((p) => [d.name, ...p])),
);
$("create").onclick = () => {
try {
let b = makeBody(
$("wellName").value || "Well-" + seq,
num("wx"),
num("wy"),
num("top"),
num("bottom"),
getProfile(),
);
bodies.push(b);
selected.add(b.id);
notice(
"Generated " +
    b.name +
    " · " +
    fmt(b.interior.length) +
    " interior points",
);
update();
fitAll();
} catch (e) {
notice(e.message);
}
};
$("clearGen").onclick = () => {
bodies = bodies.filter((b) => b.kind === "imported");
selected = new Set(
[...selected].filter((id) => bodies.some((b) => b.id === id)),
);
update();
fitAll();
};
$("pasteWells").onclick = () => {
try {
parseWells($("wellsPaste").value);
} catch (e) {
notice("Well import error: " + e.message);
}
};
$("pasteXYZ").onclick = () => {
try {
parseXYZ(
$("xyzPaste").value,
$("importName").value || "Imported-" + seq,
);
} catch (e) {
notice("XYZ import error: " + e.message);
}
};
$("importWells").onclick = () => $("wellFile").click();
$("importXYZ").onclick = () => $("xyzFile").click();
$("wellFile").onchange = async (e) => {
let f = e.target.files[0];
if (f) parseWells(await f.text());
e.target.value = "";
};
$("xyzFile").onchange = async (e) => {
let f = e.target.files[0];
if (f) parseXYZ(await f.text(), f.name.replace(/\.[^.]+$/, ""));
e.target.value = "";
};
$("fillSelected").onclick = () => {
for (let b of bodies)
if (selected.has(b.id) && b.kind === "imported") fillBody(b);
update();
};
$("fitAll").onclick = () => fitAll();
$("resetView").onclick = () => {
yaw = 0.65;
pitch = 0.3;
fitAll();
};
$("showAll").onclick = () => {
bodies.forEach((b) => (b.visible = true));
update();
};
$("hideAll").onclick = () => {
bodies.forEach((b) => (b.visible = false));
update();
};
$("exportAll").onclick = () => exportPoints("all");
$("exportSelected").onclick = () => exportPoints("selected", true);
$("exportNew").onclick = () => exportPoints("new");
$("exportWells").onclick = () =>
download(
"well_information.csv",
"WELL,X,Y,TOP,BOTTOM,TYPE",
bodies.map((b) => [b.name, b.x, b.y, b.top, b.bottom, b.kind]),
);
$("exportVolume").onclick = () =>
download(
"body_volumes.csv",
"BODY,VOLUME_M3,VOLUME_US_BBL,VOLUME_MMBbl",
bodies.map((b) => [
b.name,
b.volume,
b.volume * BBL,
(b.volume * BBL) / 1e6,
]),
);
for (let id of [
"opacitySlider",
"zExag",
"meshEdges",
"mode",
"wellsVisible",
"surfVisible",
"origVisible",
"interVisible",
"previewLimit",
"pointSize",
])
$(id).addEventListener("change", draw);
$("tabs").onclick = (e) => {
let btn = e.target.closest("button[data-tab]");
if (!btn) return;
document
.querySelectorAll(".tabs button")
.forEach((b) => b.classList.toggle("active", b === btn));
document
.querySelectorAll(".tab")
.forEach((t) =>
t.classList.toggle("active", t.id === btn.dataset.tab),
);
if (btn.dataset.tab === "profile") redrawProfile();
};
$("opacitySlider").addEventListener("input", () => {
$("opacityValue").textContent = $("opacitySlider").value + "%";
draw();
});
$("viewTop").onclick = () => {
yaw = 0;
pitch = 1.5;
draw();
};
$("viewSide").onclick = () => {
yaw = 0;
pitch = 0;
draw();
};
canvas.addEventListener("pointerdown", (e) => {
drag = { x: e.clientX, y: e.clientY, shift: e.shiftKey };
canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener("pointermove", (e) => {
if (!drag) return;
let dx = e.clientX - drag.x,
dy = e.clientY - drag.y;
if (drag.shift) {
panX += dx;
panY += dy;
} else {
yaw += dx * 0.008;
pitch = clamp(pitch + dy * 0.008, -1.5, 1.5);
}
drag.x = e.clientX;
drag.y = e.clientY;
draw();
});
canvas.addEventListener("pointerup", () => (drag = null));
canvas.addEventListener(
"wheel",
(e) => {
e.preventDefault();
zoom = clamp(zoom * Math.exp(-e.deltaY * 0.001), 0.02, 100);
draw();
},
{ passive: false },
);
new ResizeObserver(resize).observe($("viewer"));
window.addEventListener("resize", () => {
resize();
redrawProfile();
});
update();
setTimeout(() => {
resize();
redrawProfile();
$("create").click();
}, 100);
</script>
<script>
(function () {
const layout = document.querySelector(".layout");
const toggle = document.getElementById("compactToggle");
if (toggle && layout) {
toggle.addEventListener("click", () => {
layout.classList.toggle("tools-collapsed");
toggle.textContent = layout.classList.contains("tools-collapsed")
    ? "☰ Show tools"
    : "☰ Tools";
window.dispatchEvent(new Event("resize"));
});
}
const cards = [
...document.querySelectorAll(".tools-panel section.card"),
];
document.querySelectorAll("[data-jump]").forEach((b) =>
b.addEventListener("click", () => {
const c = cards[Number(b.dataset.jump)];
if (c) {
    c.scrollIntoView({ behavior: "smooth", block: "start" });
    c.animate(
    [{ outlineColor: "#28c6d8" }, { outlineColor: "transparent" }],
    { duration: 850 },
    );
}
}),
);
})();
