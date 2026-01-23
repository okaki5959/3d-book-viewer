import * as THREE from 'three';
import { config } from './config.js';

export function drawGenerativePhoto(ctx, x, y, w, h, seed) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();

    const rand = () => {
        seed = (seed * 9301 + 49297) % 233280;
        return seed / 233280;
    };

    const hue = Math.floor(rand() * 360);
    const grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, `hsl(${hue}, 60%, 70%)`);
    grad.addColorStop(1, `hsl(${hue}, 60%, 90%)`);
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);

    if (rand() > 0.5) {
        ctx.fillStyle = rand() > 0.5 ? '#fff' : '#ffcc00';
        const sx = x + rand() * w;
        const sy = y + rand() * (h/2);
        const r = w * 0.1 + rand() * w * 0.1;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI*2);
        ctx.fill();
    }

    const layerCount = 3 + Math.floor(rand() * 3);
    for(let i=0; i<layerCount; i++) {
        ctx.fillStyle = `hsl(${hue}, 40%, ${20 + i*10}%)`;
        ctx.beginPath();
        ctx.moveTo(x, y + h);
        let cx = x;
        const groundY = y + h - (i * h/6) - 20;
        ctx.lineTo(x, groundY);
        while(cx < x + w) {
            const step = 50 + rand() * 100;
            const peak = groundY - (rand() * 50 * (i+1));
            cx += step;
            ctx.lineTo(cx, peak);
        }
        ctx.lineTo(x + w, y + h);
        ctx.fill();
    }
    ctx.restore();
}

// 外部画像を読み込む関数
async function loadImage(url) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = url;
    });
}

// 画像を指定された領域に描画する関数
function drawImageInArea(ctx, img, x, y, w, h) {
    ctx.save();
    const imgAspect = img.width / img.height;
    const areaAspect = w / h;

    let drawWidth, drawHeight, offsetX, offsetY;

    if (imgAspect > areaAspect) {
        drawHeight = h;
        drawWidth = h * imgAspect;
        offsetX = -(drawWidth - w) / 2;
        offsetY = 0;
    } else {
        drawWidth = w;
        drawHeight = w / imgAspect;
        offsetX = 0;
        offsetY = -(drawHeight - h) / 2;
    }

    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.drawImage(img, x + offsetX, y + offsetY, drawWidth, drawHeight);
    ctx.restore();
}

// 画像の色を濃くする関数（コントラストと彩度を強化）
function enhanceImageColor(imageData) {
    const data = imageData.data;
    const contrast = 1.15; // コントラスト倍率（やや控えめに）
    const saturation = 1.25; // 彩度倍率（やや控えめに）
    const brightness = 0.85; // 明るさ倍率（白飛び防止のためさらに暗めに）

    for (let i = 0; i < data.length; i += 4) {
        let r = data[i];
        let g = data[i + 1];
        let b = data[i + 2];

        // 明るさ調整
        r *= brightness;
        g *= brightness;
        b *= brightness;

        // コントラスト調整
        r = ((r / 255 - 0.5) * contrast + 0.5) * 255;
        g = ((g / 255 - 0.5) * contrast + 0.5) * 255;
        b = ((b / 255 - 0.5) * contrast + 0.5) * 255;

        // 彩度調整（HSL変換による）
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        const avg = (max + min) / 2;

        if (max !== min) {
            const diff = max - min;
            r = avg + (r - avg) * saturation;
            g = avg + (g - avg) * saturation;
            b = avg + (b - avg) * saturation;
        }

        // 値を0-255の範囲に制限
        data[i] = Math.max(0, Math.min(255, r));
        data[i + 1] = Math.max(0, Math.min(255, g));
        data[i + 2] = Math.max(0, Math.min(255, b));
    }
}

