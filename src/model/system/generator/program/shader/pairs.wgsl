var<private> S: array<Star, 8>;
var<private> starCount: i32;
fn epistellarOf(star: i32) -> i32 {
	for (var o = 1; o < starCount; o++) { if (S[o].parent == star && S[o].role == 1) { return o; } }
	return -1;
}
fn pairMass(star: i32) -> f32 { let c = epistellarOf(star); if (c < 0) { return S[star].mass; } return S[star].mass + S[c].mass; }
fn pairLum(star: i32) -> f32 { let c = epistellarOf(star); if (c < 0) { return S[star].lum; } return S[star].lum + S[c].lum; }
fn isPaired() -> bool {
	if (starCount < 2 || starCount > 3 || S[1].role != 1) { return false; }
	return starCount == 2 || S[2].parent == 0;
}
