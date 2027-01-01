# Letter Reef

Dive for letters and spell the picture. For ages 6 to 7, in Bulgarian and English.

Play: https://www.radi.pro/letter-reef/

Plain HTML, CSS and JavaScript, no build step. `kit.js` and `kit.css` (speech, sound, language, title screen) are the same file in every Bloop game repo.

After changing a `.js` or `.css` file, raise the `?v=` number in `index.html`. Cloudflare keeps the old file for 4 hours otherwise.

The spoken lines are recordings in `voice/`, made with [bgmtts3](https://huggingface.co/monydochev/bgmtts3) (MIT) for Bulgarian and [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0) for English. They are made by the scripts in `voices/` of the [games](https://github.com/raditotev/games) repo.