export function createTexture(type, text, imageUrl = null) {
    const cvs = document.createElement('canvas');
    // 解像度を2倍に向上（512→1024、768→1536）
    cvs.width = 1024;
    cvs.height = 1536;
    const ctx = cvs.getContext('2d');

    if (type.includes('cover') || type === 'front_outer') {
        ctx.fillStyle = '#6a1b1b';
        ctx.fillRect(0, 0, 1024, 1536);
        ctx.fillStyle = 'rgba(0,0,0,0.2)';
        for(let i=0; i<40000; i++) {
            ctx.fillRect(Math.random()*1024, Math.random()*1536, 2, 2);
        }
        const grad = ctx.createRadialGradient(512, 768, 200, 512, 768, 1200);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(1, 'rgba(0,0,0,0.6)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 1024, 1536);
    } else {
        ctx.fillStyle = '#fdfbf7';
        ctx.fillRect(0, 0, 1024, 1536);
        ctx.fillStyle = 'rgba(0,0,0,0.03)';
        for(let i=0; i<5000; i++) {
            ctx.fillRect(Math.random()*1024, Math.random()*1536, 1, 1);
        }
        const shadow = ctx.createLinearGradient(0, 0, 60, 0);
        shadow.addColorStop(0, 'rgba(0,0,0,0.15)');
        shadow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = shadow;
        ctx.fillRect(0, 0, 60, 1536);
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (type === 'front_outer' || type === 'back_outer') {
        if (imageUrl) {
            return loadImage(imageUrl).then(img => {
                // 裏表紙の場合は180度回転
                if (type === 'back_outer') {
                    ctx.save();
                    ctx.translate(512, 768);
                    ctx.rotate(Math.PI);
                    ctx.translate(-512, -768);
                    drawImageInArea(ctx, img, 0, 0, 1024, 1536);
                    ctx.restore();
                } else {
                    drawImageInArea(ctx, img, 0, 0, 1024, 1536);
                }

                // 色を濃くする（コントラストと彩度を上げる）
                const imageData = ctx.getImageData(0, 0, 1024, 1536);
                enhanceImageColor(imageData);
                ctx.putImageData(imageData, 0, 0);

                const tex = new THREE.CanvasTexture(cvs);
                tex.anisotropy = 16;
                return tex;
            }).catch(err => {
                console.error('Failed to load cover image:', err);
                return createDefaultCoverTexture(ctx, cvs, type === 'back_outer');
            });
        } else {
            return createDefaultCoverTexture(ctx, cvs, type === 'back_outer');
        }
    }
    else if (type === 'page') {
        const pageNum = parseInt(text.replace(/\D/g,'')) || 1;

        if (imageUrl) {
            return loadImage(imageUrl).then(img => {
                // 画像を全面に配置
                drawImageInArea(ctx, img, 0, 0, 1024, 1536);

                // 色を濃くする（コントラストと彩度を上げる）
                const imageData = ctx.getImageData(0, 0, 1024, 1536);
                enhanceImageColor(imageData);
                ctx.putImageData(imageData, 0, 0);

                // ノンブル（ページ番号）を下端に配置
                ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
                ctx.shadowColor = 'rgba(0,0,0,0.7)';
                ctx.shadowBlur = 8;
                ctx.font = '28px sans-serif';
                ctx.fillText("- " + pageNum + " -", 512, 1490);
                ctx.shadowBlur = 0;

                const tex = new THREE.CanvasTexture(cvs);
                tex.anisotropy = 16;
                return tex;
            }).catch(err => {
                console.error('Failed to load page image:', err);
                return createDefaultPageTexture(ctx, cvs, text, pageNum);
            });
        } else {
            return createDefaultPageTexture(ctx, cvs, text, pageNum);
        }
    }

    const tex = new THREE.CanvasTexture(cvs);
    tex.anisotropy = 16;
    return tex;
}

// デフォルトの表紙テクスチャを作成
function createDefaultCoverTexture(ctx, cvs, isBack = false) {
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 16;
    ctx.strokeRect(80, 80, 864, 1376);
    ctx.lineWidth = 6;
    ctx.strokeRect(110, 110, 804, 1316);

    ctx.fillStyle = '#d4af37';
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 20;
    ctx.font = 'bold 140px serif';

    if (isBack) {
        ctx.fillText("BACK", 512, 640);
        ctx.fillText("COVER", 512, 800);
    } else {
        ctx.fillText("PHOTO", 512, 560);
        ctx.fillText("ALBUM", 512, 720);

        ctx.shadowBlur = 0;
        ctx.font = 'italic 60px serif';
        ctx.fillText("2026 Collection", 512, 1200);
    }

    const tex = new THREE.CanvasTexture(cvs);
    tex.anisotropy = 16;
    return tex;
}

// デフォルトのページテクスチャを作成
function createDefaultPageTexture(ctx, cvs, text, pageNum) {
    // 背景を白に
    ctx.fillStyle = '#fdfbf7';
    ctx.fillRect(0, 0, 1024, 1536);

    // 全面に生成画像を配置
    drawGenerativePhoto(ctx, 0, 0, 1024, 1536, pageNum * 12345);

    // ノンブル（ページ番号）を下端に配置
    ctx.fillStyle = '#fff';
    ctx.shadowColor = 'rgba(0,0,0,0.7)';
    ctx.shadowBlur = 8;
    ctx.font = '28px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText("- " + pageNum + " -", 512, 1490);
    ctx.shadowBlur = 0;

    const tex = new THREE.CanvasTexture(cvs);
    tex.anisotropy = 16;
    return tex;
}
