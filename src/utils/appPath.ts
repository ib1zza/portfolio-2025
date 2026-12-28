const basePath = () => import.meta.env.BASE_URL.replace(/\/+$/, "");

export function appPath(path = "") {
  return basePath() + "/" + path.replace(/^\/+/, "");
}

export function withoutBase(path: string) {
  const base = basePath();
  if (path === base) return "/";
  return path.startsWith(base + "/") ? path.slice(base.length) : path;
}
