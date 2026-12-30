// A white rabbit seen from the side, in the style of video game artwork from the 1980s: few colors, with shading
// made of dots. Each character is a pixel.

const colors: Record<string, string> = {
	k: "#2b2145", // Outline
	d: "#6f66ab", // Fur, from dark to light
	m: "#aaa6d8",
	l: "#dcdcf2",
	w: "#ffffff",
	p: "#f7b0b4", // Ears and nose
	q: "#cf7288",
	r: "#a83a5a", // Reflection in the eye
};

const still = [
	"                                 kwkk        klwk            ",
	"                                klwwwk      kmwwwk           ",
	"                                kllwwwk     kllwwk           ",
	"                                kmwpwwwk   kmmwwwk           ",
	"                               kdmlppwwk   kdllpllk          ",
	"                                kmlqppwwk  kmmqpwlk          ",
	"                                kmmqppwwk  kdlqpqlk          ",
	"                                kdmqpppwwkkdmmqpplk          ",
	"                                kdmlqppwwkkddmqpqlk          ",
	"                                kdmmqpppwlkdmmqpplk          ",
	"                                kddmqpppwwkddlqpqlk          ",
	"                                 kdmlqppwwkdmmqpqlk          ",
	"                                 kdmmqqppwkddmqplmk          ",
	"                                 kddmqpppwwdmmqqlk           ",
	"                                  kddmqppwlddmqpmk           ",
	"                                  kddmqqpwwdmmqqlk           ",
	"                                   kddmqpplkddqqdk           ",
	"                                   kddmqppdwwwwwwwkk         ",
	"                                    kddmqwwwwwwwwwwwk        ",
	"                                     kdlwwwwwwwwwwwwwk       ",
	"                                    kmmllwwwwwwwkkkwwwk      ",
	"                                    kmllllwwwwwkkwwkwwwk     ",
	"                                   kdmmllllwwwwkkkwkwwwk     ",
	"                        kkkkkkkkkkkkmmmmllwlwwwkrkkkwwwwk    ",
	"                     kkklwwwwwwwwwwddmmmmllllwlwkrkwwwwwwkk  ",
	"                   kklwwwwwwwwwwwwwdddmmmmllllwwwwwwwwwwwqpp ",
	"                 kkllwwwwwwwwwwwwwwddddmmmmllllllwlwwwwwwqqp ",
	"                klwlwwwwwwwwwwwwwwwdddddmlwwwwllllwlwwwwwwkwk",
	"               kmllwlwwwwwwwwwwwwwwwdddmmllwlwwwwlmldldwlwwwk",
	"              klllwwwwwwwwwwwwwwwwwwddddmmllwlwwwwmmmmllllwlk",
	"             kmllwlwwwwwwwwwwwwwwwwwwddddmmmmlllllddddmmmlmmk",
	"            kmllwlwwwwwwwwwwwwwwwwwwwwddddddmmmmlmddddddmmdk ",
	"           kmlmllllwlwwwwwwwwwwwwwwwwwwddddddddmddddddddddk  ",
	"           kmmlllmmmmmmmwwwwwwwwwwwwwwwwdddddddddddkkkdkkk   ",
	"          kmmlmmmwwwwwwwmmmwwwwwwwwwwwlwwddddddddkk   k      ",
	"          kmlmllwwwwwwwwwwwmwwwwwwwwwlwwwwwwwwwwwk           ",
	"         kdmmllwwwwwwwwwwwwwmwwwwwwwwllwlwwwwwwwlk           ",
	"     k k kmmllwwwwwwwwwwwwwwwmwwwwwwwlwlwlwwwwwllk           ",
	"   kkwkwkkmllwlwwwwwwwwwwwwwwwmwlwlwlllllwlwlwlllk           ",
	"  kmwwwwwdllwlwwwwwwwwwwwwwwwwwmwlwlwlwwwdwlwlwllk           ",
	" kmllwwwdmmllllwlwwwwwwwwwwwwwwmlllllmlwwwdlllllmk           ",
	" kmlwlwddmllllwlwwwwwwwwwwwwwwwwmlwldmwwwwwdllllk            ",
	"kdmllwlddmmllllllwlwwwwwwwwwwwwwmllldmlwwwwdllmmdk           ",
	" kmmllwdmmlmllllwlwlwwwwwwwwwwwwmllldmlwwwwwdmldwk           ",
	"kddmmmmddmmlmllllllwlwlwlwwwwwwwmlmddmlwlwwwdmmlllk          ",
	" kddmmldddmmlmllllwlwlwwwwwwwwwlmmlddmllwwwwdmllwlk          ",
	" kdddddddmdmmlmllllllwlwlwlwlwllmmmddmmllwwwddmlllk          ",
	"  kdddddddmmlmlmllllwlwlwlwlwlwlmmmddmllwwwwwdllllk          ",
	"   kkdkddddmdmmlmlmlmlllllllllllmddddmmllwwwldmlmlk          ",
	"     k kddddmmmmlmlllllllllllllmmdddddllllwwwdmmllmk         ",
	"        kddddmdmmmmmmlmlmlmlmlmmddkkkdmllwlwlddmmlmk         ",
	"        kdddddmmmmmmlmlmlmlmlmmkkk  kdmmllwwwdmmllmk         ",
	"         kdddddmdmdmmmmmmmmmddk     kddmmllwlddmmlk          ",
	"          kdddddddmdmmmmdddddkk     kdmmllwllddmmmk          ",
	"           kddddddddddwwwwwwwwwkkkkk kdmmlllkddmmmkkk        ",
	"            kddddlwwwwwwwwwwwwwwwwwwkkddmmwwwwwdwwwwwk       ",
	"             kkklwlwlwwwlwwwwwwwwdwwwkkdlwwwwwdwdllwlwk      ",
	"              kmllllllwlwlwlwldlwdwwwwkmllwlwwdwwdllllk      ",
	"               kdmmmmlmlmlmlmldlmlmlmkkddmmlllllmddmddk      ",
	"                kdddddmdmmmmmmmdmdddk  kddddmmmdddddkk       ",
	"                 kkkkkdddddddddkkkkk    kkkkkkkkkkkk         ",
	"                      kkkkkkkkk                              ",
];

