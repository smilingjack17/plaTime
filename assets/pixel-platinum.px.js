// The platinum token settles after one short shine. The site also ships a still frame.
pal({
  n: "#111a35", d: "#253f78", b: "#3a68aa", m: "#6797de",
  i: "#a6cdff", l: "#d4eaff", w: "#f5fbff", v: "#a987f1"
})

sprite("pixel-platinum", { w: 48, h: 42 },
  poly([16, 31, 32, 31, 39, 37, 34, 40, 14, 40, 9, 37], "n"),
  poly([13, 34, 35, 34, 38, 37, 34, 39, 14, 39, 10, 37], "d"),
  rect(17, 35, 14, 2, "m"), rect(13, 37, 21, 1, "b"), rect(20, 38, 8, 1, "v"),
  poly([20, 23, 28, 23, 28, 27, 33, 29, 33, 34, 15, 34, 15, 29, 20, 27], "n"),
  rect(21, 23, 6, 7, "m"), rect(22, 24, 2, 4, "l"),
  rect(17, 29, 14, 4, "b"), rect(18, 29, 12, 2, "l"), rect(19, 32, 10, 1, "m"),
  poly([13, 14, 8, 14, 8, 19, 10, 22, 17, 24, 18, 20, 13, 19], "n"),
  poly([35, 14, 40, 14, 40, 19, 38, 22, 31, 24, 30, 20, 35, 19], "n"),
  rect(9, 15, 6, 2, "i"), rect(10, 17, 2, 3, "m"), rect(12, 20, 4, 1, "i"),
  rect(33, 15, 6, 2, "i"), rect(36, 17, 2, 3, "m"), rect(32, 20, 4, 1, "i"),
  poly([12, 10, 36, 10, 35, 20, 30, 25, 18, 25, 13, 20], "n"),
  poly([14, 11, 34, 11, 33, 20, 29, 24, 19, 24, 15, 20], "m"),
  poly([15, 13, 32, 13, 31, 20, 27, 23, 20, 23, 16, 19], "i"),
  rect(14, 11, 20, 2, "w"), rect(15, 13, 2, 5, "l"),
  rect(29, 19, 2, 3, "b"), rect(22, 15, 4, 5, "d"),
  rect(23, 14, 2, 7, "d"), rect(23, 16, 2, 3, "l"),
  rect(7, 10, 1, 1, "m"), rect(42, 24, 1, 1, "v"))

const spark = (x, y, color) => [rect(x - 2, y, 5, 1, color), rect(x, y - 2, 1, 5, color)]

anim("pixel-platinum-spark", { w: 48, h: 42, loop: false },
  stamp("pixel-platinum", 0, 0),
  frame({ ms: 240 }, rect(32, 7, 1, 1, "i")),
  frame({ ms: 120 }, ...spark(34, 8, "i"), rect(20, 12, 3, 1, "l")),
  frame({ ms: 130 }, ...spark(37, 6, "w"), rect(25, 12, 4, 1, "w"), rect(24, 13, 2, 5, "l")),
  frame({ ms: 145 }, rect(37, 6, 1, 1, "i"), ...spark(11, 25, "v"), rect(31, 12, 2, 3, "w")),
  frame({ ms: 180 }, rect(11, 25, 1, 1, "i"), ...spark(42, 27, "l")),
  frame({ ms: 360 }, rect(42, 27, 1, 1, "m")),
  frame({ ms: 440 }))
