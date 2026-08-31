/**
 * 「トマト」「とまと」「ﾄﾏﾄ」「tomato」を同じものとして扱うための正規化。
 * FilterBar（一覧の絞り込み）と SiteSearch（トップの横断検索）の両方から使うので、
 * 挙動を1つに保つためにここへ切り出してある。
 */
export function normalize(input: string): string {
  return input
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
}
