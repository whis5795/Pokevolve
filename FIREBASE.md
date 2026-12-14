# Pokevolve en Firebase Spark

La configuración web de pokevolve-80ebb está en firebase-config.js. Puedes conservar el alojamiento web actual.

1. En Firebase Console selecciona el proyecto pokevolve-80ebb. En Authentication, abre Método de acceso y habilita Anónimo. Guarda el cambio.
2. En Realtime Database selecciona la base de pokevolve-80ebb. Abre Reglas y publica el contenido de database.rules.json. Si ya tienes otras aplicaciones en esa base, conserva sus reglas y combina la rama pokevolve. Comprueba que la raíz no conceda permisos públicos. Los permisos más amplios de un antecesor tienen prioridad.
3. Publica los archivos web de la versión 72 en el mismo dominio que usabas antes. Con la página abierta en dos dispositivos, entra en el valle y pulsa Multijugador. Crea la sala en uno y escribe el código en el otro.

## Comprobación de la v71

En dos perfiles distintos, crea una sala, entra con el código y comprueba que ambos muestran 2/6. Prueba una señal de ayuda y una ruta de dos paradas en Expedición. Activa el nivel 50 en un duelo y verifica los niveles originales al volver. Por último, sal de la sala como anfitrión y comprueba que el otro jugador conserva el código.

Un invitado puede recuperar su combate tras un corte breve si vuelve con la misma identidad en menos de 25 segundos, su plaza sigue disponible y el turno todavía no ha terminado. Si cambia el anfitrión se pueden perder el combate y la ruta activa. No se reenvían automáticamente confirmaciones de intercambio ni órdenes de combate después de cambiar de sesión.

## Durante la partida

Cierra las salas antiguas antes de actualizar. Todos los participantes deben usar la misma versión. Los dibujos activos se envían por separado de la posición. Si el anfitrión se desconecta, otro jugador conectado toma su lugar y conserva el código. Los combates e invitaciones deben reiniciarse. Los intercambios confirmados por ambos jugadores se recuperan mediante los recibos. Usa un solo jugador por perfil de navegador. La cuenta anónima y la partida se guardan en ese navegador. No borres sus datos durante un intercambio. Las partidas de otros dominios se pueden exportar e importar después de resolver las transferencias pendientes en el servidor original.

El anfitrión procesa las acciones de combate. Juega con amigos de confianza. Los datos del equipo y el dinero se guardan localmente y no tienen validación externa. Las confirmaciones de los intercambios se mantienen en pokevolve/deals, con acceso limitado a los participantes y al anfitrión. Las salas temporales están en pokevolve/rooms. Cada jugador escribe su posición y sus órdenes. Quien conoce el código puede entrar si quedan plazas. El uso está sujeto a las cuotas de Spark.

La tala compartida y la sincronización de los Pokémon del mapa requieren salas Firebase. La sala parte de los árboles talados del creador. El nuevo anfitrión conserva el último estado recibido. Al salir, cada partida conserva sus propias talas.

Para usar el servidor local anterior deja databaseURL vacía en firebase-config.js y consulta SERVIDOR.md.

## Copias cifradas desde la v70

La rama nueva `pokevolve/vault70` de database.rules.json necesita publicarse en Realtime Database para habilitar las copias directas. Actualizar los archivos de GitHub Pages no modifica los permisos del servidor. Conserva las reglas de otras aplicaciones. El historial local y las carpetas sincronizadas funcionan de forma independiente.

Cada ranura vinculada guarda una clave aleatoria de 256 bits en ese perfil. La dirección de la copia es el SHA-256 de la clave. El navegador cifra la partida con AES-GCM y un vector nuevo en cada escritura. Firebase almacena texto cifrado y número de revisión. Conocer la dirección permite leer el texto cifrado y reemplazarlo con una revisión posterior si se tiene sesión anónima. Mantén privados tanto la clave como la dirección. La clave viaja entre tus dispositivos solo si tú la copias. Desvincular un dispositivo elimina la asociación local y conserva la copia remota.

Selecciona una única partida por clave. Guarda la clave antes de cambiar de dispositivo. En el otro perfil elige Partidas, Copias y nube, introduce la clave y recupera la revisión antes de jugar. La subida se programa tras un guardado y puede interrumpirse al cerrar la pestaña. Usa Sincronizar ahora y confirma la revisión antes de cambiar de equipo. Una revisión más reciente impide la sobrescritura automática. Si usas una carpeta sincronizada, espera a que el proveedor termine de copiar el archivo antes de cambiar de dispositivo. La resolución de escrituras simultáneas de archivos depende del proveedor.

## Presencia e invitaciones desde la v71

Publica también la rama `pokevolve/friends71` para las invitaciones directas. La cuenta anónima escribe su propia lista de destinatarios. Cada destinatario puede consultar únicamente su entrada en esa lista. La selección de contactos se conserva en el navegador. Se elimina la presencia al desconectar y las invitaciones caducan en tres minutos.

Para probarlo, agrega un contacto en la sala y espera a que acepte. En ambos perfiles, abre Amigos y pulsa Mostrarme en línea. Crea una sala en un perfil e invita al segundo desde la lista. Comprueba en el otro que se puede aceptar y que la presencia desaparece al pulsar Desconectar presencia. Si las reglas aún no están activas, comparte un enlace desde Ajustes o el código de sala.

El anfitrión de la sala procesa las expulsiones y bloqueos. Un cambio de anfitrión reinicia esa lista. La sala debe usarse con personas de confianza.
