const SYSTEM = { words: 168, starCount: 0, regionCount: 1, firstBody: 4, stars: 8, regions: 136 }
const STAR = { words: 16 }
const REGION = { words: 8 }
const BODY = { words: 48, next: 32, region: 35, sharedWith: 36, trojan: 37, firstMoon: 38, moonCount: 39, belt: 40, age: 45 }
const MOON = { words: 32 }
const BELT = { words: 8 }
const COUNTERS = { words: 8, groups: 4 }
const NONE = -1
const ENDLESS = 1e29

export const LAYOUT = { SYSTEM, STAR, REGION, BODY, MOON, BELT, COUNTERS, NONE, ENDLESS }
