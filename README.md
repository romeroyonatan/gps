# GPS

_Gestión para Scouts._ CRM para gestionar los scouts de la asociación.

**Estado: prototipo.** No opera con datos reales. Los cinco requisitos para que eso
cambie están en §1 de la spec de arquitectura.

## Levantarlo

Requiere [Bun 1.4.2](https://bun.sh).

    curl -fsSL https://bun.sh/install | bash -s "bun-v1.4.2"
    bun install
    bun run dev                  # todo en http://localhost:3000

O todo junto en un contenedor:

    docker compose up            # http://localhost:3000

La app mobile se corre con un *development build*, no con Expo Go: Expo Go se
quedó en el SDK 54 y el proyecto usa el 57. Con el backend levantado aparte:

**iOS** — requiere Xcode y CocoaPods.

    brew install cocoapods
    cd apps/mobile
    bunx expo install expo-dev-client
    bunx expo run:ios

**Android** — requiere Android Studio con un emulador creado.

    cd apps/mobile
    bunx expo install expo-dev-client
    bunx expo run:android

La primera vez, `run:*` genera el proyecto nativo con `expo prebuild`, lo
compila y lo deja corriendo contra Metro. Después reusa `apps/mobile/ios/` y
`apps/mobile/android/`, que no se versionan porque son artefactos de build.

Cambiar sólo TypeScript o JavaScript **no** necesita recompilar: alcanza con
levantar Metro.

    cd apps/mobile && bunx expo start

Va directo y no por `bun run --filter mobile dev` porque el filtro se come el
TTY y Metro pierde el menú interactivo.

Hay que volver a correr `run:*` sólo en tres casos: instalar o actualizar una
librería con código nativo, cambiar `app.json`, o subir de versión el SDK de
Expo.

En un dispositivo físico `localhost` es el dispositivo, no la máquina: hay que
apuntar la API a la IP de la red local.

    EXPO_PUBLIC_API_URL=http://192.168.1.81:3000/graphql bunx expo run:ios --device

## Importar un backup de Brújula

El directorio de entrada debe contener `estructura.txt` (la composición de la
asociación) y los CSV del export por grupo. Pasá la fecha del backup, no la de hoy:

```sh
bun run importar-brujula /ruta/backup 2026-12-12                 # simulación, sin escritura
bun run importar-brujula /ruta/backup 2026-12-12 "$HOME/gps-importado"
BD="$HOME/gps-importado/gps.db" bun run dev                      # no usar el entorno demo
```

El destino debe ser un directorio nuevo, preferentemente fuera del repo. Contiene
`gps.db`, creada con las migraciones de GPS, y `reporte.json`. El reporte vincula los
IDs importados a un archivo y número de registro (encabezado = 1, un campo con
saltos de línea sigue siendo parte del mismo registro) y enumera los pendientes.
No compartir ni versionar el backup, la base o el reporte.

Esta primera carga toma las altas del bloque de distritos y grupos numerados
verificado en Brújula. No asigna los grupos de Testing, Inactivos, E/F o del
Equipo Diocesano sin un número y distrito válidos. Reconstruye unidades sin
nombre propio por rama y sexo de unidad. Las pertenencias empiezan en la fecha
observada (la del backup): `Fecha Ingreso` no prueba desde cuándo la persona está
**en esa unidad**. Las bajas sin fecha quedan en el respaldo, y las licencias y
conflictos quedan fuera del padrón hasta revisión. No se crean cargos, accesos,
permisos ni historia inferida; activar a las autoridades es un paso separado.

## Verificar

    bun run check                # lint, tipos y tests

## Documentación

- `docs/arquitectura.md` — el mapa de las piezas y cómo se comunican. Empezá por acá.
- `docs/crear-un-modulo.md` — tutorial para agregar un módulo.
- `AGENT.md` — referencia densa de reglas y comandos.
- `docs/superpowers/specs/` — el diseño y por qué cada decisión es como es.
