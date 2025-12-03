const { app, BrowserWindow } = require('electron');
const path = require('path');

// Variable global para mantener la ventana viva
let mainWindow;

function createWindow() {
  // 1. Crear la ventana del navegador
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    icon: path.join(__dirname, 'icon.png'), // Si tienes un icono, ponlo aquí
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false, // Nota: Para apps simples esto facilita las cosas
    },
  });

  // 2. Cargar la aplicación
  // EN DESARROLLO: Carga la URL de Vite (localhost)
  // EN PRODUCCIÓN: Carga el archivo index.html compilado
  const isDev = !app.isPackaged;
  
  if (isDev) {
    mainWindow.loadURL('http://localhost:3000');
    // Abre las herramientas de desarrollo (F12) automáticamente en modo dev
    // mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.on('closed', function () {
    mainWindow = null;
  });
}

// Inicialización
app.whenReady().then(() => {
  createWindow();

  app.on('activate', function () {
    if (mainWindow === null) createWindow();
  });
});

app.on('window-all-closed', function () {
  if (process.platform !== 'darwin') app.quit();
});