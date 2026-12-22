//! Hot loops of Ashes Empires, compiled to WebAssembly: pathfinding, connected zones,
//! nearest-target search and fog of war. No dependency, no allocation: every buffer is
//! static and the JavaScript side writes to it directly (see movement/04-engine.js).
#![allow(static_mut_refs)]

const N: usize = 120;
const NN: usize = N * N;
const MAX_ENT: usize = 4096;
const FOG_W: usize = N * 4;
const FOG: usize = FOG_W * FOG_W / 2;

// walkable tiles, one grid per side
static mut WALK: [[u8; NN]; 2] = [[0; NN]; 2];
static mut ZONE: [[u16; NN]; 2] = [[0; NN]; 2];

// A*: a tile belongs to the current search only if its stamp matches, so nothing is cleared
static mut COST: [f32; NN] = [0.0; NN];
static mut PREV: [i32; NN] = [0; NN];
static mut SEEN: [u32; NN] = [0; NN];
static mut DONE: [u32; NN] = [0; NN];
static mut STAMP: u32 = 0;
static mut HEAP_F: [f32; NN * 8] = [0.0; NN * 8];
static mut HEAP_I: [i32; NN * 8] = [0; NN * 8];
static mut QUEUE: [i32; NN] = [0; NN];
static mut PATH: [i32; NN] = [0; NN];
static mut NODES: u32 = 0;
static mut REACHED: u32 = 0;

// entities: x0,y0,x1,y1 / attackers around it / flags (1 side, 2 skip, 4 building)
static mut RECT: [[f32; 4]; MAX_ENT] = [[0.0; 4]; MAX_ENT];
static mut CROWD: [f32; MAX_ENT] = [0.0; MAX_ENT];
static mut FLAG: [u8; MAX_ENT] = [0; MAX_ENT];

static mut SIGHT: [u8; NN] = [0; NN];
static mut SMOOTH_X: [f32; FOG] = [0.0; FOG];
static mut SMOOTH_Y: [f32; FOG] = [0.0; FOG];
static mut FOG_PX: [u32; FOG] = [0; FOG];

macro_rules! address {
    ($($name:ident => $buffer:ident),*) => {$(
        #[no_mangle] pub unsafe extern "C" fn $name() -> *const u8 { $buffer.as_ptr() as *const u8 }
    )*};
}
address!(walk_ptr => WALK, zone_ptr => ZONE, path_ptr => PATH, rect_ptr => RECT, crowd_ptr => CROWD,
    flag_ptr => FLAG, sight_ptr => SIGHT, smooth_x_ptr => SMOOTH_X, smooth_y_ptr => SMOOTH_Y, fog_ptr => FOG_PX);

#[no_mangle]
pub extern "C" fn size() -> u32 { N as u32 }
#[no_mangle]
pub extern "C" fn max_entities() -> u32 { MAX_ENT as u32 }
#[no_mangle]
pub unsafe extern "C" fn nodes() -> u32 { NODES }
#[no_mangle]
pub unsafe extern "C" fn reached() -> u32 { REACHED }

#[inline(always)]
fn gap(a: f64, lo: f64, hi: f64) -> f64 { (lo - a).max(0.0).max(a - hi) }

#[inline(always)]
unsafe fn heap_push(len: &mut usize, i: i32, f: f32) {
    let mut k = *len;
    if k >= NN * 8 { return; }
    *len += 1;
    while k > 0 {
        let p = (k - 1) >> 1;
        let fp = *HEAP_F.get_unchecked(p);
        if fp <= f { break; }
        *HEAP_F.get_unchecked_mut(k) = fp;
        *HEAP_I.get_unchecked_mut(k) = *HEAP_I.get_unchecked(p);
        k = p;
    }
    *HEAP_F.get_unchecked_mut(k) = f;
    *HEAP_I.get_unchecked_mut(k) = i;
}

#[inline(always)]
unsafe fn heap_pop(len: &mut usize) -> i32 {
    let top = HEAP_I[0];
    *len -= 1;
    let n = *len;
    let f = *HEAP_F.get_unchecked(n);
    let i = *HEAP_I.get_unchecked(n);
    let mut k = 0;
    loop {
        let mut a = 2 * k + 1;
        if a >= n { break; }
        if a + 1 < n && *HEAP_F.get_unchecked(a + 1) < *HEAP_F.get_unchecked(a) { a += 1; }
        if *HEAP_F.get_unchecked(a) >= f { break; }
        *HEAP_F.get_unchecked_mut(k) = *HEAP_F.get_unchecked(a);
        *HEAP_I.get_unchecked_mut(k) = *HEAP_I.get_unchecked(a);
        k = a;
    }
    *HEAP_F.get_unchecked_mut(k) = f;
    *HEAP_I.get_unchecked_mut(k) = i;
    top
}

