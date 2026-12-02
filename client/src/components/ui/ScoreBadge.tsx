import { Badge, type BadgeTone } from "./Badge";

function toneForScore(score: number): BadgeTone {
  if (score >= 85) return "green";
  if (score >= 70) return "brand";
  if (score >= 55) return "amber";
  return "red";
}

export function ScoreBadge({ score }: { score: number }) {
  return <Badge tone={toneForScore(score)}>{score}% match</Badge>;
}
