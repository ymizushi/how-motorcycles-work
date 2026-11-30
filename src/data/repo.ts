/** このサイトのソースを置いている GitHub リポジトリ */
export const REPO = {
  url: 'https://github.com/ymizushi/how-motorcycles-work',
  branch: 'main',
} as const;

/** リポジトリ内のファイルを GitHub 上で編集する URL（フォークして PR を出す画面になる） */
export const editUrl = (path: string) => `${REPO.url}/edit/${REPO.branch}/${path.replace(/^\.?\//, '')}`;

/** 誤りの報告用に、タイトルを入れた Issue 作成画面の URL */
export const issueUrl = (title: string) => `${REPO.url}/issues/new?title=${encodeURIComponent(title)}`;
