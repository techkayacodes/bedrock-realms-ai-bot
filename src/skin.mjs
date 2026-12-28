import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_SKIN_PATH = path.resolve(__dirname, '..', 'skins', 'movie-steve.png');

// --- Minimal pure-Node PNG encoder & decoder (RGBA 8-bit, zero native deps!) ---

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

export function encodeRgbaToPng(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter None
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

export function decodePngToRgba(pngBuffer) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (!pngBuffer.subarray(0, 8).equals(sig)) {
    throw new Error('Invalid PNG signature');
  }
  let offset = 8;
  let width = 0;
  let height = 0;
  let colorType = 6;
  const idatChunks = [];
  while (offset + 8 <= pngBuffer.length) {
    const len = pngBuffer.readUInt32BE(offset);
    const type = pngBuffer.toString('ascii', offset + 4, offset + 8);
    const data = pngBuffer.subarray(offset + 8, offset + 8 + len);
    offset += 12 + len;
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      colorType = data[9];
    } else if (type === 'IDAT') {
      idatChunks.push(data);
    } else if (type === 'IEND') {
      break;
    }
  }
  const bpp = colorType === 6 ? 4 : colorType === 2 ? 3 : 4;
  const inflated = zlib.inflateSync(Buffer.concat(idatChunks));
  const rowBytes = width * bpp;
  const out = Buffer.alloc(width * height * 4);
  const prevRow = Buffer.alloc(rowBytes);
  const curRow = Buffer.alloc(rowBytes);

  for (let y = 0; y < height; y++) {
    const filter = inflated[y * (rowBytes + 1)];
    for (let x = 0; x < rowBytes; x++) {
      const rawByte = inflated[y * (rowBytes + 1) + 1 + x];
      const a = x >= bpp ? curRow[x - bpp] : 0;
      const b = prevRow[x];
      const c = x >= bpp ? prevRow[x - bpp] : 0;
      let val = rawByte;
      if (filter === 1) val = (rawByte + a) & 0xff;
      else if (filter === 2) val = (rawByte + b) & 0xff;
      else if (filter === 3) val = (rawByte + ((a + b) >> 1)) & 0xff;
      else if (filter === 4) val = (rawByte + paeth(a, b, c)) & 0xff;
      curRow[x] = val;
    }
    for (let px = 0; px < width; px++) {
      const dst = (y * width + px) * 4;
      const src = px * bpp;
      out[dst] = curRow[src];
      out[dst + 1] = curRow[src + 1];
      out[dst + 2] = curRow[src + 2];
      out[dst + 3] = bpp === 4 ? curRow[src + 3] : 255;
    }
    curRow.copy(prevRow);
  }
  return { width, height, rgba: out };
}

// --- Pixel-exact 64x64 Minecraft Movie Steve (Jack Black inspired!) Skin Generator ---

function hex(str) {
  const clean = str.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const a = clean.length >= 8 ? parseInt(clean.slice(6, 8), 16) : 255;
  return [r, g, b, a];
}

function makeCanvas(w = 64, h = 64) {
  const buf = Buffer.alloc(w * h * 4, 0);
  const set = (x, y, color) => {
    if (x < 0 || x >= w || y < 0 || y >= h || !color) return;
    const c = typeof color === 'string' ? hex(color) : color;
    const i = (y * w + x) * 4;
    buf[i] = c[0];
    buf[i + 1] = c[1];
    buf[i + 2] = c[2];
    buf[i + 3] = c[3] ?? 255;
  };
  const rect = (x, y, rw, rh, color) => {
    for (let dy = 0; dy < rh; dy++) {
      for (let dx = 0; dx < rw; dx++) set(x + dx, y + dy, color);
    }
  };
  const grid = (ox, oy, rows, palette) => {
    for (let y = 0; y < rows.length; y++) {
      const row = rows[y];
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch === '.' || ch === ' ') continue;
        const color = palette[ch];
        if (color) set(ox + x, oy + y, color);
      }
    }
  };
  const texturedRect = (ox, oy, rw, rh, paletteList, seed = 1) => {
    for (let y = 0; y < rh; y++) {
      for (let x = 0; x < rw; x++) {
        const hash = Math.abs(Math.sin((x + ox + seed) * 12.9898 + (y + oy + seed) * 78.233) * 43758.5453);
        const idx = Math.floor((hash - Math.floor(hash)) * paletteList.length);
        set(ox + x, oy + y, paletteList[idx]);
      }
    }
  };
  return { buf, set, rect, grid, texturedRect };
}

