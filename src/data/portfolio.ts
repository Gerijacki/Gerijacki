import { readFile } from "node:fs/promises";
import path from "node:path";

import { PORTFOLIO_API, PORTFOLIO_SNAPSHOT_FILE } from "../config.js";

/**
 * Content that lives on gerardloriz.com and is mirrored into the README.
 *
 * The portfolio is the source of truth for what the projects *are*; GitHub is the source of
 * truth for what happened to them (stars, releases, merged pull requests). This module only
 * deals with the first half and is deliberately fail-soft: a flaky site must never be able
 * to fail the scheduled build and leave the profile stale.
 */

export interface PortfolioProject {
  name: string;
  description: string;
  /** Repository URL. */
  url: string;
  technologies: string[];
}

export interface PortfolioContribution {
  /** `owner/repo`, as the portfolio writes it. */
  name: string;
  description: string;
  url: string;
  language: string;
}

export interface PortfolioCertificate {
  name: string;
  issuer: string;
  issueDate: string;
  /** `null` when the site only has a placeholder. */
  credentialUrl: string | null;
}

export interface Portfolio {
  projects: PortfolioProject[];
  openSource: PortfolioContribution[];
  certificates: PortfolioCertificate[];
}

export class PortfolioError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PortfolioError";
  }
}

export type PortfolioSource = "live" | "snapshot" | "none";

export interface LoadedPortfolio {
  portfolio: Portfolio;
  source: PortfolioSource;
  /** Why the live fetch was not used. Surfaced in the job summary, never fatal. */
  warning: string | null;
}

export const EMPTY_PORTFOLIO: Portfolio = { projects: [], openSource: [], certificates: [] };

// ---------------------------------------------------------------------------------------
// Validation. Hand-rolled on purpose: the repo has no schema library and three small shapes
// do not justify adding a dependency to a profile generator.
// ---------------------------------------------------------------------------------------

function asString(value: unknown, where: string): string {
  if (typeof value !== "string" || value.trim() === "") {
    throw new PortfolioError(`${where}: expected a non-empty string`);
  }
  return value.trim();
}

function asRecord(value: unknown, where: string): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new PortfolioError(`${where}: expected an object`);
  }
  return value as Record<string, unknown>;
}

function asArray(value: unknown, where: string): unknown[] {
  if (!Array.isArray(value)) throw new PortfolioError(`${where}: expected an array`);
  return value;
}

function asStrings(value: unknown, where: string): string[] {
  return asArray(value ?? [], where).map((item, index) => asString(item, `${where}[${index}]`));
}

export function parseProjects(raw: unknown): PortfolioProject[] {
  return asArray(raw, "projects").map((item, index) => {
    const where = `projects[${index}]`;
    const record = asRecord(item, where);
    return {
      name: asString(record["name"], `${where}.name`),
      description: asString(record["description"], `${where}.description`),
      url: asString(record["link"], `${where}.link`),
      technologies: asStrings(record["technologies"], `${where}.technologies`),
    };
  });
}

export function parseOpenSource(raw: unknown): PortfolioContribution[] {
  const list = asArray(asRecord(raw, "open-source")["contributions"], "open-source.contributions");
  return list.map((item, index) => {
    const where = `open-source.contributions[${index}]`;
    const record = asRecord(item, where);
    return {
      name: asString(record["name"], `${where}.name`),
      description: asString(record["description"], `${where}.description`),
      url: asString(record["link"], `${where}.link`),
      language: asString(record["language"], `${where}.language`),
    };
  });
}

export function parseCertificates(raw: unknown): PortfolioCertificate[] {
  return asArray(raw, "certificates").map((item, index) => {
    const where = `certificates[${index}]`;
    const record = asRecord(item, where);
    const credential = record["credentialUrl"];
    return {
      name: asString(record["name"], `${where}.name`),
      issuer: asString(record["issuer"], `${where}.issuer`),
      issueDate: asString(record["issueDate"], `${where}.issueDate`),
      // The site uses "#" where a certificate has no public verification page.
      credentialUrl:
        typeof credential === "string" && /^https:\/\//.test(credential) ? credential : null,
    };
  });
}

/** The three API payloads, exactly as the site serves them. */
export interface RawPortfolio {
  projects: unknown;
  openSource: unknown;
  certificates: unknown;
}

export function parsePortfolio(raw: RawPortfolio): Portfolio {
  return {
    projects: parseProjects(raw.projects),
    openSource: parseOpenSource(raw.openSource),
    certificates: parseCertificates(raw.certificates),
  };
}

/**
 * Canonical text of the snapshot file.
 *
 * It keeps the API's own field names, so a snapshot is read back through the very same
 * validators as a live response. Fields are written one by one in a fixed order rather than
 * with `JSON.stringify(portfolio)`: key order must not drift with whatever order the site
 * emits, or a clean second run would look like a change.
 */