// Rows that differ from the picture above
const changes = {
	earsBack: {
		0: "                                kkk           klwk           ",
		1: "                               kwwwk         kllwk           ",
		2: "                              kmlwwwk        kmwwwk          ",
		3: "                              kdlwwwwk      kmllwwk          ",
		4: "                              kdmlpwwwk     kmmlpwk          ",
		5: "                              kdmlppwwk    kdmlqplk          ",
		6: "                              kdmlqppwwk   kdmmqpwmk         ",
		7: "                              kdmmqpppwwk  kmmlqpllk         ",
		8: "                               kdmqpppwwk  kdmqqplmk         ",
		9: "                               kddlqpppwwk kmmqqplk          ",
		10: "                               kddmqqppwwk kdmqqplk          ",
		11: "                                kdmmqppwwkkdmmqqplk          ",
		12: "                                kddmqpppwwkddmqpqlk          ",
		13: "                                 kdmqqppwwkddmqqqmk          ",
		14: "                                 kddmqqppwkkdmqqmmk          ",
		15: "                                  kdmqqppwkkdmqqlk           ",
		16: "                                  kddmqppwkkddqqdk           ",
		17: "                                   kddmqpdwwwwwwwwkk         ",
		18: "                                    kddqqwwwwwwwwwwwk        ",
		19: "                                    kddlwwwwwwwwwwwwwk       ",
	},
	earsForward: {
		0: "                                  klwkk     klwk             ",
		1: "                                  klwwwk   kmlwwk            ",
		2: "                                 kdlwwwk   kmllwk            ",
		3: "                                 kmlwpwwk  kllwwwk           ",
		4: "                                 kdllppwwkkdmlqwlk           ",
		5: "                                 kmmwppwwkkdmlppwk           ",
		6: "                                 kdmlpppwkkdmqqplk           ",
		7: "                                 kdmlqppwwkdlqppwk           ",
		8: "                                 kdmmqppwwkdmqqplk           ",
		9: "                                 kddlqpppwwdmqppwk           ",
		10: "                                  kdmqqppwwdmqqplk           ",
		11: "                                  kdmlqppwwdmqppwk           ",
		12: "                                  kddmqpppwddqqplk           ",
		13: "                                  kddmqqppwdmqqplk           ",
		14: "                                   kdmqqppwldqqpmk           ",
		15: "                                   kddmqppwldqqqlk           ",
		16: "                                    kddqqpldddqdkk           ",
		17: "                                    kdmmqpdwwwwwwwkk         ",
		18: "                                     kdmqpwwwwwwwwwwk        ",
		19: "                                     kllwwwwwwwwwwwwwk       ",
	},
	nose: {
		25: "                   kklwwwwwwwwwwwwwdddmmmmllllwwwwwwwwwwwwwk ",
		26: "                 kkllwwwwwwwwwwwwwwddddmmmmllllllwlwwwwwwqpp ",
		27: "                klwlwwwwwwwwwwwwwwwdddddmlwwwwllllwlwwwwwqqpk",
		28: "               kmllwlwwwwwwwwwwwwwwwdddmmllwlwwwwlmldldwlwkwk",
	},
	blink: {
		20: "                                    kmmllwwwwwwwwwwwwwk      ",
		21: "                                    kmllllwwwwwwwwwwwwwk     ",
		22: "                                   kdmmllllwwwwwwwwwwwwk     ",
		23: "                        kkkkkkkkkkkkmmmmllwlwwwwwwwwwwwwk    ",
		24: "                     kkklwwwwwwwwwwddmmmmllllwlkkkkkwwwwwkk  ",
		25: "                   kklwwwwwwwwwwwwwdddmmmmllllwwdddwwwwwwqpp ",
	},
	tail: {
		36: "    k k kkdmmllwwwwwwwwwwwwwmwwwwwwwwllwlwwwwwwwlk           ",
		37: "   klkwkwdmmllwwwwwwwwwwwwwwwmwwwwwwwlwlwlwwwwwllk           ",
		38: "   klwwwwdmllwlwwwwwwwwwwwwwwwmwlwlwlllllwlwlwlllk           ",
		39: "  klwwwwwdllwlwwwwwwwwwwwwwwwwwmwlwlwlwwwdwlwlwllk           ",
		41: " kmmllwddmllllwlwwwwwwwwwwwwwwwwmlwldmwwwwwdllllk            ",
		42: "kddmmllddmmllllllwlwwwwwwwwwwwwwmllldmlwwwwdllmmdk           ",
		43: " kddmmldmmlmllllwlwlwwwwwwwwwwwwmllldmlwwwwwdmldwk           ",
		44: "kddddmmddmmlmllllllwlwlwlwwwwwwwmlmddmlwlwwwdmmlllk          ",
		45: " kddddmdddmmlmllllwlwlwwwwwwwwwlmmlddmllwwwwdmllwlk          ",
		46: "  kddddddmdmmlmllllllwlwlwlwlwllmmmddmmllwwwddmlllk          ",
		47: "   kdkdkddmmlmlmllllwlwlwlwlwlwlmmmddmllwwwwwdllllk          ",
		48: "    k kkdddmdmmlmlmlmlllllllllllmddddmmllwwwldmlmlk          ",
		49: "       kddddmmmmlmlllllllllllllmmdddddllllwwwdmmllmk         ",
	},
} satisfies Record<string, Record<number, string>>;

