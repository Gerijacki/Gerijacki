import { describe, expect, it } from "vitest";

import {
  loadPortfolio,
  parseGithubRepo,
  parsePortfolio,
  PortfolioError,
  serialisePortfolio,
  summarise,
  type PortfolioDeps,
} from "../src/data/portfolio.js";
import { selectPortfolioProjects } from "../src/data/projects.js";
import { mergedPullRequestsQuery } from "../src/github/queries.js";
import { renderCertificates, renderOpenSource, renderProjects } from "../src/render/sections.js";
import { makeRepo } from "./fixtures.js";

const RAW = {
  projects: [
    {
      name: "mcp-guard",
      description: "Static scanner for MCP servers. Ships as a single binary.",
      link: "https://github.com/Gerijacki/mcp-guard",
      technologies: ["Go", "CLI", "SARIF", "MCP", "Cybersecurity"],
      image: "https://example.invalid/never-kept.webp",
    },
    {
      name: "Hackathon",
      description: "A 24-hour project.",
      link: "https://github.com/DuckHats/UVLHackEPS2025",
      technologies: ["AI"],
    },
    {
      name: "Private thing",
      description: "Not public.",
      link: "https://github.com/Gerijacki/not-public",
      technologies: [],
    },
  ],
  openSource: {
    contributions: [
      {
        name: "OpenNHP/opennhp",
        description: "Zero-trust toolkit. Reference implementation of NHP.",
        link: "https://github.com/OpenNHP/opennhp",
        language: "Go",
        role: "Contributor",
      },
      {
        name: "pi-hole/pi-hole",
        description: "Network-wide ad blocking.",
        link: "https://github.com/pi-hole/pi-hole",
        language: "Shell",
      },
    ],
    count: 2,
  },
  certificates: [
    {
      name: "Claude 101",
      issuer: "Anthropic",
      issueDate: "August 2026",
      credentialUrl: "https://verify.example/abc",
    },
    { name: "DevOps", issuer: "EIGP", issueDate: "July 2026", credentialUrl: "#" },
  ],
};

function depsFor(overrides: Partial<PortfolioDeps> = {}): PortfolioDeps {
  return {
    fetchJson: async (apiPath) => {
      if (apiPath === "/api/projects") return RAW.projects;
      if (apiPath === "/api/open-source") return RAW.openSource;
      if (apiPath === "/api/certificates") return RAW.certificates;
      throw new Error(`unexpected ${apiPath}`);
    },
    readSnapshot: async () => null,
    ...overrides,
  };
}

describe("parsePortfolio", () => {
  it("keeps only the fields the README uses", () => {
    const portfolio = parsePortfolio(RAW);
    expect(portfolio.projects[0]).toEqual({
      name: "mcp-guard",
      description: "Static scanner for MCP servers. Ships as a single binary.",
      url: "https://github.com/Gerijacki/mcp-guard",
      technologies: ["Go", "CLI", "SARIF", "MCP", "Cybersecurity"],
    });
  });

  it("treats the site's '#' placeholder as no credential link", () => {
    expect(parsePortfolio(RAW).certificates.map((c) => c.credentialUrl)).toEqual([
      "https://verify.example/abc",
      null,
    ]);
  });

  it("rejects a payload whose shape has drifted", () => {
    expect(() => parsePortfolio({ ...RAW, projects: { not: "an array" } })).toThrow(PortfolioError);
    expect(() =>
      parsePortfolio({ ...RAW, projects: [{ name: "x", description: "", link: "y" }] }),
    ).toThrow(/description/);
  });
});

describe("loadPortfolio", () => {
  it("uses the live site when it answers", async () => {
    const result = await loadPortfolio(depsFor());
    expect(result.source).toBe("live");
    expect(result.warning).toBeNull();
    expect(result.portfolio.openSource).toHaveLength(2);
  });

  it("falls back to the snapshot, with a warning, when the site is down", async () => {
    const snapshot = serialisePortfolio(parsePortfolio(RAW));
    const result = await loadPortfolio(
      depsFor({
        fetchJson: async () => {
          throw new Error("ECONNREFUSED");
        },
        readSnapshot: async () => snapshot,
      }),
    );

    expect(result.source).toBe("snapshot");
    expect(result.warning).toMatch(/ECONNREFUSED/);
    expect(result.portfolio).toEqual(parsePortfolio(RAW));
  });

  it("falls back to the snapshot when the site answers with the wrong shape", async () => {
    const snapshot = serialisePortfolio(parsePortfolio(RAW));
    const result = await loadPortfolio(
      depsFor({ fetchJson: async () => ({ unexpected: true }), readSnapshot: async () => snapshot }),
    );
    expect(result.source).toBe("snapshot");
  });

  it("does not trust a 200 with empty lists", async () => {
    const result = await loadPortfolio(
      depsFor({
        fetchJson: async (apiPath) => (apiPath === "/api/open-source" ? { contributions: [] } : []),
      }),
    );
    expect(result.source).toBe("none");
  });

  it("never throws, even with no site, no snapshot and a corrupt snapshot", async () => {
    const down = async (): Promise<never> => {
      throw new Error("offline");
    };
    const none = await loadPortfolio(depsFor({ fetchJson: down }));
    expect(none.source).toBe("none");
    expect(none.warning).toMatch(/no snapshot/);

    const corrupt = await loadPortfolio(depsFor({ fetchJson: down, readSnapshot: async () => "{nope" }));
    expect(corrupt.source).toBe("none");
    expect(corrupt.warning).toMatch(/unreadable/);
  });
});

