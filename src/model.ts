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
