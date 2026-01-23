import { config } from './config.js';
import { generateThumbnail, updateThumbnailHighlight } from './thumbnailGenerator.js';

export class UIController {
    constructor(book) {
        this.book = book;
        this.elements = {
            prevBtn: document.getElementById('prev-btn'),
            nextBtn: document.getElementById('next-btn'),
            status: document.getElementById('status'),
            thumbToggle: document.getElementById('thumb-toggle'),
            modeToggle: document.getElementById('mode-toggle'),
            thumbContainer: document.getElementById('thumb-container'),
            thumbList: document.getElementById('thumb-list')
        };

        this.initThumbnails();
        this.setupEventListeners();
        this.updateStatus();
    }

    initThumbnails() {
        const { thumbList } = this.elements;
        const MAX_INDEX = this.book.getMaxIndex();

        thumbList.appendChild(
            generateThumbnail(0, "Front Cover", (idx) => this.book.startAutoTurn(idx))
        );
        thumbList.appendChild(
            generateThumbnail(1, "Page 1-2", (idx) => this.book.startAutoTurn(idx))
        );

        for (let i = 1; i < config.pageCount; i++) {
            const startPage = i * 2 + 1;
            const endPage = i * 2 + 2;
            thumbList.appendChild(
                generateThumbnail(
                    i + 1,
                    `Page ${startPage}-${endPage}`,
                    (idx) => this.book.startAutoTurn(idx)
                )
            );
        }

        thumbList.appendChild(
            generateThumbnail(MAX_INDEX, "Back Cover", (idx) => this.book.startAutoTurn(idx))
        );
    }

    setupEventListeners() {
        const { prevBtn, nextBtn, thumbToggle, modeToggle, thumbContainer } = this.elements;

        prevBtn.addEventListener('click', () => this.handlePrevClick());
        nextBtn.addEventListener('click', () => this.handleNextClick());

        thumbToggle.addEventListener('click', () => {
            const isActive = thumbContainer.classList.toggle('active');
            this.book.setBookTargetZ(isActive ? -1.2 : 0);
        });

        modeToggle.addEventListener('click', () => {
            const isSoft = !this.book.isSoftMode;
            this.book.setSoftMode(isSoft);
            modeToggle.innerText = isSoft ? "Mode: Soft" : "Mode: Hard";
        });
    }

    handlePrevClick() {
        this.book.stopAutoTurn();
        const newIndex = this.book.getCurrentIndex() - 1;
        if (newIndex >= 0) {
            this.book.setIndex(newIndex);
            this.updateStatus();
            updateThumbnailHighlight(this.book.getCurrentIndex());
        }
    }

    handleNextClick() {
        this.book.stopAutoTurn();
        const newIndex = this.book.getCurrentIndex() + 1;
        if (newIndex <= this.book.getMaxIndex()) {
            this.book.setIndex(newIndex);
            this.updateStatus();
            updateThumbnailHighlight(this.book.getCurrentIndex());
        }
    }

    updateStatus() {
        const currentIndex = this.book.getCurrentIndex();
        const MAX_INDEX = this.book.getMaxIndex();
        const { status } = this.elements;

        if (currentIndex === 0) {
            status.innerText = "Front Cover";
        } else if (currentIndex === 1) {
            status.innerText = "Page 1-2";
        } else if (currentIndex === MAX_INDEX) {
            status.innerText = "Back Cover (End)";
        } else {
            const p = currentIndex - 1;
            const startPage = p * 2 + 1;
            const endPage = p * 2 + 2;
            status.innerText = `Page ${startPage}-${endPage}`;
        }

        updateThumbnailHighlight(currentIndex);
    }
}
