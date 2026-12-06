export const redirectSearch = (search: Record<string, unknown>): { redirect?: string } => {
  const r = search["redirect"];
  return typeof r === "string" && r.startsWith("/") && !r.startsWith("//") ? { redirect: r } : {};
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const itinerarySearch = (search: Record<string, unknown>): { id?: string } => {
  const id = search["id"];
  return typeof id === "string" && UUID.test(id) ? { id } : {};
};
export const isUuid = (v: string) => UUID.test(v);
