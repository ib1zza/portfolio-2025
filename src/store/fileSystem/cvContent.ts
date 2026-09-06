import { portfolio } from "../../data/portfolio";
import type { DocumentBlock } from "./types";

export type CvLocale = "en" | "ru";

const featuredProjects = [...portfolio.projects]
  .filter((project) => project.featured)
  .sort((a, b) => (a.priority ?? 99) - (b.priority ?? 99));

const formatExperienceLine = (locale: CvLocale) =>
  portfolio.experience.map((job) =>
    locale === "ru"
      ? `${job.company} — ${job.period} — ${job.role}`
      : `${job.company} — ${job.period} — ${job.role}`,
  );

export const getCvBlocks = (locale: CvLocale = "en"): DocumentBlock[] => {
  if (locale === "ru") {
    return [
      { type: "title", text: portfolio.profile.name },
      { type: "meta", label: "Роль", value: "Frontend-разработчик" },
      { type: "meta", label: "Город", value: "Санкт-Петербург" },
      {
        type: "paragraph",
        text: "Коммерческий опыт в Nuxt, Vue, React и TypeScript. Делаю адаптивные интерфейсы, UI-киты, анимацию и производительные продакшен-сайты.",
      },
      { type: "heading", text: "Фокус" },
      { type: "list", items: [...portfolio.profile.focus] },
      { type: "heading", text: "Опыт" },
      { type: "list", items: formatExperienceLine("ru") },
      { type: "heading", text: "Проекты" },
      {
        type: "list",
        items: featuredProjects.map(
          (project) => `${project.title} (${project.year}) — ${project.role}`,
        ),
      },
      { type: "heading", text: "Контакты" },
      {
        type: "links",
        items: portfolio.contacts.map((contact) => ({
          label: contact.label,
          href: contact.href,
        })),
      },
    ];
  }

  return [
    { type: "title", text: portfolio.profile.name },
    { type: "meta", label: "Role", value: portfolio.profile.role },
    { type: "meta", label: "Location", value: portfolio.profile.location },
    { type: "paragraph", text: portfolio.profile.summary },
    { type: "heading", text: "Focus" },
    { type: "list", items: [...portfolio.profile.focus] },
    { type: "heading", text: "Experience" },
    { type: "list", items: formatExperienceLine("en") },
    { type: "heading", text: "Featured" },
    {
      type: "list",
      items: featuredProjects.map(
        (project) => `${project.title} (${project.year}) — ${project.role}`,
      ),
    },
    { type: "heading", text: "Contact" },
    {
      type: "links",
      items: portfolio.contacts.map((contact) => ({
        label: contact.label,
        href: contact.href,
      })),
    },
  ];
};

export const cvContent = getCvBlocks("en");
