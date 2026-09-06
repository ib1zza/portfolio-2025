import { portfolio, type PortfolioProject } from "../../data/portfolio";

export const normalizeSkillToken = (value: string) =>
  value
    .toLowerCase()
    .replace(/\.js\b/g, "")
    .replace(/[^a-z0-9]+/g, "");

export const skillMatchesStackItem = (skill: string, stackItem: string) => {
  const skillToken = normalizeSkillToken(skill);
  const stackToken = normalizeSkillToken(stackItem);
  if (!skillToken || !stackToken) return false;
  if (skillToken === stackToken) return true;

  const longer = skillToken.length >= stackToken.length ? skillToken : stackToken;
  const shorter = skillToken.length >= stackToken.length ? stackToken : skillToken;
  if (!longer.startsWith(shorter)) return false;

  return /^\d/.test(longer.slice(shorter.length));
};

export const projectsUsingSkill = (
  skill: string,
  projects: readonly PortfolioProject[] = portfolio.projects,
) =>
  projects.filter((project) =>
    project.stack.some((item) => skillMatchesStackItem(skill, item)),
  );

export const extensionItemId = (skill: string) =>
  `ext-${normalizeSkillToken(skill) || "skill"}`;

export const extensionFileName = (skill: string) => `${skill}.ext`;
