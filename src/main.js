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
        const ambient = new THREE.AmbientLight(0xffffff, 0.6);
        this.scene.add(ambient);

        const spot = new THREE.SpotLight(0xfff5e1, 1.2);
        spot.position.set(10, 50, 20);
        spot.castShadow = true;
        spot.shadow.mapSize.width = 2048;
        spot.shadow.mapSize.height = 2048;
        spot.shadow.bias = -0.0001;
        this.scene.add(spot);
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
