import { portfolio } from "../../data/portfolio";

export interface WorkDiskSpec {
  id: string;
  name: string;
  experienceId: string;
  projectIds: readonly string[];
}

export const WORK_DISKS: readonly WorkDiskSpec[] = [
  {
    id: "outletHd",
    name: "3D Outlet HD",
    experienceId: "3d-outlet-work",
    projectIds: ["3d-outlet"],
  },
  {
    id: "grokhotovHd",
    name: "GROKHOTOV HD",
    experienceId: "grokhotov-studio",
    projectIds: ["simplex"],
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
