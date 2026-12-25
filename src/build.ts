import { renderCard } from "./assets.js";
import { LOGIN, PORTFOLIO_API, PORTFOLIO_SNAPSHOT_FILE, REPO, SITE } from "./config.js";
import { summariseContributions } from "./data/contributions.js";
import { aggregateLanguages } from "./data/languages.js";
import {
  loadPortfolio,
  nodeDeps,
  parseGithubRepo,
  serialisePortfolio,
  type PortfolioSource,
} from "./data/portfolio.js";
import { selectPortfolioProjects, selectProjects } from "./data/projects.js";
import { count, isoDay, renderDigest } from "./digest.js";
import {
  fetchMergedPullRequests,
  fetchProfile,
  fetchTrafficViews,
  usage,
} from "./github/client.js";
import { applySections } from "./markers.js";
import { renderActivity } from "./render/activity.svg.js";
import { renderHeatmap } from "./render/heatmap.svg.js";
import { renderLanguages } from "./render/languages.svg.js";
import { renderStack } from "./render/stack.svg.js";
import { renderCertificates, renderOpenSource, renderProjects } from "./render/sections.js";
import { renderStats, type Kpi } from "./render/stats.svg.js";
import { renderTerminal } from "./render/terminal.svg.js";

export interface BuildResult {
  /** Every file the build produces, keyed by repo-relative POSIX path. */
  files: Map<string, string>;
  /** Numbers for the workflow step summary. */
  stats: {
    apiRequests: number;
    graphqlCost: number;
    graphqlRemaining: number;
    contributions: number;
    projects: number;
    openSource: number;
    /** Where the portfolio content came from this run. */
    portfolio: PortfolioSource;
    /** Non-fatal problems, shown in the job summary so a degraded run is visible. */
    warnings: string[];
    durationMs: number;
  };
}

const WORKFLOWS = [
  ["readme.yml", "build"],
  ["ci.yml", "ci"],
  ["security.yml", "security"],
  ["health.yml", "health"],
] as const;

/**
 * One full pass: fetch → transform → render → assemble.
 *
 * Returns the files rather than writing them so `--check` can compare against disk without
 * a separate code path that might drift from the real build.
 */
