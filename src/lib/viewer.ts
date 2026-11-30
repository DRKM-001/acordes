export type Viewer = {
  id: string;
  email: string | null;
  name: string;
  avatarUrl: string | null;
  bio?: string | null;
};

export function initials(name: string) {
  return name
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}
