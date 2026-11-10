// scenes/Level1.js
import Scene from '../../core/Scene.js';
import Player from '../../entities/player/Player.js';
import Monster from "../../entities/enemies/Monster.js";
import { Tilemap } from '../../world/Tilemap.js';
import { assets } from '../../graphics/AssetManager.js';
import DeadzoneCamera from '../../graphics/camera/DeadzoneCamera.js';

export default class Level1 extends Scene {
  constructor() {
    super("#666"); // Llama al constructor de Scene
    
    this.player = null;
    this.monster = null;
    this.mapData = null; // Propiedad para guardar el JSON temporalmente
  }

  async preload() {
    // 1. Cargar assets de entidades
    await assets.queueImage('player_sheet', './src/entities/player/sprites/frodo_sprite_sheet.png');
    await assets.loadAll();

    // 2. Descargar el JSON del mapa exportado
    // Ajusta la ruta a donde guardaste tu archivo JSON
    const response = await fetch('./src/scenes/levels/level_1_export.json');
    this.mapData = await response.json();
  }

  async create() {
    // 1. Crear el mundo instanciando el Tilemap vacío y cargando su data
    this.tilemap = new Tilemap();
    await this.tilemap.load(this.mapData); // Esto descarga las imágenes de los tilesheets

    // 2. Instanciar entidades
    this.player = new Player(0, 0);
    // this.monster = new Monster(400, 100);

    // 3. Agregarlas al ciclo de la escena
    this.addEntity(this.player, true);
    // this.addEntity(this.monster);

    // 4. Crear y configurar la cámara
    // Ahora sacamos las dimensiones directamente de la instancia del tilemap cargado
    const mapPixelWidth = this.tilemap.width * this.tilemap.tileSize;
    const mapPixelHeight = this.tilemap.height * this.tilemap.tileSize;
    const camera = new DeadzoneCamera(mapPixelWidth, mapPixelHeight);
    
    // Delegamos la cámara a la clase padre Scene
    this.setupCamera(camera, this.player); 
  }
}