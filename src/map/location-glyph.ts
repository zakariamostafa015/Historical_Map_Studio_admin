const glyphs = {
  settlement: ["0001000", "0011100", "0111110", "0101010", "0101010", "0111110", "0000000"],
  mountain: ["0001000", "0011100", "0010100", "0110110", "0100100", "1111111", "0000000"],
  cave: ["0011100", "0111110", "1111111", "1101011", "1100011", "1100011", "0000000"],
  monument: ["0001000", "0011100", "0111110", "0101010", "0101010", "1111111", "0000000"],
  site: ["0100000", "0111110", "0100110", "0111110", "0100000", "0100000", "0000000"],
  water: ["0001000", "0011100", "0111110", "0111110", "0111110", "0011100", "0000000"],
} as const;

export type LocationGlyph = keyof typeof glyphs;

export function locationGlyph(category: string): LocationGlyph {
  switch (category) {
    case "city": case "town": case "village": case "settlement": return "settlement";
    case "mountain": case "hill": return "mountain";
    case "cave": return "cave";
    case "mosque": case "landmark": case "monument": case "building": return "monument";
    case "well": case "river": case "water": return "water";
    default: return "site";
  }
}

export function locationGlyphImages() {
  const width = 64;
  const cell = 3;
  const origin = Math.floor((width - cell * 7) / 2);
  return Object.entries(glyphs).map(([id, design]) => {
    const data = new Uint8Array(width * width * 4);
    design.forEach((row, y) => Array.from(row).forEach((pixel, x) => {
      if (pixel !== "1") return;
      for (let dy = 0; dy < cell; dy++) for (let dx = 0; dx < cell; dx++) {
        const index = ((origin + y * cell + dy) * width + origin + x * cell + dx) * 4;
        data.set([255, 255, 255, 255], index);
      }
    }));
    return { id, width, height: width, data };
  });
}

const digits = [
  "111101101101111", "010110010010111", "111001111100111", "111001111001111", "101101111001001",
  "111100111001111", "111100111101111", "111001010010010", "111101111101111", "111101111001111",
];

export function clusterCountImage(label: string) {
  const width = label.length * 8;
  const height = 12;
  const data = new Uint8Array(width * height * 4);
  Array.from(label).forEach((digit, index) => {
    const design = digit === "+" ? "000010111010000" : digits[Number(digit)];
    Array.from(design).forEach((pixel, cell) => {
      if (pixel !== "1") return;
      const x = index * 8 + 1 + (cell % 3) * 2;
      const y = 1 + Math.floor(cell / 3) * 2;
      for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) {
        data.set([255, 255, 255, 255], ((y + dy) * width + x + dx) * 4);
      }
    });
  });
  return { width, height, data };
}
