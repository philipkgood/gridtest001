const stage = document.querySelector("[data-grid-stage]");

const IMAGE_FILES = [
  "images/SARAH_CHILDHOOD_001.jpg",
  "images/SARAH_CHILDHOOD_002.jpg",
  "images/SARAH_CHILDHOOD_003.jpg",
  "images/SARAH_CHILDHOOD_004.jpg",
  "images/SARAH_CHILDHOOD_005.jpg",
  "images/SARAH_CHILDHOOD_006.jpg",
  "images/SARAH_CHILDHOOD_007.jpg",
  "images/SARAH_CHILDHOOD_008.jpg",
  "images/SARAH_CHILDHOOD_009.jpg",
  "images/SARAH_CHILDHOOD_010.jpg",
  "images/SARAH_CHILDHOOD_011.jpg",
  "images/SARAH_CHILDHOOD_012.jpg",
  "images/SARAH_CHILDHOOD_013.jpg",
  "images/SARAH_CHILDHOOD_014.jpg",
  "images/SARAH_CHILDHOOD_015.jpg",
  "images/SARAH_CHILDHOOD_016.jpg",
  "images/SARAH_CHILDHOOD_017.jpg",
  "images/SARAH_CHILDHOOD_018.jpg",
];

const EXPANDED_SPAN = 3;
const GAP = 12;
const MIN_TILE_SIZE = 92;
const MAX_COLUMNS = 8;

let activeIndex = null;
let tiles = [];

const imagePalettes = [
  ["#30211a", "#b48556", "#f1dfbe"],
  ["#173042", "#3d92a0", "#e8d8b6"],
  ["#2b3d2c", "#7ba067", "#f2e4bf"],
  ["#4c223a", "#d78074", "#f6ddbf"],
  ["#20354b", "#6e9dc7", "#f8ecd2"],
  ["#4d3022", "#d4a15e", "#f4e7c4"],
];

function createArtDataUrl(index) {
  const [dark, mid, light] = imagePalettes[index % imagePalettes.length];
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">
      <defs>
        <linearGradient id="sky-${index}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${light}" />
          <stop offset="100%" stop-color="${mid}" />
        </linearGradient>
      </defs>
      <rect width="400" height="400" fill="url(#sky-${index})" />
      <circle cx="${80 + (index % 5) * 48}" cy="${84 + (index % 4) * 16}" r="42" fill="${dark}" fill-opacity="0.22" />
      <path d="M0 290 C90 ${180 + (index % 3) * 20}, 190 330, 400 210 L400 400 L0 400 Z" fill="${dark}" fill-opacity="0.92" />
      <path d="M0 320 C120 ${220 + (index % 4) * 16}, 240 372, 400 260 L400 400 L0 400 Z" fill="${mid}" fill-opacity="0.82" />
      <path d="M0 350 C140 ${290 + (index % 5) * 12}, 260 386, 400 318 L400 400 L0 400 Z" fill="${light}" fill-opacity="0.68" />
    </svg>
  `;

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function createTiles() {
  const { columns, rowsInView } = getMetrics();
  const tileCount = columns * (rowsInView + EXPANDED_SPAN + 1);

  stage.replaceChildren();
  tiles = Array.from({ length: tileCount }, (_, index) => {
    const button = document.createElement("button");
    button.className = "tile";
    button.type = "button";
    button.setAttribute("aria-label", `Expand image ${index + 1}`);

    const image = document.createElement("img");
    image.src = getImageSource(index);
    image.alt = "";
    image.draggable = false;
    button.appendChild(image);

    button.addEventListener("pointerenter", () => {
      activeIndex = index;
      layoutTiles();
    });

    button.addEventListener("pointerleave", () => {
      if (activeIndex === index) {
        activeIndex = null;
        layoutTiles();
      }
    });

    button.addEventListener("focus", () => {
      activeIndex = index;
      layoutTiles();
    });

    button.addEventListener("blur", () => {
      if (activeIndex === index) {
        activeIndex = null;
        layoutTiles();
      }
    });

    stage.appendChild(button);
    return button;
  });
}

function getImageSource(index) {
  if (IMAGE_FILES.length > 0) {
    return IMAGE_FILES[index % IMAGE_FILES.length];
  }

  return createArtDataUrl(index);
}

function getMetrics() {
  const { width, height } = stage.getBoundingClientRect();
  const safeWidth = Math.max(width, MIN_TILE_SIZE * 3);
  const columns = Math.max(
    EXPANDED_SPAN,
    Math.min(MAX_COLUMNS, Math.floor((safeWidth + GAP) / (MIN_TILE_SIZE + GAP)))
  );
  const tileSize = Math.floor((safeWidth - GAP * (columns - 1)) / columns);
  const rowsInView = Math.max(1, Math.ceil((height + GAP) / (tileSize + GAP)));

  return { height, columns, tileSize, rowsInView };
}

function canPlace(occupancy, row, column, span, columns) {
  if (column + span > columns) {
    return false;
  }

  for (let y = row; y < row + span; y += 1) {
    if (!occupancy[y]) {
      occupancy[y] = Array(columns).fill(false);
    }

    for (let x = column; x < column + span; x += 1) {
      if (occupancy[y][x]) {
        return false;
      }
    }
  }

  return true;
}

function markOccupied(occupancy, row, column, span) {
  for (let y = row; y < row + span; y += 1) {
    for (let x = column; x < column + span; x += 1) {
      occupancy[y][x] = true;
    }
  }
}

function computeLayout(columns) {
  const occupancy = [];
  const positions = [];

  for (let index = 0; index < tiles.length; index += 1) {
    const span = index === activeIndex ? EXPANDED_SPAN : 1;
    let placed = false;
    let row = 0;

    while (!placed) {
      for (let column = 0; column < columns; column += 1) {
        if (canPlace(occupancy, row, column, span, columns)) {
          markOccupied(occupancy, row, column, span);
          positions[index] = { row, column, span };
          placed = true;
          break;
        }
      }

      row += 1;
    }
  }

  return { positions, rowCount: occupancy.length };
}

function layoutTiles() {
  if (!tiles.length) {
    return;
  }

  if (activeIndex !== null && activeIndex >= tiles.length) {
    activeIndex = null;
  }

  const { columns, tileSize } = getMetrics();
  const { positions } = computeLayout(columns);

  tiles.forEach((tile, index) => {
    const { row, column, span } = positions[index];
    const size = tileSize * span + GAP * (span - 1);
    const x = column * (tileSize + GAP);
    const y = row * (tileSize + GAP);

    tile.style.width = `${size}px`;
    tile.style.height = `${size}px`;
    tile.style.transform = `translate(${x}px, ${y}px)`;
    tile.classList.toggle("active", index === activeIndex);
  });
}

createTiles();
layoutTiles();

window.addEventListener("resize", () => {
  createTiles();
  layoutTiles();
});
