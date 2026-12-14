# Custom Search Shortcuts

A Chrome extension that adds customizable search shortcuts to your right-click context menu. Quickly search selected text across multiple search engines and websites with support for environment variables and dynamic URL templates.

![Chrome Extension](https://img.shields.io/badge/Chrome-Extension-blue?logo=google-chrome)
![Manifest V3](https://img.shields.io/badge/Manifest-V3-green)
![License](https://img.shields.io/badge/License-MIT-yellow)
![Chrome Web Store Version](https://img.shields.io/chrome-web-store/v/hfjpbokofaibcjgnkbheeeiogckdockd)
![Chrome Web Store Rating](https://img.shields.io/chrome-web-store/rating/hfjpbokofaibcjgnkbheeeiogckdockd)

**167 users** on the Chrome Web Store · rated **5.0/5 from 8 ratings** · v9.1.2.0, updated Dec 5, 2026 (checked Dec 8, 2026).

## ✨ Features

### Core
- **Custom Search Engines**: Add unlimited custom search URLs to your context menu
- **Environment Variables**: Define variables with different values for dev, test, and prod environments
- **Dynamic URL Templates**: Use `{{variable}}` syntax to create flexible search URLs
- **Advanced Placeholders**: `%S` inserts the raw (unencoded) selection; `{{$url}}`, `{{$domain}}`, and `{{$title}}` insert details of the current page (see [Advanced Placeholders](#advanced-placeholders))
- **Right-Click Integration**: Seamlessly integrated into Chrome's context menu
- **Import/Export**: Backup and share your entire configuration. Export all shortcuts or just a selection.
- **Manifest V3**: Built with the latest Chrome extension standards

### Organization
- **Search Categories**: Group shortcuts into categories (e.g., "Work", "Dev Tools", "Social") that appear as nested submenus in the context menu
- **Emoji Category Icons**: Assign emoji icons to categories — displayed in the context menu, popup, and options page for visual distinction
- **Multi-Search (Search All)**: Every category with 2+ shortcuts gets a `🔎 Search all (N)` entry at the top of its context-menu submenu — opens the selection in every shortcut of that category at once (first tab focused, rest in background, capped at 10 tabs)
- **Drag & Drop Reordering**: Reorder URLs, categories, and environments by dragging
- **Customizable Context Menu**: Reorder the main sections (Favorites, Presets, Custom URLs, Categories) to your liking.
- **Preset Layouts**: Display presets as a flat list or grouped by category (Developer, AI, etc.).

### Favorites
- **Pin Favorites**: Star any shortcut to pin it as a favorite for instant access
- **Popup Favorites Section**: Favorited shortcuts appear at the top of the popup under a dedicated ⭐ Favorites header
- **Context Menu Pinning**: Favorites are pinned to the top of the right-click context menu, separated from the rest
- **Dual Listing**: Favorited URLs are pinned at the top while also remaining accessible within their original category submenu.
- **Toggle from Options**: Star/unstar shortcuts directly from the options page URL list

### Keyboard Shortcuts
- **Custom Hotkeys**: Assign a keyboard shortcut to any search URL directly from the Search URLs page using the ⌨ keyboard icon
- **Inline Recorder**: Click the keyboard icon on a URL → press your desired key combination (e.g., `Ctrl+Shift+G`) → shortcut is saved instantly
- **Live Key Feedback**: Modifier keys are shown in real-time as you hold them; the full combo is displayed before saving
- **Modifier Required**: Shortcuts must include at least one modifier key (`Ctrl`, `Alt`, or `Shift`)
- **Quick Remove**: Press `Backspace` or `Delete` while recording to remove an existing shortcut
- **Visual Indicator**: A purple dot badge appears on the keyboard icon for URLs that have a shortcut assigned
- **Settings Overview**: View and manage all assigned shortcuts from the Settings tab under "Assigned Keyboard Shortcuts"

### Command Palette & Search Everywhere
- **Command Palette**: Press `Ctrl+Shift+P` (`Cmd+Shift+P` on Mac) on any page to open a keyboard-first palette. Fuzzy-search shortcuts and commands, run with `Enter`, `Esc` closes.
- **Search everywhere**: One shared fuzzy search engine powers the popup filter and the palette. A query matches shortcut names, aliases, categories, and URLs, ranked exact, prefix, word-start, substring, then subsequence.
- **Run without selecting text**: Pick a shortcut with text selected and the search runs at once. With nothing selected, the palette asks for the query first.
- **Suggestions follow your sort setting**: With an empty search, the palette lists shortcuts in your popup sort order (default with favorites first, recent, or most used), so the right one is often one `Enter` away.
- **Environments**: Shortcuts that use `{{variables}}` ask which environment to use, with a preview of each value, or pick Default values. The settings page and help tutorial explain the palette too.
- **Built-in commands**: Add this site, Open Options, Toggle theme, Export configuration, Show tutorial — all searchable from the palette.

### Omnibox Search
- **Address Bar Integration**: Type `cs` in Chrome's address bar, press `Tab`, then type a shortcut name followed by your query
- **Auto-Suggestions**: Matching search URLs appear as suggestions as you type
- **Smart Matching**: Advanced ranking scores matches by exact fit, prefix, word start, and initials for highly relevant suggestions.
- **Alias Matching**: Assign a short alias (e.g. `gh`) to any shortcut. Typing the alias in the omnibox ranks it above name matches for instant access.
- **Rich Suggestions**: Suggestions show the shortcut name, alias (`~gh`), domain, category, and favorite status.
- **Environment Targeting**: Append `@env` to a shortcut name or alias to pick an environment, e.g. `cs api@prod auth`. Environment names match case-insensitively, exact name first, then prefix (`@stag` → `Staging`). Names that contain `@` still work as normal.
- **Longest-Name Matching**: Multi-word names are matched longest-first, so `cs google maps coffee` uses "Google Maps" instead of "Google"
- **Fallback Search**: If no shortcut name matches, the entire input is used as a search query with the first available URL
- **Example**: `cs gh react hooks` → searches GitHub for "react hooks" via alias

### Productivity
- **Duplicate Shortcuts**: Clone an existing shortcut — pre-fills the form with the URL data for review before saving
- **Popup Quick Access**: A mini-dashboard to instantly search, manage, and launch shortcuts.
- **Search & Filter**: Quickly find any shortcut.
- **Sort Modes**: Sort shortcuts alphabetically (default), by most used, or by recently used.
- **Query Bar**: Activate a query bar (`Alt+Q`) to test searches without leaving the popup.
- **Copy URL**: Copy the final search URL to your clipboard for any shortcut.
- **Usage Stats**: See how many times you've used each shortcut with a handy counter badge.
- **Search History**: Hover over any shortcut in the popup to reveal your last 5 queries for that shortcut. Click one to instantly re-run the search.
- **New Tab Positioning**: Open shortcut links right next to your current tab (configurable).
- **Smart URL Suggestions**: When you paste a URL from a search results page, the extension automatically suggests the correct search template (`%s`).
- **Bulk Actions**: Select multiple shortcuts to delete, export, or move to a different category all at once.

### Safety
- **Trash / Undo Delete**: Deleted shortcuts are moved to Trash with an "Undo" toast (Gmail-style). Trash retains items for a configurable number of days before permanent removal
- **Restore from Trash**: One-click restore of deleted shortcuts, or permanently delete individual items or empty the entire trash

### Appearance
- **Dark Mode / Theme Toggle**: Light, Dark, and System theme modes. Synced across the options page and popup, and can be changed from either.
- **Settings Page**: A centralized hub to fine-tune your experience:
   - **Theme**: Light, Dark, or System.
   - **Trash Retention**: How long to keep deleted items (1-90 days).
   - **New Tab Position**: Open at the end of the tab bar or next to the current tab.
   - **Default Category**: Automatically assign new shortcuts to a specific category.
   - **Context Menu Order**: Drag to reorder the top-level sections.
   - **Preset Layout**: Flat list vs. grouped submenus.
   - **Popup Defaults**: Set the default sort mode and whether the query bar appears automatically.
   - **Smart Suggestions**: Toggle the automatic URL template suggestion.

## 🚀 Installation

### From Chrome Web Store
[Custom Search Shortcuts on the Chrome Web Store](https://chromewebstore.google.com/detail/custom-search-shortcuts-r/hfjpbokofaibcjgnkbheeeiogckdockd)

### Manual Installation (Developer Mode)

1. Download or clone this repository:
   ```bash
   git clone https://github.com/vinayduvvada/custom_search_shortcuts.git
   ```

2. Open Chrome and navigate to `chrome://extensions/`

3. Enable **Developer mode** (toggle in top-right corner)

4. Click **Load unpacked**

5. Select the extension directory

6. The extension icon should appear in your toolbar!

## 📖 Core feature Usage Walkthrough (check docs page for other features)

> **📚 Full Feature Documentation**: For a detailed, step-by-step walkthrough of every feature, see the [feature docs index](docs/features/README.md), or jump directly to a feature:

> [Custom Search Engines](docs/features/01-custom-search-engines.md)
> 
> [Environment Variables](docs/features/02-environment-variables.md)
> 
> [Categories](docs/features/03-categories.md)
> 
> [Drag & Drop Reordering](docs/features/04-drag-and-drop-reordering.md)
> 
> [Context Menu & Preset Customization](docs/features/05-context-menu-customization.md)
> 
> [Favorites](docs/features/06-favorites.md)
> 
> [Keyboard Shortcuts](docs/features/07-keyboard-shortcuts.md)
> 
> [Omnibox Search](docs/features/08-omnibox-search.md)
>
> [Import/Export Configuration](docs/features/09-import-export.md)
> 
> [Safety: Trash & Undo Delete](docs/features/10-safety-trash-and-undo.md)
> 
> [Appearance & Settings](docs/features/11-appearance-and-settings.md)
>
> [Productivity Features](docs/features/12-productivity.md)

1. Open the extension popup
---
![Open extension popup – Manage Custom Searches](docs/images/core/1.%20Plugin%20access.png)

2. Options page (initial view)
![Options page – initial view](docs/images/core/2.%20Plugin%20page.png)

3. Add a new search URL
![Add a new search URL](docs/images/core/3.%20Add%20new%20search%20shortcut.png)

4. Use the custom search from the page
![Use custom shortcut](docs/images/core/4.%20Use%20custom%20shortcut.png)

5. Add a variable (for environment-aware URLs)
![Add a new variable](docs/images/core/5.%20Add%20a%20new%20variable.png)

6. Create environments
   1. Add a new environment
   ![Add a new environment](docs/images/core/6.%20Add%20a%20new%20environment%20.png)

   2. Add an environment with a default value
   ![New environment with default value](docs/images/core/7.%20New%20environment%20with%20default%20value.png)

   3. Add multiple environments
   ![Add multiple environments](docs/images/core/8.%20Add%20multiple%20environments.png)

7. Create a URL that uses a variable
![Add URL with variable](docs/images/core/9.%20Add%20url%20with%20variable.png)

9. Final configuration
![Final configurations](docs/images/core/10.%20Final%20configurations.png)

10.  Use environment-specific search
![Use custom shortcut with environments and variables](docs/images/core/11.%20Custom%20shortcut%20use%20with%20environment%20and%20variables.png)

### Basic Search

1. **Add a Search Engine**:
   - Click the extension icon or right-click and select "Manage Custom Searches"
   - Enter a name (e.g., "Google")
   - Enter a URL with `%s` as the search placeholder:
     ```
     https://www.google.com/search?q=%s
     ```
   - Click "Add URL"

2. **Use Your Search**:
   - Select any text on a webpage
   - Right-click → **Custom Search** → Select your search engine
   - A new tab opens with your search results

### Advanced: Environment Variables

Perfect for developers who need to search across different environments (dev, staging, production).

#### Example Use Case: API Documentation Search

1. **Define a Variable**:
   - Go to Options → Variables section
   - Variable name: `api_host`
   - Default value: `api.example.com`
   - Click "Add Variable"

2. **Create Environments**:
   - Go to Options → Environments section
   - Add environments:
     - **Dev**: `api_host` = `dev-api.example.com`
     - **Test**: `api_host` = `test-api.example.com`
     - **Prod**: `api_host` = `api.example.com`

3. **Create Search URL with Variable**:
   - Name: "API Docs"
   - URL: `https://{{api_host}}/docs/search?q=%s`
   - Click "Add URL"

4. **Use Environment-Specific Search**:
   - Select text on a webpage
   - Right-click → **Custom Search** → **API Docs** → Choose environment (Dev/Test/Prod)
   - Opens the correct environment's documentation

### Advanced Placeholders

| Placeholder | Replaced with | Example |
|---|---|---|
| `%s` | Selected text / query, URL-encoded | `https://google.com/search?q=%s` |
| `%S` | Selected text / query, **raw** (not encoded) — useful for paths | `https://github.com/%S` → select `facebook/react` |
| `{{$url}}` | Current page URL, URL-encoded | `https://web.archive.org/web/*/{{$url}}` |
| `{{$domain}}` | Current page hostname | `https://google.com/search?q=%s+site:{{$domain}}` |
| `{{$title}}` | Current page title, URL-encoded | `https://google.com/search?q={{$title}}` |

- Built-in `{{$...}}` placeholders do **not** trigger the environment submenu. Only user `{{variables}}` do.
- They work in every entry point: context menu, Search All, keyboard shortcuts, omnibox, and popup (open and copy).
- In the omnibox, "current page" means the active tab when you press Enter.

## 🛠️ Development

### Project Structure

```
custom-search-shortcuts/
├── manifest.json          # Extension configuration (permissions, omnibox keyword, content scripts)
├── background.js          # Service worker (context menu, keyboard shortcut handler, omnibox handler, usage tracking)
├── content_script.js      # Content script (listens for keyboard shortcuts on all pages)
├── popup.html            # Extension popup UI
├── popup.js              # Popup functionality, search history dropdown, theme cycle
├── options.html          # Options page UI (tabs: URLs, Variables, Categories, Environments, Trash, Settings)
├── options.js            # Options page logic (CRUD, alias field, drag-reorder, settings, trash, inline shortcut recorder)
├── theme.js              # Shared theme manager (light/dark/system)
├── url_builder.js        # Shared URL builder (%s, %S, {{$url}}, {{$domain}}, {{$title}}) used by background, popup, options
├── icons/                # Extension icons
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
├── tests/
│   ├── unit/             # Jest unit tests (scoreMatch, substituteEnvVars, escapeOmni, getDomainForOmni,
│   │                     #   eventToShortcutString, recordUsage logic, aliasScoring, popupHelpers,
│   │                     #   buildSearchUrl, omniboxResolve, multiSearch)
│   └── integration/      # Playwright integration tests (contextMenu, omnibox, popup, storage, usageTracking, multiSearch)
├── LICENSE               # MIT License
└── README.md             # This file
```

### Key Files

- **manifest.json**: Extension metadata, permissions, omnibox keyword (`cs`), and content script declaration
- **background.js**: Handles context menu creation, category submenus, separators, environment submenus, click events, keyboard shortcut messages from content script, omnibox input/suggestions, and usage tracking (`recordUsage` with per-shortcut `recentQueries`)
- **content_script.js**: Injected on all pages — listens for user-defined keyboard shortcuts, captures selected text, and messages the background service worker
- **options.js**: Manages URLs (including alias field), variables, environments, categories, trash, and settings — includes drag-and-drop reordering, emoji picker, undo-able delete, and inline keyboard shortcut recorder
- **popup.js**: Popup with category-grouped shortcut list, search filter, recent-queries hover dropdown, theme cycle button
- **url_builder.js**: Shared, dependency-free helpers (`buildSearchUrl`, `hasUserVariables`, `hasSearchPlaceholder`, `getPageDomain`). Loaded via `importScripts` in the service worker, via `<script>` in popup/options, and via `require` in Jest
- **theme.js**: Shared theme engine — reads/writes `theme` setting, applies `data-theme` attribute, listens for `prefers-color-scheme` changes and cross-page sync

### Permissions

- `contextMenus`: Create right-click menu items
- `storage`: Save user configurations (synced across devices via `chrome.storage.sync`)
- `tabs`: Query tab index for opening shortcuts next to the current tab

### Building & Testing

1. Make your changes to the code

2. Update version in `manifest.json`:
   ```
   "version": "<n.0.0.0>"
   ```

3. Test locally:
   - Go to `chrome://extensions/`
   - Click the refresh icon on your extension
   - Test on various websites

4. Create test URLs using the examples in the [Testing Guide](#testing)

### Testing

Test your extension with various scenarios:

**Basic Text Selection:**
- Simple ASCII text
- Unicode characters (café, 北京, 😀)
- Special characters (&, ?, #, %)

**Different Page Types:**
- Static HTML pages
- Single-page applications (SPAs)
- Content-editable areas

**Environment Variables:**
- URLs with single variable
- URLs with multiple variables
- Missing variable definitions
- Empty environment values

**Test URLs:**
```
Dev:     http://localhost:3000/test.html
Test:    https://staging.yourdomain.com/
Prod:    https://yourdomain.com/
```

## 📦 Export/Import Configuration

### Export
1. Go to Options page
2. Click **Export Configuration**
3. Save the JSON file

### Import
1. Go to Options page
2. Click **Import Configuration**
3. Select your JSON file
4. Your searches, variables, and environments are restored

### Configuration Format

```json
{
  "urls": [
    {
      "id": "custom-search-1234567890",
      "name": "Google",
      "url": "https://www.google.com/search?q=%s",
      "alias": "g",
      "category": "cat-1234567890"
    }
  ],
  "variables": [
    {
      "name": "api_host",
      "defaultValue": "api.example.com"
    }
  ],
  "environments": [
    {
      "id": "env-1234567890",
      "name": "Dev",
      "values": [
        {
          "key": "api_host",
          "value": "dev-api.example.com"
        }
      ]
    }
  ],
  "categories": [
    {
      "id": "cat-1234567890",
      "name": "Dev Tools",
      "icon": "🔧"
    }
  ],
  "trash": [
    {
      "id": "custom-search-9876543210",
      "name": "Old Search",
      "url": "https://example.com/search?q=%s",
      "deletedAt": 1714567890000
    }
  ],
  "favorites": [
    "custom-search-1234567890"
  ],
  "settings": {
    "trashDays": 15,
    "tabPosition": "next",
    "defaultCategory": ""
  }, 
   "keyboardShortcuts": [
      {
         "urlId": "custom-search-1234567890",
         "shortcut": "Ctrl+Shift+G"
      }
   ]
}
```

## 🤝 Contributing

Contributions are welcome! Here's how you can help:

1. **Fork the repository**
2. **Create a feature branch**:
   ```bash
   git checkout -b feature/amazing-feature
   ```
3. **Commit your changes**:
   ```bash
   git commit -m 'Add amazing feature'
   ```
4. **Push to the branch**:
   ```bash
   git push origin feature/amazing-feature
   ```
5. **Open a Pull Request**

### Contribution Guidelines

- Follow existing code style
- Test thoroughly before submitting
- Update documentation for new features
- Keep commits focused and descriptive
- Add comments for complex logic

## 🐛 Bug Reports & Feature Requests

Found a bug or have an idea? Please open an issue on GitHub:

1. Check if the issue already exists
2. Provide detailed description
3. Include steps to reproduce (for bugs)
4. Add screenshots if applicable
5. Specify Chrome version and OS

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

```
MIT License

Copyright (c) 2025 Vinay Chowdary Duvvada

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Disclaimer
This extension is provided “as is” without warranty of any kind, express or implied. Use at your own risk. The authors are not responsible for any data loss, security issues, policy violations, or damages arising from the use of this software.

Third‑party websites and services referenced by your custom search URLs are owned and operated by their respective providers. This project is not affiliated with, endorsed by, or sponsored by any third parties (including Google, Amazon, GitHub, etc.).
Always review and comply with the terms of service and robots/usage policies of the websites you query.
Be careful when creating URLs that include sensitive information (such as tokens, secrets, or personal data). Do not store or share sensitive data in plain text.
If you distribute this extension, you are responsible for ensuring compliance with the Chrome Web Store policies and all applicable laws and regulations in your jurisdiction.

## 🙏 Acknowledgments

- Built with Chrome Extension Manifest V3
- Icons designed for clarity and simplicity
- Inspired by the need for quick, customizable web searches

## 📞 Support

- **Issues**: [GitHub Issues](https://github.com/vinayduvvada/custom-search-shortcuts/issues)
- **Email**: vinay.chowdary518@gmail.com
- **Documentation**: [Chrome Extension Docs](https://developer.chrome.com/docs/extensions/)


## ⚙️ Settings

The Settings tab (gear icon, rightmost tab) provides centralized configuration:

| Setting | Description | Default |
|---|---|---|
| **Theme** | Light / System / Dark | System |
| **Trash Retention** | Days to keep deleted items (1–90) | 15 days |
| **New Tab Position** | Next to current tab / End of tab bar | Next to current |
| **Default Category** | Auto-select category when adding new URLs | None |
| **Assigned Keyboard Shortcuts** | View and remove all keyboard shortcut assignments | — |
| **Omnibox Search** | Reference guide for using `cs` keyword in the address bar (supports `name@env`) | — |
| **Search History** | Last 5 queries per shortcut — visible on hover in the popup | — |


## 📊 Version History

### v9.2
- **Command Palette**: Press `Ctrl+Shift+P` (`Cmd+Shift+P` on Mac) on any page to open a keyboard-first overlay. Fuzzy-search shortcuts and commands, run with `Enter`, `Esc` closes.
- **Search everywhere**: One shared fuzzy search engine behind the popup filter and the palette — matches names, aliases, categories, and URLs, ranked exact, prefix, word-start, substring, then subsequence.
- **Palette commands**: Add this site (prefills the options form with the clean template), Open Options, Toggle theme, Export configuration, Show tutorial.
- **Query flow**: With text selected on the page, `Enter` runs the search immediately; with nothing selected, the palette asks for the query first.
- **Sort-ordered suggestions**: Empty-search suggestions follow the popup sort setting (default, recent, most used).
- **Environment picker**: Shortcuts with `{{variables}}` ask which environment to use, with a value preview. Palette details added to the settings page and help tutorial.

### v9.1
- **Starter Packs (onboarding)**: The Presets tab now shows a "Starter packs" section above the preset filters: 4 cards with an icon, name, blurb, "N searches", and a button.
- **Smart Add this site**: Popup "Add current URL" if the current tab is a search-results page; the options page opens prefilled with the clean template and the inferred site name instead of the raw URL and tab title.

### v9.0.0
- **Multi-Search (Search All)**: `🔎 Search all (N)` entry in each category submenu with 2+ shortcuts. Opens the selection across every shortcut in the category (max 10 tabs, in order, first tab focused). Usage is recorded for each one.
- **Advanced Placeholders**: `%S` (raw query), `{{$url}}`, `{{$domain}}`, `{{$title}}` (current page context). Supported in the context menu, keyboard shortcuts, omnibox, popup open/copy, and the options "Test URL" button.
- **Omnibox Environment Targeting**: `cs <name|alias>@<env> <query>` (e.g. `cs api@prod auth`) resolves `{{variables}}` with that environment. Suggestions show the selected environment.
- **Shared URL builder** (`url_builder.js`): one implementation for all entry points, replacing the duplicated `replaceAll('%s', …)` calls.
- Bug fixes:
  - Omnibox full-name matching now picks the longest name first ("Google Maps" no longer resolves to "Google").
  - Context menu clicks no longer throw when Chrome doesn't supply a `tab` (e.g. in some viewer pages), or when `selectionText` is missing.
  - `manifest.json` version now matches the release notes (was `7.1.0.0` while v8.0.0 was documented).
- Tests: new Jest suites `buildSearchUrl`, `omniboxResolve`, and `multiSearch`, plus a new Playwright suite `multiSearch`.

### v8.0.0
- **Search History / Recent Queries**: Hover over any shortcut in the popup to see your last 5 searches for that shortcut. Click any entry to instantly re-run it.
- **Omnibox Aliases**: Assign a short alias to any shortcut (e.g. `gh` for GitHub). Typing the alias in the omnibox (`cs gh react hooks`) routes directly to that shortcut at the highest match priority.
- Alias badges displayed in the options page URL list and in omnibox suggestions (`~gh`).
- Queries are now recorded alongside usage stats for all entry points: popup clicks, context menu, keyboard shortcuts, and omnibox.
- Bug fixes: `_usageQueues` memory leak resolved; popup clicks now correctly contribute to usage stats; environment variable storage mutations fixed.

### v7.0.0
- Enhancements and bug fixes
- Query bar for shortcut searches and direct URL access
- Shortcut sorting feature

### v6.0.0
- Enhancements and bug fixes
- Updated permissions section in the manifest

### v5.1.0
- **Omnibox Search**: Type `cs` + `Tab` in the address bar to search using any shortcut (e.g., `cs google hello world`)
- Auto-suggestions for omnibox search as you type. 
- Smart matching supports exact, prefix, and contains lookups. A true address-bar search engine shortcut experience, built right in.

### v5.0.0
- **Keyboard Shortcuts**: Assign custom hotkeys to any search URL — select text on any page and press the shortcut to instantly search
- Inline shortcut recorder on each URL list item with live modifier key feedback
- Purple dot badge indicator for URLs with assigned shortcuts
- Assigned Shortcuts overview in the Settings tab
- **Omnibox Search**: Type `cs` + `Tab` in the address bar to search using any shortcut (e.g., `cs google hello world`)
- Auto-suggestions as you type in the omnibox
- Smart name matching (exact → prefix → contains)
- New content script (`content_script.js`) for capturing keyboard shortcuts on all pages
- Export/Import now includes keyboard shortcuts

### v4.0.0
- **Favorites**: Pin shortcuts to the top of the context menu and popup for quick access
- Favorite star toggle in both popup and options page
- Favorited URLs appear at the top of the context menu with a separator
- Favorited URLs with categories still appear inside their category submenus
- Export/Import now includes favorites and settings

### v3.0.0
- Search Categories with emoji icon picker
- Nested category submenus in context menu with separators
- Duplicate shortcut (pre-fills form for review)
- Trash system with configurable retention and undo-able delete
- Dark mode / Light mode / System theme toggle

### v2.0.0
- Settings page (theme, trash retention, tab position, default category)
- New tabs open next to current tab (configurable)
- Popup grouped by category with emoji headers
- Drag-and-drop reordering for URLs, categories, and environments
- Export/Import includes categories, trash, and settings

### v1.0.0
- Initial public release
- Custom search URLs
- Environment variables support
- Import/Export functionality
- Context menu integration

---

**Made with ❤️ by Vinay Duvvada**

⭐ Star this repo if you find it useful!
