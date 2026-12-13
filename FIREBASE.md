# Pokevolve en Firebase Spark

La configuración web de pokevolve-80ebb está en firebase-config.js. Puedes conservar el alojamiento web actual.

1. En Firebase Console selecciona el proyecto pokevolve-80ebb. En Authentication, abre Método de acceso y habilita Anónimo. Guarda el cambio.
2. En Realtime Database selecciona la base de pokevolve-80ebb. Abre Reglas y publica el contenido de database.rules.json. Si ya tienes otras aplicaciones en esa base, conserva sus reglas y combina la rama pokevolve. Comprueba que la raíz no conceda permisos públicos. Los permisos más amplios de un antecesor tienen prioridad.
3. Publica los archivos web de la versión 60 en el mismo dominio que usabas antes. Con la página abierta en dos dispositivos, entra en el valle y pulsa Multijugador. Crea la sala en uno y escribe el código en el otro.

## Durante la partida

El creador debe mantener el juego conectado y en primer plano. Al perder la conexión se cierra la sala. Usa un solo jugador por perfil de navegador. La cuenta anónima y la partida se guardan en ese navegador. No borres sus datos durante un intercambio. Las partidas de otros dominios se pueden exportar e importar después de resolver las transferencias pendientes en el servidor original.

El anfitrión procesa las acciones de combate. Juega con amigos de confianza. Los datos del equipo y el dinero se guardan localmente y no tienen validación externa. Las confirmaciones de los intercambios se mantienen en pokevolve/deals, con acceso limitado a los participantes y al anfitrión. Las salas temporales están en pokevolve/rooms. Cada jugador escribe su posición y sus órdenes. Quien conoce el código puede entrar si quedan plazas. El uso está sujeto a las cuotas de Spark.

Para usar el servidor local anterior deja databaseURL vacía en firebase-config.js y consulta SERVIDOR.md.
