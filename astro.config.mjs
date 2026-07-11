import { defineConfig } from 'astro/config';

// GitHub Pagesで公開する設定です。
// 1. `site` は https://<あなたのGitHubユーザー名>.github.io に書き換えてください。
// 2. `base` はこのリポジトリ名に書き換えてください（例: /rippleisland-guide）。
//    ユーザー名.github.io という名前のリポジトリで公開する場合は base: '/' のままでOKです。
export default defineConfig({
  site: 'https://kakumaru06.github.io',
  base: '/rippleisland-guide',
});
