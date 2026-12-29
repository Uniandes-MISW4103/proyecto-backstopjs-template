# Proyecto Base: Pruebas de Regresión Visual (VRT) con BackstopJS

[BackstopJS](https://github.com/garris/BackstopJS) automatiza la regresión visual: toma capturas de
pantalla de una lista de escenarios (páginas y estados), las compara con un conjunto de imágenes de
referencia aprobadas y genera un reporte con las diferencias. Usa Puppeteer o Playwright para
controlar el navegador.

Este módulo contiene la configuración base de BackstopJS y un escenario de ejemplo que pueden usar
como punto de partida para comparar versiones de la aplicación del proyecto.

## Requisitos

- Node.js 24 (`lts/krypton`). El módulo incluye un `.nvmrc`, por lo que pueden usar `nvm use`.
- npm (incluido con Node.js).
- Navegador: al instalar, Puppeteer (dependencia de BackstopJS) descarga Chrome for Testing en
  `~/.cache/puppeteer`.

## Instalación

Desde la **raíz del repositorio** del proyecto:

```bash
npm run backstopjs:install
```

`backstopjs:prepare` existe por consistencia con los demás módulos, pero no hace nada: el navegador
se descarga durante la instalación.

> [!IMPORTANT]
> Instalen siempre desde la raíz. `backstopjs:install` deja las dependencias del módulo en su propia
> carpeta `node_modules`, aisladas de los demás módulos. Un `npm install` dentro de la carpeta del
> módulo instala en la raíz del repositorio y modifica el `package-lock.json` raíz sin ese aislamiento.

## Ejecución

| Acción | Desde la raíz | Desde `vrt/misw-4103-backstopjs` |
|---|---|---|
| Capturar las imágenes de referencia | `npm run backstopjs:reference` | `npm run reference` |
| Capturar y comparar contra la referencia | `npm run backstopjs:test` | `npm test` |
| Aprobar el último resultado como nueva referencia | `npm run backstopjs:approve` | `npm run approve` |
| Abrir el último reporte | `npm run backstopjs:ui` | `npm run test:ui` |

El flujo habitual es: `reference` una vez (o cuando cambie la versión base), `test` en cada
comparación, y `approve` solo cuando las diferencias encontradas sean cambios esperados.

## Estructura

```plaintext
misw-4103-backstopjs/
├── .nvmrc
├── package.json
├── abp.cjs                     # lee la configuración de la aplicación bajo pruebas (.env y .env.sesion)
├── backstop.js                 # configuración de BackstopJS
├── backstop_scenarios.json     # lista de escenarios a comparar
└── backstop_data/
    └── scripts/                # onBefore.js y onReady.js (se ejecutan en cada escenario) y
                                # stackblitz-register.js (solo el del ejemplo)
```

Al ejecutar se generan, dentro de `backstop_data/`, `bitmaps_reference/`, `bitmaps_test/`,
`html_report/` y `ci_report/` (todas en el `.gitignore`).

## Configuración

La URL de las dos versiones de la aplicación bajo pruebas (ABP) está en el archivo `.env` de la raíz
del repositorio, y su administrador, en `.env.sesion`, los mismos que usa `npm run abp:up` para
desplegar Ghost. No los copien en el módulo: `abp.cjs` lee esos archivos. Las variables disponibles
son `ABP_URL` (versión base), `ABP_RC_URL` (versión nueva), `ABP_ADMIN_NAME`, `ABP_ADMIN_EMAIL` y
`ABP_ADMIN_PASSWORD`. Una variable de entorno con el mismo nombre tiene prioridad sobre esos
archivos; fuera de un repositorio del proyecto (sin `.env` ni `.env.sesion`) se usan los valores por
defecto de `abp.cjs`. Las llaves propias del equipo (por ejemplo, `DIN_KEY` y `ALE_SEED`, de la
generación de datos) van en `.env.secrets`, en la raíz del repositorio: no se versiona, y `abp.cjs`
lo carga en las variables de entorno si existe.

Los scripts de `backstop_data/scripts/` la leen con `require("../../abp.cjs")`, por ejemplo para
iniciar sesión antes de la captura; el script que genere `backstop_scenarios.json` puede usar
`ABP_URL` y `ABP_RC_URL` de la misma forma.

- **`backstop.js`**:
  - `viewports`: tamaños de pantalla en los que se captura cada escenario (por defecto 750×400).
  - `scenarios`: se cargan desde `backstop_scenarios.json`.
  - `onBeforeScript` / `onReadyScript`: scripts de `backstop_data/scripts/` que se ejecutan antes de
    cargar la página y cuando está lista (por ejemplo, para iniciar sesión o cerrar un aviso).
  - `report`: reporte HTML (`browser`, se abre al terminar `test`), reporte JUnit XML (`CI`, en
    `backstop_data/ci_report/`) y reporte JSON (`json`, en `backstop_data/json_report/`).
  - `engine`: `puppeteer`, con `--no-sandbox` para poder ejecutarse en contenedores.
- **`backstop_scenarios.json`**: cada escenario define `label`, `url` (versión a probar),
  `referenceUrl` (versión de referencia), selectores a capturar u ocultar, interacciones previas
  (`clickSelector`, `hoverSelector`), el umbral de diferencia `misMatchThreshold` (en %) y, si lo
  necesita, un `onReadyScript` propio en lugar de `onReady.js`.

> [!IMPORTANT]
> La regresión visual debe estar automatizada: escriban un script que genere
> `backstop_scenarios.json` (por ejemplo, con `referenceUrl` en `ABP_URL` y `url` en `ABP_RC_URL`)
> antes de ejecutar `reference` y `test`.

## Ejemplo incluido

Un escenario sobre la página de registro del demo
[angular-6-registration-login-example](https://angular-6-registration-login-example.stackblitz.io) alojado en StackBlitz (no la ABP), con la misma URL
como referencia y como prueba. Su `onReadyScript`, `stackblitz-register.js`, inicia el proyecto en
StackBlitz y llena el formulario con el nombre, el correo y la contraseña de `ABP_ADMIN_*`: muestra
cómo usar las credenciales de `.env.sesion` sin resolver las pruebas del proyecto. `reference` captura la
página y `test` (`test.js`) la vuelve a capturar y compara con un umbral de 0,1 %; como las dos
capturas siguen los mismos pasos, la prueba pasa. Para ver una diferencia, cambien un valor del
formulario en el script (por ejemplo, el nombre) y ejecuten `test` de nuevo.

Después de comparar, `test.js` convierte el reporte JSON de BackstopJS en
`backstop_data/json_report/resultados.json`, con un elemento por par de la misma forma que el de la
[comparación del proyecto](#comparación-del-proyecto). BackstopJS solo guarda la imagen de
diferencias de un par que supera su umbral; en los demás, `diferencias` es `null`.

## Comparación del proyecto

En el proyecto, los escenarios E2E toman una captura después de cada paso en las dos versiones de la
aplicación, y `npm run backstopjs:test`, desde la raíz del repositorio y sin intervención manual, las
compara. Todo queda en la carpeta `screenshots/` de la raíz del repositorio, que está en el
`.gitignore`:

```plaintext
screenshots/
├── base/<herramienta>/ESC-##/NN.png   # captura del paso NN en la versión base
├── rc/<herramienta>/ESC-##/NN.png     # captura del mismo paso en la versión rc
└── reporte/
    ├── index.html                     # reporte de la comparación
    └── resultados.json                # un elemento por paso comparado
```

`<herramienta>` es el módulo E2E que tomó la captura (`cypress`, `playwright`, `puppeteer` o
`kraken`). `resultados.json` es una lista con un elemento por paso comparado:

```json
[
  {
    "herramienta": "kraken",
    "escenario": "ESC-21",
    "paso": 3,
    "porcentaje": 12.5,
    "base": "../base/kraken/ESC-21/03.png",
    "rc": "../rc/kraken/ESC-21/03.png",
    "diferencias": "kraken/ESC-21/03.png"
  }
]
```

`porcentaje` es la diferencia entre las dos capturas, de 0 a 100, y `base`, `rc` y `diferencias` son
las rutas de las tres imágenes, relativas a `screenshots/reporte/`. Si las dos capturas son
idénticas, `porcentaje` es 0 y `diferencias` puede ser `null`. `index.html` muestra, para cada
paso, las imágenes y el porcentaje, agrupados por herramienta y escenario. El ejemplo incluido
compara dos capturas de otra página: el script `test` de `package.json` es el que debe ejecutar la
comparación del proyecto. Con `misMatchThreshold` en 0, BackstopJS guarda la imagen de diferencias
de todo par cuyas capturas no son iguales.

## Solución de problemas

- **`Could not find Chrome (ver. …)`**: la descarga del navegador no se ejecutó durante la
  instalación; ejecuten `npx puppeteer browsers install chrome` desde la carpeta del módulo.
- **`npm warn deprecated puppeteer@22…`**: BackstopJS 6.3.25 (su última versión) depende de
  Puppeteer 22; la advertencia es esperada.
- **Las capturas de referencia y de prueba difieren en todo el texto**: se tomaron en sistemas
  operativos distintos (las fuentes se dibujan diferente). Tomen ambas en el mismo entorno.
- **Linux ARM64**: Chrome for Testing no tiene versión para esa plataforma; instalen Chromium del
  sistema y definan `PUPPETEER_EXECUTABLE_PATH` (por ejemplo `/usr/bin/chromium`).
- **Advertencia `EBADENGINE`**: están usando una versión de Node.js anterior a la 24.

## Referencias

- [BackstopJS](https://github.com/garris/BackstopJS)
- [Configuración de escenarios](https://github.com/garris/BackstopJS#advanced-scenarios)
