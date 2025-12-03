NetGraph Pro

NetGraph Pro es una suite de visualización de topología de red y auditoría de seguridad interactiva. Diseñada para arquitectos de red y equipos de Red Team, transforma listas de reglas de firewall estáticas y escaneos de Nmap en mapas vivos, permitiendo el análisis de riesgos en tiempo real.

(Reemplaza esta imagen con una captura real de tu aplicación)

Características Principales

Visualización Multimodal

Vista de Zonas (Arquitectura): Diseño circular clásico para entender el flujo entre segmentos de red (LAN, DMZ, WAN).

Vista de Servicios (Puertos): Identifica rápidamente qué protocolos (HTTP, SSH, SQL) son los más solicitados.

Vista de Dispositivos (Ego Graph): Motor de física de partículas. Selecciona una IP específica para desplegar su "ecosistema" inmediato (conexiones entrantes/salientes y zona padre) sin ruido visual.

Auditoría de Ciberseguridad

Análisis de Riesgos en Tiempo Real: Motor heurístico que detecta configuraciones peligrosas:

CRITICAL: Protocolos de texto plano (Telnet, FTP) o reglas ANY -> ANY.

HIGH: Exposición directa de bases de datos o gestión remota a Internet.

MEDIUM: Movimiento lateral administrativo (SSH/RDP) no restringido.

Pathfinding (Movimiento Lateral): Algoritmo BFS para trazar posibles rutas de ataque entre dos nodos, saltando a través de pivotes intermedios.

Dashboard Ejecutivo: Métricas en tiempo real sobre la postura de seguridad, distribución de riesgos y "Top Talkers".

Productividad y Gestión

Magic Connect: Sistema de autocompletado inteligente. Sugiere puertos y acciones (ACCEPT/DROP) basándose en el nombre de los activos (ej: si conectas a "DB", sugiere puerto 3306).

Persistencia Real: Integración con la File System Access API. Abre y edita archivos JSON directamente en tu disco duro (Ctrl+S funciona de verdad).

Importación de Escaneos: Sube archivos .xml de Nmap para visualizar descubrimientos reales en lugar de teóricos.

Instalación y Desarrollo

Este proyecto utiliza una arquitectura híbrida React + Vite + Electron.

Prerrequisitos

Node.js (v18 o superior)

npm

1. Clonar e Instalar

git clone [https://github.com/tu-usuario/netgraph-pro.git](https://github.com/tu-usuario/netgraph-pro.git)
cd netgraph-pro
npm install


2. Modo Desarrollo (Hot Reload)

Este comando levanta simultáneamente el servidor web (Vite) y la ventana de escritorio (Electron).

npm run electron:dev


3. Compilar para Producción (.exe)

Genera el instalador de Windows y el ejecutable portable.

npm run electron:build


Los archivos resultantes estarán en la carpeta /release.

Guía de Uso Rápida

1. Modos de Vista

Usa los botones superiores para cambiar la perspectiva:

Zonas: Visión macro.

IPs: Visión micro. Nota: Al entrar aquí la pantalla estará negra. Haz clic en una IP de la barra lateral izquierda para enfocarla.

Services: Visión centrada en protocolos.

2. Herramientas de Seguridad

AUDIT: Activa el "Modo Depredador". Todo se oscurece y solo los riesgos brillan (Rojo/Naranja). Usa los filtros para ver solo "Critical".

PATH: Selecciona un nodo origen y luego un destino. Si existe un camino posible, se iluminará en azul neón.

3. Creación de Reglas

Manual: Botón +.

Mágica: Botón CONNECT. Haz clic en Origen -> Destino. El sistema rellenará el formulario por ti.

4. Navegación

Zoom: Rueda del ratón.

Pan (Moverse): Clic y arrastrar en el fondo vacío.

Mover Nodos: Clic y arrastrar sobre un nodo.

Estructura del Proyecto

/src/components: Componentes de UI (Gráfico SVG, Paneles, Modales).

/src/hooks: Lógica matemática compleja (useGraphCalculations contiene el motor de física y topología).

/src/utils:

graphHelpers.ts: Motor de análisis de riesgos y algoritmos de grafos.

importParsers.ts: Traductores de Nmap/CSV a JSON interno.

/electron: Configuración del contenedor de escritorio.

Contribución

Haz un Fork del proyecto.

Crea una rama (git checkout -b feature/AmazingFeature).

Commit a tus cambios (git commit -m 'Add some AmazingFeature').

Push a la rama (git push origin feature/AmazingFeature).

Abre un Pull Request.

NetGraph Pro - Desarrollado con dedicación y mucho café.
