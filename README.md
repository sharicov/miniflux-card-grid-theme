# Miniflux Card Grid Theme with Thumbnails

A custom dark theme for [Miniflux](https://miniflux.app) that turns the entry list into a full-width grid of cards, each with the article's image.

- Full-width layout with no page-width limit
- 3-column card grid (2 on medium screens, 1 on phones)
- A thumbnail for each article, taken from the article itself
- Picks the full-size version of each image when it can, so thumbnails aren't blurry
- Small feed icon shown next to each title
- Dark color scheme with styled scrollbars

## Files

| File | Where it goes |
|---|---|
| `miniflux-custom.css` | Miniflux → **Settings → Custom CSS** |
| `miniflux-custom.js` | Miniflux → **Settings → Custom JavaScript** |

## Installation

### 1. Add the CSS

1. Open `miniflux-custom.css` and copy everything.
2. In Miniflux, go to **Settings**, paste it into **Custom CSS**, and click **Save**.

The grid layout works with the CSS alone. Thumbnails also need the JavaScript.

### 2. Create an API key

Miniflux's list view doesn't include article content, so the script asks the Miniflux API for each article. Using the API **does not mark articles as read**.

1. Go to **Settings → API Keys**.
2. Click **Create a new API key**, enter any description (e.g. `thumbnails`), and click **Save**.
3. Copy the key.

### 3. Add the JavaScript

1. Open `miniflux-custom.js` and replace the placeholder with your key:
   ```js
   const API_KEY = 'PASTE_YOUR_API_KEY_HERE';
   ```
2. Copy the whole file, paste it into **Settings → Custom JavaScript**, and click **Save**.
3. Reload the page with **Ctrl+Shift+R**.

> ⚠️ **Never commit your real API key.** Keep the placeholder in the repository and add your key only in your Miniflux settings.

## Configuration

These settings are at the top of `miniflux-custom.js`:

| Option | Default | Description |
|---|---|---|
| `API_KEY` | — | Your Miniflux API key (required) |
| `BASE_PATH` | `''` | Set this if Miniflux runs under a sub-path, e.g. `'/miniflux'` |
| `MIN_WIDTH` | `600` | Skip images narrower than this (in pixels) when a bigger one is available |
| `DEBUG` | `false` | Print messages to the browser console |

To change the thumbnail height, edit `.item-thumb` in the CSS (`height: 200px`).

## How it works

1. As cards scroll into view, the script reads the entry's ID from the card's `data-id` attribute.
2. It fetches `/v1/entries/{id}` from the Miniflux API.
3. It collects image addresses from the article content (`srcset`, `data-src`, `src`) and from image attachments.
4. It tries to get full-size versions, for example by turning WordPress's `photo-300x169.jpg` into `photo.jpg` or by removing size settings like `?w=300` from the address.
5. It loads each candidate and uses the first one that's at least `MIN_WIDTH` wide, or the largest one it found.

## Troubleshooting

Set `DEBUG = true`, reload the page, and open the browser console (Firefox: **Ctrl+Shift+K**, Chrome: **F12**). Look for lines starting with `[mf-thumbs]`:

| Message | Fix |
|---|---|
| No `[mf-thumbs]` lines | The script isn't saved in Settings, or there's a typo |
| `API key not set` | Replace the `API_KEY` placeholder |
| `found 0 entries` | Your Miniflux version may use different HTML; please open an issue |
| `API error 401` | Wrong API key |
| `API error 404` | Set `BASE_PATH` |
| Empty URL list for an entry | The feed has no images. Try turning on **Fetch original content** in that feed's settings |
| Images still blurry | The site only provides small images |

## Compatibility

Tested on Miniflux 2.2.x in Firefox and Chromium. Needs a Miniflux version that has the Custom JavaScript setting.

## License

MIT
