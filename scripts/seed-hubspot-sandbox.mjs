import "dotenv/config";

const industries = ["SaaS", "EdTech", "FinTech", "Healthcare"];
const stages = ["lead", "marketingqualifiedlead", "opportunity", "customer"];

const inputs = Array.from({ length: 30 }, (_, i) => {
  const r = Math.random();
  const stage =
    r < 0.35
      ? stages[0]
      : r < 0.65
        ? stages[1]
        : r < 0.85
          ? stages[2]
          : stages[3];
  return {
    properties: {
      email: `demo.prospect.${i + 1}@example-cleanroom.io`,
      firstname: `Prospect`,
      lastname: `Demo${i + 1}`,
      industry: industries[i % industries.length],
      lifecyclestage: stage,
    },
  };
});

const res = await fetch(
  "https://api.hubapi.com/crm/objects/2026-09/contacts/batch/create",
  {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.HUBSPOT_ACCESS_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ inputs }),
  },
);

const data = await res.json();
if (!res.ok) {
  console.error(JSON.stringify(data, null, 2));
}
console.log(
  `Status ${res.status}: Created ${data.results?.length ?? 0} HubSpot sandbox contacts.`,
);