export function generateMovieSteveRgba() {
  const c = makeCanvas(64, 64);

  // Palette inspired by Jack Black's Steve in "A Minecraft Movie"
  const P = {
    // Skin tones
    s: '#e5b694', // main warm skin
    S: '#d7a37e', // shaded skin
    n: '#c98e68', // nose / warm crease
    l: '#f0c8a8', // highlight skin
    // Eyes & Smile
    w: '#f4f6f8', // sclera white
    e: '#3b2b20', // expressive dark hazel/brown pupil
    E: '#251a13', // eyebrow / lash
    m: '#b36b57', // friendly mouth peek
    // Hair & Epic Salt-and-Pepper Beard
    h: '#2d211b', // deep dark brown hair
    H: '#3e2e25', // mid dark brown hair
    k: '#1f1612', // darkest shadow hair
    f: '#594a42', // warm muted gray-brown hair highlight
    g: '#766f69', // iconic silver-gray movie beard streak
    G: '#968f88', // bright silver-gray beard accent
    // Iconic Long-Sleeve Turquoise Knit Sweater (Jack Black Movie Steve!)
    t: '#1f9eac', // main movie teal/turquoise
    T: '#27b4c4', // bright turquoise highlight
    d: '#177e8a', // deeper turquoise knit shadow
    D: '#11636e', // ribbed collar/cuff dark shadow
    u: '#e2e6e8', // crisp white/gray undershirt peek at neckline
    // Worn Indigo Denim Jeans
    j: '#31476b', // main denim blue
    J: '#3e5882', // lighter denim highlight
    p: '#243552', // denim shadow / seam
    P: '#1a273d', // deep pocket/crotch shadow
    // Rugged Brown Leather Boots & Belt
    b: '#5c3924', // main brown leather
    B: '#734a31', // worn leather highlight
    r: '#3d2415', // dark leather / laces
    z: '#24160e', // dark rubber boot sole
    c: '#a6875c', // subtle brass belt buckle
  };

  // =========================================================================
  // 1. HEAD — BASE LAYER (8x8x8)
  // =========================================================================
  // Top (8, 0) - shaggy dark brown hair with subtle silver highlights
  c.texturedRect(8, 0, 8, 8, [P.h, P.H, P.h, P.k, P.H, P.g], 3);
  // Bottom (16, 0) - bearded chin underside
  c.texturedRect(16, 0, 8, 8, [P.h, P.k, P.H, P.g], 7);

  // Front Face (8, 8) - 8x8 expressive Jack Black Steve face + full symmetric salt-and-pepper beard
  c.grid(8, 8, [
    'hHhkHhHh', // shaggy hairline
    'hSssssSh', // forehead + temple hair
    'hEEssEEh', // expressive dark Jack Black eyebrows
    'SweSSeWS'.replace(/W/g, 'w'), // expressive friendly eyes!
    'SssnnssS', // warm cheeks + nose
    'hHgHHgHh', // full symmetric movie mustache
    'hHgmggHh', // warm symmetric smile peeking through salt-and-pepper beard
    'khgHGHhk', // full bushy chin beard!
  ], P);
  // Make the 2-pixel smile perfectly centered on row 6 (x=11,12)
  c.grid(8, 14, [
    'hHgmmgHh',
    'khgHGghk',
  ], P);

  // Right Side of Head (0, 8) - shaggy hair + sideburns connecting into beard
  c.grid(0, 8, [
    'hHhHkhHh',
    'HhHhHhHh',
    'kHhHhHsh',
    'hHhHhsSs',
    'HhHkhSss',
    'kHghHhhH',
    'hHghHghH',
    'khhgHhhk',
  ], P);

  // Left Side of Head (16, 8) - mirrored shaggy hair + sideburns + beard
  c.grid(16, 8, [
    'hHhkHhHh',
    'hHhHhHhH',
    'hsHhHhHk',
    'sSshHhHh',
    'ssShkHhH',
    'HhhHhgHk',
    'HhgHhgHh',
    'khhHghhk',
  ], P);

  // Back of Head (24, 8) - shaggy wavy movie hair with natural dark-brown highlights
  c.grid(24, 8, [
    'hHhHkhHh',
    'HhfHhHhH',
    'hHhHkHhH',
    'kHhHhHfH',
    'hHkhHhHh',
    'HhHhHkhH',
    'khHhHhHk',
    'hkhHkhhk',
  ], P);

  // =========================================================================
  // 2. HEAD OVERLAY / HAT LAYER — 3D Shaggy Hair & Epic Movie Beard!
  // =========================================================================
  // Top Overlay (40, 0) - messy tufts of movie hair
  c.grid(40, 0, [
    '.hH..Hh.',
    'hHhkHhHh',
    'H.hHh.fH',
    'hHh.HhHh',
    '.HhHkhH.',
    'hH.hHh.h',
    'HhHhHhHh',
    '.hH..Hh.',
  ], P);

  // Front Overlay (40, 8) - 3D shaggy bangs + big symmetric 3D beard & mustache!
  c.grid(40, 8, [
    'hHhkHhHh', // thick messy bangs at top
    'hH.hH.Hh', // loose wavy locks over forehead
    'h......h', // side hair framing face
    '........', // keep eyes 100% clear!
    '........', // keep nose/cheeks clear!
    'hH.HH.Hh', // 3D bushy mustache & cheek beard
    'hHg..gHh', // 3D salt-and-pepper beard cheeks (smile stays visible!)
    'khgHGghk', // thick protruding 3D Jack Black salt-and-pepper chin beard!
  ], P);

  // Right Side Overlay (32, 8) - shaggy hair + beard fluff
  c.grid(32, 8, [
    'hHhHkhHh',
    'HhHhHhHh',
    'hHhHh..h',
    'HhHh....',
    'hHh.....',
    'Hh....hH',
    'hH...gHh',
    '.h..hghk',
  ], P);

  // Left Side Overlay (48, 8) - mirrored shaggy hair + beard fluff
  c.grid(48, 8, [
    'hHhkHhHh',
    'hHhHhHhH',
    'h..hHhHh',
    '....hHhH',
    '.....hHh',
    'Hh....hH',
    'hHg...Hh',
    'khgh..h.',
  ], P);

  // Back Overlay (56, 8) - flowing messy back hair locks
  c.grid(56, 8, [
    'hHhHkhHh',
    'HhHhHhHh',
    'hHfhHkHh',
    'kHhHhHhH',
    'hHhHkhHh',
    'Hh.hH.hH',
    'h..Hh..h',
    '........',
  ], P);

  // =========================================================================
  // 3. TORSO — BASE LAYER (8x12x4) — Iconic Turquoise Crewneck Sweater!
  // =========================================================================
  // Top (20, 16) - shoulders & collar
  c.texturedRect(20, 16, 8, 4, [P.t, P.T, P.d], 11);
  c.rect(22, 16, 4, 2, P.s); // neck skin
  // Bottom (28, 16) - sweater bottom / jeans top
  c.texturedRect(28, 16, 8, 4, [P.p, P.j], 13);

  // Front Torso (20, 20) - 8x12 turquoise sweater + crewneck collar + undershirt peek + denim beltline
  c.grid(20, 20, [
    'tDDuuDDt', // crewneck collar with white undershirt peek
    'tTDDDDTt', // ribbed collar curve
    'tTttttTt', // upper chest
    'tTttttTt', // chest highlight
    'ttTttTtt', // cozy knit drape
    'tTttttTt', // torso mid
    'ttTttTtt', // knit texture
    'tdttttdt', // side contour shading
    'tdttttdt', // lower sweater
    'dDDDDDDd', // ribbed sweater hem
    'rrrbcrrr', // leather belt with brass buckle peeking slightly
    'pjjjjjjp', // top of jeans
  ], P);

  // Back Torso (32, 20) - 8x12 turquoise sweater back
  c.grid(32, 20, [
    'tDDDDDDt',
    'ttTttTtt',
    'tTttttTt',
    'tdttttdt',
    'ttTttTtt',
    'tTttttTt',
    'tdttttdt',
    'ttTttTtt',
    'tdttttdt',
    'dDDDDDDd',
    'rrrrrrrr',
    'pjjjjjjp',
  ], P);

  // Right Torso Side (16, 20) & Left Torso Side (28, 20) - 4x12
  for (const ox of [16, 28]) {
    c.grid(ox, 20, [
      'dttd',
      'ttTt',
      'dttd',
      'tttt',
      'dttd',
      'ttTt',
      'dttd',
      'tttt',
      'dttd',
      'dDDd',
      'rrrr',
      'pjjp',
    ], P);
  }

  // =========================================================================
  // 4. TORSO OVERLAY / JACKET LAYER — 3D Draped Beard Tip + Chunky Knit Hem!
  // =========================================================================
  // Front Torso Overlay (20, 36) - epic 3D beard draping 2px over the crewneck + knit texture + untucked hem!
  c.grid(20, 36, [
    '..hGHh..', // 3D Jack Black salt-and-pepper beard draping over crewneck collar!
    '..khgk..', // full rounded movie beard tip
    '.T....T.', // subtle knit shoulder ribs
    '........',
    '..T..T..', // subtle knit highlights
    '........',
    'd......d', // sweater crease sides
    '........',
    'd.t..t.d', // sweater folds
    'dDDDDDDd', // thick 3D ribbed crewneck bottom hem!
    'dtD..Dtd', // slightly untucked sweater hem over belt!
    '........',
  ], P);

  // Back Torso Overlay (32, 36) - knit shoulders + 3D ribbed hem
  c.grid(32, 36, [
    '.D....D.',
    '........',
    '.T....T.',
    '........',
    '........',
    'd......d',
    '........',
    '........',
    'd......d',
    'dDDDDDDd',
    '.dD..Dd.',
    '........',
  ], P);

  // Torso Side Overlays (16, 36) and (28, 36)
  for (const ox of [16, 28]) {
    c.grid(ox, 36, [
      '....',
      '....',
      '....',
      '....',
      '....',
      '....',
      '....',
      '....',
      '....',
      'dDDd',
      '.dD.',
      '....',
    ], P);
  }

  // =========================================================================
  // 5. RIGHT & LEFT ARMS (4x12x4) — Long-Sleeve Turquoise Sweater + Hands!
  // =========================================================================
  const drawArm = (baseX, baseY, ovX, ovY) => {
    // Top of shoulder (baseX+4, baseY-4) 4x4
    c.texturedRect(baseX + 4, baseY - 4, 4, 4, [P.t, P.T, P.d], 21);
    // Bottom of hand (baseX+8, baseY-4) 4x4
    c.texturedRect(baseX + 8, baseY - 4, 4, 4, [P.s, P.S], 23);

    // All 4 sides of arm (4x12 each: right, front, left, back)
    const sleeveRows = [
      'tTtt', // shoulder
      'ttTt',
      'dttd',
      'tTtt',
      'tttd',
      'dTtt',
      'tTtt',
      'dttd', // forearm knit
      'dDDd', // ribbed sleeve cuff
      'SssS', // wrist / upper hand
      'slls', // hand
      'SssS', // fingers
    ];
    for (let side = 0; side < 4; side++) {
      c.grid(baseX + side * 4, baseY, sleeveRows, P);
    }

    // 3D Sleeve Overlay (chunky sweater cuff + shoulder knit!)
    const sleeveOvRows = [
      'tTtt',
      '.T..',
      '....',
      '....',
      '....',
      '....',
      '....',
      'd..d',
      'dDDd', // clean 3D ribbed wrist cuff!
      '....',
      '....',
      '....',
    ];
    for (let side = 0; side < 4; side++) {
      c.grid(ovX + side * 4, ovY, sleeveOvRows, P);
    }
  };

  // Right arm: base (40, 20), overlay (40, 36)
  drawArm(40, 20, 40, 36);
  // Left arm: base (32, 52), overlay (48, 52)
  drawArm(32, 52, 48, 52);

  // =========================================================================
  // 6. RIGHT & LEFT LEGS (4x12x4) — Indigo Denim Jeans + Brown Leather Boots!
  // =========================================================================
  const drawLeg = (baseX, baseY, ovX, ovY) => {
    // Top (baseX+4, baseY-4) 4x4
    c.texturedRect(baseX + 4, baseY - 4, 4, 4, [P.p, P.j], 31);
    // Bottom boot sole (baseX+8, baseY-4) 4x4
    c.texturedRect(baseX + 8, baseY - 4, 4, 4, [P.z, P.r], 33);

    const legFrontBack = [
      'pjjj', // upper jeans
      'pjJj',
      'pjjj',
      'pjJj', // thigh highlight
      'pJJj', // subtle worn denim knee fade
      'pjJj',
      'pjjj',
      'ppjp', // jeans hem shadow
      'pjjj', // jeans cuff over boot
      'bBbb', // brown leather work boot upper
      'brrb', // boot laces / crease
      'zzzz', // rugged dark boot sole
    ];
    const legSide = [
      'jjpj',
      'jJpj',
      'jjpj',
      'jJpj',
      'jJpj',
      'jjpj',
      'jjpj',
      'pppj',
      'jjpj',
      'bbBb',
      'bbrb',
      'zzzz',
    ];
    // side 0 = right, 1 = front, 2 = left, 3 = back
    c.grid(baseX + 0, baseY, legSide, P);
    c.grid(baseX + 4, baseY, legFrontBack, P);
    c.grid(baseX + 8, baseY, legSide, P);
    c.grid(baseX + 12, baseY, legFrontBack, P);

    // 3D Overlay: denim cuff & rugged leather boot collar!
    const ovFront = [
      '....',
      '.p..', // pocket detail
      '....',
      '....',
      '....',
      '....',
      '....',
      '....',
      'pjjj', // 3D jeans cuff over boot top
      'b..b', // boot collar
      '.rr.', // 3D laces
      'zzzz', // sole trim
    ];
    const ovSide = [
      '....',
      '....',
      '....',
      '....',
      '....',
      '....',
      '....',
      '....',
      'jjpj',
      'b..b',
      '....',
      'zzzz',
    ];
    c.grid(ovX + 0, ovY, ovSide, P);
    c.grid(ovX + 4, ovY, ovFront, P);
    c.grid(ovX + 8, ovY, ovSide, P);
    c.grid(ovX + 12, ovY, ovFront, P);
  };

  // Right leg: base (0, 20), overlay (0, 36)
  drawLeg(0, 20, 0, 36);
  // Left leg: base (16, 52), overlay (0, 52)
  drawLeg(16, 52, 0, 52);

  return c.buf;
}

