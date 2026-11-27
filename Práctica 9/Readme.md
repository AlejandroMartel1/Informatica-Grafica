· Autor: [Alejandro José Martel Torres](https://github.com/AlejandroMartel1)     - Acceso directo al proyecto: [CodeSandbox](https://codesandbox.io/p/sandbox/practica-9-xz6hgh)  - Demo del proyecto:  [youtube](https://www.youtube.com/watch?v=ip7XIEp4XbM).

# Laberinto con física

En esta práctica se recrea con *three.js* el laberinto de la cuarta práctica, ahora con un motor de física y animaciones. Tiene como protagonista un explorador que recorre el laberinto al atardecer para recoger seis gemas y llegar a un portal que le permite. Por el camino puede empujar cubos para subir a los setos, estos cubos los había planteado en una práctica previa como bloques inamovibles, también puede usar una plataforma como ascensor y tiene que esquivar una roca gigante que rueda por el pasillo, esta se encuentra tras la plataforma flotante. La física del jugador, los cubos, el ascensor y la roca se resuelve con *ammo.js*, y la presentación, las gemas, el portal y el final se animan con *tween.js*.

<table align="center">
  <tr>
    <td align="center">
      <img src="images/intro.png" height="290">
      <br>
      <em>Figura 1. Sobrevuelo inicial del laberinto al atardecer.</em>
    </td>
    <td align="center">
      <img src="images/explorador.png" height="290">
      <br>
      <em>Figura 2. El explorador recorriendo el laberinto en tercera persona.</em>
    </td>
  </tr>
</table>


## Inspiración

Se parte del laberinto de la cuarta práctica, que ya tomaba como referencia los laberintos de setos de *Tomb Raider*. Esta vez he querido llevar el proyecto lo más lejos posible, ya que era una idea que me encantó para desarrollar en el primer bloque y he esperado poder aprender cosas nuevas para poder aplicarlas, dándole vida al laberinto monolítico que había planteado. 

<table align="center">
  <tr>
    <td align="center">
      <img src="images/laberintop4.png" height="290">
      <br>
      <em>Figura 3. Laberinto de la práctica 4.</em>
    </td>
    <td align="center">
      <img src="images/laberintop5.png" height="290">
      <br>
      <em>Figura 4. Laberinto de la práctica 5, cuenta con sombra.</em>
    </td>
  </tr>
</table>

Este laberinto tenía como referencia tal y como se nombró previamente los laberintos con setos de *Tomb Raider*, continuando con esa inspiración he añadido momentos icónicos del juego al laberinto, tales como la bola rodante que persiguió a *Tomb Raide*r en varias ocasiones a lo largo del juego. 


<table align="center">
  <tr>
    <td align="center">
      <img src="images/tomb_raider_ball.gif" height="290">
      <br>
      <em>Figura 5. Bola rodante que persigue a Tomb Raider.</em>
    </td>
    <td align="center">
      <img src="images/bola-laberinto.gif" height="290">
      <br>
      <em>Figura 6. Bola que aparece al pisar la trampa.</em>
    </td>
  </tr>
</table>


En cuanto a la ambientación, quise renovar por completo la escena de la cuarta y la quinta prácticas. Esta vez nos alejamos de la estética de *Tomb Raider*: al tratarse de un juego de los primeros años del 3D, sus texturas y escenarios eran bastante sobrios. Como toque canario, el laberinto está rodeado de pinos y lo preside una gran montaña en honor al Teide. El resultado mezcla un entorno natural inspirado en el Parque Nacional del Teide con el estilo colorido de *Animal Crossing*.

<table align="center">
  <tr>
    <td align="center">
      <img src="images/laracrof_maze.jpg" height="290">
      <br>
      <em>Figura 7. Estilo gráfico de Tomb Raider.</em>
    </td>
    <td align="center">
      <img src="images/animal_crossing_maze.jpg" height="290">
      <br>
      <em>Figura 8. Escena colorida propia de Animal Crossing.</em>
    </td>
  </tr>
</table>

Por último, cabe destacar que en la cuarta práctica la gravedad y las colisiones se programaron a mano. En esta práctica, el objetivo era comprobar qué cambia cuando esa parte la resuelve un motor de física, y aprovecharlo para añadir elementos que serían difíciles de programar sin él: cubos que se pueden empujar, plataformas móviles, objetos que ruedan y el derrumbe final del laberinto.


## El mapa

El laberinto conserva el mapa de texto de 15 × 15 casillas de la cuarta práctica (la constante `MAP`), con el mismo tamaño de casilla (`CELL_SIZE = 2`) y las mismas alturas:

<div align="center">

| Carácter | Significado | Altura | En esta práctica |
|:---:|---|:---:|---|
| `#` | Seto | 2,5 | Cuerpo físico estático |
| `o` | Cubo azul | 1 | Cuerpo físico dinámico: se puede empujar |
| `.` | Casilla libre | 0 | Camino de tierra |

</div>

Sobre el mapa se definen además las casillas especiales: el inicio, el portal de salida, el ascensor, la losa que activa la roca, las seis gemas y los ocho faroles.


## Decisiones de desarrollo

### Ambientación: el atardecer

La escena se ilumina como al final de la tarde, con el sol bajo para conseguir sombras largas:

<div align="center">

| Luz | Parámetros | Función |
|---|---|---|
| `HemisphereLight` | cielo violáceo y suelo marrón, intensidad 0,8 | Luz ambiente con un color distinto desde arriba y desde abajo |
| `DirectionalLight` | anaranjada, intensidad 1,5, con sombras | El sol de atardecer: proyecta las sombras largas de setos y pinos |
| `PointLight` (×6) | cálidas, alcance de 6 a 7 | Faroles del camino, farol del explorador y portal de salida |

</div>

Las sombras se activan en el renderizador (`PCFSoftShadowMap`) con un mapa de 2048 × 2048 y un pequeño `bias = −0,0006`, como ya ajustamos en el sistema solar para evitar las rayas en las superficies. Solo la mitad de los faroles tienen luz propia, porque cada luz puntual tiene un coste en todos los materiales de la escena. Los demás se ven encendidos gracias a un halo.

**Cielo.** Es una esfera enorme con un `ShaderMaterial`, como en la práctica de *shaders*. El color pasa del naranja del horizonte al violeta y al azul oscuro del cenit, y se añade el disco del sol y su resplandor según el ángulo con la dirección del sol (`DIR_SOL`):

<div align="center">
<table><tr><td>
<pre>
s     = max(dirección · dirección_sol, 0)
color += disco · s<sup>300</sup> + resplandor · s<sup>8</sup>
</pre>
</td></tr></table>
</div>

**Niebla.** Una `Fog` del color del horizonte funde los objetos lejanos con el cielo, de forma que las montañas parecen estar a mucha distancia.

**Halos y luciérnagas.** Gemas, faroles y portal llevan un `Sprite` con una textura circular de degradado creada con un `canvas` y mezcla aditiva (`AdditiveBlending`), que suma su color a lo que hay detrás y simula el resplandor de una luz. Sobre el laberinto flotan 160 luciérnagas: un objeto `Points` con la misma textura, cuyas posiciones oscilan con senos y cosenos en cada frame.

### Texturas  

Ninguna textura se carga de un archivo: todas se generan con un `canvas` en la función `TexturaCanvas`, que pinta un color base con miles de manchas aleatorias de varios tonos. Así se obtienen las hojas de los setos, el césped, la tierra del camino y la piedra de la roca. Además de dar un aspecto natural, evita subir imágenes al proyecto, que en CodeSandbox tiene un límite de almacenamiento.

### Paisaje

Para que el laberinto no parezca un tablero en un prado vacío, se ha rodeado de paisaje:

- **Pinos:** 260 árboles colocados al azar alrededor del laberinto. Como todos usan la misma geometría, se dibujan con dos `InstancedMesh` (una para los troncos y otra para las copas), que pintan cientos de copias en una sola llamada de dibujo. Cada copia se coloca con una matriz (`Matrix4.compose`) con su posición y escala.
- **Flores:** diez por seto, en lo alto y en los laterales, también con `InstancedMesh` (una malla por color).
- **Montañas:** 22 conos de pocas caras con `flatShading`, repartidos en círculo en el horizonte.
- **El Teide:** un cono con su pico, situado en la dirección del sol para que se recorte contra el atardecer.
- **Nubes:** grupos de esferas aplastadas que giran muy lentamente alrededor de la escena.

### Mundo físico

Como en el ejemplo `script_45_ammo.js` de clase, junto al universo gráfico se crea un universo físico (`btDiscreteDynamicsWorld`) con la gravedad de la cuarta práctica. La función `CreaCuerpo` asocia a cada malla un cuerpo rígido con su forma, masa y rozamiento. En cada frame se avanza la simulación (`stepSimulation`) y se copia la posición y la orientación de cada cuerpo dinámico a su malla.

<div align="center">

| Elemento | Forma física | Masa | Comportamiento |
|---|---|:---:|---|
| Suelo | `btBoxShape` | 0 | Estático |
| Setos | `btBoxShape` 2 × 2,5 × 2 | 0 | Estáticos (hasta el final) |
| Cubos azules | `btBoxShape` 1,8 × 1 × 1,8 | 3 | Dinámicos: se empujan |
| Jugador | `btCapsuleShape` | 2 | Dinámico, sin rotación |
| Ascensor | `btBoxShape` | 0 | Cinemático: lo mueve *tween.js* |
| Roca | `btSphereShape` de radio 0,85 | 40 | Dinámica: rueda |

</div>

### El jugador: de la física a mano al motor de física

El jugador es una cápsula de radio 0,3 y 1,6 de alto (`btCapsuleShape`), una forma que no se engancha en las esquinas de los setos. Con `setAngularFactor(0, 0, 0)` se impide que gire o se tumbe al chocar, y con `setActivationState(4)` se evita que el motor lo "duerma" cuando está quieto.

El movimiento conserva los controles y la idea de la cuarta práctica: la dirección de la vista es un único ángulo, `ori`, del que se obtienen los vectores hacia delante y hacia la derecha. En cada frame se fija la **velocidad horizontal** del cuerpo según las teclas pulsadas y se conserva la **vertical**, que es la que controla la gravedad. Para saltar, se lanza un rayo corto hacia abajo desde la base de la cápsula (`rayTest` con `ClosestRayResultCallback`) y, si toca algo, se da al cuerpo la velocidad vertical del salto.

Se mantienen la gravedad (14,6) y la velocidad de salto (7,5) de la cuarta práctica, de modo que la altura máxima del salto sigue siendo la misma:

<div align="center">
<table><tr><td>
<pre>
h = JUMP_SPEED² / (2 · GRAVITY) = 7,5² / (2 · 14,6) ≈ 1,93
</pre>
</td></tr></table>
</div>

Así, desde el suelo se puede subir a un cubo (altura 1), y desde un cubo, a lo alto de un seto (1 + 1,93 > 2,5). La comparación con la cuarta práctica es la siguiente:

<div align="center">

| Aspecto | Práctica 4 (a mano) | Esta práctica (*ammo.js*) |
|---|---|---|
| Gravedad | Integración en cada frame (`vy -= GRAVITY · dt`) | La aplica el motor |
| Colisiones | `cellHeight`, `maxHeightUnder` y `tryMove` por casillas | Contacto entre cuerpos rígidos |
| ¿En el suelo? | Altura de los pies frente a la de la casilla | Rayo corto hacia abajo (`rayTest`) |
| Cubos azules | Bloques fijos | Cuerpos dinámicos que se pueden empujar |

</div>

La principal ventaja es que el motor resuelve los casos que a mano costaba ajustar, como deslizarse por las paredes, aterrizar sobre los cubos o empujar objetos, y permite añadir elementos nuevos sin programar colisiones específicas para cada uno.

### El personaje y la cámara

El jugador se ve como un pequeño explorador construido con geometrías básicas: cuerpo, cabeza, sombrero, ojos, mochila y un farol en la mano con su propia luz puntual, que ilumina a su alrededor. Sigue al cuerpo físico, mira hacia donde camina y se balancea al andar, con una oscilación que depende de la velocidad.

La cámara se sitúa en **tercera persona**, detrás del explorador y por encima de los setos, de forma que se ve el laberinto alrededor y no solo las paredes. Para que no se mueva a saltos, en cada frame se acerca solo una parte del camino hacia su posición ideal con `lerp`:

<div align="center">
<table><tr><td>
<pre>
posición_ideal = jugador − 4,6 · adelante + (0; 3,1; 0)
cámara         = cámara + 0,12 · (posición_ideal − cámara)
</pre>
</td></tr></table>
</div>

La vista se gira con las flechas, como en la cuarta práctica, o arrastrando el ratón.

### Gemas y portal (tween.js)

Las seis gemas giran y flotan arriba y abajo sin parar, con un *tween* con `yoyo(true)` y `repeat(Infinity)`. Al recogerlas, otro *tween* las hace subir, girar y encogerse hasta desaparecer, con un *easing* `Back.In`. Dos de ellas están sobre los setos: una se alcanza subiendo a un cubo azul y la otra con el ascensor.

Las animaciones permanentes de la escena (gemas y ascensor) van en su propio grupo, `TWEEN.Group`. Así, al saltar la introducción con `TWEEN.removeAll()`, se cancelan solo los *tweens* de la presentación y no los de la escena.

Cuando se recogen todas las gemas, el portal de la salida se enciende de forma progresiva: aumentan el brillo del aro, la intensidad de su luz y el tamaño de su halo.

### El ascensor

Es una plataforma que sube y baja sin parar entre el suelo y lo alto de un seto. El movimiento lo produce un *tween* sobre la posición de la malla, pero la plataforma también es un **cuerpo cinemático** de *ammo.js* (`setCollisionFlags` con el valor 2). Un cuerpo cinemático no lo mueve la física, sino el programa, pero sí empuja a los cuerpos dinámicos que toca. En cada frame se copia la posición de la malla a su cuerpo físico, y así el ascensor transporta al explorador.

### La roca rodante

En el pasillo final hay una losa de piedra. Al pisarla, la losa se hunde, aparece una roca gigante sobre el fondo del pasillo y cae rodando hacia el jugador:

- La roca es una esfera física de masa 40, con una velocidad inicial hacia el jugador. El rodamiento y los choques los resuelve el motor.
- Al caer, la cámara **tiembla**: se suma un pequeño desplazamiento aleatorio cuya intensidad un *tween* reduce poco a poco hasta cero.
- Si la roca alcanza al jugador, este sale despedido y pierde el control durante 0,9 segundos. Para esquivarla hay que correr a un hueco lateral del pasillo.
- Pasados nueve segundos, la roca se encoge y se elimina del mundo físico (`removeRigidBody`) para que no bloquee el camino.

### Presentación y final

**Presentación.** Una secuencia de *tweens* encadenados con `chain` sobrevuela el laberinto con el Teide y el sol al fondo, mientras aparecen el título y el nombre del autor, y termina bajando hasta la posición de la cámara del jugador. La variable `mezcla` pasa de 0 a 1 para fundir la cámara de la animación con la del jugador. La introducción se puede saltar con Enter.

**Final.** Al entrar en el portal, la cámara sube a una vista aérea y el laberinto se derrumba: cada seto se elimina del mundo físico y se vuelve a crear como cuerpo dinámico, con un impulso hacia fuera y hacia arriba (`applyCentralImpulse`) y un giro aleatorio (`setAngularVelocity`). Los setos salen despedidos y caen sobre el césped.

<br>
<table align="center">
  <tr>
    <td align="center">
      <img src="images/final.png" height="360" >
      <br>
      <em>Figura 9. Derrumbe del laberinto tras cruzar el portal.</em>
    </td>
  </tr>
</table>

### Controles

<div align="center">

| Tecla | Acción |
|---|---|
| `W` / `S` | Avanzar / retroceder |
| `A` / `D` | Desplazamiento lateral |
| `←` / `→` o arrastrar con el ratón | Girar la vista |
| `Espacio` | Saltar |
| `Enter` | Saltar la introducción |

</div>




## Fuentes de referencia o consulta

- Guion de la asignatura y ejemplo de la sesión (`script_45_ammo.js`)
- Práctica 4 de la asignatura: laberinto 3D
- Claude ha colaborado a explicarme como realizar la introducción de escenario inicial, inspiración que me generaron los trabajos de los compañeros en el concurso. Asimismo, me ha ayudado a aclarar cuestiones conceptuales de la aplicación de conceptos físicos y a explicar ciertas cuestiones en el Readme.

- Documentación de *three.js*:
  - [InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html) y [Matrix4](https://threejs.org/docs/pages/Matrix4.html)
  - [HemisphereLight](https://threejs.org/docs/pages/HemisphereLight.html) y [Fog](https://threejs.org/docs/pages/Fog.html)
  - [LightShadow](https://threejs.org/docs/pages/LightShadow.html), para el mapa de sombras y el `bias`
  - [Sprite](https://threejs.org/docs/pages/Sprite.html) y [Points](https://threejs.org/docs/pages/Points.html)
  - [ShaderMaterial](https://threejs.org/docs/pages/ShaderMaterial.html)
  - [Física en *three.js*](https://threejs.org/manual/en/physics.html) y [ejemplos de física con *ammo.js*](https://threejs.org/examples/?q=ammo)

- Paleta de colores:

  - [Círculo cromático de HTML Color Codes](https://htmlcolorcodes.com/es/circulo-cromatico/), para elegir los colores y obtener sus códigos hexadecimales
  - [Color management](https://threejs.org/manual/en/color-management.html) (manual de *three.js*), sobre cómo interpreta *three.js* los colores hexadecimales

- Motor de física:
  - [ammo.js](https://github.com/kripken/ammo.js/) y [ammojs-typed](https://github.com/ITJesse/ammojs-typed), el paquete que se usa en el proyecto
  - [Documentación de Bullet Physics](https://pybullet.org/Bullet/BulletFull/), el motor del que *ammo.js* es una adaptación: cuerpos rígidos, cuerpos cinemáticos y `rayTest`
  - [Intro to JavaScript 3D Physics using Ammo.js and Three.js](https://medium.com/@bluemagnificent/intro-to-javascript-3d-physics-using-ammo-js-and-three-js-dd48df81f591) y [Collision Detection in JavaScript 3D Physics using Ammo.js and Three.js](https://medium.com/@bluemagnificent/collision-detection-in-javascript-3d-physics-using-ammo-js-and-three-js-31a5569291ef), de Blue Magnificent
  - Glenn Fiedler, *Gaffer On Games*: [Integration Basics](https://gafferongames.com/post/integration_basics/) y [Fix Your Timestep!](https://gafferongames.com/post/fix_your_timestep/), sobre la integración del movimiento y el paso de la simulación


- Texturas y *shaders*:
  - [createRadialGradient](https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/createRadialGradient) (MDN), para la textura de los halos
  - [The Book of Shaders: funciones de forma](https://thebookofshaders.com/05/?lan=es), para el disco y el resplandor del sol con potencias

