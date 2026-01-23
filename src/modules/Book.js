import * as THREE from 'three';
import { config } from './config.js';
import { createTexture } from './textureGenerator.js';

export class Book {
    constructor(scene) {
        this.scene = scene;
        this.bookGroup = new THREE.Group();
        this.scene.add(this.bookGroup);

        this.frontCover = null;
        this.backCover = null;
        this.pages = [];
        this.currentIndex = 0;
        this.MAX_INDEX = config.pageCount + 2;

        this.targetIndex = 0;
        this.isAutoTurning = false;
        this.autoTurnTimer = null;
        this.bookTargetZ = 0;

        this.isSoftMode = false;
        this.currentBendFactor = 0;
    }

    async buildBook() {
        const matCover = new THREE.MeshStandardMaterial({
            color: config.colors.cover,
            roughness: 0.4
        });
        const matPaper = new THREE.MeshStandardMaterial({
            color: config.colors.paper,
            roughness: 0.9
        });
        // 表２・３用の薄いクリーム色のマテリアル
        const matInnerCover = new THREE.MeshStandardMaterial({
            color: 0xfff5e1, // 薄いクリーム色
            roughness: 0.5
        });

        const coverGeo = new THREE.BoxGeometry(
            config.width,
            config.coverThickness,
            config.height,
            50, 1, 1
        );
        const pageGeo = new THREE.BoxGeometry(
            config.width - 0.2,
            config.pageThickness,
            config.height - 0.4,
            50, 1, 1
        );

        const texFront = await createTexture('front_outer', 'Front Cover', config.images.frontCover);
        const texBack = await createTexture('back_outer', 'Back Cover', config.images.backCover);

        this.frontCover = this.createCover(coverGeo, matCover, matInnerCover, texFront, true);
        this.backCover = this.createCover(coverGeo, matCover, matInnerCover, texBack, false);

        for (let i = 0; i < config.pageCount; i++) {
            // 各物理ページには2つの画像（表と裏）が必要
            const imageUrlOdd = config.images.pages[i * 2] || null;
            const imageUrlEven = config.images.pages[i * 2 + 1] || null;
            const page = await this.createPage(pageGeo, matPaper, matCover, i, imageUrlOdd, imageUrlEven);
            this.pages.push(page);
        }

        this.updateBookTargets();
        this.applyImmediate();
    }

    createCover(geometry, material, innerMaterial, texture, isFront) {
        const coverGroup = new THREE.Group();
        this.bookGroup.add(coverGroup);

        let materials;
        if (isFront) {
            // 表紙: texture を内側（面2）に配置、表２と側面は薄いクリーム色
            materials = [
                innerMaterial, // 右側面
                innerMaterial, // 左側面
                new THREE.MeshStandardMaterial({ map: texture }), // 表１（外側）
                innerMaterial, // 表２（内側）
                innerMaterial, // 上側面
                innerMaterial  // 下側面
            ];
        } else if (texture) {
            // 裏表紙: texture を内側（面3）に配置、表３と側面は薄いクリーム色
            materials = [
                innerMaterial, // 右側面
                innerMaterial, // 左側面
                innerMaterial, // 表３（内側）
                new THREE.MeshStandardMaterial({ map: texture }), // 表４（外側）
                innerMaterial, // 上側面
                innerMaterial  // 下側面
            ];
        } else {
            // テクスチャなしの場合
            materials = [
                material, material, material, material, material, material
            ];
        }

        const mesh = new THREE.Mesh(geometry.clone(), materials);
        mesh.position.set(config.width/2, 0, 0);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        this.prepareForBending(mesh);
        coverGroup.add(mesh);

        return coverGroup;
    }

    async createPage(geometry, paperMaterial, coverMaterial, index, imageUrlOdd, imageUrlEven) {
        const pageGroup = new THREE.Group();
        this.bookGroup.add(pageGroup);

        const pageNumOdd = index * 2 + 1;
        const pageNumEven = index * 2 + 2;

        const texOdd = await createTexture('page', `Page ${pageNumOdd}`, imageUrlOdd);
        const texEven = await createTexture('page', `Page ${pageNumEven}`, imageUrlEven);
        texEven.center.set(0.5, 0.5);
        texEven.rotation = Math.PI;

        const materials = [
            paperMaterial, paperMaterial, // 両側面とも白い紙の色
            new THREE.MeshStandardMaterial({ map: texOdd }),
            new THREE.MeshStandardMaterial({ map: texEven }),
            paperMaterial, paperMaterial
        ];

        const mesh = new THREE.Mesh(geometry.clone(), materials);
        mesh.position.set((config.width - 0.2)/2, 0, 0);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        this.prepareForBending(mesh);
        pageGroup.add(mesh);

        return pageGroup;
    }

    prepareForBending(mesh) {
        mesh.geometry.userData.basePos = mesh.geometry.attributes.position.clone();
    }

    setIndex(idx) {
        if (idx < 0) idx = 0;
        if (idx > this.MAX_INDEX) idx = this.MAX_INDEX;
        this.currentIndex = idx;
        this.updateBookTargets();
    }

