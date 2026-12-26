export const tourRequest = "finder-project-tour";

export function startProjectTour({ currentTarget }: { currentTarget: HTMLButtonElement }) {
  currentTarget.dispatchEvent(new Event(tourRequest, { bubbles: true }));
}
