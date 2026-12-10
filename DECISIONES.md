# Roma Aeterna · Decisiones del Lote 1

## Ciudad y progreso

| Decisión | Aplicación |
| --- | --- |
| Niveles | El catálogo admite 25 niveles y cubre los niveles 1–10 solicitados en el lote. Se conserva el techo del diseño para el Foro y el resto de edificios. Los límites de copias se redondean hacia abajo y cuentan las construcciones en curso. |
| Requisitos del Foro | Para llegar al nivel 2 se requieren una Casa y una Granja de nivel 1. Para los niveles 3–9 se requieren la Granja y la Muralla al nivel previo. A partir del 10 se requieren la Muralla y la Cantera al nivel previo. La Cantera cubre el requisito que el diseño ejemplifica con la Caserna, prevista para la fase militar. El nivel 2 exige 350 habitantes, dentro del aforo inicial de 360. Los siguientes niveles suman 90 habitantes por nivel. |
| Obras y derribos | El coste se redondea por recurso en cada nivel. Derribar recupera la mitad del coste acumulado de construcción y mejoras, hasta el límite de almacenamiento. El Foro está protegido. Las obras en curso reservan su parcela e impiden trasladar o derribar el edificio mientras terminan. |
| Modelos | Cada edificio tiene tres estilos seleccionables y detalles por tramo de nivel, con cambios en 9 y 17. La construcción nueva muestra un replanteo provisional hasta finalizar. |
| Barrios | Se abre la cuadrícula del siguiente barrio al alcanzar su umbral. El primer barrio nuevo es el Foro Romano, a 350 habitantes. Ostia tiene un emplazamiento propio en el terreno y su conexión marítima llegará con el sistema de mapa y comercio. Los umbrales, el tamaño y las posiciones se ajustan en los datos. |
| Cámara y rendimiento | Se usan geometrías low-poly, vegetación instanciada, sombras de contacto y renderizado cuando cambia la escena, la cámara o el tamaño de pantalla. Se puede jugar con el plano de solares si el navegador carece de WebGL. El presupuesto de 60 fps se comprobará en un móvil físico representativo. |

## Simulación y guardado

- Las cinco reservas base son trigo, madera, piedra, hierro y denarios. El hierro empieza en cero y la producción minera llega en un lote posterior. El Foro amplía las capacidades generales y el Granero amplía la reserva de trigo.
- Los costes usan la curva del diseño y el rendimiento crece linealmente con el nivel. Los rendimientos base, los puestos de trabajo, el consumo, las tasas de mantenimiento y los límites de almacén se han parametrizado para ajustar el equilibrio tras jugar.
- La alimentación compara producción, consumo y reservas. El excedente anual permite crecer si queda vivienda. La reserva puede evitar hambre durante un déficit de producción y la demanda sin cubrir reduce habitantes. Se conserva la población existente tras derribar vivienda y el hacinamiento penaliza la felicidad.
- La cobertura de trabajadores aplica un factor común a todos los edificios productores. La felicidad agregada pondera la plebe al 90 % y los patricios al 10 %. Los patricios sienten la mitad del efecto de los impuestos y la plebe determina el riesgo de revuelta. El tramo abusivo pierde parte de la recaudación por corrupción.
- Una revuelta pierde la producción material del año y pausa los turnos hasta decidir. Negociar consume denarios y reprimir consume guerreros e impone una penalización temporal. Si las tres vías quedan fuera de alcance, se puede negociar entregando los denarios disponibles. Conceder una ley usa influencia, cuya obtención pertenece al sistema del Senado. Se conservan las tropas iniciales para el cálculo de trabajadores y mantenimiento.
- El avance rápido detecta transiciones a cero o a almacén lleno. Un recurso que ya empieza en cero o un depósito que sigue lleno permite avanzar. El motor y el diario reconocen también las señales de investigación, ejército enemigo, Senado, eventos con decisión, ciudades sometidas y héroes. Sus subsistemas generadores se conectarán en los lotes previstos.
- Cada partida tiene una semilla guardada. El motor avanza su secuencia determinista al resolver un año. El estado incluye las obras, el diario, los desbloqueos y las decisiones pendientes. El JSON exportado lleva número de versión y admite migraciones. Se usa IndexedDB con reserva en localStorage y se informa cuando el navegador solo permite conservar la partida durante la sesión.
- El calendario pasa de 1 a. C. a 1 d. C. y detecta los hitos de época. El lote comparte la arquitectura de la Monarquía a lo largo de la simulación. La presentación de cada época y el reparto de gobernantes se incorporarán con su contenido.

## Entrega

El repositorio está preparado para compilar y publicar en GitHub Pages con base `/roma-aeterna/`. La entrega se realiza como código fuente y configuración de despliegue. Los documentos internos de diseño se mantienen fuera del repositorio público.
