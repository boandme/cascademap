import { infer } from "./infer";
import { pct, oneIn } from "./format";
import { relationshipLabels } from "./relationships";
import type { Pedigree } from "./types";

export interface Letter {
  to: string;
  subject: string;
  body: string;
}

function lower(s: string) {
  return s.charAt(0).toLowerCase() + s.slice(1);
}

export function writeLetter(ped: Pedigree, personId: string, opts: { from?: string; variant?: string } = {}): Letter | string {
  const person = ped.people.find((p) => p.id === personId);
  if (!person) return "That person isn't in the family tree.";
  if (person.id === ped.probandId) return "Letters are written from the proband to relatives.";
  if (person.deceased) return "This relative is marked as deceased.";
  const result = infer(ped);
  if (!result.ok) return result.error;
  const r = result.people.find((p) => p.id === personId)!;
  const labels = relationshipLabels(ped);
  const rel = labels.get(personId) ?? "Relative";
  const gene = ped.settings.gene?.trim();
  const condition = ped.settings.condition?.trim() || "an inherited condition";
  const plain = rel.replace(/^(Maternal|Paternal) /, "");
  const greeting = person.name?.trim() || `[${plain.charAt(0).toUpperCase()}${plain.slice(1)}'s name]`;
  const s = ped.settings;
  const paras: string[] = [];
  paras.push(`Dear ${greeting},`);
  paras.push(
    `I'm writing to share some health information about our family. I recently had genetic testing and learned that I carry a variant${
      gene ? ` in the ${gene} gene` : ""
    } that is linked to ${condition}.${opts.variant?.trim() ? ` The exact variant is ${opts.variant.trim()}.` : ""}`,
  );
  const isBlood = !rel.endsWith("partner") && rel !== "Relative";
  if (!isBlood && person.test === null) {
    paras.push(
      `You aren't my blood relative, so your own chance of carrying it is about the same as anyone's in the general population (around ${pct(
        r.carrier,
      )}). I'm sharing this because it may matter for our children and the rest of the family, and because a test is the only way to be sure.`,
    );
  } else if (person.test !== null) {
    paras.push(
      `You have already had a test for this variant, so you know your own result. I'm writing because our family's results fit together, and yours helps others in the family understand theirs.`,
    );
  } else if (r.carrier >= 0.999) {
    paras.push(
      `Because of how this variant has passed through our family, it is very likely that you carry it too (the family tree points to you as the link between relatives who have it). Only a test can confirm this.`,
    );
  } else if (r.carrier <= 0.001) {
    paras.push(
      `Based on the results we have so far, it is very unlikely that you carry it. I'm letting you know so you have the full picture; you may not need to do anything.`,
    );
  } else {
    const odds = oneIn(r.carrier);
    paras.push(
      `${isBlood ? `Because you are my ${lower(rel)}, you` : "You"} may have inherited the same variant. Using our family tree and the test results we know about, I estimated your chance of carrying it at about ${pct(
        r.carrier,
      )}${odds ? ` (${odds})` : ""}. This is an estimate from a family-tree calculation, not a test result. The only way to know is a test for this specific variant.`,
    );
  }
  const why =
    s.mode === "AD"
      ? `Why it matters: people who carry a variant like this can often lower their risk with earlier or more frequent screening, or other options a doctor can explain. People who don't carry it can usually follow regular screening.`
      : s.mode === "AR"
        ? `Why it matters: carriers of a recessive variant are usually healthy themselves. It mostly matters for family planning, because a child can be affected if both parents are carriers.`
        : person.sex === "F"
          ? `Why it matters: women who carry this X-linked variant are usually not affected themselves, but each son has a 1 in 2 chance of inheriting it. This can matter for family planning.`
          : `Why it matters: men who inherit this X-linked variant can develop the condition, and knowing early can help with monitoring and care.`;
  paras.push(why);
  const rec = result.ranking.find((x) => x.id === personId);
  if (rec && rec.expectedSettled >= 0.5) {
    paras.push(
      (() => {
        const n = Math.max(...rec.outcomes.map((o) => o.settles.length));
        return `Your result would also help the rest of the family: depending on the answer, it could clarify the chances for ${n} other ${n === 1 ? "relative" : "relatives"}.`;
      })(),
    );
  }
  if (person.age !== undefined && person.age < 18 && s.mode === "AD") {
    paras.push(
      `As you are under 18, this letter is really for your parent or guardian. Testing for conditions that start in adulthood is often put off until a person can decide for themselves; a genetic counsellor can talk this through.`,
    );
  }
  paras.push(
    `A test for a variant that is already known in the family is usually a single, targeted test. If you'd like, you can show this letter to your doctor or a genetic counsellor; I'm happy to share a copy of my report so they know the exact variant.`,
  );
  paras.push(`You don't have to decide anything now, and it's okay if you would rather not know. I'm here to talk whenever you're ready.`);
  paras.push(opts.from?.trim() ? `With love,\n${opts.from.trim()}` : "With love,");
  return {
    to: greeting,
    subject: `Family health information${gene ? ` about ${gene}` : ""}`,
    body: paras.join("\n\n"),
  };
}
