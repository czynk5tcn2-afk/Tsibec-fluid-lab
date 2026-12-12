# Frog-Fu (Naiwa Kung Fu)

[中文](README.zh-CN.md)

An interactive WebGL + Web Audio martial-arts mini-game featuring a frog master and a 2.5D Shinjuku Showdown arena.

![Frog-Fu: charge qi in the golden fluid, then parry the frog's palms](docs/demo.gif)

**Live demo:** [fluid.tsibec.com](https://fluid.tsibec.com/) (Palm Clash mode only; the arena runs in local preview). Turn the sound on.

## Features

- **Palm Clash Mode (`index.html`)**: Charge inner qi with real-time WebGL golden fluid simulation (`webgl-fluid.js`), counter 6 special palm techniques, earn 8 collectible seals, and take the daily martial exam.
- **2.5D Arena (`shinjuku.html`)**: Side-scrolling frog fighter (vs. AI or 2-player local) with domain expansions, Black Flash golden rings, and real-time synthesized Web Audio SFX.
- **Zero external dependencies**: Pure HTML/CSS/JS + lightweight WebP sprites + procedural Web Audio (no external audio files required).

## Local Preview

```bash
python3 -m http.server 8080 --directory site
```

Open `http://localhost:8080/` (append `?preview=1` for debug controls).

## License

MIT License (see `LICENSE` and `site/webgl-fluid.LICENSE.txt`).
