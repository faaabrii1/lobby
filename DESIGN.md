# Lobby — Sistema de diseño ("Vitrina de rareza")

Tesis: tu biblioteca es una vitrina de ítems. Cada juego tiene una **rareza ganada con datos reales**:
horas de Steam (`localconfig.vdf`) o, si la tienda no las comparte, veces que lo abriste desde Lobby.
Nunca se inventan números: si un dato no existe, se muestra "—" o un aviso que explica por qué.

## Color
| Token | Valor | Uso |
|---|---|---|
| `--ink-0..3` | #070914 · #0c1020 · #131833 · #1b2243 | Fondo, superficies, elevación |
| `--text` / `--muted` / `--faint` | #eef0fb · #a3a9c6 · #858daf | Texto (faint ≥ 4.5:1 sobre ink-1) |
| `--accent` | #ffc21a (personalizable) | Jugar, foco, selección |
| Rareza | común #8b93a7 · poco común #3fd47a · raro #3aa0ff · épico #b16cff · legendario #ffb21a | Solo para rareza |

Umbrales: 0 / 2 / 8 / 20 / 80 h (Steam) · 0 / 1 / 5 / 15 / 40 aperturas (otras tiendas).

## Tipografía
- Display: **Barlow Condensed** 800 itálica, mayúsculas (títulos, Jugar, rareza, números).
- UI: **Barlow** 400–700, cifras tabulares. Fuentes locales en `src/renderer/fonts/`.

## Layout
Escenario centrado (máx. 1480 px + márgenes de 40 px, 28 px por debajo de 1180 px). Barra superior en 3 columnas
simétricas (marca · búsqueda centrada · acciones). Destacado 2.15fr / 1fr con 3 "Seguí jugando". Portadas 2:3 uniformes.

## Componentes
- **Ítem**: marco con aro de rareza, reflejo holográfico que sigue al mouse, inclinación 3D, placa con riel rayado.
- **Chips** de tienda con el logo real (`stores/*.svg`, Simple Icons, invertidos) y chips de rareza con gema.
- **Vista de juego**: transición compartida (View Transitions, `game-art`), destello y rayos del color de rareza,
  números que ruedan, "Sobre el juego" (tienda de Steam) y "Logros" (XML público del perfil + % global).

## Movimiento
`--ease-out` cubic-bezier(.16,1,.3,1) para entradas; `--ease-spring` (.34,1.36,.64,1) solo en presiones y hovers.
Entradas escalonadas (deal/rise). Todo se desactiva con `prefers-reduced-motion`.

## Procedencia de imágenes
Portadas, héroes y logos vienen de Steam CDN y SteamGridDB en tiempo de ejecución; logos de tiendas de Simple Icons (CC0).
Lobby no incluye arte de juegos en el instalador.
