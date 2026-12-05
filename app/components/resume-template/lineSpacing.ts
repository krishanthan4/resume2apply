// Shared by the PDF sections and the spacing editor so both use the same line ids.
export type LineSpaces = Record<string, number>;

export const lineId = {
  header: () => "header",
  summary: () => "summary",
  expHead: (exp: any, i: number) => `exp:${exp._id ?? i}:head`,
  expBullet: (exp: any, i: number, j: number) => `exp:${exp._id ?? i}:${j}`,
  projHead: (proj: any, i: number) => `proj:${proj._id ?? i}:head`,
  projTech: (proj: any, i: number) => `proj:${proj._id ?? i}:tech`,
  projBullet: (proj: any, i: number, j: number) => `proj:${proj._id ?? i}:${j}`,
  skill: (key: string | number) => `skill:${key}`,
  edu: (edu: any, i: number) => `edu:${edu._id ?? i}`,
};
