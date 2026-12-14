# Pokevolve con amigos

Esta alternativa requiere vaciar databaseURL en firebase-config.js. La configuración predeterminada usa Firebase Spark. Consulta FIREBASE.md.

El juego sirve la web y la ruta POST /party desde el mismo servidor. Python gestiona las salas y Node.js resuelve los combates. Las partidas se guardan en cada navegador. Antes de cambiar de dirección web, exporta tu partida desde la pausa e impórtala en la nueva dirección.

## En tu equipo o en un VPS con Docker Compose

Desde la carpeta extraída ejecuta

    docker compose up -d --build
    docker compose logs --tail=30

Abre http://127.0.0.1:8090 desde el equipo del servidor. Por defecto el puerto solo acepta conexiones locales. Para jugar en una red de confianza crea un archivo .env junto a compose.yaml con BIND_IP=192.168.1.20 sustituyendo la dirección por la IPv4 local del equipo. Vuelve a ejecutar el primer comando y abre http://192.168.1.20:8090 desde los dispositivos de esa red.

Para jugar por Internet utiliza una red privada o un proxy inverso con HTTPS y control de acceso. Conserva la dirección local por defecto si el proxy se ejecuta en el mismo equipo. Ejemplo de Caddyfile para un dominio que ya apunta a ese equipo, con Caddy instalado en el host y los puertos 80 y 443 accesibles. Genera el hash con caddy hash-password y sustituye ambos marcadores.

    juego.tudominio.com {
        basic_auth {
            amigos HASH_GENERADO
        }
        reverse_proxy 127.0.0.1:8090
    }

Comparte el acceso solo con tus amigos. Entra en el valle, pulsa el icono de dos personas, crea una sala y comparte el código de seis caracteres. Caben seis personas. El código sirve para unirse a la sala y las partidas locales son modificables.

## Datos y actualizaciones

Mantén una sola instancia. Reiniciar cierra las salas. El volumen receipts conserva /data/receipts.sqlite3 con los recibos de intercambios. Para actualizar conserva la carpeta y el volumen y vuelve a ejecutar docker compose up -d --build. Evita docker compose down -v porque borra los datos. Si migras desde server.py, copia los recibos anteriores con los servidores parados antes de aceptar intercambios y asegúrate de que el usuario 1000 puede escribir en el archivo.

## Firebase

Esta versión no accede a Firestore ni a Realtime Database. Puedes dejar ambos servicios desactivados. Firebase Hosting sin backend sirve los archivos estáticos. Para el multijugador usa la dirección del servidor anterior. Consulta LEEME.txt si prefieres ejecutarlo directamente con Python y Node.js.


## Comprobar el multijugador local

Ejecuta `python -m unittest -v test_arena test_exploration` con Node.js, Chromium y Playwright para Python instalados. Las pruebas crean salas y recibos temporales. La simulación de Firebase usa memoria local y no comprueba los permisos ni las cuotas de un proyecto real.

El cliente reintenta las consultas de sincronización interrumpidas hasta cinco veces. Cada consulta lleva un número de secuencia asociado a la sesión. Si se pierde una respuesta, el servidor devuelve el estado actual sin ejecutar otra vez la misma acción. La sala admite seis jugadores y libera una plaza tras 45 segundos de inactividad. Las rutas cooperativas y las señales funcionan también con el servidor local.
