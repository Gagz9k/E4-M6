const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;

// Middleware para leer formularios x-www-form-urlencoded
app.use(express.urlencoded({ extended: true }));

// Servir archivos estáticos (tu public/index.html, css, etc.)
app.use(express.static(path.join(__dirname, 'public')));

const DB_PATH = path.join(__dirname, 'mensajes.json');

function leerMensajes() {
  // Si el archivo no existe (por error), lo crea como []
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, '[]', 'utf-8');
  }

  const contenido = fs.readFileSync(DB_PATH, 'utf-8');
  try {
    const data = JSON.parse(contenido);
    return Array.isArray(data) ? data : [];
  } catch (e) {
    // Si el JSON se rompió, evitamos botar el servidor
    return [];
  }
}

function guardarMensajes(mensajes) {
  fs.writeFileSync(DB_PATH, JSON.stringify(mensajes, null, 2), 'utf-8');
}

// GET / -> mostrar mensajes + formulario
app.get('/', (req, res) => {
  const mensajes = leerMensajes();

  const mensajesHTML = mensajes
    .map((m) => {
      const usuario = escapeHTML(m.usuario ?? '');
      const mensaje = escapeHTML(m.mensaje ?? '');
      const fecha = m.fecha ? new Date(m.fecha).toLocaleString('es-CL') : '';
      return `
        <div class="msg">
          <div>
            <span class="user">${usuario}</span>
            ${fecha ? `<span class="time">${fecha}</span>` : ''}
          </div>
          <div>${mensaje.replace(/\n/g, '<br/>')}</div>
        </div>
      `;
    })
    .join('');

  const html = `
    <!doctype html>
    <html lang="es">
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width,initial-scale=1" />
      <title>Muro de Mensajes</title>
      <style>
        body { font-family: system-ui, sans-serif; max-width: 800px; margin: 40px auto; padding: 0 16px; }
        form { display: grid; gap: 10px; padding: 16px; border: 1px solid #ddd; border-radius: 8px; }
        input, textarea, button { font-size: 16px; padding: 10px; }
        textarea { min-height: 120px; resize: vertical; }
        .msg { border: 1px solid #eee; border-radius: 8px; padding: 12px; margin: 12px 0; }
        .user { font-weight: 700; }
        .time { color: #666; font-size: 12px; margin-left: 8px; }
      </style>
    </head>
    <body>
      <h1>Muro de Mensajes</h1>

      <form method="POST" action="/nuevo-mensaje">
        <input type="text" name="usuario" placeholder="Tu nombre" required />
        <textarea name="mensaje" placeholder="Escribe tu mensaje..." required></textarea>
        <button type="submit">Enviar</button>
      </form>

      <h2>Mensajes</h2>
      ${mensajes.length ? mensajesHTML : '<p>No hay mensajes todavía.</p>'}
    </body>
    </html>
  `;

  res.send(html);
});

// POST /nuevo-mensaje -> guardar y redirigir
app.post('/nuevo-mensaje', (req, res) => {
  const usuario = (req.body.usuario || '').trim();
  const mensaje = (req.body.mensaje || '').trim();

  if (!usuario || !mensaje) {
    // Si falta algo, volvemos sin guardar
    return res.redirect('/');
  }

  const nuevoMensaje = {
    usuario,
    mensaje,
    fecha: new Date().toISOString(),
  };

  const mensajes = leerMensajes();
  mensajes.push(nuevoMensaje);
  guardarMensajes(mensajes);

  res.redirect('/');
});

// util simple para evitar inyección HTML en la vista
function escapeHTML(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});
