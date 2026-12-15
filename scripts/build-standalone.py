import pathlib

root = pathlib.Path(__file__).resolve().parent.parent
dist = root / "dist-single"
js_path = dist / "bundle.js"
css_files = list(dist.glob("*.css")) + list((dist / "assets").glob("*.css"))
js_files = [js_path] if js_path.exists() else list(dist.glob("*.js")) + list((dist / "assets").glob("*.js"))

if not js_files:
    raise SystemExit("No bundle JS found in dist-single")

js_code = js_files[0].read_text(encoding="utf-8").replace("</script>", "<\\/script>")
css_code = css_files[0].read_text(encoding="utf-8") if css_files else ""

html = f"""<!doctype html>
<html lang="th">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>MRTA Data Portal — การรถไฟฟ้าขนส่งมวลชนแห่งประเทศไทย</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Thai:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap"
      rel="stylesheet"
    />
    <script>
      window.__APP_CONFIG__ = {{
        apiBaseUrl: 'http://localhost:8080',
        apiMode: 'mock',
        keycloakUrl: 'http://localhost:8081',
        keycloakRealm: 'mrta-dev',
        keycloakClientId: 'web-portal',
        supersetDomain: 'http://localhost:8088',
      }};
    </script>
    <style>{css_code}</style>
  </head>
  <body>
    <div id="root"></div>
    <script>{js_code}</script>
  </body>
</html>
"""

out_file = root / "MRTA-Data-Portal-Final.html"
out_file.write_text(html, encoding="utf-8")
(root / "mrta-portal-demo.html").write_text(html, encoding="utf-8")
print(f"Created Final standalone portal: {out_file} ({out_file.stat().st_size:,} bytes)")
