/**
 * One query for the whole build.
 *
 * Everything the cards need — identity, contribution calendar, owned repos with their
 * language breakdown, topics and latest release — comes back in a single round trip.
 * Splitting this into per-card queries would cost six requests per run and six chances
 * to half-fail, leaving the README in a mixed state.
 *
 * `contributionsCollection` accepts at most a one-year window, which is why `from`/`to`
 * are parameters rather than baked in.
 */
export const ACTIVITY_QUERY = /* GraphQL */ `
  query Activity($login: String!, $from: DateTime!, $to: DateTime!) {
    rateLimit {
      cost
      remaining
      limit
      resetAt
    }
    user(login: $login) {
      contributionsCollection(from: $from, to: $to) {
        totalCommitContributions
        totalPullRequestContributions
        totalIssueContributions
        totalPullRequestReviewContributions
        commitContributionsByRepository(maxRepositories: 25) {
          repository {
            nameWithOwner
            url
            description
            primaryLanguage {
              name
            }
          }
          contributions {
            totalCount
          }
        }
        pullRequestContributions(first: 20) {
          nodes {
            pullRequest {
              title
              url
              number
              merged
              repository {
                nameWithOwner
              }
            }
          }
        }
        issueContributions(first: 20) {
          nodes {
            issue {
              title
              url
              number
              repository {
                nameWithOwner
              }
            }
          }
        }
      }
    }
  }
`;

export const PROFILE_QUERY = /* GraphQL */ `
  query Profile($login: String!, $from: DateTime!, $to: DateTime!) {
    rateLimit {
      cost
      remaining
      limit
      resetAt
    }
    user(login: $login) {
      login
      name
      avatarUrl
      location
      followers {
        totalCount
      }
      following {
        totalCount
      }
      pullRequests {
        totalCount
      }
      issues {
        totalCount
      }
      contributionsCollection(from: $from, to: $to) {
        totalCommitContributions
        totalPullRequestContributions
        totalIssueContributions
        totalPullRequestReviewContributions
        totalRepositoryContributions
        restrictedContributionsCount
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
              weekday
            }
          }
        }
      }
      repositories(
        first: 100
        privacy: PUBLIC
        isFork: false
        ownerAffiliations: OWNER
        orderBy: { field: PUSHED_AT, direction: DESC }
      ) {
        totalCount
        nodes {
          name
          description
          url
          isArchived
          stargazerCount
          pushedAt
          primaryLanguage {
            name
            color
          }
          repositoryTopics(first: 8) {
            nodes {
              topic {
                name
              }
            }
          }
          languages(first: 12, orderBy: { field: SIZE, direction: DESC }) {
            edges {
              size
              node {
                name
                color
              }
            }
          }
          latestRelease {
            tagName
            publishedAt
            url
          }
        }
      }
    }
  }
`;

/**
 * Merged pull requests by one author, one aliased `search` per upstream repository.
 *
 * Built per call because the repository list comes from the portfolio and its length is not
 * known in advance. Each repo is passed as a GraphQL *variable* rather than spliced into the
 * query text, so a name from an outside source can never alter the query itself.
 */
export function mergedPullRequestsQuery(count: number): string {
  const variables = Array.from({ length: count }, (_, i) => `$q${i}: String!`).join(", ");
  const fields = Array.from(
    { length: count },
    (_, i) => `    r${i}: search(query: $q${i}, type: ISSUE, first: 1) {\n      issueCount\n    }`,
  ).join("\n");

  return `query MergedPullRequests(${variables}) {\n  rateLimit {\n    cost\n    remaining\n  }\n${fields}\n}\n`;
}
