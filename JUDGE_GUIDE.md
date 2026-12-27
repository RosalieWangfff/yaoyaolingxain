# Kiln Keepsakes · 窑窑领先

A browser game about shaping clay to match a customer's sample, then discovering what the kiln reveals. Select English controls on the home screen for a guided interface. Most motif names, commissions and cultural notes remain in Chinese. This guide pairs the controls with English explanations.

## Run locally

Use Node.js 22.12 or later, pnpm 9 and a desktop browser with WebGL 2 enabled. From the repository root run the following commands.

```sh
pnpm install
pnpm run build:web
pnpm exec vite preview --host 127.0.0.1 --port 4173 --strictPort
```

Open [the workshop](http://127.0.0.1:4173/). No account or API key is required. Use a fresh browser profile for a first-time session. The browser stores drafts, unlocked patterns, coins and fired works locally. Returning to the menu retains this progress.

## Play at the booth

Open [Booth mode](http://127.0.0.1:4173/booth.html). Use the top-right link to open [the daily leaderboard](http://127.0.0.1:4173/booth.html?board=1) in the same browser profile and move that window to a second monitor. Both windows must use the same origin, including the port. With the local server running, the booth works without an external connection.

1. Drag the sample to inspect it. Select 接下委托 to start. Every guest gets the same bottle, two bands and colors. There is no timer.
2. Drag the gold dot horizontally to match the sample. At 70% similarity the next step appears. Select 下一步 · 上釉.
3. Pick the marked motif and base color for the belly, then repeat on the shoulder. The checklist lets you revisit either band.
4. Fire and reveal the piece. Choose a preset artisan title and press 登记成绩 to post the score. The separate window updates automatically. The top ten entries are shown, ties share a rank and the board rolls over at local midnight.
5. Click 下一位 for the next visitor. Use 换人重开 to abandon a round. The temporary booth piece is separate from personal drafts, coins and the collection. The daily scores survive a player reset.

## Try a commission

1. Select 顾客委托 (commissions). Choose an available starter order and click 接下委托 (accept). Drag the sample to inspect it. The 图样 tab opens the reference during play.
2. On 拉坯 (wheel), choose the requested shape. Drag over the indicated part of the vessel to shape it. Select 捏塑 and drag toward the center to narrow the clay or away from it to widen it. Watch the percentage change. A starter order needs at least 70% shape similarity. Advanced orders need 80%.
3. Open 上釉 (decorate). Select each requested band. Match its 纹样 (motif) and 底图 (base color) against the reference. Keep motif opacity at or above 35%. Follow the checklist for this particular order as colors can change between plays.
4. Select 开窑 (kiln). Your main glaze carries over. Pick an electric, gas or wood kiln, an atmosphere, a peak hold and a cooling method, or keep the defaults. Click 点火入窑 (fire). Once cool, press the red 启 seal. The result shows the finished piece and the commission score.
5. Select 交付作品 (deliver) to earn coins, or 继续修坯 (reshape) and 调整纹样 (edit decoration) to retry. 我的窑藏 (collection) opens the fired works. Click a card to rotate the piece.

自由创作 (free creation) skips the customer brief. It shares the unlocked motifs with commissions. The kiln reveal is the ending and 保存成品图 saves a local image.

## Controls and scoring

Keys 1 through 6 select rotate, sculpt, lift, press, smooth and cut. Right-drag or drag on the empty background to orbit while shaping. Drag the gold cut line and release to remove the upper section. Esc cancels a pending cut. F restores the front view. Ctrl+Z undoes a wheel edit.

The game compares 17 pairs of radius and height measurements with the sample. Root mean square distance determines the shape similarity. Shape contributes up to 55 points, correct motifs up to 30 and matching colors up to 15. Delivery requires the right vessel type, all required motifs and the shape threshold. The collection grade and simulated glaze variations do not affect the score.

The kiln uses glaze families, atmosphere and cooling to constrain the possible colors. Surface textures are procedural. Firing times and variations are artistic approximations for play.

