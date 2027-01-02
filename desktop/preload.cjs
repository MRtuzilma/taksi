// Admin sahifasi shu belgi bo'lsagina ochiladi: oddiy brauzerda va telefonda yo'lovchi sahifasiga qaytaradi
require('electron').contextBridge.exposeInMainWorld('shahargaAdmin', true);