export const SPRITE_WIDTH = still[0].length;
export const SPRITE_HEIGHT = still.length;

type Pose = "still" | keyof typeof changes;

// Mostly sits still, with a small movement now and then
const poses: Pose[] = [
	"still", "still", "still", "nose", "still", "nose", "still", "still",
	"earsBack", "earsBack", "still", "still", "still", "tail", "still", "tail",
	"still", "still", "blink", "still", "earsForward", "earsForward", "still", "still",
];

/**
 * One frame of the rabbit, as an SVG path for each color.
 * @param frame Counts up from 0, which is the rabbit sitting still
 */
export function drawRabbit(frame: number): { color: string, path: string }[] {
	const pose = poses[frame % poses.length];
	const changedRows: Record<number, string> = pose == "still" ? {} : changes[pose];
	const paths: Record<string, string> = {};
	still.forEach((stillRow, y) => {
		const row = changedRows[y] || stillRow;
		// Pixels of the same color next to each other become one rectangle
		for (const { 0: run, index: x } of row.matchAll(/([a-z])\1*/g)) {
			paths[run[0]] = `${paths[run[0]] || ""}M${x} ${y}h${run.length}v1h-${run.length}z`;
		}
	});
	return Object.entries(paths).map(([key, path]) => ({ color: colors[key], path }));
}
