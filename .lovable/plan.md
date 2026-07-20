Plan para construir una app móvil de finanzas personales.

Producto
- App web mobile-first que funciona como app instalable en Android e iOS (PWA).
- Autenticación con email/contraseña y Google.
- Cada usuario ve solo sus datos.
- Funciones principales: registrar ingresos/gastos con categoría, listar historial, ver balance, y gestionar presupuesto mensual por categoría.

Fases de trabajo

1. Diseño visual
   - Generar 3 propuestas de interfaz mobile-first distintas (diferente composición, color, énfasis).
   - El usuario elige una.
   - Definir tokens de diseño (colores, tipografía, espaciado, radios) en src/styles.css.
   - No se agrega modo oscuro ni selector de tema; la app usa un tema único coherente.

2. Base de datos y autenticación (Lovable Cloud)
   - Migrar tablas:
     - `categories`: categorías fijas del sistema (alimentación, transporte, vivienda, salud, ocio, ingresos, otros).
     - `transactions`: ingresos/gastos del usuario, con monto, tipo, categoría, fecha, descripción.
     - `monthly_budgets`: presupuesto mensual por categoría para cada usuario.
   - Aplicar GRANTs, RLS y políticas para que cada usuario solo lea/escriba sus propios datos.
   - Configurar Google como proveedor social.
   - Crear rutas de autenticación: `/auth` (login/signup), `/reset-password`.
   - Crear layout protegido `/_authenticated` para la app privada.

3. Funcionalidad de la app
   - Pantallas protegidas:
     - `/dashboard`: balance total, resumen del mes actual, gastos por categoría, acceso rápido a añadir transacción.
     - `/transactions`: listado con filtros por fecha/tipo/categoría y eliminación.
     - `/transactions/new`: formulario para agregar ingreso o gasto.
     - `/budget`: presupuesto mensual por categoría, progreso visual y alerta si se supera.
   - Navegación inferior estilo app móvil.
   - Cierre de sesión y redirección correcta.

4. Instalación en el teléfono (PWA)
   - Crear `public/manifest.webmanifest` con nombre, iconos, colores y `display: standalone`.
   - Agregar head tags: manifest, theme-color, apple-touch-icon, favicons.
   - Generar iconos en `public/` para Android/iOS.
   - No se agrega service worker ni offline; solo se permite "Agregar a pantalla de inicio".

Entregables
- App funcional en preview con login real.
- App instalable desde el navegador en móvil.
- Datos persistentes por usuario en Lovable Cloud.

Próximo paso
- Empezar con las 3 propuestas de diseño para que elijas una.