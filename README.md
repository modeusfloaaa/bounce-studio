# Bounce Studio

A browser tool for making short vertical (1080×1920) bouncing-ball videos, with sound, ready to post.

Everything runs locally in one HTML file. There is no account, no tracking and no watermark unless you add one.

## Features

- **Game modes:** 19 of them, including ring escape, multiplying balls, a spiral funnel, King of the Hill, Web Battle, Weapon Battle with spinning weapons, Musical Path that lands on the beat of a song, Merge and more.
- **Recording:** records straight from the browser to MP4 or WebM, with the audio included.
- **Find a seed:** searches for a run that ends inside a length you choose. It runs on all CPU cores. In the player modes you can also pick who has to win.
- **Layout editor:** drag and resize anything on the video. The preview shows the video inside a phone frame, with optional safe zones and an app overlay.
- **Players:** give each player a name, a color and a logo. A logo can be a country flag, an emoji or your own picture.
- **Sound:**
  - Built-in public domain songs.
  - MIDI import, or type in your own notes.
  - Use any audio file.
  - Search YouTube. This needs the local server and yt-dlp.
  - Choose from 12 effect sounds, or use your own sound file.
- **Finale:** if the game ends before the song, the music keeps playing with a light show that follows the beat.
- **Text:** text layers in many fonts, each shown with a preview.

## Run it

You need [Node.js](https://nodejs.org).

```
node server.js
```

Then open http://localhost:5177. On Windows you can double-click `start.bat` instead.

You can also open `index.html` directly. In that case YouTube search and the flag cache are not available.

### YouTube search (optional)

YouTube search needs [yt-dlp](https://github.com/yt-dlp/yt-dlp) on your PATH. On Windows you can install it with:

```
winget install yt-dlp
```

Only download audio you have the rights to use.

## Notes

- Country flags come from flagcdn.com. They are cached in `./flags` the first time each one is used.
- Fonts load from Google Fonts.