/**
 * Render an upscaled front + back full-body character preview (with 3D overlays composited!)
 * so users and agents can visually inspect how the skin looks on Steve in-game!
 */
export function renderSkinPreviewPng(skinRgba, scale = 12) {
  const pw = 40; // 16px front + 8px gap + 16px back
  const ph = 36; // 2px pad + 32px character + 2px pad
  const outW = pw * scale;
  const outH = ph * scale;
  const out = Buffer.alloc(outW * outH * 4, 0);

  // Nice warm dark slate studio backdrop
  for (let y = 0; y < outH; y++) {
    for (let x = 0; x < outW; x++) {
      const i = (y * outW + x) * 4;
      out[i] = 28;
      out[i + 1] = 34;
      out[i + 2] = 44;
      out[i + 3] = 255;
    }
  }

  const blitPart = (sx, sy, sw, sh, dx, dy) => {
    for (let y = 0; y < sh; y++) {
      for (let x = 0; x < sw; x++) {
        const si = ((sy + y) * 64 + (sx + x)) * 4;
        const sr = skinRgba[si];
        const sg = skinRgba[si + 1];
        const sb = skinRgba[si + 2];
        const sa = skinRgba[si + 3];
        if (sa === 0) continue;
        for (let py = 0; py < scale; py++) {
          for (let px = 0; px < scale; px++) {
            const ox = (dx + x) * scale + px;
            const oy = (dy + y) * scale + py;
            if (ox < 0 || ox >= outW || oy < 0 || oy >= outH) continue;
            const di = (oy * outW + ox) * 4;
            const alpha = sa / 255;
            out[di] = Math.round(sr * alpha + out[di] * (1 - alpha));
            out[di + 1] = Math.round(sg * alpha + out[di + 1] * (1 - alpha));
            out[di + 2] = Math.round(sb * alpha + out[di + 2] * (1 - alpha));
            out[di + 3] = 255;
          }
        }
      }
    }
  };

  // --- FRONT VIEW (offset x=2, y=2) ---
  // Head base + overlay
  blitPart(8, 8, 8, 8, 6, 2);
  blitPart(40, 8, 8, 8, 6, 2);
  // Torso base + overlay
  blitPart(20, 20, 8, 12, 6, 10);
  blitPart(20, 36, 8, 12, 6, 10);
  // Right arm (viewer's left) base + overlay
  blitPart(44, 20, 4, 12, 2, 10);
  blitPart(44, 36, 4, 12, 2, 10);
  // Left arm (viewer's right) base + overlay
  blitPart(36, 52, 4, 12, 14, 10);
  blitPart(52, 52, 4, 12, 14, 10);
  // Right leg (viewer's left) base + overlay
  blitPart(4, 20, 4, 12, 6, 22);
  blitPart(4, 36, 4, 12, 6, 22);
  // Left leg (viewer's right) base + overlay
  blitPart(20, 52, 4, 12, 10, 22);
  blitPart(4, 52, 4, 12, 10, 22);

  // --- BACK VIEW (offset x=22, y=2) ---
  blitPart(24, 8, 8, 8, 26, 2);
  blitPart(56, 8, 8, 8, 26, 2);
  blitPart(32, 20, 8, 12, 26, 10);
  blitPart(32, 36, 8, 12, 26, 10);
  // Left arm back (viewer's left in back view)
  blitPart(44, 52, 4, 12, 22, 10);
  blitPart(60, 52, 4, 12, 22, 10);
  // Right arm back (viewer's right in back view)
  blitPart(52, 20, 4, 12, 34, 10);
  blitPart(52, 36, 4, 12, 34, 10);
  // Left leg back (viewer's left)
  blitPart(28, 52, 4, 12, 26, 22);
  blitPart(12, 52, 4, 12, 26, 22);
  // Right leg back (viewer's right)
  blitPart(12, 20, 4, 12, 30, 22);
  blitPart(12, 36, 4, 12, 30, 22);

  return encodeRgbaToPng(outW, outH, out);
}

