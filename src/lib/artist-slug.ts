/** "Marcos Witt" / "marcos witt" / "Márcos Witt" → "marcos-witt". Safe for client and server. */
export function artistSlug(name: string) {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}
