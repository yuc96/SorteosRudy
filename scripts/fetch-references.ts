const references = [
  {
    name: "domain-driven-hexagon",
    url: "https://github.com/Sairyss/domain-driven-hexagon.git",
  },
  {
    name: "nodebestpractices",
    url: "https://github.com/goldbergyoni/nodebestpractices.git",
  },
  {
    name: "clean-code-javascript",
    url: "https://github.com/ryanmcdermott/clean-code-javascript.git",
  },
  {
    name: "backend-best-practices",
    url: "https://github.com/Sairyss/backend-best-practices.git",
  },
] as const;

const root = `${import.meta.dir}/../docs/references`;

for (const reference of references) {
  const target = `${root}/${reference.name}`;
  const exists = await Bun.file(`${target}/.git/HEAD`).exists();

  if (exists) {
    console.log(`skip ${reference.name} (already cloned)`);
    continue;
  }

  console.log(`clone ${reference.name}`);
  const proc = Bun.spawn(
    ["git", "clone", "--depth", "1", reference.url, target],
    { stdout: "inherit", stderr: "inherit" },
  );
  const exitCode = await proc.exited;

  if (exitCode !== 0) {
    throw new Error(`Failed to clone ${reference.url}`);
  }
}