export async function build(template: string, now: Date): Promise<BuildResult> {
  const started = Date.now();
  const warnings: string[] = [];

  const profile = await fetchProfile(now);
  const traffic = await fetchTrafficViews();

  const user = profile.user;
  const repos = user.repositories.nodes;

  const stats = summariseContributions(profile);
  const languages = aggregateLanguages(repos);
  // GitHub-ranked list: drives "currently building", which is about recency, and is the
  // fallback for the table when there is no portfolio content at all.
  const ranked = selectProjects(repos, now);

  const loaded = await loadPortfolio(
    nodeDeps(process.cwd(), process.env["PORTFOLIO_BASE_URL"] ?? PORTFOLIO_API),
  );
  if (loaded.warning) {
    warnings.push(loaded.warning);
    console.warn(loaded.warning);
  }
  const { portfolio } = loaded;

  const projects =
    portfolio.projects.length > 0
      ? selectPortfolioProjects(portfolio.projects, repos)
      : ranked;

  const upstream = portfolio.openSource.flatMap((contribution) => {
    const repo = parseGithubRepo(contribution.url);
    return repo ? [`${repo.owner}/${repo.repo}`] : [];
  });
  const merged = await fetchMergedPullRequests(upstream);
  if (merged === null) warnings.push("merged pull request counts unavailable; column omitted");
  const totalStars = repos.reduce((sum, repo) => sum + repo.stargazerCount, 0);

  const kpis: Kpi[] = [
    { value: stats.total, label: "CONTRIBUTIONS" },
    { value: stats.commits, label: "COMMITS" },
    { value: stats.pullRequests, label: "PULL REQUESTS" },
    { value: user.repositories.totalCount, label: "PUBLIC REPOS" },
    { value: totalStars, label: "STARS EARNED" },
    { value: user.followers.totalCount, label: "FOLLOWERS" },
  ];

  const trafficMeta = traffic
    ? `${count(traffic.uniques, "unique visitor")} · last 14 days`
    : `${stats.dailyAverage}/day average · last 12 months`;

  const cards = [
    renderCard("terminal", `${LOGIN} — whoami`, (ctx) => renderTerminal(ctx)),
    renderCard("stats", "Profile snapshot", (ctx) => renderStats(ctx, kpis, trafficMeta)),
    renderCard("activity", "Contribution activity, last 12 months", (ctx) =>
      renderActivity(ctx, stats),
    ),
    renderCard("heatmap", "Commit calendar, last 12 months", (ctx) => renderHeatmap(ctx, stats)),
    renderCard("languages", "Language mix across owned repositories", (ctx) =>
      renderLanguages(ctx, languages),
    ),
    renderCard("stack", "Tools and technologies", (ctx) => renderStack(ctx)),
  ];

  const [terminal, snapshot, activity, heatmap, languageCard, stack] = cards;

  const files = new Map<string, string>();
  for (const card of cards) {
    for (const [file, content] of card.files) files.set(file, content);
  }

  // Only a live response may rewrite the snapshot. Re-saving what was just read from it
  // would be a no-op at best, and saving the empty fallback would erase the last good copy.
  if (loaded.source === "live") files.set(PORTFOLIO_SNAPSHOT_FILE, serialisePortfolio(portfolio));

  const readme = applySections(template, {
    header: terminal!.markdown,
    snapshot: snapshot!.markdown,
    focus: renderDigest(ranked, stats, now),
    activity: `${activity!.markdown}\n\n${heatmap!.markdown}`,
    stack: stack!.markdown,
    languages: languageCard!.markdown,
    projects: renderProjects(projects),
    opensource: renderOpenSource(portfolio.openSource, merged),
    certs: renderCertificates(portfolio.certificates),
    // The profile repo is in the query result even though it is excluded from the project
    // table, so the current release costs no extra request.
    buildinfo: renderBuildInfo(now, repos.find((repo) => repo.name === REPO)?.latestRelease ?? null),
  });

  files.set("README.md", `${readme.trimEnd()}\n`);

  return {
    files,
    stats: {
      apiRequests: usage.requests,
      graphqlCost: usage.graphqlCost,
      graphqlRemaining: usage.graphqlRemaining,
      contributions: stats.total,
      projects: projects.length,
      openSource: portfolio.openSource.length,
      portfolio: loaded.source,
      warnings,
      durationMs: Date.now() - started,
    },
  };
}

/**
 * The footer that makes the machinery visible.
 *
 * The point of this block is that the README stops claiming to be automated and starts
 * showing it: live workflow status, the timestamp of the run that produced this file, and
 * a link straight to the code that generated everything above.
 */
function renderBuildInfo(
  now: Date,
  release: { tagName: string; publishedAt: string | null; url: string } | null,
): string {
  const badges = WORKFLOWS.map(
    ([file, label]) =>
      `[![${label}](https://github.com/${LOGIN}/${REPO}/actions/workflows/${file}/badge.svg)]` +
      `(https://github.com/${LOGIN}/${REPO}/actions/workflows/${file})`,
  ).join(" ");

  // Before the first release there is nothing to point at; a "latest release: none" line
  // would be worse than no line.
  const releaseLine = release
    ? `Latest release <a href="${release.url}">${release.tagName}</a>` +
      `${release.publishedAt ? ` (${isoDay(new Date(release.publishedAt))})` : ""}. `
    : "";

  return [
    '<div align="center">',
    "",
    badges,
    "",
    `<sub>This page is a build artefact. Every card above is an SVG generated from the GitHub API by ` +
      `<a href="https://github.com/${LOGIN}/${REPO}/tree/main/src">this repository's own generator</a> ` +
      `and committed by <a href="https://github.com/${LOGIN}/${REPO}/blob/main/.github/workflows/readme.yml">a scheduled workflow</a> — ` +
      `no third-party widget services. Last generated ${isoDay(now)}. ${releaseLine}` +
      `More at <a href="${SITE}">gerardloriz.com</a>.</sub>`,
    "",
    "</div>",
  ].join("\n");
}
