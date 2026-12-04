export interface Person {
  id: string;
  name: string;
  given: string;
  initials: string;
  birth: string;
  death: string;
  city: string;
  photo?: string;
}
export interface Family {
  id: string;
  parents: string[];
  children: string[];
}
export interface Archive {
  people: Person[];
  families: Family[];
}
export interface Point {
  x: number;
  y: number;
}
export interface Diagram {
  width: number;
  height: number;
  positions: Record<string, Point>;
  paths: string[];
}
export interface Site extends Archive {
  title: string;
  diagram: Diagram;
  cities: Record<string, [number, number]>;
}

export function lifeDates(person: Person): string {
  return [person.birth, person.death].filter(Boolean).join(" – ");
}

// Allow one em per character plus a small gutter for the two caption lines.
export function canopyNodeWidth(person: Person): number {
  return Math.max(76, Array.from(person.name).length * 10 + 8,
    Array.from(lifeDates(person)).length * 8 + 8);
}
