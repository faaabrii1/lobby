# Lobby — Sistema de diseño

Biblioteca de juegos liviana y limpia: el arte de cada juego manda, la interfaz se corre del medio.
Solo datos reales: horas de Steam, logros de tu perfil, tamaño en disco. Si un dato no existe, se dice.

## Color
| Token | Valor | Uso |
|---|---|---|
| `--ink-0..3` | #070914 · #0c1020 · #131833 · #1b2243 | Fondo, superficies, elevación |
| `--text` / `--muted` / `--faint` | #eef0fb · #a3a9c6 · #858daf | Texto |
| `--accent` | #ffc21a (personalizable) | Jugar, foco, progreso de logros |
| Bordes | rgba(255,255,255,.06) → .18 al pasar el mouse | Tarjetas |

## Tipografía
- Títulos: **Sora** 600–700, tracking negativo, sin cursiva ni mayúsculas.
- Interfaz y botones: **Barlow** 400–700, cifras tabulares. Fuentes locales en `src/renderer/fonts/`.

## Layout
Escenario centrado (máx. 1480 px). Barra superior en 3 columnas (marca · búsqueda · acciones).
Destacado + 3 "Seguí jugando". Portadas 2:3 con nombre, logo de tienda y horas debajo.

## Movimiento
Entradas cortas con `--ease-out`; las tarjetas suben 4 px al pasar el mouse; la vista de juego aparece con un fundido
(sin escalas ni transiciones compartidas, que tapaban la barra superior). Todo respeta `prefers-reduced-motion`.

## Procedencia de imágenes
Portadas, héroes y logos: Steam CDN y SteamGridDB en tiempo de ejecución. Logos de tiendas: Simple Icons (CC0).
