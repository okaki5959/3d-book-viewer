import { drawGenerativePhoto } from './textureGenerator.js';

export function generateThumbnail(pageIndex, labelText, onClickCallback) {
    const div = document.createElement('div');
    div.className = 'thumbnail';
    div.onclick = () => onClickCallback(pageIndex);

    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 192;
    const ctx = canvas.getContext('2d');

    if (labelText.includes('Cover')) {
        ctx.fillStyle = '#6a1b1b';
        ctx.fillRect(0, 0, 128, 192);
        if(labelText.includes('Front')) {
            ctx.strokeStyle = '#d4af37';
            ctx.lineWidth = 2;
            ctx.strokeRect(10, 10, 108, 172);
            ctx.fillStyle = '#d4af37';
            ctx.textAlign = 'center';
            ctx.font = '10px serif';
            ctx.fillText("ALBUM", 64, 96);
        }
    } else {
        ctx.fillStyle = '#fdfbf7';
        ctx.fillRect(0, 0, 128, 192);
        const num = parseInt(labelText.replace(/\D/g,''));
        drawGenerativePhoto(ctx, 15, 20, 98, 100, num * 12345);
    }

    const label = document.createElement('div');
    label.className = 'thumb-label';
    label.innerText = labelText;

    div.appendChild(canvas);
    div.appendChild(label);
    div.dataset.index = pageIndex;
    return div;
}

export function updateThumbnailHighlight(currentIndex) {
    const panel = document.getElementById('thumb-container');
    if (!panel.classList.contains('active')) return;

    const thumbs = document.querySelectorAll('.thumbnail');
    thumbs.forEach(t => t.classList.remove('current'));
    const current = document.querySelector(`.thumbnail[data-index="${currentIndex}"]`);
    if(current) {
        current.classList.add('current');
        current.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
}
