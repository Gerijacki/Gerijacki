import {
  EXCLUDED_REPOS,
  FEATURED_REPOS,
  LOGIN,
  PORTFOLIO_PROJECT_COUNT,
  PROJECT_COUNT,
} from "../config.js";
import type { RepoNode } from "../github/types.js";
import { parseGithubRepo, summarise, type PortfolioProject } from "./portfolio.js";

export interface Project {
  name: string;
  description: string;
  url: string;
  language: string | null;
  languageColor: string | null;
  stars: number;
  topics: string[];
  pushedAt: string;
  release: { tag: string; url: string } | null;
}

const DAY_MS = 86_400_000;

/**
 * Ranks a repo for the "selected work" table.
 *
 * Stars alone would freeze the list — this account has almost none, so a pure star sort is
 * effectively random. Recency dominates instead, with stars and a real description as
 * tie-breakers, so the section tracks what you are actually working on.
 */
export function scoreRepo(repo: RepoNode, now: Date): number {
  const ageDays = (now.getTime() - Date.parse(repo.pushedAt)) / DAY_MS;

  // Halves every ~120 days: last month's work clearly outranks last year's.
  const recency = 100 * Math.pow(0.5, ageDays / 120);
  const popularity = repo.stargazerCount * 15;
  const documented = repo.description && repo.description.trim().length > 20 ? 20 : 0;
  const described = repo.repositoryTopics.nodes.length > 0 ? 10 : 0;
  const archived = repo.isArchived ? -40 : 0;

  return recency + popularity + documented + described + archived;
}

export function selectProjects(repos: RepoNode[], now: Date): Project[] {
  const eligible = repos.filter((repo) => !EXCLUDED_REPOS.has(repo.name));
  const byName = new Map(eligible.map((repo) => [repo.name, repo]));

  const featured = FEATURED_REPOS.map((name) => byName.get(name)).filter(
    (repo): repo is RepoNode => repo !== undefined,
  );

  const featuredNames = new Set(featured.map((repo) => repo.name));
  const rest = eligible
    .filter((repo) => !featuredNames.has(repo.name))
    .sort((a, b) => scoreRepo(b, now) - scoreRepo(a, now) || a.name.localeCompare(b.name));

  return [...featured, ...rest].slice(0, PROJECT_COUNT).map(toProject);
}

function toProject(repo: RepoNode): Project {
  return {
    name: repo.name,
    description: repo.description?.trim() ?? "",
    url: repo.url,
    language: repo.primaryLanguage?.name ?? null,
    languageColor: repo.primaryLanguage?.color ?? null,
    stars: repo.stargazerCount,
    topics: repo.repositoryTopics.nodes.map((node) => node.topic.name).slice(0, 4),
    pushedAt: repo.pushedAt,
    release: repo.latestRelease ? { tag: repo.latestRelease.tagName, url: repo.latestRelease.url } : null,
  };
}

/**
 * The "selected work" list when the portfolio is the editor.
 *
 * Order, wording and technologies come from the portfolio; stars, language and releases are
 * joined in from GitHub by repository name. A project that points at one of this account's
 * own repositories which is not public (so absent from `repos`) is dropped rather than
 * linked to a 404. Projects hosted under another owner, such as a hackathon team's
 * organisation, are kept: they are public and simply have no GitHub data to join.
 */
export function selectPortfolioProjects(
  projects: PortfolioProject[],
  repos: RepoNode[],
  limit: number = PORTFOLIO_PROJECT_COUNT,
): Project[] {
  const byName = new Map(repos.map((repo) => [repo.name.toLowerCase(), repo]));
  const out: Project[] = [];

  for (const project of projects) {
    const target = parseGithubRepo(project.url);
    if (!target) continue;

    const owned = target.owner.toLowerCase() === LOGIN.toLowerCase();
    const repo = owned ? byName.get(target.repo.toLowerCase()) : undefined;
    if (owned && !repo) continue;

    out.push({
      name: project.name,
      description: summarise(project.description),
      url: project.url,
      language: repo?.primaryLanguage?.name ?? null,
      languageColor: repo?.primaryLanguage?.color ?? null,
      stars: repo?.stargazerCount ?? 0,
      // The language already has its own column; repeating it as the first topic wastes a slot.
      topics: project.technologies
        .filter((tech) => tech !== (repo?.primaryLanguage?.name ?? null))
        .slice(0, 4),
      pushedAt: repo?.pushedAt ?? "",
      release: repo?.latestRelease
        ? { tag: repo.latestRelease.tagName, url: repo.latestRelease.url }
        : null,
    });
    if (out.length === limit) break;
  }

  return out;
}
