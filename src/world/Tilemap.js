export class Tilemap {
  constructor() {
    // Inicializamos vacío. Los datos se llenarán con el método load()
    this.isReady = false;
    this.images = {};      // Guardará los objetos Image() HTML
    this.classes = {};     // Diccionario rápido para físicas (ej. { "Ground": { isSolid: true } })
    this.mappings = {};    // Relaciona IDs de tilesheets con clases (ej. { "UUID": { 0: "Ground" } })
  }

  // NUEVO: Método asíncrono para cargar el JSON y las imágenes
  async load(mapExport) {
    this.width = mapExport.width;
    this.height = mapExport.height;
    this.tileSize = mapExport.tileSize;
    this.tiles = mapExport.data;

    // 1. Procesar las TileClasses para tener acceso rápido y convertir strings a booleanos
    mapExport.tileClasses.forEach(tc => {
      this.classes[tc.name] = {
        name: tc.name,
        isSolid: tc.isSolid === 'true' || tc.isSolid === true,
        playerDies: tc.playerDies === 'true' || tc.playerDies === true
      };
    });

    // 2. Cargar las imágenes de los TileSheets
    const loadPromises = mapExport.tileSheets.map(sheet => {
      // Guardar el mapeo de este sheet
      this.mappings[sheet.id] = sheet.tileMappings;

      // Retornar una promesa que se resuelve cuando la imagen carga
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          this.images[sheet.id] = img; // Guardar la imagen cargada por su ID
          resolve();
        };
        img.onerror = () => {
          console.error(`Error cargando imagen: ${sheet.src}`);
          reject();
        };
        img.src = sheet.src; 
      });
    });

    await Promise.all(loadPromises);
    this.isReady = true; // El mapa está listo para ser renderizado
  }


  getTileProperties(cellObject) {
    if (!cellObject) return null; 

    // 1. Si tu editor ya inyecta el nombre de la clase aquí, lo usamos directo
    if (cellObject.tileClass) {
      return this.classes[cellObject.tileClass];
    }

    // 2. Si tileClass es null, lo calculamos usando los mapeos y las coordenadas
    const sheetId = cellObject.tileSheetId;
    const sheetMappings = this.mappings[sheetId];
    if (!sheetMappings) return null;

    const img = this.images[sheetId];
    if (!img) return null;

    // Calculamos el índice del tile (ID) basándonos en sx y sy.
    // Ejemplo: Si la imagen mide 128px de ancho, tiene 4 columnas de 32px.
    // Si sx=32 y sy=0, esto da índice 1.
    const columns = Math.floor(img.width / cellObject.sWidth);
    const colIndex = cellObject.sx / cellObject.sWidth;
    const rowIndex = cellObject.sy / cellObject.sHeight;
    const tileIndex = Math.floor((rowIndex * columns) + colIndex);

    const className = sheetMappings[tileIndex];
    if (!className) return null;

    return this.classes[className];
  }

  getTileAtPixel(pixelX, pixelY) {
    const col = Math.floor(pixelX / this.tileSize);
    const row = Math.floor(pixelY / this.tileSize);

    if (col < 0 || col >= this.width || row < 0 || row >= this.height) {
      return null;
    }

    const cell = this.tiles[row][col];
    return this.getTileProperties(cell);
  }

  checkCollision(rect) {
    if (!this.isReady) return false;

    const startCol = Math.floor(rect.x / this.tileSize);
    const endCol = Math.floor((rect.x + rect.width - 0.1) / this.tileSize);
    const startRow = Math.floor(rect.y / this.tileSize);
    const endRow = Math.floor((rect.y + rect.height - 0.1) / this.tileSize);

    for (let row = startRow; row <= endRow; row++) {
      for (let col = startCol; col <= endCol; col++) {
        if (col < 0 || col >= this.width || row >= this.height) return true;
        if (row < 0) continue;

        const cell = this.tiles[row][col];
        const properties = this.getTileProperties(cell);
        
        if (properties && properties.isSolid) {
          return true; 
        }
      }
    }
    return false; 
  }

  render(context, cameraX = 0, cameraY = 0) {
    if (!this.isReady) return; 

    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const cell = this.tiles[y][x];
        
        if (cell !== null) {
          const img = this.images[cell.tileSheetId];

          if (img) {
            const pixelX = (x * this.tileSize) - cameraX;
            const pixelY = (y * this.tileSize) - cameraY;

            // ¡Mucho más limpio! Usamos exactamente los valores de tu celda
            context.drawImage(
              img, 
              cell.sx, cell.sy, cell.sWidth, cell.sHeight, // Recorte exacto
              pixelX, pixelY, this.tileSize, this.tileSize // Destino
            );
          }
        }
      }
    }
  }
}