import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Book } from './modules/Book.js';
import { UIController } from './modules/UIController.js';
import './styles/main.css';

class PhotoAlbumViewer {
    constructor() {
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.controls = null;
        this.book = null;
        this.uiController = null;

        this.init();
    }

    async init() {
        this.setupScene();
        this.setupCamera();
        this.setupRenderer();
        this.setupControls();
        this.setupLighting();
        this.setupFloor();
        await this.setupBook();
        this.setupUI();
        this.setupEventListeners();
        this.hideLoader();
        this.animate();
    }

    setupScene() {
        this.scene = new THREE.Scene();
        // フランスを感じさせるシックなグレージュ（グレー+ベージュ）
        this.scene.background = new THREE.Color(0xd4cfc4);
    }

    setupCamera() {
        this.camera = new THREE.PerspectiveCamera(
            30,
            window.innerWidth / window.innerHeight,
            1,
            1000
        );
        this.camera.position.set(0, 60, 0.1);
        this.camera.lookAt(0, 0, 0);
    }

    setupRenderer() {
        const container = document.getElementById('canvas-container');
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        // トーンマッピングを設定して自然な明るさに
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 0.6; // 白飛びを抑えるため露出を下げる
        container.appendChild(this.renderer.domElement);
    }

    setupControls() {
        this.controls = new OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;
        this.controls.minDistance = 10;
        this.controls.maxDistance = 200;
        this.controls.maxPolarAngle = Math.PI;
    }

    setupLighting() {
        // 環境光：全体を均等に明るく
        const ambient = new THREE.AmbientLight(0xffffff, 1.2);
        this.scene.add(ambient);

        // 上からのメインライト
        const directional = new THREE.DirectionalLight(0xffffff, 0.8);
        directional.position.set(0, 50, 30);
        directional.castShadow = true;
        directional.shadow.mapSize.width = 2048;
        directional.shadow.mapSize.height = 2048;
        directional.shadow.bias = -0.0001;
        this.scene.add(directional);

        // 補助光（影を柔らかく）
        const fill = new THREE.DirectionalLight(0xffffff, 0.3);
        fill.position.set(-20, 20, -20);
        this.scene.add(fill);
    }

    setupFloor() {
        const floorGeo = new THREE.PlaneGeometry(200, 200);
        const floorMat = new THREE.MeshStandardMaterial({
            color: 0xc9c3b8, // 明るいグレージュ
            roughness: 0.6
        });
        const floor = new THREE.Mesh(floorGeo, floorMat);
        floor.rotation.x = -Math.PI / 2;
        floor.position.y = -2;
        floor.receiveShadow = true;
        this.scene.add(floor);
    }

    async setupBook() {
        this.book = new Book(this.scene);
        await this.book.buildBook();
    }

    setupUI() {
        this.uiController = new UIController(this.book);
    }

    setupEventListeners() {
        window.addEventListener('resize', () => this.onResize());
    }

    hideLoader() {
        setTimeout(() => {
            const loader = document.getElementById('loader');
            loader.style.opacity = 0;
            setTimeout(() => loader.remove(), 800);
        }, 500);
    }

    onResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    animate() {
        requestAnimationFrame(() => this.animate());
        this.controls.update();
        this.book.update();
        this.renderer.render(this.scene, this.camera);
    }
}

new PhotoAlbumViewer();
