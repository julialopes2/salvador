export const pageHead = (title: string, description: string) => ({
  meta: [
    { title: `${title} | Salvador Connect` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} | Salvador Connect` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ],
});
