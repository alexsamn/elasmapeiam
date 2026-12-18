export function renderErrorPage(): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>This page didn't load</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
      body { font: 16px/1.5 system-ui, -apple-system, sans-serif; background: #EAE9E5; color: #151515; display: grid; place-items: center; min-height: 100vh; margin: 0; padding: 24px; }
      .card { max-width: 28rem; width: 100%; text-align: center; padding: 32px; }
      h1 { font-size: 20px; margin: 0 0 8px; }
      p { color: #656563; margin: 0 0 24px; }
      .actions { display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; }
      a, button { padding: 12px 16px; border-radius: 0.375rem; font: inherit; cursor: pointer; text-decoration: none; border: 1px solid transparent; }
      .primary { background: #151515; color: #FFFFFF; }
      .secondary { background: #FFFFFF; color: #151515; border-color: #EAE9E5; }
    </style>
  </head>
  <body>
    <div class="card">
      <h1>This page didn't load</h1>
      <p>Something went wrong on our end. You can try refreshing or head back home.</p>
      <div class="actions">
        <button class="primary" onclick="location.reload()">Try again</button>
        <a class="secondary" href="/">Go home</a>
      </div>
    </div>
  </body>
</html>`;
}