describe("serialisePortfolio", () => {
  // The scheduled build commits only when files change; a snapshot whose key order wobbled
  // would turn every run into a commit.
  it("is stable regardless of the order the API emits keys in", () => {
    const shuffled = {
      ...RAW,
      projects: RAW.projects.map((p) => Object.fromEntries(Object.entries(p).reverse())),
    };
    expect(serialisePortfolio(parsePortfolio(shuffled))).toBe(serialisePortfolio(parsePortfolio(RAW)));
  });

  it("round-trips through the loader", async () => {
    const text = serialisePortfolio(parsePortfolio(RAW));
    const result = await loadPortfolio(
      depsFor({
        fetchJson: async () => {
          throw new Error("offline");
        },
        readSnapshot: async () => text,
      }),
    );
    expect(serialisePortfolio(result.portfolio)).toBe(text);
  });

  it("drops image URLs, so no third-party asset can reach the snapshot", () => {
    expect(serialisePortfolio(parsePortfolio(RAW))).not.toContain("example.invalid");
  });
});

describe("selectPortfolioProjects", () => {
  const repos = [makeRepo({ name: "mcp-guard", stargazerCount: 3, primaryLanguage: { name: "Go", color: "#00ADD8" } })];

  it("joins GitHub data by name, keeps other owners, and drops this account's non-public repos", () => {
    const result = selectPortfolioProjects(parsePortfolio(RAW).projects, repos);
    expect(result.map((p) => p.name)).toEqual(["mcp-guard", "Hackathon"]);
    expect(result[0]).toMatchObject({ stars: 3, language: "Go" });
    expect(result[1]).toMatchObject({ stars: 0, language: null });
  });

  it("respects the limit", () => {
    expect(selectPortfolioProjects(parsePortfolio(RAW).projects, repos, 1)).toHaveLength(1);
  });
});

describe("renderOpenSource", () => {
  const contributions = parsePortfolio(RAW).openSource;

  it("computes the total from the counts it is given, most merged first", () => {
    const out = renderOpenSource(
      contributions,
      new Map([
        ["OpenNHP/opennhp", 6],
        ["pi-hole/pi-hole", 3],
      ]),
    );
    expect(out).toContain("**9 merged pull requests** across 2 upstream projects.");
    expect(out.indexOf("opennhp")).toBeLessThan(out.indexOf("pi-hole"));
  });

  it("omits the column and the total when counts are unavailable instead of printing zeros", () => {
    const out = renderOpenSource(contributions, null);
    expect(out).not.toMatch(/merged/i);
    expect(out).toContain("| Project | What it is | Language |");
  });
});

describe("renderers", () => {
  it("escapes pipes so an outside description cannot split a table row", () => {
    const out = renderProjects([
      {
        name: "x",
        description: "a | b",
        url: "https://github.com/o/x",
        language: null,
        languageColor: null,
        stars: 0,
        topics: [],
        pushedAt: "",
        release: null,
      },
    ]);
    expect(out).toContain("a \\| b");
  });

  it("lists certificates and links only the verifiable ones", () => {
    const out = renderCertificates(parsePortfolio(RAW).certificates);
    expect(out).toContain("[verify](https://verify.example/abc)");
    expect(out.split("\n")[1]).not.toContain("verify");
  });
});

describe("helpers", () => {
  it("parses GitHub repository URLs", () => {
    expect(parseGithubRepo("https://github.com/Gerijacki/mcp-guard")).toEqual({
      owner: "Gerijacki",
      repo: "mcp-guard",
    });
    expect(parseGithubRepo("https://github.com/o/r.git/tree/main")).toEqual({ owner: "o", repo: "r" });
    expect(parseGithubRepo("https://example.com/o/r")).toBeNull();
  });

  it("summarises to the first sentence and caps long ones", () => {
    expect(summarise("First one. Second one.")).toBe("First one");
    expect(summarise(`${"word ".repeat(60)}end.`, 40).endsWith("…")).toBe(true);
  });

  it("passes repositories as variables, never spliced into the query", () => {
    const query = mergedPullRequestsQuery(2);
    expect(query).toContain("$q0: String!");
    expect(query).toContain("r1: search(query: $q1");
    expect(query).not.toMatch(/repo:/);
  });
});
