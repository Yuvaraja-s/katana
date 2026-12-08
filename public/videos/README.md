# Footage

The film looks for these files here:

| File                 | Used for                     |
| -------------------- | ---------------------------- |
| `wanderer-1080.mp4`  | Shot 1 on larger screens     |
| `wanderer-720.mp4`   | Shot 1 on screens up to 820px wide |
| `duel-1080.mp4`      | Shot 2 on larger screens     |
| `duel-720.mp4`       | Shot 2 on screens up to 820px wide |

The files here were generated for this film; see "The footage" in the main README. To replace them, run `npm run encode -- <input> <shot>`, which encodes every frame as a keyframe so scrubbing stays smooth. A missing file is fine: that shot plays its drawn stand-in. `wanderer-poster.jpg` and `duel-poster.jpg` are written by the same script but not used yet.
