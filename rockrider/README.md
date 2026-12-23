# Rock Rider

Plain HTML, CSS and JavaScript. No build step and no libraries.

## Run it on your computer

The music only loads from a web server, so opening `index.html` directly plays the built-in chiptune instead.

    cd rockrider
    python3 -m http.server 8000

Then open http://localhost:8000

Keyboard: arrows to ride, Space to jump, X for tricks, Esc to pause.

## Files

| File | What it is |
|---|---|
| `index.html` | Screens, buttons and styles (the pixel font is embedded) |
| `game.js` | Levels, physics, drawing, controls and saved progress |
| `audio.js` | Sound effects, the built-in chiptune, and playback of `music.mp3` |
| `music.mp3` | The game's music |
| `photo.jpg` | The real photo, shown at the end |
| `pixel.png` | The pixel version, 320 x 240 |
| `icon.png` | Home Screen icon |

## Things you may want to change

- **Music:** replace `music.mp3` and keep the name. It loops. If the file is missing, the built-in chiptune plays.
- **Music screen text:** search `game.js` for `NOW PLAYING` and `ROCK RIDER THEME`.
- **Final message:** search `game.js` for `ORIGINAL ROCK RIDER`.
- **Hints in the levels:** search `game.js` for `sign(`.
- **Levels:** the `build` function in `game.js`. `fl` is flat ground, `hump` a hill, `ramp` a ramp, `gap` a gap and `add` places things.
- **Speed and jump height:** in the `step()` function, `2.75` is riding speed and `jump(-4.5)` is jump strength.

## Start again from zero

Progress is saved in the browser. To reset it, run this in the browser console and reload:

    localStorage.removeItem('rockrider')
