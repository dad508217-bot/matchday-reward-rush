export const seo = (title: string, description: string) => ({
  meta: [
    { title: `${title} | 4-3-3 BET` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} | 4-3-3 BET` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ],
});
