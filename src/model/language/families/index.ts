import type { AssignParams, Family, FamilySource } from "@/model/language/families/types"
import { RANDOM } from "@/shared/random"

const SOURCES: FamilySource[] = [
	{ onsets: "v sh l th s z m n y", vowels: "a e i", middles: "sh l v th r s n lv", endings: "ara asha eva eth ashi elle", realms: "ari eshi" },
	{ onsets: "q kh g z gh d r b", vowels: "a o u", middles: "zr kh rg gh zd q rkh dr", endings: "akh oq uzd agh urz okh", realms: "akhar uzgar" },
	{ onsets: "k l m n h p w", vowels: "a o u ai ua", middles: "l k n m h p w", endings: "oa ea ani ui aloa anui", realms: "aiki anoa" },
	{ onsets: "hr sk br h f st thr gr b", vowels: "a o ei ø", middles: "lf rn ld gn sk rg fn", endings: "und olm varg ald eim orn", realms: "ungar aldir" },
	{ onsets: "c v aur s m pr l t oct fl", vowels: "a e i o u", middles: "r l v rt n ct d", endings: "ium entia anus ora atrix icum", realms: "antium erium" },
	{ onsets: "x ph th kr p d kl z ps", vowels: "a e y o", middles: "nth ph str mn r ll x pt", endings: "os eia ion ys aris ope", realms: "iades eionai" },
	{ onsets: "t k s m h n ts ch r", vowels: "a i o u", middles: "k m r s z sh n g", endings: "ori uki aze ima ato ugi", realms: "ogawa omoto" },
	{ onsets: "gw ll c rh br m d tr p", vowels: "y a e o", middles: "dd ll n rth d f nn l", endings: "wyn edd ygg awr och yr", realms: "ydion wyddan" },
	{ onsets: "dr v kr b st pr z m gr", vowels: "a o e i", middles: "v sl dn z r br l rov", endings: "ovka insk orad itsa avol enko", realms: "ovia evnik" },
	{ onsets: "tl x c t m ch z ix hu", vowels: "a o e i", middles: "c tl xc lp p zt cu chc", endings: "otl itlan epec alli uac itl", realms: "ecah ica" },
	{ onsets: "j zh x q sh l ch f", vowels: "ia a i u e", middles: "n-zh ng-l n-sh ng-x n-j ng-f n-t", endings: "ou iang ao en uan ei", realms: "uang ong" },
	{ onsets: "b k p y t ch x n", vowels: "a o u e", middles: "k' l b' x t' lb", endings: "ul aab ok im uun il", realms: "iche akan" },
	{ onsets: "el gal lind cel n aer f m r", vowels: "a e i o", middles: "l r nd dr n th rl", endings: "iel orn indel arion uil enor", realms: "indrim elorn" },
	{ onsets: "s k v h t l m p", vowels: "aa uu oi ää y", middles: "r l v kk tt n ll s", endings: "ela inen ola usto ämä io", realms: "omaa ainen" },
	{ onsets: "tz k z x kr t sk ch", vowels: "i e", middles: "kk zz xk kt tch zk tz", endings: "ikk izz ix ekt itz ekzi", realms: "ikkit ixxin" },
	{ onsets: "mb ng nd b k z m nj t", vowels: "a u o e", middles: "mb nd ng nz b l mw", endings: "anga undu ombe izi ungo ala", realms: "abwe andi" },
	{ onsets: "f m sh b d r kh p n", vowels: "a e i", middles: "rz hr r sht z vr m rd", endings: "adeh oush avar aniz ahan oun", realms: "aran ishah" },
	{ onsets: "bh pr dh s v ch j m kr", vowels: "a i u", middles: "ndr sh rv dh t ksh j bh", endings: "ati eshwar iya akar ayana una", realms: "avarta adesha" },
	{ onsets: "z b g etx ag l ur i m", vowels: "a e o u", middles: "rr tx zk rd lb tz g", endings: "arri egi ondo eta ain uz", realms: "eskal izkaya" },
	{ onsets: "b m ch v l fl d gr", vowels: "a e eau ou i", middles: "v r ch l lli ss m", endings: "aire oux enne elot ais euse", realms: "aine ogne" },
	{ onsets: "q n i k t s p u", vowels: "a i u", middles: "q k tt n l rn ll", endings: "aluk iuq avik uaq arjuk iit", realms: "aamiut ivut" },
	{ onsets: "k g b d y s t ç", vowels: "a ö ü", middles: "r v l z y ld rk", endings: "öl ür an ak üz en", realms: "eli ovlu" },
	{ onsets: "ph ch r kh s n th w", vowels: "a o ai u", middles: "tch n y k ph mph w", endings: "aburi athon anai okrat ong aphum", realms: "athai ayut" },
	{ onsets: "s h ss f sl sh sz", vowels: "i e o a", middles: "ss s th sh sl ls", endings: "iss assa ith yss ess ilis", realms: "issari essian" },
	{ onsets: "b d g bl m gl dr w", vowels: "o u a", middles: "mb dd dg m gg ld rb", endings: "og um oth uld ogar umm", realms: "uldom ogath" },
	{ onsets: "w wh f m h fr t n", vowels: "i e a", middles: "nn sp w ff th m", endings: "isp ew innow illow eaf ither", realms: "ennary indle" },
]

const FAMILIES: Family[] = SOURCES.map(({ onsets, vowels, middles, endings, realms }) => ({
	onsets: onsets.split(" "),
	vowels: vowels.split(" "),
	middles: middles.split(" "),
	endings: endings.split(" "),
	realms: realms.split(" "),
}))

function assign({ positions, homes, seed }: AssignParams): Uint8Array {
	const order = RANDOM.create(RANDOM.seedToNumber(`families:${seed}`)).shuffle(Int32Array.from(FAMILIES.keys()))
	const assigned = new Uint8Array(homes.length)
	const nearest = new Float64Array(FAMILIES.length)
	for (let nation = 0; nation < homes.length; nation++) {
		const home = homes[nation]!
		nearest.fill(Number.POSITIVE_INFINITY)
		for (let other = 0; other < nation; other++) {
			const away = (positions[2 * home]! - positions[2 * homes[other]!]!) ** 2 + (positions[2 * home + 1]! - positions[2 * homes[other]! + 1]!) ** 2
			if (away < nearest[assigned[other]!]!) nearest[assigned[other]!] = away
		}
		assigned[nation] = order.reduce((best, family) => (nearest[family]! > nearest[best]! ? family : best))
	}
	return assigned
}

export const LANGUAGE_FAMILIES = { FAMILIES, assign }