export function serialisePortfolio(portfolio: Portfolio): string {
  const canonical = {
    projects: portfolio.projects.map((p) => ({
      name: p.name,
      description: p.description,
      link: p.url,
      technologies: p.technologies,
    })),
    openSource: {
      contributions: portfolio.openSource.map((c) => ({
        name: c.name,
        description: c.description,
        link: c.url,
        language: c.language,
      })),
    },
    certificates: portfolio.certificates.map((c) => ({
      name: c.name,
      issuer: c.issuer,
      issueDate: c.issueDate,
      credentialUrl: c.credentialUrl,
    })),
  };
  return `${JSON.stringify(canonical, null, 2)}\n`;
}

// ---------------------------------------------------------------------------------------
// Loading
// ---------------------------------------------------------------------------------------

export interface PortfolioDeps {
  /** Resolves with parsed JSON for an API path such as `/api/projects`. */
  fetchJson: (apiPath: string) => Promise<unknown>;
  /** The committed snapshot's text, or `null` when there is none yet. */
  readSnapshot: () => Promise<string | null>;
}

function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Live content when the site answers with the shape we expect, the committed snapshot when
 * it does not, and an empty portfolio when there is neither. Never throws.
 */
export async function loadPortfolio(deps: PortfolioDeps): Promise<LoadedPortfolio> {
  let liveFailure: string;

  try {
    const [projects, openSource, certificates] = await Promise.all([
      deps.fetchJson("/api/projects"),
      deps.fetchJson("/api/open-source"),
      deps.fetchJson("/api/certificates"),
    ]);
    const portfolio = parsePortfolio({ projects, openSource, certificates });
    // A 200 with empty lists is a site that lost its data, not content to publish.
    if (portfolio.projects.length === 0 && portfolio.openSource.length === 0) {
      throw new PortfolioError("the site returned no projects and no contributions");
    }
    return { portfolio, source: "live", warning: null };
  } catch (error) {
    liveFailure = message(error);
  }

  try {
    const text = await deps.readSnapshot();
    if (text === null) {
      return {
        portfolio: EMPTY_PORTFOLIO,
        source: "none",
        warning: `portfolio unavailable (${liveFailure}) and there is no snapshot yet`,
      };
    }

    const stored = asRecord(JSON.parse(text) as unknown, "snapshot");
    return {
      portfolio: parsePortfolio({
        projects: stored["projects"],
        openSource: stored["openSource"],
        certificates: stored["certificates"],
      }),
      source: "snapshot",
      warning: `portfolio unavailable (${liveFailure}); using the committed snapshot`,
    };
  } catch (error) {
    return {
      portfolio: EMPTY_PORTFOLIO,
      source: "none",
      warning: `portfolio unavailable (${liveFailure}) and the snapshot is unreadable (${message(error)})`,
    };
  }
}

/** Real dependencies: global `fetch` with a hard timeout, and the snapshot on disk. */
export function nodeDeps(root: string, baseUrl: string = PORTFOLIO_API): PortfolioDeps {
  return {
    async fetchJson(apiPath) {
      const response = await fetch(new URL(apiPath, baseUrl), {
        headers: { accept: "application/json", "user-agent": "gerijacki-profile-generator" },
        signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok) throw new PortfolioError(`${apiPath} answered HTTP ${response.status}`);
      return (await response.json()) as unknown;
    },
    async readSnapshot() {
      try {
        return await readFile(path.join(root, PORTFOLIO_SNAPSHOT_FILE), "utf8");
      } catch {
        return null;
      }
    },
  };
}

// ---------------------------------------------------------------------------------------
// Helpers shared by the renderers
// ---------------------------------------------------------------------------------------

/** `https://github.com/Owner/Repo(.git)(/...)` → `{ owner, repo }`, or `null` for anything else. */
export function parseGithubRepo(url: string): { owner: string; repo: string } | null {
  const match = /^https:\/\/github\.com\/([^/\s]+)\/([^/\s#?]+?)(?:\.git)?(?:[/?#].*)?$/.exec(url);
  return match ? { owner: match[1]!, repo: match[2]! } : null;
}

/**
 * First sentence, capped. The site's descriptions are written for a page of their own and
 * would turn a table row into a paragraph.
 */
export function summarise(text: string, max = 150): string {
  const flat = text.replace(/\s+/g, " ").trim();
  const sentence = /^(.+?[.!?])(?:\s|$)/.exec(flat)?.[1] ?? flat;
  const bare = sentence.replace(/\.$/, "");
  if (bare.length <= max) return bare;

  const cut = bare.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${cut.slice(0, space > 40 ? space : cut.length)}…`;
}
