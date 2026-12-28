# aleckan.com

Alec Kan's personal website: plain HTML, CSS and JavaScript on GitHub Pages, with no build step.

- `index.html`, `assets/site.css`, `assets/site.js`: the page.
- `media/media.json`: which timelapses rotate at the top and which photos are in the gallery, in order. `"big": true` makes a photo larger.
- `tools/add_media.py`: makes small web versions of a photo or clip and adds it to that list.
- `doorbell/`: the doorbell recorder page and privacy policy. Keep both addresses working.

```bash
python3 tools/add_media.py photo ~/Pictures/IMG_1.jpg "Haifa"
python3 tools/add_media.py clip ~/Videos/sunset.mp4 "Half Dome, Yosemite"
```

To look at it locally: `python3 -m http.server`, then open http://localhost:8000.
