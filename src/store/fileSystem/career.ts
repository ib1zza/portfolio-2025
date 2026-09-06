import { portfolio } from "../../data/portfolio";

export interface WorkDiskSpec {
  id: string;
  name: string;
  experienceId: string;
  projectIds: readonly string[];
}

export const WORK_DISKS: readonly WorkDiskSpec[] = [
  {
    id: "grokhotovHd",
    name: "GROKHOTOV HD",
    experienceId: "grokhotov-studio",
    projectIds: ["simplex", "3d-outlet"],
  },
  {
    id: "apexHd",
    name: "ApexNovaTech HD",
    experienceId: "apex-nova-tech",
    projectIds: [],
  },
];

export const workDiskAliasId = (diskId: string, projectId: string) =>
  `alias-${diskId}-${projectId}`;

export const workDiskReadmeId = (diskId: string) => `${diskId}Readme`;

export const workDiskRoleId = (diskId: string) => `${diskId}Role`;

export const getExperience = (experienceId: string) =>
  portfolio.experience.find((item) => item.id === experienceId);
