import os
import re

# PWA meta tags to insert
pwa_meta_tags = '''  
  <!-- PWA Meta Tags -->
  <meta name="theme-color" content="#f59e0b">
  <meta name="mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <link rel="manifest" href="/manifest.json">
  <link rel="icon" type="image/png" sizes="192x192" href="/assets/icons/icon-192x192.png">
  <link rel="apple-touch-icon" href="/assets/icons/icon-192x192.png">
  '''

# Service worker registration script
sw_script = '''  
  <script>
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  </script>'''

# List of HTML files to update (excluding index.html and login.html - already updated)
html_files = [
    'register.html',
    'dashboard.html',
    'play.html',
    'game.html',
    'profile.html',
    'friends.html',
    'settings.html',
    'multiplayer.html',
    'notifications.html',
    'tournament.html',
    'forgot-password.html'
]

for filename in html_files:
    filepath = filename
    if not os.path.exists(filepath):
        print(f'Skipping {filename} - file not found')
        continue
    
    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            content = f.read()
        
        # Check if already has PWA tags
        if 'manifest.json' in content:
            print(f'{filename} - Already has PWA tags, skipping')
            continue
        
        # Insert PWA meta tags after <title> tag
        title_pattern = r'(\s*<title>.*?</title>\s*\n)'
        if re.search(title_pattern, content):
            content = re.sub(title_pattern, r'\1' + pwa_meta_tags + '\n', content)
            print(f'{filename} - Added PWA meta tags')
        
        # Insert service worker registration before </body>
        body_pattern = r'(\s*</body>)'
        if re.search(body_pattern, content):
            content = re.sub(body_pattern, sw_script + r'\n\1', content)
            print(f'{filename} - Added SW registration')
        
        # Write back
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(content)
        
        print(f'✓ {filename} updated successfully')
        
    except Exception as e:
        print(f'✗ Error updating {filename}: {e}')

print('\n✅ PWA setup complete for all HTML files!')
