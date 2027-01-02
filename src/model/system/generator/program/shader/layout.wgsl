const BIG: f32 = 1e30;
const HALF_SEED: u32 = 2147483646u;
const PRIME: u32 = 2147483647u;
const SUN_RADIUS_AU: f32 = 0.0046504011;
const AU_KM: f32 = 149600000.0;
const EARTHS_PER_SUN: f32 = 332949.0;
const NONE: i32 = -1;
const SCORCHED: u32 = 1u;
const CROWDED: u32 = 2u;
const HOME: u32 = 4u;
const ROGUE: u32 = 8u;

struct Star {
	parent: i32, role: i32, sp: i32, lc: i32,
	sub: i32, mass: f32, diameter: f32, temperature: f32,
	lum: f32, age: f32, cleared: f32, axis: f32,
	ecc: f32, incl: f32, years: f32, spare: f32,
}
struct Region { center: i32, host: i32, inner: f32, outer: f32, mass: f32, lum: f32, incl: f32, spare: f32 }
struct System {
	starCount: i32, regionCount: i32, paired: u32, seed: u32,
	first: i32, attempt: u32, capital: u32, spare: u32,
	stars: array<Star, 8>,
	regions: array<Region, 4>,
}
struct World {
	kind: i32, typ: i32, size: i32, material: i32,
	diameter: f32, mass: f32, tilt: f32, day: f32,
	lock: i32, pull: i32, air: i32, thick: i32,
	odd: i32, haz: u32, pressure: f32, chem: i32,
	liquid: i32, water: f32, albedo: f32, green: f32,
	heat: f32, surge: f32, kelvin: f32, hottest: f32,
	coldest: f32, life: i32, luck: i32, eco: i32,
	ecc: f32, incl: f32, far: f32, period: f32,
}
struct Body {
	world: World,
	next: i32, leader: i32, system: i32, region: i32,
	sharedWith: i32, trojan: i32, firstMoon: i32, moonCount: i32,
	belt: i32, moonRng: u32, climateRng: u32, flags: u32,
	envelope: f32, age: f32, spare: vec2f,
}
struct Belt { inner: f32, outer: f32, metal: i32, stone: i32, carbon: i32, ice: i32, bulk: i32, richness: i32 }
struct Job { count: u32, galaxy: u32, bodies: u32, moons: u32, belts: u32, searching: u32, spare: vec2u }
struct Counters { bodies: atomic<u32>, moons: atomic<u32>, belts: atomic<u32>, hosts: atomic<u32>, groups: atomic<u32>, rows: u32, layers: u32, spare: u32, list: array<u32> }

@group(0) @binding(0) var<uniform> job: Job;
@group(0) @binding(1) var<storage, read_write> asked: array<vec2u>;
@group(0) @binding(2) var<storage, read_write> systems: array<System>;
@group(0) @binding(3) var<storage, read_write> bodies: array<Body>;
@group(0) @binding(4) var<storage, read_write> moons: array<World>;
@group(0) @binding(5) var<storage, read_write> belts: array<Belt>;
@group(0) @binding(6) var<storage, read_write> counters: Counters;
