# SportZone Pro E-commerce

Proyecto academico de tienda deportiva en HTML, CSS y JavaScript vanilla.

## Requisitos

- Navegador moderno
- Servidor estatico local (recomendado para cargar `data/products.json`)

## Como ejecutar la pagina

### Opcion 1: VS Code + Live Server

1. Abre la carpeta del proyecto en VS Code.
2. Instala la extension **Live Server** (si no la tienes).
3. Haz clic derecho sobre `index.html` y selecciona **Open with Live Server**.
4. La tienda abrira en una URL local (por ejemplo `http://127.0.0.1:5500/index.html`).
5. Para el panel administrativo abre `pages/admin.html` desde esa misma URL.

### Opcion 2: Servidor local con Python

1. Abre una terminal en la raiz del proyecto.
2. Ejecuta:

```bash
python -m http.server 5500
```

3. Abre en tu navegador:
   - Tienda: `http://127.0.0.1:5500/index.html`
   - Admin: `http://127.0.0.1:5500/pages/admin.html`

### Nota importante

- No abras los archivos con doble clic usando `file://` porque puede fallar la carga de `data/products.json`.

## Funcionalidades

- Landing con home, productos, nosotros, contacto y footer.
- Catalogo con busqueda y filtro por categoria.
- CRUD de productos con persistencia en LocalStorage.
- Gestion de stock (entrada/salida) con historial.
- Chatbot Asistente SportZone con filtro de dominio.

## Persistencia

- Productos: `localStorage["sportzone_products_v1"]`
- Historial de stock: `localStorage["sportzone_stock_history_v1"]`

## Seguridad de API key

Configura la variable de ejemplo en `.env.example`:

```env
GEMINI_API_KEY=YOUR_API_KEY_HERE
```

En entorno estatico, la clave se ingresa manualmente en el campo del chatbot para pruebas locales.

## Estructura

- `index.html` landing publica
- `pages/admin.html` panel administrativo
- `css/` estilos por vista
- `js/` controladores de UI
- `services/` logica de negocio (CRUD, stock, chatbot)
- `components/` bloques reutilizables
- `utils/` validadores y formateadores
- `data/products.json` datos iniciales (15 productos, 5+ categorias)
