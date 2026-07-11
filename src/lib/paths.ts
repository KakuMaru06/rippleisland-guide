// astro.config.mjs の `base` 設定と連動。末尾のスラッシュを除いた形で返す。
export const base = import.meta.env.BASE_URL.replace(/\/$/, '');
