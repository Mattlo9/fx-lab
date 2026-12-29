# Mini-laboratorio de Transformaciones de Funciones

## 1. Descripción del proyecto

El **Mini-laboratorio de transformaciones de funciones** es una aplicación web minimalista e interactiva orientada a estudiantes y docentes de álgebra y precálculo. Su objetivo es resolver una dificultad habitual al estudiar funciones: conectar la expresión algebraica general

$$
g(x) = a \cdot f(x - h) + k
$$

con su comportamiento geométrico en el plano cartesiano.

A diferencia de calculadoras gráficas completas con múltiples menús, esta herramienta mantiene el foco en una sola pantalla limpia: el usuario elige una función elemental ($x^2$, $|x|$, $\sqrt{x}$, $2^x$ o $\sin(x)$, con ampliación prevista a $\frac{1}{x}$ y $\log_2(x)$) y ajusta tres deslizadores ($a$, $h$ y $k$) para observar de inmediato cómo cambian la curva, la ecuación, el dominio y el rango.

## 2. Funcionalidades

### Núcleo funcional (MVP)

* **Selector de función base:** Permite alternar entre $x^2$, $|x|$, $\sqrt{x}$, $2^x$ y $\sin(x)$.

* **Controles de transformación ($a, h, k$):** Deslizadores interactivos en el panel de control para modificar:

  * $a$: estiramiento/compresión vertical y reflexión respecto al eje $X$ (cuando $a < 0$).

  * $h$: desplazamiento horizontal.

  * $k$: desplazamiento vertical.

* **Plano cartesiano comparativo:** Grafica la curva transformada $g(x)$ en trazo sólido y mantiene la función base $f(x)$ como una **curva fantasma** en línea punteada suave para facilitar la comparación visual.

* **Puntos ancla y asíntotas:**

  * Marca el punto clave de cada función: vértice $(h, k)$ en $x^2$ y $|x|$, punto inicial $(h, k)$ en $\sqrt{x}$, punto $(h, a + k)$ en $2^x$ y punto medio $(h, k)$ en $\sin(x)$.

  * Dibuja la asíntota horizontal punteada $y = k$ para $2^x$ (siempre que $a \neq 0$).

* **Ecuación viva inteligente:** Renderiza la fórmula actualizada con notación matemática limpia, evitando expresiones redundantes como `1(x - -2)^2 + 0` y mostrando en su lugar $(x + 2)^2$.

* **Panel de dominio y rango en tiempo real:** Calcula y muestra la notación de intervalos actualizada, contemplando cambios de signo y casos límite como $a = 0$.

* **Botón de reinicio:** Restablece rápidamente los parámetros a su estado neutro ($a = 1$, $h = 0$, $k = 0$).

### Funcionalidades de alto impacto y bajo costo (V1.5)