/// A* on 8 directions towards a rectangle, stopping within `range` of it. Writes the tiles from
/// first to last in PATH and returns how many there are; reached() tells whether the goal was met
/// (otherwise the path leads to the closest tile found).
#[no_mangle]
pub unsafe extern "C" fn find_path(side: u32, x: f64, y: f64, x0: f64, y0: f64, x1: f64, y1: f64, range: f64) -> u32 {
    let walk = &WALK[(side & 1) as usize];
    let n = N as i32;
    STAMP = STAMP.wrapping_add(1);
    if STAMP == 0 { SEEN = [0; NN]; DONE = [0; NN]; STAMP = 1; }
    let stamp = STAMP;
    let guess = |i: usize| -> f64 {
        let a = gap((i % N) as f64 + 0.5, x0, x1);
        let b = gap((i / N) as f64 + 0.5, y0, y1);
        if a > b { a + 0.414 * b } else { b + 0.414 * a }
    };
    let start = (y as i32).clamp(0, n - 1) as usize * N + (x as i32).clamp(0, n - 1) as usize;
    let mut len = 0usize;
    COST[start] = 0.0;
    PREV[start] = -1;
    SEEN[start] = stamp;
    heap_push(&mut len, start as i32, guess(start) as f32);
    let mut best = start;
    let mut best_h = guess(start);
    REACHED = 0;
    while len > 0 {
        let i = heap_pop(&mut len) as usize;
        if *DONE.get_unchecked(i) == stamp { continue; }
        *DONE.get_unchecked_mut(i) = stamp;
        NODES += 1;
        let h = guess(i);
        if h < best_h { best_h = h; best = i; }
        let (cx, cy) = ((i % N) as i32, (i / N) as i32);
        if h <= range * 1.42 {
            let a = gap(cx as f64 + 0.5, x0, x1);
            let b = gap(cy as f64 + 0.5, y0, y1);
            if a * a + b * b <= range * range { best = i; REACHED = 1; break; }
        }
        let base = *COST.get_unchecked(i) as f64;
        for dy in -1i32..=1 {
            for dx in -1i32..=1 {
                if dx == 0 && dy == 0 { continue; }
                let (a, b) = (cx + dx, cy + dy);
                if a < 0 || b < 0 || a >= n || b >= n { continue; }
                let j = (b * n + a) as usize;
                if *walk.get_unchecked(j) == 0 || *DONE.get_unchecked(j) == stamp { continue; }
                let diagonal = dx != 0 && dy != 0;
                if diagonal && (*walk.get_unchecked((cy * n + a) as usize) == 0 || *walk.get_unchecked((b * n + cx) as usize) == 0) { continue; }
                let cost = base + if diagonal { 1.414 } else { 1.0 };
                let known = if *SEEN.get_unchecked(j) == stamp { *COST.get_unchecked(j) as f64 } else { 1e9 };
                if cost < known - 1e-4 {
                    *COST.get_unchecked_mut(j) = cost as f32;
                    *PREV.get_unchecked_mut(j) = i as i32;
                    *SEEN.get_unchecked_mut(j) = stamp;
                    heap_push(&mut len, j as i32, (cost + guess(j) * 1.01) as f32);
                }
            }
        }
    }
    let mut count = 0usize;
    let mut i = best as i32;
    while i != start as i32 && i >= 0 && count < NN {
        PATH[count] = i;
        count += 1;
        i = PREV[i as usize];
    }
    PATH[..count].reverse();
    count as u32
}