    updateBookTargets() {
        const thC = config.coverThickness;
        const thP = config.pageThickness;
        const fanSpread = 0.0;
        const m = 0.02;

        if (this.currentIndex === 0) {
            this.frontCover.userData.targetAngle = 0;
            this.frontCover.userData.targetY = thC + (config.pageCount * thP) + thC/2 + m;
        } else {
            this.frontCover.userData.targetAngle = Math.PI - fanSpread;
            this.frontCover.userData.targetY = thC/2;
        }

        if (this.currentIndex === this.MAX_INDEX) {
            this.backCover.userData.targetAngle = Math.PI;
            this.backCover.userData.targetY = thC + config.pageCount * thP + thC/2 + m;
        } else {
            this.backCover.userData.targetAngle = 0 + fanSpread;
            this.backCover.userData.targetY = thC/2;
        }

        this.pages.forEach((page, i) => {
            const isFlipped = (i < this.currentIndex - 1);

            if (isFlipped) {
                const ratio = i / (config.pageCount - 1);
                const fanAngle = Math.PI - fanSpread * (1 - ratio);
                page.userData.targetAngle = this.isSoftMode ? fanAngle : Math.PI;

                const worldY = thC + i * thP + thP/2 + m;
                page.userData.targetY = worldY;
            } else {
                const ratio = i / (config.pageCount - 1);
                const fanAngle = fanSpread * ratio;
                page.userData.targetAngle = this.isSoftMode ? fanAngle : 0;

                const stackIndex = (config.pageCount - 1) - i;
                const worldY = thC + stackIndex * thP + thP/2 + m;
                page.userData.targetY = worldY;
            }
        });
    }

    applyImmediate() {
        if(this.frontCover) {
            this.frontCover.rotation.z = this.frontCover.userData.targetAngle;
            this.frontCover.position.y = this.frontCover.userData.targetY;
        }
        if(this.backCover) {
            this.backCover.rotation.z = this.backCover.userData.targetAngle;
            this.backCover.position.y = this.backCover.userData.targetY;
        }
        this.pages.forEach(p => {
            p.rotation.z = p.userData.targetAngle;
            p.position.y = p.userData.targetY;
            p.userData.angle = p.userData.targetAngle;
            p.userData.y = p.userData.targetY;
        });
    }

    updateAllBending(factor) {
        if (this.currentIndex === 0 || this.currentIndex === this.MAX_INDEX) {
            factor = 0;
        }

        const items = [...this.pages, this.frontCover, this.backCover];
        const refWidth = config.width;

        items.forEach(group => {
            const mesh = group.children[0];
            const geo = mesh.geometry;
            const pos = geo.attributes.position;
            const basePos = geo.userData.basePos;
            const angle = group.rotation.z;

            const isRight = Math.abs(angle) < Math.PI / 2;
            const bulgeDir = isRight ? 1 : -1;
            const gravity = 1.0;
            const meshOffset = mesh.position.x;

            for (let i = 0; i < pos.count; i++) {
                const x = basePos.getX(i);
                const y = basePos.getY(i);

                const dist = meshOffset + x;
                const t = Math.max(0, Math.min(1, dist / refWidth));

                const arch = Math.sin(t * Math.PI);
                const displacement = bulgeDir * factor * config.softness * arch * gravity;

                pos.setY(i, y + displacement);
            }
            pos.needsUpdate = true;
            geo.computeVertexNormals();
        });
    }

    setSoftMode(enabled) {
        this.isSoftMode = enabled;
        this.updateBookTargets();
    }

    setBookTargetZ(z) {
        this.bookTargetZ = z;
    }

    startAutoTurn(destIndex) {
        this.targetIndex = destIndex;
        if (this.targetIndex === this.currentIndex) return;
        this.isAutoTurning = true;
        if(this.autoTurnTimer) clearTimeout(this.autoTurnTimer);
        this.processAutoTurn();
    }

    processAutoTurn() {
        if (!this.isAutoTurning) return;
        if (this.currentIndex < this.targetIndex) {
            this.setIndex(this.currentIndex + 1);
        } else if (this.currentIndex > this.targetIndex) {
            this.setIndex(this.currentIndex - 1);
        }

        if (this.currentIndex !== this.targetIndex) {
            const dist = Math.abs(this.targetIndex - this.currentIndex);
            const delay = Math.max(40, 180 - dist * 10);
            this.autoTurnTimer = setTimeout(() => this.processAutoTurn(), delay);
        } else {
            this.isAutoTurning = false;
        }
    }

    stopAutoTurn() {
        this.isAutoTurning = false;
        if(this.autoTurnTimer) clearTimeout(this.autoTurnTimer);
    }

    update() {
        const dt = config.speed;
        const lerp = (c, t) => c + (t - c) * dt;

        const targetBend = this.isSoftMode ? 1.0 : 0.0;
        if (Math.abs(targetBend - this.currentBendFactor) > 0.001 || this.isSoftMode) {
            this.currentBendFactor += (targetBend - this.currentBendFactor) * 0.1;

            if (this.currentBendFactor > 0.001) {
                this.updateAllBending(this.currentBendFactor);
            } else if (!this.isSoftMode && this.currentBendFactor < 0.01) {
                this.updateAllBending(0);
                this.currentBendFactor = 0;
            }
        }

        [this.frontCover, this.backCover].forEach(p => {
            if(p.userData.targetAngle !== undefined) {
                p.rotation.z = lerp(p.rotation.z, p.userData.targetAngle);
                p.position.y = lerp(p.position.y, p.userData.targetY);
            }
        });

        this.pages.forEach(p => {
            p.userData.angle = lerp(p.userData.angle || 0, p.userData.targetAngle);
            p.rotation.z = p.userData.angle;
            p.userData.y = lerp(p.userData.y || 0, p.userData.targetY);
            p.position.y = p.userData.y;
        });

        let targetX = 0;
        if(this.currentIndex === 0) targetX = -config.width/2.5;
        else if(this.currentIndex === this.MAX_INDEX) targetX = config.width/2.5;

        this.bookGroup.position.x = lerp(this.bookGroup.position.x, targetX);
        this.bookGroup.position.z = lerp(this.bookGroup.position.z, this.bookTargetZ);
    }

    getCurrentIndex() {
        return this.currentIndex;
    }

    getMaxIndex() {
        return this.MAX_INDEX;
    }
}