* **Código de colores sincronizado (Ecuación ↔ Controles ↔ Gráfica):** KaTeX en `st.latex` soporta `\color`. Asignar un color constante a cada parámetro —por ejemplo, rojo (`#E11D48`) para $a$, azul (`#2563EB`) para $h$ y verde (`#16A34A`) para $k$— en la fórmula:

  $$
  g(x) = {\color{#E11D48}a} \cdot f(x - {\color{#2563EB}h}) + {\color{#16A34A}k}
  $$

  y repetir esos mismos acentos en el punto ancla y en el intervalo del dominio/rango hace inmediata la conexión visual, en especial el cambio de signo en $(x - h)$.

* **Dos funciones base adicionales:**

  * $\frac{1}{x}$ (racional): introduce simultáneamente asíntota vertical ($x = h$) y horizontal ($y = k$), ideal para visualizar $(h, k)$ como el «nuevo origen».
  * $\log_2(x)$ (logarítmica): contrasta el dominio abierto $(h, \infty)$ y su asíntota vertical con el dominio cerrado $[h, \infty)$ de $\sqrt{x}$, además de conectar con su inversa $2^x$.

* **Eje $X$ en múltiplos de $\pi$ para $\sin(x)$:** Un *toggle* (o ajuste automático al seleccionar $\sin(x)$) que configure `tickvals` y `ticktext` en Plotly ($-\pi, -\frac{\pi}{2}, 0, \frac{\pi}{2}, \pi$, etc.) para evitar confundir radianes con grados al modificar $h$.

* **Mini-tabla de 3 puntos testigo (Puente Álgebra–Tabla–Gráfica):** Muestra en una fila compacta cómo se transforman 3 puntos clave de la función base paso a paso: $(x_0, y_0) \rightarrow (x_0 + h,\; a \cdot y_0 + k)$.

### Funcionalidades extra (V2 / Modo Aula)

* **Interpretación en lenguaje natural:** Genera una frase dinámica que resume las transformaciones activas (por ejemplo: *"Reflejada verticalmente, desplazada 2 unidades a la derecha y 1 hacia arriba"*).

* **Capas de construcción paso a paso (`"Ver pasos intermedios"`):** Casilla para activar trazos tenues intermedios —$f(x) \rightarrow f(x - h) \rightarrow a \cdot f(x - h) \rightarrow a \cdot f(x - h) + k$— y/o un vector flecha desde el punto ancla original hasta el nuevo, evitando el error frecuente de trasladar verticalmente antes de escalar o reflejar.

* **Parámetro horizontal $b$ bajo interruptor `"Modo avanzado"`:** Oculto por defecto para preservar el minimalismo del MVP; al activarlo habilita $g(x) = a \cdot f(b(x - h)) + k$, cubriendo estiramiento/compresión horizontal, cambio de periodo en $\sin(b(x - h))$ y reflexión respecto al eje $Y$ (por ejemplo, $\sqrt{-(x - h)}$, cuyo dominio pasa a $(-\infty, h]$).

* **Modo desafío por niveles y con pistas:** Muestra una curva objetivo en gris y reta al usuario a encontrar los parámetros que la reproduzcan en 3 niveles (*1: solo traslaciones $h, k$*, *2: escala y reflexión $a$*, *3: combinado*), con un botón de pista conceptual (por ejemplo: *"Observa primero la asíntota horizontal para deducir $k$"*).

* **Exportación lista para exámenes y diapositivas:** Configura `toImageButtonOptions` con `scale: 3` en `st.plotly_chart(..., config=...)` para descargar gráficas en alta resolución con un clic.

* **Estados compartibles por URL:** Uso de `st.query_params` en Streamlit para guardar y compartir configuraciones exactas mediante un enlace (`?fn=sqrt&a=-1&h=2&k=3`).

* **Evolución opcional (si se requiere arrastre táctil a 60 fps):** Al mantener `src/math_models.py` y las pruebas desacopladas de la interfaz, el núcleo puede migrarse en el futuro a **Plotly Dash** (`clientside_callback` + `relayoutData`) o complementarse con un **Streamlit Custom Component** para arrastrar el vértice $(h, k)$ directamente sobre el plano.

## 3. Modelo matemático y casos límite

El corazón del proyecto es manejar con precisión las transformaciones de $g(x) = a \cdot f(x - h) + k$, especialmente cuando $a$ cambia de signo o se anula:

| Función base $f(x)$ | Dominio | Rango ($a > 0$) | Rango ($a < 0$) | Caso límite ($a = 0$) | Punto ancla / asíntotas ($a \neq 0$) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| $x^2$ *(MVP)* | $(-\infty, \infty)$ | $[k, \infty)$ | $(-\infty, k]$ | $\{k\}$ | Vértice $(h, k)$ |
| $|x|$ *(MVP)* | $(-\infty, \infty)$ | $[k, \infty)$ | $(-\infty, k]$ | $\{k\}$ | Vértice $(h, k)$ |
| $\sqrt{x}$ *(MVP)* | $[h, \infty)$ | $[k, \infty)$ | $(-\infty, k]$ | $\{k\}$ (dominio $[h, \infty)$) | Inicio $(h, k)$ |
| $2^x$ *(MVP)* | $(-\infty, \infty)$ | $(k, \infty)$ | $(-\infty, k)$ | $\{k\}$ (desaparece la asíntota) | Punto $(h, a + k)$; asíntota $y = k$ |
| $\sin(x)$ *(MVP)* | $(-\infty, \infty)$ | $[k - |a|, k + |a|]$ | $[k - |a|, k + |a|]$ | $\{k\}$ | Punto medio $(h, k)$ |
| $\frac{1}{x}$ *(V1.5)* | $(-\infty, h) \cup (h, \infty)$ | $(-\infty, k) \cup (k, \infty)$ | $(-\infty, k) \cup (k, \infty)$ | $\{k\}$ (dominio $x \neq h$, hueco en $(h, k)$, sin asíntotas) | Centro $(h, k)$; asíntotas $x = h$ y $y = k$ |
| $\log_2(x)$ *(V1.5)* | $(h, \infty)$ | $(-\infty, \infty)$ | $(-\infty, \infty)$ | $\{k\}$ (dominio $(h, \infty)$, extremo abierto en $(h, k)$, sin asíntota) | Punto $(h + 1, k)$; asíntota $x = h$ |

## 4. Stack tecnológico (Python)

| Propósito | Herramienta | Justificación en el proyecto |
| :--- | :--- | :--- |
| **Interfaz (selector y deslizadores)** | **Streamlit** | Permite construir una app web minimalista en Python puro, con layout de columnas, estado reactivo (`st.session_state`) y re-renderizado parcial mediante `@st.fragment`. |
| **Cálculo de los puntos** | **NumPy** | Evaluación vectorizada de arreglos de puntos $x$ y manejo limpio de valores fuera de dominio mediante `np.nan` (ideal para $\sqrt{x - h}$). |
| **Gráfica** | **Plotly** | Gráficos interactivos con zoom, cuadrícula fija, *hover* con coordenadas exactas y soporte nativo para múltiples capas (curva base, transformada, asíntotas y puntos ancla). |
| **Fórmula en pantalla** | **`st.latex`** | Incluido en Streamlit; renderiza ecuaciones, dominio y rango con tipografía matemática profesional basada en KaTeX. |
| **Pruebas** | **pytest** | Permite validar automáticamente la lógica matemática pura (evaluación, formateo de ecuaciones y tabla de dominio/rango) sin depender de la interfaz. |
| **Entorno y paquetes** | **uv** | Gestor moderno y ultrarrápido para crear el entorno virtual, fijar dependencias (`pyproject.toml` / `uv.lock`) y ejecutar comandos. |
| **Publicación** | **Streamlit Community Cloud** | Despliegue gratuito y directo desde un repositorio de GitHub para compartir la app públicamente. |

## 5. Arquitectura y estructura de carpetas

Para mantener el código limpio y fácil de probar con `pytest`, conviene separar completamente la lógica matemática de la interfaz de Streamlit:

```text
mini-lab-funciones/
├── pyproject.toml          # Configuración del proyecto y dependencias (uv)
├── uv.lock                 # Archivo de bloqueo de versiones
├── app.py                  # Punto de entrada de Streamlit (interfaz y @st.fragment)
├── src/
│   ├── __init__.py
│   ├── math_models.py      # Definición de funciones base, dominio, rango, puntos ancla y puntos testigo
│   ├── formatters.py       # Generador de cadenas LaTeX limpias (con soporte opcional de \color)
│   └── plotting.py         # Construcción de la figura de Plotly (ejes, curvas, asíntotas y exportación)
└── tests/
    ├── test_math_models.py # Pruebas de evaluación, dominio, rango (incl. a = 0 y restricciones)
    └── test_formatters.py  # Pruebas de formato limpio LaTeX (incl. 2^x con a = -1 y |a| ≠ 1)
```

### Notas técnicas clave y detalles sutiles ("gotchas")

1. **Aislamiento reactivo con `@st.fragment`:** Encapsula los deslizadores ($a, h, k$), la fórmula en `st.latex` y la gráfica dentro de una función decorada con `@st.fragment`. Al mover un control, Streamlit solo re-ejecutará ese bloque sin recargar el resto de la página (cabecera, selector general o explicaciones).
2. **Estabilidad visual con `key` fija y `uirevision` reiniciable:** Pasa siempre una `key` constante a `st.plotly_chart(..., key="grafica_principal")` para evitar que el componente se desmonte en cada actualización. En lugar de una cadena estática, guarda un contador `reset_id` en `st.session_state`, increméntalo al pulsar **Reiniciar** y pasa `uirevision=str(st.session_state.reset_id)` al layout de Plotly: así se evita el parpadeo al mover deslizadores y, al reiniciar, se restaura también el encuadre `[-10, 10]` si el usuario hizo zoom o desplazó el plano.
3. **Muestreo ligero y margen para paneo:** Evalúa entre 250 y 400 puntos con NumPy sobre un rango ligeramente mayor que la ventana visible (por ejemplo, `[-15, 15]` con ~400 puntos). Es visualmente idéntico para funciones suaves de precálculo, reduce el tamaño del JSON enviado al navegador y evita que la curva se corte si el usuario desplaza ligeramente el plano.
4. **Rango fijo de ejes en Plotly:** Configura `xaxis=dict(range=[-10, 10])` y `yaxis=dict(range=[-10, 10])` con `scaleanchor="x"` para que el plano no cambie de escala automáticamente al mover los deslizadores; de lo contrario, el usuario perderá la percepción visual del desplazamiento y estiramiento.
5. **Insertar `h` en el dominio de *todas* las funciones:** Al crear el arreglo `x` con `np.linspace(...)`, inserta explícitamente el valor `h` y ordénalo (`np.sort(np.append(x, h))`). Esto no solo logra que $\sqrt{x - h}$ arranque exactamente en $(h, k)$ sin dejar hueco visual, sino que evita que el vértice en «V» de $|x - h|$ quede truncado cuando `h` no coincide con un nodo de la malla.
6. **Valores fuera de dominio y discontinuidades:**
   * Para $\sqrt{x - h}$, evalúa con `np.where(x >= h, a * np.sqrt(np.maximum(x - h, 0)) + k, np.nan)`. Plotly omite automáticamente los `NaN` sin lanzar errores.
   * Para $\frac{1}{x - h}$ (V1.5), inserta un `np.nan` exactamente en $x = h$ (o grafica las ramas $x < h$ y $x > h$ por separado) para evitar que Plotly dibuje una línea vertical falsa uniendo ambas ramas.
   * Para $\log_2(x - h)$ (V1.5), evalúa únicamente para $x > h$ (`np.where(x > h, a * np.log2(np.maximum(x - h, 1e-12)) + k, np.nan)`).
7. **Trampa de concatenación en `formatters.py` para $2^x$:**
   * Cuando $a \notin \{0, 1, -1\}$, renderiza siempre el punto de multiplicación explícito (p. ej. `3 \cdot 2^{x - 1}`), nunca `32^{x - 1}`.
   * Cuando $a = -1$, muestra `-2^{x - h}` sin paréntesis alrededor de `-2`, ya que `(-2)^x` cambia por completo el significado matemático.
   * Cubre ambos casos con pruebas unitarias en `test_formatters.py`.
8. **Ecuación explícita cuando $a = 0$ con dominio restringido:** Si el formateador simplifica todo a $g(x) = k$, el usuario verá una semirrecta o una recta con hueco sin entender en la fórmula dónde quedó `h`. Para $\sqrt{x}$, $\log_2(x)$ y $\frac{1}{x}$, añade la restricción de dominio en la ecuación:
   * $\sqrt{x}$: $g(x) = k \quad (x \ge h)$
   * $\log_2(x)$: $g(x) = k \quad (x > h)$
   * $\frac{1}{x}$: $g(x) = k \quad (x \neq h)$
9. **Sensación de fluidez en Streamlit Community Cloud:** Dado que cada cambio de `st.slider` requiere un viaje de red al servidor incluso con `@st.fragment`, usa un `step` amigable (p. ej. `0.5` o `0.25`) para que sea sencillo detenerse exactamente en enteros, `0` y `-1`.

## 6. Hoja de ruta sugerida

1. **Configuración inicial:** Inicializar el proyecto con `uv init`, instalar `streamlit`, `numpy`, `plotly` y `pytest`.
2. **Núcleo matemático + pruebas (MVP):** Implementar `math_models.py` (insertando `h` en el muestreo y con margen `[-15, 15]`) y `formatters.py` (casos de $2^x$ y restricciones para $a = 0$), y cubrir con `pytest` todos los casos de la tabla de dominio/rango.
3. **Motor gráfico:** Crear `plotting.py` con ejes fijos centrados en el origen, `uirevision` enlazado a `reset_id`, curva fantasma, curva transformada, punto ancla y asíntota horizontal para $2^x$.
4. **Interfaz optimizada en Streamlit:** Conectar el selector de función base, el bloque `@st.fragment` con los deslizadores (`step=0.5` o `0.25`), `st.plotly_chart` con `key` fija, el botón de reinicio y los paneles `st.latex` en `app.py`.
5. **Mejoras V1.5:** Incorporar código de colores sincronizado con `\color`, funciones $\frac{1}{x}$ y $\log_2(x)$, eje $X$ en múltiplos de $\pi$ para $\sin(x)$ y mini-tabla de 3 puntos testigo.
6. **Publicación:** Subir el repositorio a GitHub y desplegarlo en Streamlit Community Cloud.
7. **Evolución V2 / Modo Aula:** Añadir interpretación en lenguaje natural, capas de pasos intermedios, interruptor de modo avanzado (parámetro $b$), modo desafío por niveles con pistas, exportación en alta resolución (`scale: 3`) y enlaces compartibles con `st.query_params`.