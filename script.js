// ページの動き。読み込めなくても、リンクも画像もそのまま使える。
(() => {
  wakeDemo();

  // 触ったときの動きは、マウスで操作していて、動きを減らす設定にしていない人にだけ付ける。
  // それ以外の人（スマホなど）には、ライブラリの読み込みもしない。
  const usesMouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const reducesMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (usesMouse && !reducesMotion) addMotion();

  // 見守りネットワークのデモを、先に起こしておく。
  // 無料のサーバーで動かしているので、しばらく使われないと止まり、次に開いた人を1分ほど待たせてしまう。
  // W02 と W03 が画面に入ったときに1回ずつ呼び出して、リンクを押すころには動いているようにする。
  function wakeDemo() {
    const demo = document.querySelector('#w03 .go').href;
    const observer = new IntersectionObserver((entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        fetch(demo, { mode: 'no-cors' }).catch(ignore);
      }
    });
    document.querySelectorAll('#w02, #w03').forEach((work) => observer.observe(work));
  }

  // Lenis   … スクロールを滑らかにする
  // Atropos … 作品の画面を、カーソルに合わせて傾ける
  // integrity は配布ファイルのハッシュ。バージョンを変えるときは一緒に変える
  // （https://data.jsdelivr.com/v1/packages/npm/lenis@1.3.32 のように開くと載っている）
  function addMotion() {
    const CDN = 'https://cdn.jsdelivr.net/npm/';

    load('script', {
      src: `${CDN}lenis@1.3.32/dist/lenis.min.js`,
      integrity: 'sha256-visfKL9WuEiunhpD7dCrRN73+H7NUmjh97b0784aadw=',
    }).then(startSmoothScroll, ignore);

    Promise.all([
      load('link', {
        rel: 'stylesheet',
        href: `${CDN}atropos@2.0.2/atropos.min.css`,
        integrity: 'sha256-9fZEjapVaqosp6B9R6zF5jNJW9diX5eUOIfx/JSzsIE=',
      }),
      load('script', {
        src: `${CDN}atropos@2.0.2/atropos.min.js`,
        integrity: 'sha256-i1myWNdJOtp/zmWDxwk+UcByS3L/TWX5ma2jQq96ZBo=',
      }),
    ]).then(startTilt, ignore);
  }

  function load(tag, props) {
    return new Promise((resolve, reject) => {
      const el = document.createElement(tag);
      Object.assign(el, { crossOrigin: 'anonymous', onload: resolve, onerror: reject }, props);
      document.head.append(el);
    });
  }

  function startSmoothScroll() {
    // anchors：ページ内リンクも Lenis で動かす
    new Lenis({ autoRaf: true, anchors: true });
  }

  function startTilt() {
    document.querySelectorAll('.shot a').forEach((poster) => {
      const root = document.createElement('div');
      root.className = 'atropos';
      root.innerHTML = '<div class="atropos-scale"><div class="atropos-rotate"><div class="atropos-inner"></div></div></div>';
      poster.replaceWith(root);
      root.querySelector('.atropos-inner').append(poster);
      Atropos({ el: root, shadow: false, rotateXMax: 6, rotateYMax: 6, activeOffset: 16 });
    });
  }

  function ignore() {}
})();
