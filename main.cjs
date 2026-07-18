const { app, BrowserWindow, Menu, ipcMain } = require('electron');
const path = require('path');

let mainWindow;

function createWindow() {

  Menu.setApplicationMenu(null);

  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,

    minWidth: 1000,
    minHeight: 700,

    title: "Lumen",

    frame: false,
    resizable: true,

    backgroundColor: "#090909",

    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
    },
  });


  mainWindow.loadFile(
    path.join(__dirname, "dist", "index.html")
  );


  ipcMain.on("window-minimize", () => {
    mainWindow.minimize();
  });


  ipcMain.on("window-maximize", () => {
    if (mainWindow.isMaximized()) {
      mainWindow.restore();
    } else {
      mainWindow.maximize();
    }
  });


  ipcMain.on("window-close", () => {
    mainWindow.close();
  });

}


app.whenReady().then(() => {

  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });

});


app.on("window-all-closed", () => {

  if (process.platform !== "darwin") {
    app.quit();
  }

});