/**
 * Load a 64x64 custom PNG skin and build the exact Bedrock 1.26.x `options.skinData` payload
 * accepted by `bedrock-protocol` (classic wide Steve geometry + raw RGBA base64 SkinData).
 */
export function loadBedrockSkinData(skinPath = DEFAULT_SKIN_PATH) {
  let width = 64;
  let height = 64;
  let rgba = null;

  if (skinPath && fs.existsSync(skinPath)) {
    const decoded = decodePngToRgba(fs.readFileSync(skinPath));
    width = decoded.width;
    height = decoded.height;
    rgba = decoded.rgba;
  } else {
    rgba = generateMovieSteveRgba();
  }

  const skinId = `Custom_MovieSteve_${randomUUID().slice(0, 8)}`;
  const resourcePatch = Buffer.from(
    JSON.stringify({ geometry: { default: 'geometry.humanoid.custom' } }),
    'utf8'
  ).toString('base64');

  return {
    AnimatedImageData: [],
    ArmSize: 'wide',
    CapeData: '',
    CapeId: '',
    CapeImageHeight: 0,
    CapeImageWidth: 0,
    CapeOnClassicSkin: false,
    PersonaPieces: [],
    PersonaSkin: false,
    PieceTintColors: [],
    PremiumSkin: false,
    SkinAnimationData: '',
    SkinColor: '#0',
    SkinData: rgba.toString('base64'),
    SkinGeometryData: '',
    SkinGeometryDataEngineVersion: Buffer.from('1.14.0', 'utf8').toString('base64'),
    SkinId: skinId,
    SkinImageHeight: height,
    SkinImageWidth: width,
    SkinResourcePatch: resourcePatch,
    TrustedSkin: false,
  };
}

// Allow running directly (`node src/skin.mjs`) to write `skins/movie-steve.png` and an optional preview!
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const rgba = generateMovieSteveRgba();
  const outPng = encodeRgbaToPng(64, 64, rgba);
  fs.mkdirSync(path.dirname(DEFAULT_SKIN_PATH), { recursive: true });
  fs.writeFileSync(DEFAULT_SKIN_PATH, outPng);
  console.log(`Wrote 64x64 Minecraft Movie Steve skin -> ${DEFAULT_SKIN_PATH} (${outPng.length} bytes)`);

  const previewIdx = process.argv.indexOf('--preview');
  if (previewIdx >= 0 && process.argv[previewIdx + 1]) {
    const previewPath = path.resolve(process.argv[previewIdx + 1]);
    fs.mkdirSync(path.dirname(previewPath), { recursive: true });
    fs.writeFileSync(previewPath, renderSkinPreviewPng(rgba, 12));
    console.log(`Wrote rendered preview -> ${previewPath}`);
  }
}
