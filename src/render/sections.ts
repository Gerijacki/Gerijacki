import { CERTIFICATE_COUNT } from "../config.js";
import {
  parseGithubRepo,
  summarise,
  type PortfolioCertificate,
  type PortfolioContribution,
} from "../data/portfolio.js";
import type { Project } from "../data/projects.js";

/**
 * Markdown for the README sections that are tables and lists rather than SVG cards.
 *
 * Kept apart from `build.ts` so they are plain functions of their input: the tests feed them
 * fixtures and read the text back, with no network and no template in the way.
 */

/**
 * Table cells come from outside this repo (the portfolio, GitHub descriptions). A stray pipe
 * would split the row and a newline would end the table, so both are neutralised.
 */
export function cell(text: string): string {
  return text.replace(/\s+/g, " ").replace(/\|/g, "\\|").trim();
}

export function renderProjects(projects: Project[]): string {
  if (projects.length === 0) return "_No public repositories to show yet._";

  const rows = projects.map((project) => {
    const description = project.description ? cell(project.description) : "—";
    const language = project.language ?? "—";
    // An em dash rather than an empty cell: a blank between two pipes trips
    // markdownlint's table-column-style rule and reads as a rendering glitch.
    const topics =
      project.topics.length > 0 ? project.topics.map((topic) => `\`${cell(topic)}\``).join(" ") : "—";
    const stars = project.stars > 0 ? ` ⭐ ${project.stars}` : "";

    return `| **[${cell(project.name)}](${project.url})**${stars} | ${description} | ${language} | ${topics} |`;
  });

  return [
    "| Project | What it is | Language | Topics |",
    "| :-- | :-- | :-- | :-- |",
    ...rows,
  ].join("\n");
}

/**
 * The open-source table.
 *
 * `merged` maps `owner/repo` to the number of pull requests merged there. When it is `null`
 * (the search failed) the column and the total are left out rather than printing zeros that
 * would read as "contributed nothing".
 */
export function renderOpenSource(
  contributions: PortfolioContribution[],
  merged: Map<string, number> | null,
): string {
  if (contributions.length === 0) return "_Open-source contributions will appear here._";

  const rowFor = (contribution: PortfolioContribution): string => {
    const repo = parseGithubRepo(contribution.url);
    const slug = repo ? `${repo.owner}/${repo.repo}` : contribution.name;
    const description = cell(summarise(contribution.description, 110));
    const prefix = `| **[${cell(contribution.name)}](${contribution.url})**`;
    const base = `${prefix} | ${description} | ${contribution.language}`;
    return merged ? `${base} | ${merged.get(slug) ?? 0} |` : `${base} |`;
  };

  if (!merged) {
    return [
      "| Project | What it is | Language |",
      "| :-- | :-- | :-- |",
      ...contributions.map(rowFor),
    ].join("\n");
  }

  const slugOf = (contribution: PortfolioContribution): string => {
    const repo = parseGithubRepo(contribution.url);
    return repo ? `${repo.owner}/${repo.repo}` : contribution.name;
  };

  // Most merged first; ties fall back to name so the order is deterministic.
  const ordered = [...contributions].sort(
    (a, b) =>
      (merged.get(slugOf(b)) ?? 0) - (merged.get(slugOf(a)) ?? 0) || a.name.localeCompare(b.name),
  );

  const total = contributions.reduce((sum, c) => sum + (merged.get(slugOf(c)) ?? 0), 0);
  const active = contributions.filter((c) => (merged.get(slugOf(c)) ?? 0) > 0).length;

  return [
    `**${total} merged pull request${total === 1 ? "" : "s"}** across ${active} upstream project${active === 1 ? "" : "s"}.`,
    "",
    "| Project | What it is | Language | Merged PRs |",
    "| :-- | :-- | :-- | --: |",
    ...ordered.map(rowFor),
  ].join("\n");
}

export function renderCertificates(certificates: PortfolioCertificate[]): string {
  if (certificates.length === 0) return "_No certificates to show yet._";

  return certificates
    .slice(0, CERTIFICATE_COUNT)
    .map((certificate) => {
      const verify = certificate.credentialUrl ? ` · [verify](${certificate.credentialUrl})` : "";
      return `- **${cell(certificate.name)}** — ${cell(certificate.issuer)} · ${cell(certificate.issueDate)}${verify}`;
    })
    .join("\n");
}