/// Numbers the areas a side can walk between: two tiles with the same number are connected.
#[no_mangle]
pub unsafe extern "C" fn mark_zones(side: u32) {
    let s = (side & 1) as usize;
    let (walk, zone) = (&WALK[s], &mut ZONE[s]);
    *zone = [0; NN];
    let mut id = 0u16;
    for i in 0..NN {
        if zone[i] != 0 || walk[i] == 0 { continue; }
        id += 1;
        zone[i] = id;
        QUEUE[0] = i as i32;
        let (mut k, mut m) = (0usize, 1usize);
        while k < m {
            let j = QUEUE[k] as usize;
            k += 1;
            let (x, y) = (j % N, j / N);
            let mut visit = |c: usize| {
                if zone[c] == 0 && walk[c] != 0 { zone[c] = id; QUEUE[m] = c as i32; m += 1; }
            };
            if x + 1 < N { visit(j + 1); }
            if x > 0 { visit(j - 1); }
            if y + 1 < N { visit(j + N); }
            if y > 0 { visit(j - N); }
        }
    }
}

/// Same zone, or the seeker stands on a blocked tile and we cannot tell.
#[inline(always)]
unsafe fn zone_match(side: usize, zone: u16, x: f32, y: f32) -> bool {
    let c = (y as usize).min(N - 1) * N + (x as usize).min(N - 1);
    let z = ZONE[side][c];
    zone == 0 || z == zone
}

/// Closest enemy a melee or ranged unit should go for; -1 if there is none.
/// Buildings count as 2.5 tiles further, and crowded targets are less attractive in melee.
#[no_mangle]
pub unsafe extern "C" fn nearest_enemy(count: u32, side: u32, x: f32, y: f32, reach: f32, melee: u32, current: i32) -> i32 {
    let s = (side & 1) as u8;
    let mut best = -1i32;
    let mut limit = reach;
    let zone = ZONE[s as usize][(y as usize).min(N - 1) * N + (x as usize).min(N - 1)];
    for i in 0..(count as usize).min(MAX_ENT) {
        let f = *FLAG.get_unchecked(i);
        if f & 2 != 0 || f & 1 == s { continue; }
        let r = RECT.get_unchecked(i);
        let a = (r[0] - x).max(0.0).max(x - r[2]);
        let b = (r[1] - y).max(0.0).max(y - r[3]);
        if a >= limit || b >= limit { continue; }
        let mut d = (a * a + b * b).sqrt();
        let building = f & 4 != 0;
        if building { d += 2.5; }
        let crowd = *CROWD.get_unchecked(i);
        if melee != 0 && crowd > 3.0 && current != i as i32 { d += (crowd - 3.0) * 0.6; }
        if d < limit && (d < 1.3 || melee == 0 || building || zone_match(s as usize, zone, r[0], r[1])) {
            limit = d;
            best = i as i32;
        }
    }
    best
}

/// What was in sight becomes "explored"; then each see() lights a disc.
#[no_mangle]
pub unsafe extern "C" fn dim_sight() {
    for v in SIGHT.iter_mut() { if *v == 2 { *v = 1; } }
}
#[no_mangle]
pub unsafe extern "C" fn see(x: f32, y: f32, r: f32) {
    let n = N as i32;
    let r2 = r * r;
    for b in ((y - r) as i32).max(0)..=((y + r) as i32).min(n - 1) {
        let dy = b as f32 + 0.5 - y;
        for a in ((x - r) as i32).max(0)..=((x + r) as i32).min(n - 1) {
            let dx = a as f32 + 0.5 - x;
            if dx * dx + dy * dy < r2 { SIGHT[(b * n + a) as usize] = 2; }
        }
    }
}
/// Smoothed fog, straight into the pixels of a 480 x 240 image.
#[no_mangle]
pub unsafe extern "C" fn paint_fog() {
    #[inline(always)]
    fn veil(v: u8) -> f32 { match v { 2 => 0.0, 1 => 115.0, _ => 255.0 } }
    for k in 0..FOG {
        let (fx, fy) = (SMOOTH_X[k], SMOOTH_Y[k]);
        let (x, y) = ((fx as usize).min(N - 2), (fy as usize).min(N - 2));
        let i = y * N + x;
        let (p, q, r, s) = (*SIGHT.get_unchecked(i), *SIGHT.get_unchecked(i + 1), *SIGHT.get_unchecked(i + N), *SIGHT.get_unchecked(i + N + 1));
        let a = if p == q && r == s && p == r { veil(p) } else {
            let (u, v) = (fx - x as f32, fy - y as f32);
            (veil(p) * (1.0 - u) + veil(q) * u) * (1.0 - v) + (veil(r) * (1.0 - u) + veil(s) * u) * v
        };
        FOG_PX[k] = (a as u32) << 24 | 0x0012151a;
    }
}
