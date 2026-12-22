export type SubredditSummary = {
  subreddit: string;
  snapshot_date: string;
  subscribers: number | null;
  active_users: number | null;
  posts_today: number | null;
  avg_comments_per_post: number | null;
  avg_score_per_post: number | null;
  unique_authors: number | null;
  unique_post_authors_7d: number | null;
  unique_comment_authors_7d: number | null;
  unique_contributors_7d: number | null;
  category: string | null;
  tier: number | null;
  display_name: string | null;
  /** True when this community's posts feed the theme lines. */
  counted?: boolean;
};

export type SiteMeta = {
  total_posts: number;
  date_start: string;
  /** UTC date of the newest post in the record. */
  date_end: string;
  /** Newest month ("YYYY-MM") with posts on every day; charts stop here. */
  last_complete_month: string;
  /** Earlier months with missing days, left out of every chart. */
  incomplete_months: string[];
};

// Per-community monthly post volume — a shared month axis, one count array
// per community. Powers the Communities-table activity sparklines.
export type CommunityActivity = {
  months: string[];
  activity: Record<string, number[]>;
};

export type Snapshot = {
  subreddit: string;
  snapshot_date: string;
  data_source: string;
  subscribers: number | null;
  active_users: number | null;
  visitors_7d: number | null;
  contributions_7d: number | null;
  posts_today: number | null;
  avg_comments_per_post: number | null;
  avg_score_per_post: number | null;
  unique_authors: number | null;
  unique_post_authors_7d: number | null;
  unique_comment_authors_7d: number | null;
  unique_contributors_7d: number | null;
};
