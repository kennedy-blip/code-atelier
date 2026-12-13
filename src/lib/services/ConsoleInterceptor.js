/**
 * Safe Iframe Sandbox Script Generator with postMessage Console Interceptor
 */
export function buildSandboxHtml(html, css, js) {
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    ${css || ''}
  </style>
</head>
<body>
  ${html || ''}
  <script>
    (function() {
      const _send = (type, args) => {
        try {
          const serializable = args.map(a => {
            if (typeof a === 'object' && a !== null) {
              try { return JSON.stringify(a); } catch (e) { return String(a); }
            }
            return String(a);
          });
          window.parent.postMessage({ source: 'CODE_ATELIER_FRAME', type, payload: serializable }, '*');
        } catch (err) {}
      };

      const originalLog = console.log;
      const originalWarn = console.warn;
      const originalError = console.error;
      const originalInfo = console.info;

      console.log = function(...args) { originalLog.apply(console, args); _send('log', args); };
      console.warn = function(...args) { originalWarn.apply(console, args); _send('warn', args); };
      console.error = function(...args) { originalError.apply(console, args); _send('error', args); };
      console.info = function(...args) { originalInfo.apply(console, args); _send('info', args); };

      window.onerror = function(msg, url, line, col, error) {
        _send('error', [msg + ' (line ' + line + ':' + col + ')']);
        return false;
      };

      window.onunhandledrejection = function(event) {
        _send('error', ['Unhandled Promise Rejection: ' + (event.reason ? event.reason.message : event.reason)]);
      };
    })();
  <\/script>
  <script>
    try {
      ${js || ''}
    } catch(err) {
      console.error(err.message);
    }
  <\/script>
</body>
</html>`;
}
