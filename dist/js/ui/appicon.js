// Icon of the installed app: a red-hot V on a riveted green plate.
/** `bleed`: the whole square is filled, for systems that cut the shape themselves; `safe` shrinks the letter for round masks. */
export function drawAppIcon(n = 256, bleed = false, safe = 1) {
    const c = document.createElement('canvas');
    c.width = c.height = n;
    const g = c.getContext('2d'), k = n / 256;
    g.scale(k, k);
    const plate = new Path2D();
    if (bleed)
        plate.rect(-2, -2, 260, 260);
    else
        plate.roundRect(20, 20, 216, 216, 48);
    const bg = g.createLinearGradient(0, 20, 0, 236);
    bg.addColorStop(0, '#4a5e50');
    bg.addColorStop(1, '#26332b');
    g.save();
    g.shadowColor = 'rgba(0,0,0,.45)';
    g.shadowBlur = 12;
    g.shadowOffsetY = 5;
    g.fillStyle = bg;
    g.fill(plate);
    g.restore();
    g.clip(plate);
    /* Slag at the foot of the letter */
    const pool = g.createRadialGradient(128, 214, 4, 128, 214, 118);
    pool.addColorStop(0, '#ffcf5a');
    pool.addColorStop(0.35, '#f5821c');
    pool.addColorStop(1, 'rgba(160,40,6,0)');
    g.fillStyle = pool;
    g.fillRect(0, 110, 256, 146);
    g.strokeStyle = 'rgba(255,255,255,.13)';
    g.lineWidth = 3;
    g.stroke(plate);
    /* The letter, white-hot at the bottom and cooling towards the top */
    const v = (o) => { const p = new Path2D(); for (const [x, y] of [[54 - o, 62 - o], [100 + o * 0.4, 62 - o], [128, 146 - o * 1.6], [156 - o * 0.4, 62 - o], [202 + o, 62 - o], [150 + o * 0.6, 204 + o], [106 - o * 0.6, 204 + o]])
        p.lineTo(x, y); p.closePath(); return p; };
    if (bleed) {
        g.translate(128, 132);
        g.scale(1.12 * safe, 1.12 * safe);
        g.translate(-128, -132);
    }
    g.save();
    g.shadowColor = '#ff8a1e';
    g.shadowBlur = 30;
    g.fillStyle = '#ff8a1e';
    g.fill(v(0));
    g.restore();
    const hot = g.createLinearGradient(0, 62, 0, 204);
    hot.addColorStop(0, '#cf3412');
    hot.addColorStop(0.3, '#f36a16');
    hot.addColorStop(0.62, '#ffb02e');
    hot.addColorStop(1, '#fff1b8');
    g.fillStyle = hot;
    g.fill(v(0));
    g.strokeStyle = 'rgba(255,240,200,.55)';
    g.lineWidth = 3;
    g.lineJoin = 'round';
    g.stroke(v(-3));
    return c.toDataURL('image/png');
}
